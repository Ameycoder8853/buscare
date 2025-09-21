

'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useFieldArray } from 'react-hook-form';
import { z } from 'zod';
import { format, parseISO, isValid } from 'date-fns';
import { CalendarIcon, Loader2, PlusCircle, Trash, Eye, EyeOff } from 'lucide-react';
import { useState, useEffect } from 'react';
import type { Bus, Student } from '@/types';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { ScrollArea } from './ui/scroll-area';
import { Separator } from './ui/separator';
import { PhoneNumberInput } from './ui/phone-number-input';

const studentSchema = z.object({
  id: z.string(),
  name: z.string().min(1, 'Student name is required'),
  class: z.string().min(1, 'Class is required'),
  parentContact: z.string().regex(/^\d{10}$/, 'Must be a valid 10-digit number'),
  emergencyContact: z.string().regex(/^\d{10}$/, 'Must be a valid 10-digit number'),
  parentEmail: z.string().email('Invalid email address'),
  pickupStop: z.string().min(1, 'Pickup stop is required'),
  dropStop: z.string().min(1, 'Drop stop is required'),
  notes: z.string().optional(),
  password: z.string().min(6, 'Password must be at least 6 characters.').optional().or(z.literal('')),
  confirmPassword: z.string().min(6, 'Password must be at least 6 characters.').optional().or(z.literal('')),
}).refine(data => {
    if (data.password && data.confirmPassword) {
        return data.password === data.confirmPassword;
    }
    return true;
}, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});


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
  students: z.array(studentSchema).optional(),
}).refine(data => {
    if (data.password && data.confirmPassword) {
        return data.password === data.confirmPassword;
    }
    return true;
}, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

type BusFormValues = z.infer<typeof formSchema>;

interface BusFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onBusSave: (busData: Omit<Bus, 'id' | 'schoolId' | 'status' | 'maintenanceSchedule'>, busId?: string) => void;
  busToEdit?: Bus | null;
}

export function BusForm({ open, onOpenChange, onBusSave, busToEdit }: BusFormProps) {
  const { toast } = useToast();
  const [isSaving, setIsSaving] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [showStudentPasswords, setShowStudentPasswords] = useState<Record<number, {pw: boolean, confirm: boolean}>>({});


  const form = useForm<BusFormValues>({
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
      students: [],
    },
  });
  
  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "students",
  });

  useEffect(() => {
    if (open && busToEdit) {
      const safeParseDate = (dateString: string | undefined) => {
        if (!dateString) return undefined;
        const date = parseISO(dateString);
        return isValid(date) ? date : undefined;
      };

      form.reset({
        ...busToEdit,
        driverPhoneNumber: busToEdit.driverPhoneNumber?.replace('+91', '') || '',
        insuranceExpiry: safeParseDate(busToEdit.insuranceExpiry),
        fitnessExpiry: safeParseDate(busToEdit.fitnessExpiry),
        purchaseDate: safeParseDate(busToEdit.purchaseDate),
        taxDueDate: safeParseDate(busToEdit.taxDueDate),
        students: busToEdit.students?.map(s => ({...s, password: '', confirmPassword: ''})) || [],
        password: '',
        confirmPassword: '',
      });
    } else if (open && !busToEdit) {
      form.reset({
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
        insuranceExpiry: undefined,
        fitnessExpiry: undefined,
        purchaseDate: undefined,
        taxDueDate: undefined,
        students: [],
      });
    }
  }, [busToEdit, open, form]);


  async function onSubmit(values: BusFormValues) {
    setIsSaving(true);
    try {
      const formatDate = (date: Date | undefined) => date ? format(date, 'yyyy-MM-dd') : undefined;

      // Don't save passwords to the bus document
      const { password, confirmPassword, students, ...restOfValues } = values;

      const finalStudents = students?.map(s => {
          const { password: studentPassword, confirmPassword: studentConfirmPassword, ...restOfStudent } = s;
          // Here you would handle creating auth users for students/parents
          if (studentPassword) {
            console.log(`Password provided for student ${s.name}. Create user here.`);
          }
          return restOfStudent;
      })

      const finalBusData = {
        ...restOfValues,
        students: finalStudents,
        insuranceExpiry: formatDate(values.insuranceExpiry)!,
        fitnessExpiry: formatDate(values.fitnessExpiry)!,
        purchaseDate: formatDate(values.purchaseDate),
        taxDueDate: formatDate(values.taxDueDate),
        driverEmail: values.driverEmail || '',
        driverPhoneNumber: values.driverPhoneNumber ? `+91${values.driverPhoneNumber}`: '',
      };
      
      // Here you would handle the password, e.g., by creating a Firebase Auth user for the driver
      if (password) {
        console.log("A password was provided for the driver. You would typically create a user account here.");
      }
      
      onBusSave(finalBusData as any, busToEdit?.id);

      toast({
        title: `Bus ${busToEdit ? 'updated' : 'added'} successfully`,
        description: `${finalBusData.regNo} details have been saved.`,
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
      <DialogContent className="sm:max-w-4xl max-h-[90vh]">
        <DialogHeader>
          <DialogTitle className="font-headline">{busToEdit ? 'Edit Bus' : 'Add New Bus'}</DialogTitle>
          <DialogDescription>
            {busToEdit ? 'Update the details for this bus.' : 'Fill in the details to add a new bus to your fleet.'}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 px-1">
            <ScrollArea className="h-[65vh] pr-6">
            <div className="space-y-6">
                <div className="border p-4 rounded-md">
                    <h3 className="text-lg font-medium mb-4">Vehicle Details</h3>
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
                            <FormItem><FormLabel>Mileage (km)</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem>
                        )} />
                         <FormField control={form.control} name="assignedRouteId" render={({ field }) => (
                            <FormItem><FormLabel>Assigned Route ID</FormLabel><FormControl><Input {...field} placeholder="e.g., Route-A1" /></FormControl><FormMessage /></FormItem>
                        )} />
                    </div>
                </div>
                 <div className="border p-4 rounded-md">
                    <h3 className="text-lg font-medium mb-4">Driver Details</h3>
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
                                <FormLabel>{busToEdit ? 'Reset' : 'Set'} Password</FormLabel>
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
                </div>

                <div className="border p-4 rounded-md">
                    <h3 className="text-lg font-medium mb-4">Compliance & Insurance</h3>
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
                </div>

                 <div className="border p-4 rounded-md">
                    <h3 className="text-lg font-medium mb-4">Additional Details (Optional)</h3>
                     <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        <FormField control={form.control} name="vin" render={({ field }) => (
                            <FormItem><FormLabel>VIN</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                        )} />
                         <FormField control={form.control} name="chassisNumber" render={({ field }) => (
                            <FormItem><FormLabel>Chassis Number</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                        )} />
                        <FormField control={form.control} name="purchaseDate" render={({ field }) => (
                            <FormItem className="flex flex-col"><FormLabel>Purchase Date</FormLabel>
                                <Popover><PopoverTrigger asChild>
                                <FormControl><Button variant={"outline"} className={cn("pl-3 text-left font-normal", !field.value && "text-muted-foreground")}>
                                    {field.value ? format(field.value, "PPP") : <span>Pick a date</span>}<CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                                </Button></FormControl>
                                </PopoverTrigger><PopoverContent className="w-auto p-0" align="start"><Calendar mode="single" selected={field.value} onSelect={field.onChange} initialFocus /></PopoverContent></Popover>
                            <FormMessage /></FormItem>
                        )} />
                    </div>
                </div>
                
                 <div className="border p-4 rounded-md">
                    <div className="flex justify-between items-center mb-4">
                        <h3 className="text-lg font-medium">Students</h3>
                        <Button type="button" variant="outline" size="sm" onClick={() => append({ id: `new-${Date.now()}`, name: '', class: '', parentContact: '', emergencyContact: '', parentEmail: '', pickupStop: '', dropStop: '', notes: '', password: '', confirmPassword: ''})}>
                            <PlusCircle className="mr-2 h-4 w-4" /> Add Student
                        </Button>
                    </div>
                    <div className="space-y-4">
                        {fields.map((field, index) => (
                            <div key={field.id} className="p-3 border rounded-md relative space-y-2">
                                <Button type="button" variant="ghost" size="icon" className="absolute top-1 right-1 h-6 w-6" onClick={() => remove(index)}>
                                    <Trash className="h-4 w-4 text-destructive" />
                                </Button>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                     <FormField control={form.control} name={`students.${index}.name`} render={({ field }) => (
                                        <FormItem><FormLabel>Student Name</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                                    )} />
                                     <FormField control={form.control} name={`students.${index}.class`} render={({ field }) => (
                                        <FormItem><FormLabel>Class</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                                    )} />
                                    <FormField control={form.control} name={`students.${index}.parentEmail`} render={({ field }) => (
                                        <FormItem><FormLabel>Parent's Email</FormLabel><FormControl><Input type="email" {...field} /></FormControl><FormMessage /></FormItem>
                                    )} />
                                     <FormField control={form.control} name={`students.${index}.parentContact`} render={({ field }) => (
                                        <FormItem><FormLabel>Parent's Contact</FormLabel><FormControl><PhoneNumberInput {...field} /></FormControl><FormMessage /></FormItem>
                                    )} />
                                     <FormField control={form.control} name={`students.${index}.emergencyContact`} render={({ field }) => (
                                        <FormItem><FormLabel>Emergency Contact</FormLabel><FormControl><PhoneNumberInput {...field} /></FormControl><FormMessage /></FormItem>
                                    )} />
                                     <FormField control={form.control} name={`students.${index}.pickupStop`} render={({ field }) => (
                                        <FormItem><FormLabel>Pickup Stop</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                                    )} />
                                     <FormField control={form.control} name={`students.${index}.dropStop`} render={({ field }) => (
                                        <FormItem><FormLabel>Drop-off Stop</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                                    )} />
                                     <FormField control={form.control} name={`students.${index}.notes`} render={({ field }) => (
                                        <FormItem className="md:col-span-2"><FormLabel>Notes (Allergies, etc.)</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                                    )} />
                                    <FormField control={form.control} name={`students.${index}.password`} render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Set Parent Password</FormLabel>
                                            <FormControl>
                                                <div className="relative">
                                                    <Input type={showStudentPasswords[index]?.pw ? 'text' : 'password'} {...field} />
                                                    <Button type="button" variant="ghost" size="icon" className="absolute top-0 right-0 h-full px-3" onClick={() => setShowStudentPasswords(prev => ({...prev, [index]: {...prev[index], pw: !prev[index]?.pw}}))}>
                                                        {showStudentPasswords[index]?.pw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                                    </Button>
                                                </div>
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )} />
                                    <FormField control={form.control} name={`students.${index}.confirmPassword`} render={({ field }) => (
                                         <FormItem>
                                            <FormLabel>Confirm Password</FormLabel>
                                            <FormControl>
                                                <div className="relative">
                                                    <Input type={showStudentPasswords[index]?.confirm ? 'text' : 'password'} {...field} />
                                                    <Button type="button" variant="ghost" size="icon" className="absolute top-0 right-0 h-full px-3" onClick={() => setShowStudentPasswords(prev => ({...prev, [index]: {...prev[index], confirm: !prev[index]?.confirm}}))}>
                                                        {showStudentPasswords[index]?.confirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                                    </Button>
                                                </div>
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )} />
                                </div>
                            </div>
                        ))}
                        {fields.length === 0 && (
                            <p className="text-sm text-muted-foreground text-center py-4">No students have been added to this bus yet.</p>
                        )}
                    </div>
                </div>

            </div>
            </ScrollArea>
            <DialogFooter className="pt-4">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isSaving}>Cancel</Button>
              <Button type="submit" disabled={isSaving}>
                {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {busToEdit ? 'Save Changes' : 'Add Bus'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
