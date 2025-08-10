
'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { format, parseISO, addMonths } from 'date-fns';
import { CalendarIcon, Loader2, XIcon, Eye, EyeOff } from 'lucide-react';
import { useState, useEffect } from 'react';
import type { Bus, MaintenanceTask, Student } from '@/types';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { generateMaintenanceSchedule, GenerateMaintenanceScheduleOutput } from '@/ai/flows/generate-maintenance-schedule';
import { Badge } from './ui/badge';
import { addDoc, collection } from 'firebase/firestore';
import { db } from '@/lib/firebase/config';
import Link from 'next/link';

const studentSchema = z.object({
  name: z.string().min(1, "Student name can't be empty"),
  parentEmail: z.string().email("Invalid email for parent"),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

const baseFormSchemaDefinition = {
  busNumber: z.string().min(1, 'Bus number is required'),
  driver: z.string().min(1, 'Driver name is required'),
  driverEmail: z.string().email("Driver's email is required."),
  driverPassword: z.string().optional(),
  driverConfirmPassword: z.string().optional(),
  driverPhoneNumber: z.string().min(1, "Driver's phone number is required"),
  driverLicenseExpiry: z.date({ required_error: "Driver's license expiry date is required." }),
  capacity: z.coerce.number().min(1, 'Capacity is required'),
  model: z.string().min(1, 'Model is required'),
  engineType: z.enum(['diesel', 'gasoline', 'electric']),
  mileage: z.coerce.number().min(0, 'Mileage is required'),
  averageDailyMileage: z.coerce.number().min(0, 'Average daily mileage is required'),
  lastOilChange: z.date({ required_error: 'Last oil change date is required.' }),
  tireCondition: z.enum(['new', 'good', 'worn']),
  insuranceExpiry: z.date({ required_error: 'Insurance expiry date is required.' }),
  inspectionCertificateExpiry: z.date({ required_error: 'Inspection certificate expiry is required.' }),
  students: z.array(studentSchema).optional(),
  busStops: z.array(z.string()).optional(),
};

const baseFormSchema = z.object(baseFormSchemaDefinition);

const refinedFormSchema = z.object(baseFormSchemaDefinition).refine(data => {
    if(data.driverPassword) {
        return data.driverPassword === data.driverConfirmPassword
    }
    return true;
}, {
    message: "Passwords don't match",
    path: ["driverConfirmPassword"],
});


const createBusSchema = baseFormSchema.extend({
    driverPassword: z.string().min(6, 'Driver password is required and must be at least 6 characters.'),
    driverConfirmPassword: z.string().min(6, 'Please confirm the password.'),
}).refine(data => {
    return data.driverPassword === data.driverConfirmPassword
}, {
    message: "Passwords don't match",
    path: ["driverConfirmPassword"],
});


interface BusFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onBusSave: (busData: Omit<Bus, 'id' | 'schoolId'>, busId?: string) => void;
  busToEdit?: Bus | null;
  isProPlan: boolean;
}

export function BusForm({ open, onOpenChange, onBusSave, busToEdit, isProPlan }: BusFormProps) {
  const { toast } = useToast();
  const [isSaving, setIsSaving] = useState(false);
  const [studentNameInput, setStudentNameInput] = useState('');
  const [parentEmailInput, setParentEmailInput] = useState('');
  const [parentPasswordInput, setParentPasswordInput] = useState('');
  const [parentConfirmPasswordInput, setParentConfirmPasswordInput] = useState('');
  const [showParentPassword, setShowParentPassword] = useState(false);
  const [showParentConfirmPassword, setShowParentConfirmPassword] = useState(false);
  const [showDriverPassword, setShowDriverPassword] = useState(false);
  const [showDriverConfirmPassword, setShowDriverConfirmPassword] = useState(false);
  const [busStopInput, setBusStopInput] = useState('');

  const formSchema = busToEdit ? refinedFormSchema : createBusSchema;
  type BusFormValues = z.infer<typeof formSchema>;

  const form = useForm<BusFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      busNumber: '',
      driver: '',
      driverEmail: '',
      driverPassword: '',
      driverConfirmPassword: '',
      driverPhoneNumber: '',
      capacity: 40,
      model: '',
      engineType: 'diesel',
      mileage: 0,
      averageDailyMileage: 50,
      tireCondition: 'good',
      students: [],
      busStops: [],
    },
  });

  useEffect(() => {
    // Reset form validation and values when the bus being edited changes
    form.reset(); // Clear previous validation errors
    if (busToEdit) {
      form.reset({
        ...busToEdit,
        lastOilChange: parseISO(busToEdit.lastOilChange),
        insuranceExpiry: parseISO(busToEdit.insuranceExpiry),
        inspectionCertificateExpiry: parseISO(busToEdit.inspectionCertificateExpiry),
        driverLicenseExpiry: parseISO(busToEdit.driverLicenseExpiry),
        students: busToEdit.students || [],
        busStops: busToEdit.busStops || [],
        driverEmail: busToEdit.driverEmail || '',
        driverPassword: '', // Don't pre-fill password
        driverConfirmPassword: '',
      });
    } else {
      form.reset({
        busNumber: '',
        driver: '',
        driverEmail: '',
        driverPassword: '',
        driverConfirmPassword: '',
        driverPhoneNumber: '',
        capacity: 40,
        model: '',
        engineType: 'diesel',
        mileage: undefined,
        averageDailyMileage: 50,
        tireCondition: 'good',
        students: [],
        busStops: [],
        lastOilChange: undefined,
        insuranceExpiry: undefined,
        inspectionCertificateExpiry: undefined,
        driverLicenseExpiry: undefined,
      });
    }
  }, [busToEdit, form]);

  const handleAddStudent = () => {
    const studentName = studentNameInput.trim();
    const parentEmail = parentEmailInput.trim();
    const parentPassword = parentPasswordInput.trim();
    const parentConfirmPassword = parentConfirmPasswordInput.trim();

    if(parentPassword !== parentConfirmPassword) {
      toast({
        variant: 'destructive',
        title: 'Parent passwords do not match',
      });
      return;
    }

    const result = studentSchema.safeParse({ name: studentName, parentEmail: parentEmail, password: parentPassword });

    if (result.success) {
      const currentStudents = form.getValues('students') || [];
      form.setValue('students', [...currentStudents, { name: studentName, parentEmail: parentEmail, password: parentPassword }]);
      setStudentNameInput('');
      setParentEmailInput('');
      setParentPasswordInput('');
      setParentConfirmPasswordInput('');
    } else {
      const error = result.error.errors[0].message;
      toast({
        variant: 'destructive',
        title: 'Invalid Student Info',
        description: error || 'Please provide valid student and parent details.',
      });
    }
  };

  const handleRemoveStudent = (indexToRemove: number) => {
    const currentStudents = form.getValues('students') || [];
    form.setValue('students', currentStudents.filter((_, index) => index !== indexToRemove));
  };
  
  const handleAddBusStop = () => {
    if (busStopInput.trim() !== '') {
      const currentBusStops = form.getValues('busStops') || [];
      form.setValue('busStops', [...currentBusStops, busStopInput.trim()]);
      setBusStopInput('');
    }
  };

  const handleRemoveBusStop = (stopToRemove: string) => {
    const currentBusStops = form.getValues('busStops') || [];
    form.setValue('busStops', currentBusStops.filter(stop => stop !== stopToRemove));
  };


  async function onSubmit(values: BusFormValues) {
    setIsSaving(true);
    try {
        let scheduleResult: GenerateMaintenanceScheduleOutput;

        if (!isProPlan) {
            // Generate a basic, non-AI schedule for free plan users
            const now = new Date();
            scheduleResult = {
                maintenanceSchedule: [
                    { task: 'Oil Change', dueDate: format(addMonths(now, 6), 'yyyy-MM-dd'), priority: 'Medium' },
                    { task: 'Tire Rotation', dueDate: format(addMonths(now, 6), 'yyyy-MM-dd'), priority: 'Medium' },
                    { task: 'Insurance Renewal', dueDate: format(values.insuranceExpiry, 'yyyy-MM-dd'), priority: 'High' },
                    { task: 'Inspection Renewal', dueDate: format(values.inspectionCertificateExpiry, 'yyyy-MM-dd'), priority: 'High' },
                ]
            };
            if(!busToEdit) { // Only show this toast for new buses
              toast({
                  title: 'Basic Schedule Generated',
                  description: (
                    <p>
                        <Link href="/dashboard/billing" className="font-bold text-primary underline" onClick={() => onOpenChange(false)}>
                        Upgrade to a Pro plan
                        </Link>
                        {' '}for AI-powered maintenance scheduling.
                    </p>
                  ),
              });
            }
        } else {
            // Call the AI flow for pro plan users
            const { driverConfirmPassword, ...aiInputValues } = values;
            const aiInput = {
                ...aiInputValues,
                lastOilChange: format(values.lastOilChange, 'yyyy-MM-dd'),
                insuranceExpiry: format(values.insuranceExpiry, 'yyyy-MM-dd'),
                inspectionCertificateExpiry: format(values.inspectionCertificateExpiry, 'yyyy-MM-dd'),
                students: undefined, 
                driverPassword: undefined,
            };
            scheduleResult = await generateMaintenanceSchedule(aiInput as any);
        }
      
      const newMaintenanceSchedule: MaintenanceTask[] = scheduleResult.maintenanceSchedule.map((task, index) => ({
        id: `task-${Date.now()}-${index}`,
        task: task.task,
        dueDate: task.dueDate,
        priority: task.priority,
        completed: false,
      }));

      // Create/Update driver account - only if password is provided and it's a new bus
      if (values.driverEmail && values.driverPassword && !busToEdit) {
         await addDoc(collection(db, 'drivers'), {
            email: values.driverEmail,
            password: values.driverPassword, // This is insecure! For demo purposes only.
            driverName: values.driver,
          });
      }


      // Create parent accounts
      if (values.students) {
        for (const student of values.students) {
          // In a real app, you would use Firebase Auth to create a user
          // and only store the UID. For now, we'll store email/pass directly
          // which is NOT secure.
          await addDoc(collection(db, 'parents'), {
            email: student.parentEmail,
            password: student.password, // This is insecure! For demo purposes only.
            studentName: student.name,
          });
        }
      }

      const { driverPassword, driverConfirmPassword, ...finalBusDataValues } = values;

      const finalBusData = {
        ...finalBusDataValues,
        lastOilChange: format(values.lastOilChange, 'yyyy-MM-dd'),
        insuranceExpiry: format(values.insuranceExpiry, 'yyyy-MM-dd'),
        inspectionCertificateExpiry: format(values.inspectionCertificateExpiry, 'yyyy-MM-dd'),
        driverLicenseExpiry: format(values.driverLicenseExpiry, 'yyyy-MM-dd'),
        maintenanceSchedule: busToEdit ? [...busToEdit.maintenanceSchedule.filter(t => t.completed), ...newMaintenanceSchedule] : newMaintenanceSchedule,
        students: values.students?.map(({password, ...s}) => s) || [], // Don't store password in bus object
        busStops: values.busStops || [],
      };
      
      onBusSave(finalBusData as Omit<Bus, 'id' | 'schoolId'>, busToEdit?.id);

      toast({
        title: `Bus ${busToEdit ? 'updated' : 'added'} successfully`,
        description: `${finalBusData.busNumber} is now in your fleet.`,
      });
      onOpenChange(false);
    } catch (error) {
      console.error('Failed to process bus form:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to save bus details. Please try again.',
      });
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-headline">{busToEdit ? 'Edit Bus' : 'Add New Bus'}</DialogTitle>
          <DialogDescription>
            {busToEdit ? 'Update the details for this bus.' : 'Fill in the details to add a new bus to your fleet.'}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 px-1">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField control={form.control} name="busNumber" render={({ field }) => (
                <FormItem><FormLabel>Bus Number</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={form.control} name="model" render={({ field }) => (
                <FormItem><FormLabel>Model</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={form.control} name="driver" render={({ field }) => (
                <FormItem><FormLabel>Driver Name</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
              )} />
               <FormField control={form.control} name="driverEmail" render={({ field }) => (
                <FormItem><FormLabel>Driver's Email</FormLabel><FormControl><Input type="email" {...field} placeholder="driver@example.com" /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={form.control} name="driverPassword" render={({ field }) => (
                <FormItem><FormLabel>Driver's Password</FormLabel>
                    <FormControl>
                        <div className="relative">
                            <Input type={showDriverPassword ? "text" : "password"} {...field} placeholder={busToEdit ? "Leave blank to keep same password" : "Create password for driver"} />
                            <Button type="button" variant="ghost" size="icon" className="absolute top-0 right-0 h-full px-3" onClick={() => setShowDriverPassword(!showDriverPassword)}>
                                {showDriverPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                            </Button>
                        </div>
                    </FormControl>
                <FormMessage /></FormItem>
              )} />
               <FormField control={form.control} name="driverConfirmPassword" render={({ field }) => (
                <FormItem><FormLabel>Confirm Driver's Password</FormLabel>
                    <FormControl>
                         <div className="relative">
                            <Input type={showDriverConfirmPassword ? "text" : "password"} {...field} placeholder="Confirm password" />
                            <Button type="button" variant="ghost" size="icon" className="absolute top-0 right-0 h-full px-3" onClick={() => setShowDriverConfirmPassword(!showDriverConfirmPassword)}>
                                {showDriverConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                            </Button>
                        </div>
                    </FormControl>
                <FormMessage /></FormItem>
              )} />
              <FormField control={form.control} name="driverPhoneNumber" render={({ field }) => (
                <FormItem><FormLabel>Driver's Phone</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={form.control} name="capacity" render={({ field }) => (
                <FormItem><FormLabel>Max Sitting Capacity</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={form.control} name="engineType" render={({ field }) => (
                <FormItem>
                  <FormLabel>Engine Fuel Type</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl><SelectTrigger><SelectValue placeholder="Select engine fuel type" /></SelectTrigger></FormControl>
                    <SelectContent>
                      <SelectItem value="diesel">Diesel</SelectItem>
                      <SelectItem value="gasoline">Gasoline</SelectItem>
                      <SelectItem value="electric">Electric</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="tireCondition" render={({ field }) => (
                 <FormItem>
                  <FormLabel>Tire Condition</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl><SelectTrigger><SelectValue placeholder="Select tire condition" /></SelectTrigger></FormControl>
                    <SelectContent>
                      <SelectItem value="new">New</SelectItem>
                      <SelectItem value="good">Good</SelectItem>
                      <SelectItem value="worn">Worn</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="mileage" render={({ field }) => (
                <FormItem><FormLabel>Mileage (km)</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={form.control} name="averageDailyMileage" render={({ field }) => (
                <FormItem><FormLabel>Avg. Daily Mileage (km)</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem>
              )} />
            </div>

            <div className="space-y-4 rounded-md border p-4">
              <h3 className="text-sm font-medium">Students</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 items-start">
                  <div className="space-y-1">
                     <FormLabel className="text-xs">Student Name</FormLabel>
                    <Input value={studentNameInput} onChange={(e) => setStudentNameInput(e.target.value)} placeholder="Student Name"/>
                  </div>
                  <div className="space-y-1">
                    <FormLabel className="text-xs">Parent's Email</FormLabel>
                    <Input value={parentEmailInput} onChange={(e) => setParentEmailInput(e.target.value)} placeholder="Parent's Email"/>
                  </div>
                   <div className="space-y-1">
                    <FormLabel className="text-xs">Parent's Password</FormLabel>
                     <div className="relative">
                        <Input value={parentPasswordInput} onChange={(e) => setParentPasswordInput(e.target.value)} placeholder="Create a password for the parent" type={showParentPassword ? 'text' : 'password'}/>
                        <Button type="button" variant="ghost" size="icon" className="absolute top-0 right-0 h-full px-3" onClick={() => setShowParentPassword(!showParentPassword)}>
                            {showParentPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </Button>
                    </div>
                  </div>
                   <div className="space-y-1">
                    <FormLabel className="text-xs">Confirm Parent's Password</FormLabel>
                    <div className="relative">
                        <Input value={parentConfirmPasswordInput} onChange={(e) => setParentConfirmPasswordInput(e.target.value)} placeholder="Confirm parent's password" type={showParentConfirmPassword ? 'text' : 'password'}/>
                        <Button type="button" variant="ghost" size="icon" className="absolute top-0 right-0 h-full px-3" onClick={() => setShowParentConfirmPassword(!showParentConfirmPassword)}>
                            {showParentConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </Button>
                    </div>
                  </div>
                </div>
                <Button type="button" onClick={handleAddStudent} className="w-full">Add Student</Button>
                <div className="flex flex-wrap gap-2 mt-2">
                  {form.watch('students')?.map((student, index) => (
                    <Badge key={index} variant="secondary" className="flex items-center gap-1">
                      {student.name} ({student.parentEmail})
                      <button type="button" onClick={() => handleRemoveStudent(index)} className="rounded-full hover:bg-muted-foreground/20 p-0.5">
                        <XIcon className="h-3 w-3" />
                      </button>
                    </Badge>
                  ))}
                </div>
              </div>

            <div className="space-y-4 rounded-md border p-4">
              <FormItem>
                <FormLabel>Bus Stops</FormLabel>
                <div className="flex gap-2">
                  <Input value={busStopInput} onChange={(e) => setBusStopInput(e.target.value)} placeholder="Enter bus stop"/>
                  <Button type="button" onClick={handleAddBusStop}>Add</Button>
                </div>
                <div className="flex flex-wrap gap-2 mt-2">
                  {form.watch('busStops')?.map(stop => (
                     <Badge key={stop} variant="secondary" className="flex items-center gap-1">
                      {stop}
                      <button type="button" onClick={() => handleRemoveBusStop(stop)} className="rounded-full hover:bg-muted-foreground/20 p-0.5">
                        <XIcon className="h-3 w-3" />
                      </button>
                    </Badge>
                  ))}
                </div>
              </FormItem>
            </div>


            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField control={form.control} name="lastOilChange" render={({ field }) => (
                  <FormItem className="flex flex-col"><FormLabel>Last Oil Change</FormLabel>
                    <Popover><PopoverTrigger asChild>
                      <FormControl><Button variant={"outline"} className={cn("pl-3 text-left font-normal", !field.value && "text-muted-foreground")}>
                        {field.value ? format(field.value, "PPP") : <span>Pick a date</span>}<CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                      </Button></FormControl>
                    </PopoverTrigger><PopoverContent className="w-auto p-0" align="start"><Calendar mode="single" selected={field.value} onSelect={field.onChange} initialFocus /></PopoverContent></Popover>
                  <FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="insuranceExpiry" render={({ field }) => (
                  <FormItem className="flex flex-col"><FormLabel>Insurance Expiry</FormLabel>
                    <Popover><PopoverTrigger asChild>
                      <FormControl><Button variant={"outline"} className={cn("pl-3 text-left font-normal", !field.value && "text-muted-foreground")}>
                        {field.value ? format(field.value, "PPP") : <span>Pick a date</span>}<CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                      </Button></FormControl>
                    </PopoverTrigger><PopoverContent className="w-auto p-0" align="start"><Calendar mode="single" selected={field.value} onSelect={field.onChange} initialFocus /></PopoverContent></Popover>
                  <FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="inspectionCertificateExpiry" render={({ field }) => (
                  <FormItem className="flex flex-col"><FormLabel>Inspection Expiry</FormLabel>
                    <Popover><PopoverTrigger asChild>
                      <FormControl><Button variant={"outline"} className={cn("pl-3 text-left font-normal", !field.value && "text-muted-foreground")}>
                        {field.value ? format(field.value, "PPP") : <span>Pick a date</span>}<CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                      </Button></FormControl>
                    </PopoverTrigger><PopoverContent className="w-auto p-0" align="start"><Calendar mode="single" selected={field.value} onSelect={field.onChange} initialFocus /></PopoverContent></Popover>
                  <FormMessage /></FormItem>
                )} />
                 <FormField control={form.control} name="driverLicenseExpiry" render={({ field }) => (
                  <FormItem className="flex flex-col"><FormLabel>Driver License Expiry</FormLabel>
                    <Popover><PopoverTrigger asChild>
                      <FormControl><Button variant={"outline"} className={cn("pl-3 text-left font-normal", !field.value && "text-muted-foreground")}>
                        {field.value ? format(field.value, "PPP") : <span>Pick a date</span>}<CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                      </Button></FormControl>
                    </PopoverTrigger><PopoverContent className="w-auto p-0" align="start"><Calendar mode="single" selected={field.value} onSelect={field.onChange} initialFocus /></PopoverContent></Popover>
                  <FormMessage /></FormItem>
                )} />
            </div>

            <DialogFooter className="pt-4">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isSaving}>Cancel</Button>
              <Button type="submit" disabled={isSaving}>
                {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {isSaving ? (busToEdit ? 'Updating...' : 'Adding...') : (busToEdit ? 'Save Changes' : 'Add Bus')}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
