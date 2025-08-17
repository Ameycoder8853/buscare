
'use client';

import { useState, useEffect } from 'react';
import { useForm, FormProvider } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useRouter } from 'next/navigation';
import { useAuthState } from 'react-firebase-hooks/auth';
import { auth, db } from '@/lib/firebase/config';
import { addDoc, collection } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import BusDetailsStep from '@/components/add-bus-steps/bus-details-step';
import DriverDetailsStep from '@/components/add-bus-steps/driver-details-step';
import StudentDetailsStep from '@/components/add-bus-steps/student-details-step';
import { generateMaintenanceSchedule, GenerateMaintenanceScheduleOutput } from '@/ai/flows/generate-maintenance-schedule';
import type { Bus, MaintenanceTask, SchoolProfile } from '@/types';
import { format, addMonths } from 'date-fns';
import Link from 'next/link';
import { doc, onSnapshot } from 'firebase/firestore';


const studentSchema = z.object({
  name: z.string().min(1, "Student name can't be empty"),
  parentEmail: z.string().email("Invalid email for parent"),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

const formSchema = z.object({
  // Step 1: Bus Details
  busNumber: z.string().min(1, 'Bus number is required'),
  model: z.string().min(1, 'Model is required'),
  yearOfManufacturing: z.coerce.number().max(new Date().getFullYear(), 'Year cannot be in the future').min(1950, 'Please enter a valid year'),
  capacity: z.coerce.number().min(1, 'Capacity is required'),
  mileage: z.coerce.number().min(0, 'Mileage is required'),
  engineType: z.enum(['diesel', 'gasoline', 'electric']),
  averageDailyMileage: z.coerce.number().min(0, 'Average daily mileage is required'),
  lastOilChange: z.date({ required_error: 'Last oil change date is required.' }),
  tireCondition: z.enum(['new', 'good', 'worn']),
  insuranceExpiry: z.date({ required_error: 'Insurance expiry date is required.' }),
  inspectionCertificateExpiry: z.date({ required_error: 'Inspection certificate expiry date is required.' }),
  busStops: z.array(z.string()).optional(),
  
  // Step 2: Driver Details (All optional)
  driver: z.string().optional(),
  driverEmail: z.string().email("Invalid email for driver").optional().or(z.literal('')),
  driverPassword: z.string().optional(),
  driverConfirmPassword: z.string().optional(),
  driverPhoneNumber: z.string().optional(),
  driverLicenseExpiry: z.date().optional(),

  // Step 3: Student Details
  students: z.array(studentSchema).optional(),
}).refine(data => {
    // Only validate passwords if driver password is provided
    if (data.driverPassword) {
        if (data.driverPassword.length < 6) return false;
        return data.driverPassword === data.driverConfirmPassword;
    }
    return true;
}, {
    message: "Passwords don't match or are less than 6 characters",
    path: ["driverConfirmPassword"],
}).refine(data => {
    return (data.students?.length || 0) <= data.capacity;
}, {
    message: "Number of students cannot exceed the bus capacity.",
    path: ["students"],
});


type AddBusFormValues = z.infer<typeof formSchema>;

const STEPS = {
  BUS_DETAILS: 1,
  DRIVER_DETAILS: 2,
  STUDENT_DETAILS: 3,
};

export default function AddBusPage() {
  const [user] = useAuthState(auth);
  const router = useRouter();
  const { toast } = useToast();
  const [currentStep, setCurrentStep] = useState(STEPS.BUS_DETAILS);
  const [isSaving, setIsSaving] = useState(false);
  const [schoolProfile, setSchoolProfile] = useState<SchoolProfile | null>(null);

  const isProPlan = schoolProfile?.plan?.startsWith('pro_') && schoolProfile?.subscriptionStatus === 'active';

  useEffect(() => {
    if (user) {
        const schoolId = localStorage.getItem('schoolId') || user.uid;
        const unsub = onSnapshot(doc(db, "schools", schoolId), (doc) => {
            if (doc.exists()) {
                setSchoolProfile(doc.data() as SchoolProfile);
            }
        });
        return () => unsub();
    }
  }, [user]);
  
  const methods = useForm<AddBusFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      busNumber: '',
      model: '',
      capacity: 40,
      mileage: 0,
      engineType: 'diesel',
      averageDailyMileage: 0,
      tireCondition: 'good',
      busStops: [],
      driver: '',
      driverEmail: '',
      driverPassword: '',
      driverConfirmPassword: '',
      driverPhoneNumber: '',
      students: [],
      yearOfManufacturing: new Date().getFullYear(),
    },
  });

  const { trigger, getValues } = methods;

  const handleNext = async () => {
    let fieldsToValidate: (keyof AddBusFormValues)[] = [];
    if (currentStep === STEPS.BUS_DETAILS) {
        fieldsToValidate = ['busNumber', 'model', 'capacity', 'mileage', 'engineType', 'averageDailyMileage', 'lastOilChange', 'tireCondition', 'insuranceExpiry', 'inspectionCertificateExpiry', 'yearOfManufacturing'];
    } else if (currentStep === STEPS.DRIVER_DETAILS) {
        // Driver details are optional, so we dont need to validate them to proceed.
        // We can add validation here if some driver fields become mandatory.
    }

    const isValid = await trigger(fieldsToValidate);
    if (isValid) {
      setCurrentStep((prev) => prev + 1);
    }
  };

  const handleBack = () => {
    setCurrentStep((prev) => prev - 1);
  };

  const onSubmit = async (values: AddBusFormValues) => {
    // Before submitting, we need to validate the mandatory fields of the first step,
    // as the user can now submit from any step.
    const isBusDetailsValid = await trigger(['busNumber', 'model', 'capacity', 'mileage', 'engineType', 'averageDailyMileage', 'lastOilChange', 'tireCondition', 'insuranceExpiry', 'inspectionCertificateExpiry', 'yearOfManufacturing']);
    if (!isBusDetailsValid) {
        toast({ title: "Incomplete Bus Details", description: "Please complete the required fields in Step 1.", variant: "destructive"});
        setCurrentStep(STEPS.BUS_DETAILS);
        return;
    }

    setIsSaving(true);
    const schoolId = localStorage.getItem('schoolId') || user?.uid;
    if (!schoolId) {
        toast({ title: "Error", description: "Not authenticated.", variant: "destructive"});
        setIsSaving(false);
        return;
    };

    try {
        let scheduleResult: GenerateMaintenanceScheduleOutput;
        if (!isProPlan) {
            const now = new Date();
            scheduleResult = {
                maintenanceSchedule: [
                    { task: 'Oil Change', dueDate: format(addMonths(now, 6), 'yyyy-MM-dd'), priority: 'Medium' },
                    { task: 'Tire Rotation', dueDate: format(addMonths(now, 6), 'yyyy-MM-dd'), priority: 'Medium' },
                    { task: 'Insurance Renewal', dueDate: format(values.insuranceExpiry, 'yyyy-MM-dd'), priority: 'High' },
                    { task: 'Inspection Renewal', dueDate: format(values.inspectionCertificateExpiry, 'yyyy-MM-dd'), priority: 'High' },
                ]
            };
            toast({
                title: 'Basic Schedule Generated',
                description: (
                    <p>
                        <Link href="/dashboard/billing" className="font-bold text-primary underline">
                        Upgrade to a Pro plan
                        </Link>
                        {' '}for AI-powered maintenance scheduling.
                    </p>
                ),
            });
        } else {
             const { driverConfirmPassword, driverPassword, students, ...aiInputValues } = values;
             const aiInput = {
                ...aiInputValues,
                lastOilChange: format(values.lastOilChange, 'yyyy-MM-dd'),
                insuranceExpiry: format(values.insuranceExpiry, 'yyyy-MM-dd'),
                inspectionCertificateExpiry: format(values.inspectionCertificateExpiry, 'yyyy-MM-dd'),
            };
            scheduleResult = await generateMaintenanceSchedule(aiInput as any);
        }

      const newMaintenanceSchedule: MaintenanceTask[] = scheduleResult.maintenanceSchedule.map((task, index) => ({
        id: `task-${Date.now()}-${index}`,
        ...task,
        completed: false,
      }));

      // Add driver only if email and password are provided
      if (values.driverEmail && values.driverPassword) {
         await addDoc(collection(db, 'drivers'), {
            email: values.driverEmail,
            password: values.driverPassword,
            driverName: values.driver,
            schoolId: schoolId,
        });
      }
      
      if (values.students) {
        for (const student of values.students) {
          // Add parent only if email and password are provided
          if(student.parentEmail && student.password) {
             await addDoc(collection(db, 'parents'), {
                email: student.parentEmail,
                password: student.password,
                studentName: student.name,
                schoolId: schoolId,
            });
          }
        }
      }
      
      const { driverPassword: _d, driverConfirmPassword: _dc, ...finalBusDataValues } = values;

      const finalBusData = {
        ...finalBusDataValues,
        lastOilChange: format(values.lastOilChange, 'yyyy-MM-dd'),
        insuranceExpiry: format(values.insuranceExpiry, 'yyyy-MM-dd'),
        inspectionCertificateExpiry: format(values.inspectionCertificateExpiry, 'yyyy-MM-dd'),
        driverLicenseExpiry: values.driverLicenseExpiry ? format(values.driverLicenseExpiry, 'yyyy-MM-dd') : '',
        maintenanceSchedule: newMaintenanceSchedule,
        students: values.students?.map(({ password, ...s }) => s) || [],
        busStops: values.busStops || [],
        schoolId: schoolId,
        status: 'active' as const,
      };

      await addDoc(collection(db, 'buses'), finalBusData);
      
      toast({
        title: `Bus added successfully`,
        description: `${finalBusData.busNumber} is now in your fleet.`,
      });
      router.push('/dashboard');

    } catch (error) {
      console.error('Failed to save bus:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to save bus details. Please try again.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="flex min-h-screen w-full flex-col bg-muted/40">
        <header className="sticky top-0 z-30 flex h-auto min-h-16 items-center gap-4 border-b bg-background px-4 md:px-6 justify-between flex-wrap py-2">
           <div className="flex items-center gap-4">
                <Button variant="outline" size="icon" className="h-8 w-8 flex-shrink-0" onClick={() => router.push('/dashboard')}>
                    <ArrowLeft className="h-4 w-4" />
                    <span className="sr-only">Back to Dashboard</span>
                </Button>
                <div>
                    <h1 className="font-headline text-lg sm:text-2xl font-bold md:text-3xl">Add a New Bus</h1>
                    <p className="text-xs sm:text-sm text-muted-foreground">Follow the steps to add a bus to your fleet.</p>
                </div>
            </div>
      </header>
       <main className="flex-1 p-4 sm:px-6 md:p-6">
        <div className="max-w-4xl mx-auto">
             <div className="mb-8">
                <ol className="flex items-center w-full">
                    <li className={ `flex w-full items-center ${currentStep > STEPS.BUS_DETAILS ? 'text-primary after:border-primary' : 'text-muted-foreground after:border-muted'} after:content-[''] after:w-full after:h-1 after:border-b after:border-4 after:inline-block`}>
                        <span className={`flex items-center justify-center w-10 h-10 ${currentStep >= STEPS.BUS_DETAILS ? 'bg-primary text-primary-foreground' : 'bg-muted'} rounded-full lg:h-12 lg:w-12 shrink-0`}>
                           1
                        </span>
                    </li>
                     <li className={ `flex w-full items-center ${currentStep > STEPS.DRIVER_DETAILS ? 'text-primary after:border-primary' : 'text-muted-foreground after:border-muted'} after:content-[''] after:w-full after:h-1 after:border-b after:border-4 after:inline-block`}>
                        <span className={`flex items-center justify-center w-10 h-10 ${currentStep >= STEPS.DRIVER_DETAILS ? 'bg-primary text-primary-foreground' : 'bg-muted'} rounded-full lg:h-12 lg:w-12 shrink-0`}>
                           2
                        </span>
                    </li>
                    <li className="flex items-center">
                        <span className={`flex items-center justify-center w-10 h-10 ${currentStep === STEPS.STUDENT_DETAILS ? 'bg-primary text-primary-foreground' : 'bg-muted'} rounded-full lg:h-12 lg:w-12 shrink-0`}>
                           3
                        </span>
                    </li>
                </ol>
             </div>
            <FormProvider {...methods}>
              <form onSubmit={methods.handleSubmit(onSubmit)}>
                {currentStep === STEPS.BUS_DETAILS && <BusDetailsStep />}
                {currentStep === STEPS.DRIVER_DETAILS && <DriverDetailsStep />}
                {currentStep === STEPS.STUDENT_DETAILS && <StudentDetailsStep />}
                
                <div className="flex justify-between items-center mt-8">
                  <div>
                    {currentStep > STEPS.BUS_DETAILS && (
                        <Button type="button" variant="outline" onClick={handleBack} disabled={isSaving}>
                        Back
                        </Button>
                    )}
                  </div>

                  <div className="flex gap-2">
                    {currentStep < STEPS.STUDENT_DETAILS && (
                        <Button type="button" onClick={handleNext} disabled={isSaving}>
                        Next
                        </Button>
                    )}
                    <Button type="submit" disabled={isSaving}>
                      {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                      Finish & Save Bus
                    </Button>
                  </div>
                </div>
              </form>
            </FormProvider>
        </div>
       </main>
    </div>
  );
}

    
