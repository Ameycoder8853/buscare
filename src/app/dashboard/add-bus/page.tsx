

'use client';

import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useRouter } from 'next/navigation';
import { useAuthState } from 'react-firebase-hooks/auth';
import { auth, db } from '@/lib/firebase/config';
import { addDoc, collection, doc, onSnapshot } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { ArrowLeft, Eye, EyeOff, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { generateMaintenanceSchedule, GenerateMaintenanceScheduleOutput } from '@/ai/flows/generate-maintenance-schedule';
import type { Bus, MaintenanceTask, SchoolProfile } from '@/types';
import { format, addMonths } from 'date-fns';
import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { CalendarIcon } from 'lucide-react';
import { Calendar } from '@/components/ui/calendar';
import { PhoneNumberInput } from '@/components/ui/phone-number-input';
import { motion } from 'framer-motion';

const formSchema = z.object({
  regNo: z.string().min(1, 'Registration number is required'),
  brand: z.string().min(1, 'Brand is required'),
  model: z.string().min(1, 'Model is required'),
  capacity: z.coerce.number().min(1, 'Capacity is required'),
  mileage: z.coerce.number().min(0, 'Mileage is required'),
  driverAssigned: z.string().optional(),
  driverEmail: z.string().email('Invalid email address').optional().or(z.literal('')),
  driverPhoneNumber: z.string().regex(/^\d{10}$/, 'Must be a valid 10-digit number').optional().or(z.literal('')),
  password: z.string().min(6, 'Password must be at least 6 characters.').optional().or(z.literal('')),
  confirmPassword: z.string().min(6, 'Password must be at least 6 characters.').optional().or(z.literal('')),
  assignedRouteId: z.string().optional(),
  insuranceExpiry: z.date({ required_error: 'Insurance expiry date is required.' }),
  fitnessExpiry: z.date({ required_error: 'Fitness certificate expiry is required.' }),
  purchaseDate: z.date().optional(),
  taxDueDate: z.date().optional(),
  vin: z.string().optional(),
  chassisNumber: z.string().optional(),
  insurancePolicyNo: z.string().optional(),
  insuranceCompany: z.string().optional(),
}).refine(data => {
    if (data.password && data.confirmPassword) {
        return data.password === data.confirmPassword;
    }
    return true;
}, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});


type AddBusFormValues = z.infer<typeof formSchema>;


export default function AddBusPage() {
  const [user] = useAuthState(auth);
  const router = useRouter();
  const { toast } = useToast();
  const [isSaving, setIsSaving] = useState(false);
  const [schoolProfile, setSchoolProfile] = useState<SchoolProfile | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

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
  
  const form = useForm<AddBusFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      regNo: '',
      brand: '',
      model: '',
      capacity: 40,
      mileage: 0,
      driverAssigned: '',
      driverEmail: '',
      driverPhoneNumber: '',
      password: '',
      confirmPassword: '',
      assignedRouteId: '',
      vin: '',
      chassisNumber: '',
      insurancePolicyNo: '',
      insuranceCompany: '',
    },
  });

  const onSubmit = async (values: AddBusFormValues) => {
    setIsSaving(true);
    const schoolId = localStorage.getItem('schoolId') || user?.uid;
    if (!schoolId) {
        toast({ title: "Error", description: "Not authenticated.", variant: "destructive"});
        setIsSaving(false);
        return;
    };

    try {
        // AI schedule generation can be added back here if needed
        const now = new Date();
        const scheduleResult: GenerateMaintenanceScheduleOutput = {
            maintenanceSchedule: [
                { task: 'Oil Change', dueDate: format(addMonths(now, 6), 'yyyy-MM-dd'), priority: 'Medium' },
                { task: 'Tire Rotation', dueDate: format(addMonths(now, 6), 'yyyy-MM-dd'), priority: 'Medium' },
                { task: 'Insurance Renewal', dueDate: format(values.insuranceExpiry, 'yyyy-MM-dd'), priority: 'High' },
                { task: 'Fitness Certificate Renewal', dueDate: format(values.fitnessExpiry, 'yyyy-MM-dd'), priority: 'High' },
            ]
        };

        if (!isProPlan) {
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
        }


      const newMaintenanceSchedule: MaintenanceTask[] = scheduleResult.maintenanceSchedule.map((task, index) => ({
        id: `task-${Date.now()}-${index}`,
        ...task,
        completed: false,
      }));

      const formatDate = (date: Date | undefined) => date ? format(date, 'yyyy-MM-dd') : undefined;
      
      const { password, confirmPassword, ...restOfValues } = values;

      const finalBusData: Omit<Bus, 'id'> = {
        ...restOfValues,
        schoolId: schoolId,
        status: 'active',
        insuranceExpiry: formatDate(values.insuranceExpiry)!,
        fitnessExpiry: formatDate(values.fitnessExpiry)!,
        purchaseDate: formatDate(values.purchaseDate),
        taxDueDate: formatDate(values.taxDueDate),
        maintenanceSchedule: newMaintenanceSchedule,
        students: [], // Students will be managed separately
        driverEmail: values.driverEmail || '',
        driverPhoneNumber: values.driverPhoneNumber ? `+91${values.driverPhoneNumber}`: '',
      };
      
      // Here you would handle the password, e.g., by creating a Firebase Auth user for the driver
      if (password) {
        console.log("A password was provided for the driver. You would typically create a user account here.");
      }

      await addDoc(collection(db, 'buses'), finalBusData as any);
      
      toast({
        title: `Bus added successfully`,
        description: `${finalBusData.regNo} is now in your fleet.`,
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
                    <p className="text-xs sm:text-sm text-muted-foreground">Fill in the details to add a bus to your fleet.</p>
                </div>
            </div>
      </header>
       <motion.main 
         initial={{ opacity: 0, y: 20 }}
         animate={{ opacity: 1, y: 0 }}
         transition={{ duration: 0.5 }}
         className="flex-1 p-4 sm:px-6 md:p-6"
        >
        <div className="max-w-4xl mx-auto">
            <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
                    <Card>
                        <CardHeader>
                            <CardTitle>Vehicle Details</CardTitle>
                            <CardDescription>Enter the main details for the new bus.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-6">
                             <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                <FormField control={form.control} name="regNo" render={({ field }) => (
                                    <FormItem><FormLabel>Registration No.</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                                )} />
                                <FormField control={form.control} name="brand" render={({ field }) => (
                                    <FormItem><FormLabel>Brand</FormLabel><FormControl><Input {...field} placeholder="e.g., Tata" /></FormControl><FormMessage /></FormItem>
                                )} />
                                <FormField control={form.control} name="model" render={({ field }) => (
                                    <FormItem><FormLabel>Model</FormLabel><FormControl><Input {...field} placeholder="e.g., Marcopolo" /></FormControl><FormMessage /></FormItem>
                                )} />
                                <FormField control={form.control} name="capacity" render={({ field }) => (
                                    <FormItem><FormLabel>Max Seating Capacity</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem>
                                )} />
                                <FormField control={form.control} name="mileage" render={({ field }) => (
                                    <FormItem><FormLabel>Current Mileage (km)</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem>
                                )} />
                                 <FormField control={form.control} name="assignedRouteId" render={({ field }) => (
                                    <FormItem><FormLabel>Assigned Route ID</FormLabel><FormControl><Input {...field} placeholder="e.g. Route-A1" /></FormControl><FormMessage /></FormItem>
                                )} />
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle>Driver Details</CardTitle>
                            <CardDescription>Assign a driver and set their credentials.</CardDescription>
                        </CardHeader>
                         <CardContent className="space-y-6">
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                <FormField control={form.control} name="driverAssigned" render={({ field }) => (
                                    <FormItem><FormLabel>Driver Name</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                                )} />
                                <FormField control={form.control} name="driverEmail" render={({ field }) => (
                                    <FormItem><FormLabel>Driver's Email</FormLabel><FormControl><Input type="email" {...field} placeholder="driver@example.com" /></FormControl><FormMessage /></FormItem>
                                )} />
                                 <FormField control={form.control} name="driverPhoneNumber" render={({ field }) => (
                                    <FormItem><FormLabel>Driver's Phone</FormLabel><FormControl><PhoneNumberInput {...field} /></FormControl><FormMessage /></FormItem>
                                )} />
                                <FormField control={form.control} name="password" render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Set Password</FormLabel>
                                        <FormControl>
                                            <div className="relative">
                                                <Input type={showPassword ? 'text' : 'password'} {...field} />
                                                <Button type="button" variant="ghost" size="icon" className="absolute top-0 right-0 h-full px-3" onClick={() => setShowPassword(!showPassword)}>
                                                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                                </Button>
                                            </div>
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )} />
                                <FormField control={form.control} name="confirmPassword" render={({ field }) => (
                                     <FormItem>
                                        <FormLabel>Confirm Password</FormLabel>
                                        <FormControl>
                                            <div className="relative">
                                                <Input type={showConfirmPassword ? 'text' : 'password'} {...field} />
                                                <Button type="button" variant="ghost" size="icon" className="absolute top-0 right-0 h-full px-3" onClick={() => setShowConfirmPassword(!showConfirmPassword)}>
                                                    {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                                </Button>
                                            </div>
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )} />
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle>Compliance & Insurance</CardTitle>
                             <CardDescription>Enter the expiry and policy details.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                <FormField control={form.control} name="insuranceExpiry" render={({ field }) => (
                                    <FormItem className="flex flex-col"><FormLabel>Insurance Expiry</FormLabel>
                                        <Popover><PopoverTrigger asChild>
                                        <FormControl><Button variant={"outline"} className={cn("pl-3 text-left font-normal", !field.value && "text-muted-foreground")}>
                                            {field.value ? format(field.value, "PPP") : <span>Pick a date</span>}<CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                                        </Button></FormControl>
                                        </PopoverTrigger><PopoverContent className="w-auto p-0" align="start"><Calendar mode="single" selected={field.value} onSelect={field.onChange} initialFocus /></PopoverContent></Popover>
                                    <FormMessage /></FormItem>
                                )} />
                                <FormField control={form.control} name="fitnessExpiry" render={({ field }) => (
                                    <FormItem className="flex flex-col"><FormLabel>Fitness Expiry</FormLabel>
                                        <Popover><PopoverTrigger asChild>
                                        <FormControl><Button variant={"outline"} className={cn("pl-3 text-left font-normal", !field.value && "text-muted-foreground")}>
                                            {field.value ? format(field.value, "PPP") : <span>Pick a date</span>}<CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                                        </Button></FormControl>
                                        </PopoverTrigger><PopoverContent className="w-auto p-0" align="start"><Calendar mode="single" selected={field.value} onSelect={field.onChange} initialFocus /></PopoverContent></Popover>
                                    <FormMessage /></FormItem>
                                )} />
                                <FormField control={form.control} name="taxDueDate" render={({ field }) => (
                                    <FormItem className="flex flex-col"><FormLabel>Tax Due Date</FormLabel>
                                        <Popover><PopoverTrigger asChild>
                                        <FormControl><Button variant={"outline"} className={cn("pl-3 text-left font-normal", !field.value && "text-muted-foreground")}>
                                            {field.value ? format(field.value, "PPP") : <span>Pick a date</span>}<CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                                        </Button></FormControl>
                                        </PopoverTrigger><PopoverContent className="w-auto p-0" align="start"><Calendar mode="single" selected={field.value} onSelect={field.onChange} initialFocus /></PopoverContent></Popover>
                                    <FormMessage /></FormItem>
                                )} />
                                <FormField control={form.control} name="insurancePolicyNo" render={({ field }) => (
                                    <FormItem><FormLabel>Insurance Policy #</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                                )} />
                                <FormField control={form.control} name="insuranceCompany" render={({ field }) => (
                                    <FormItem><FormLabel>Insurance Company</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                                )} />
                            </div>
                        </CardContent>
                    </Card>
                     <Card>
                        <CardHeader>
                            <CardTitle>Additional Details</CardTitle>
                            <CardDescription>Enter optional manufacturing and purchase information.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                <FormField control={form.control} name="purchaseDate" render={({ field }) => (
                                    <FormItem className="flex flex-col"><FormLabel>Purchase Date</FormLabel>
                                        <Popover><PopoverTrigger asChild>
                                        <FormControl><Button variant={"outline"} className={cn("pl-3 text-left font-normal", !field.value && "text-muted-foreground")}>
                                            {field.value ? format(field.value, "PPP") : <span>Pick a date</span>}<CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                                        </Button></FormControl>
                                        </PopoverTrigger><PopoverContent className="w-auto p-0" align="start"><Calendar mode="single" selected={field.value} onSelect={field.onChange} initialFocus /></PopoverContent></Popover>
                                    <FormMessage /></FormItem>
                                )} />
                                 <FormField control={form.control} name="vin" render={({ field }) => (
                                    <FormItem><FormLabel>VIN</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                                )} />
                                <FormField control={form.control} name="chassisNumber" render={({ field }) => (
                                    <FormItem><FormLabel>Chassis Number</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                                )} />
                            </div>
                        </CardContent>
                    </Card>
                    <div className="flex justify-end items-center mt-8">
                        <Button type="submit" disabled={isSaving}>
                            {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                            Save Bus
                        </Button>
                    </div>
              </form>
            </Form>
        </div>
       </motion.main>
    </div>
  );
}
