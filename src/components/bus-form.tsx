
'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useFieldArray } from 'react-hook-form';
import { z } from 'zod';
import { format, parseISO, addMonths, isValid } from 'date-fns';
import { CalendarIcon, Loader2, PlusCircle, Trash, XIcon } from 'lucide-react';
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
import Link from 'next/link';
import { Badge } from './ui/badge';
import { ScrollArea } from './ui/scroll-area';
import { PhoneNumberInput } from './ui/phone-number-input';

const studentSchema = z.object({
  name: z.string().min(1, "Student name can't be empty"),
  parentEmail: z.string().email("Invalid email address."),
  parentPhoneNumber: z.string().regex(/^\d{10}$/, 'Must be a valid 10-digit Indian mobile number.'),
});

const formSchema = z.object({
  regNo: z.string().min(1, 'Registration number is required'),
  brand: z.string().min(1, 'Brand is required'),
  model: z.string().min(1, 'Model is required'),
  capacity: z.coerce.number().min(1, 'Capacity is required'),
  mileage: z.coerce.number().min(0, 'Mileage is required'),
  
  driverAssigned: z.string().min(1, 'Driver name is required'),
  
  insuranceExpiry: z.date({ required_error: 'Insurance expiry date is required.' }),
  fitnessExpiry: z.date({ required_error: 'Fitness certificate expiry is required.' }),
  
  // Optional detailed fields
  vin: z.string().optional(),
  chassisNumber: z.string().optional(),
  purchaseDate: z.date().optional(),
  taxDueDate: z.date().optional(),
  insurancePolicyNo: z.string().optional(),
  insuranceCompany: z.string().optional(),

  // For simplicity, students and maintenance are handled outside the main Zod schema
  // but they are part of the overall Bus object.
});

type BusFormValues = z.infer<typeof formSchema>;

interface BusFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onBusSave: (busData: Omit<Bus, 'id' | 'schoolId' | 'status' | 'maintenanceSchedule' | 'students'>, busId?: string) => void;
  busToEdit?: Bus | null;
  isProPlan?: boolean; // isProPlan might not be needed in this simplified form
}

export function BusForm({ open, onOpenChange, onBusSave, busToEdit }: BusFormProps) {
  const { toast } = useToast();
  const [isSaving, setIsSaving] = useState(false);

  const form = useForm<BusFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      regNo: '',
      brand: '',
      model: '',
      capacity: 40,
      mileage: 0,
      driverAssigned: '',
    },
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
        insuranceExpiry: safeParseDate(busToEdit.insuranceExpiry),
        fitnessExpiry: safeParseDate(busToEdit.fitnessExpiry),
        purchaseDate: safeParseDate(busToEdit.purchaseDate),
        taxDueDate: safeParseDate(busToEdit.taxDueDate),
      });
    } else if (open && !busToEdit) {
      form.reset({
        regNo: '',
        brand: '',
        model: '',
        capacity: 40,
        mileage: 0,
        driverAssigned: '',
        vin: '',
        chassisNumber: '',
        insurancePolicyNo: '',
        insuranceCompany: '',
        insuranceExpiry: undefined,
        fitnessExpiry: undefined,
        purchaseDate: undefined,
        taxDueDate: undefined,
      });
    }
  }, [busToEdit, open, form]);


  async function onSubmit(values: BusFormValues) {
    setIsSaving(true);
    try {
      const formatDate = (date: Date | undefined) => date ? format(date, 'yyyy-MM-dd') : undefined;

      const finalBusData = {
        ...values,
        insuranceExpiry: formatDate(values.insuranceExpiry)!,
        fitnessExpiry: formatDate(values.fitnessExpiry)!,
        purchaseDate: formatDate(values.purchaseDate),
        taxDueDate: formatDate(values.taxDueDate),
      };
      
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
                        <FormField control={form.control} name="driverAssigned" render={({ field }) => (
                            <FormItem><FormLabel>Driver Name</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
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
                        <FormField control={form.control} name="fitnessExpiry" render={({ field }) => (
                            <FormItem className="flex flex-col"><FormLabel>Fitness Expiry</FormLabel>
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
                    <h3 className="text-lg font-medium mb-4">Additional Details (Optional)</h3>
                     <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        <FormField control={form.control} name="vin" render={({ field }) => (
                            <FormItem><FormLabel>VIN</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                        )} />
                         <FormField control={form.control} name="chassisNumber" render={({ field }) => (
                            <FormItem><FormLabel>Chassis Number</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                        )} />
                        <FormField control={form.control} name="insurancePolicyNo" render={({ field }) => (
                            <FormItem><FormLabel>Insurance Policy No.</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                        )} />
                        <FormField control={form.control} name="insuranceCompany" render={({ field }) => (
                            <FormItem><FormLabel>Insurance Company</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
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
                        <FormField control={form.control} name="taxDueDate" render={({ field }) => (
                            <FormItem className="flex flex-col"><FormLabel>Tax Due Date</FormLabel>
                                <Popover><PopoverTrigger asChild>
                                <FormControl><Button variant={"outline"} className={cn("pl-3 text-left font-normal", !field.value && "text-muted-foreground")}>
                                    {field.value ? format(field.value, "PPP") : <span>Pick a date</span>}<CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                                </Button></FormControl>
                                </PopoverTrigger><PopoverContent className="w-auto p-0" align="start"><Calendar mode="single" selected={field.value} onSelect={field.onChange} initialFocus /></PopoverContent></Popover>
                            <FormMessage /></FormItem>
                        )} />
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

    