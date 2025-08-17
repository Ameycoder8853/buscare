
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
  parentEmail: z.string().email("Invalid email for parent"),
  parentPhoneNumber: z.string().regex(/^\d{10}$/, 'Must be a valid 10-digit Indian mobile number.'),
});

const formSchema = z.object({
  busNumber: z.string().min(1, 'Bus number is required'),
  driver: z.string().min(1, 'Driver name is required'),
  driverPhoneNumber: z.string().regex(/^\d{10}$/, 'Must be a valid 10-digit Indian mobile number.'),
  driverLicenseExpiry: z.date({ required_error: "Driver's license expiry date is required." }),
  capacity: z.coerce.number().min(1, 'Capacity is required'),
  model: z.string().min(1, 'Model is required'),
  engineType: z.enum(['diesel', 'gasoline', 'electric']),
  averageDailyMileage: z.coerce.number().min(0, 'Average daily mileage is required'),
  lastOilChange: z.date({ required_error: 'Last oil change date is required.' }),
  tireCondition: z.enum(['new', 'good', 'worn']),
  insuranceExpiry: z.date({ required_error: 'Insurance expiry date is required.' }),
  inspectionCertificateExpiry: z.date({ required_error: 'Inspection certificate expiry is required.' }),
  mileage: z.coerce.number().min(0, 'Mileage is required'),
  students: z.array(studentSchema).optional(),
  busStops: z.array(z.string()).optional(),
}).refine(data => {
    return (data.students?.length || 0) <= data.capacity;
}, {
    message: "Number of students cannot exceed bus capacity.",
    path: ['students'],
});

type BusFormValues = z.infer<typeof formSchema>;

interface BusFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onBusSave: (busData: Omit<Bus, 'id' | 'schoolId' | 'status'>, busId?: string) => void;
  busToEdit?: Bus | null;
  isProPlan: boolean;
}

export function BusForm({ open, onOpenChange, onBusSave, busToEdit, isProPlan }: BusFormProps) {
  const { toast } = useToast();
  const [isSaving, setIsSaving] = useState(false);
  const [busStopInput, setBusStopInput] = useState('');

  const form = useForm<BusFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      busNumber: '',
      driver: '',
      driverPhoneNumber: '',
      capacity: 40,
      model: '',
      engineType: 'diesel',
      averageDailyMileage: 10,
      tireCondition: 'good',
      students: [],
      busStops: [],
    },
  });
  
  const { fields: studentFields, append: appendStudent, remove: removeStudent } = useFieldArray({
    control: form.control,
    name: "students"
  });
  
  const { fields: busStopFields, append: appendBusStop, remove: removeBusStop } = useFieldArray({
    control: form.control,
    name: "busStops"
  });

  const capacity = form.watch('capacity');

  useEffect(() => {
    form.reset();
    if (busToEdit) {
      const safeParseDate = (dateString: string | undefined) => {
        if (!dateString) return undefined;
        const date = parseISO(dateString);
        return isValid(date) ? date : undefined;
      };

      form.reset({
        ...busToEdit,
        lastOilChange: safeParseDate(busToEdit.lastOilChange),
        insuranceExpiry: safeParseDate(busToEdit.insuranceExpiry),
        inspectionCertificateExpiry: safeParseDate(busToEdit.inspectionCertificateExpiry),
        driverLicenseExpiry: safeParseDate(busToEdit.driverLicenseExpiry),
        mileage: busToEdit.mileage,
        driverPhoneNumber: busToEdit.driverPhoneNumber.replace('+91', ''),
        students: busToEdit.students?.map(s => ({...s, parentPhoneNumber: s.parentPhoneNumber.replace('+91', '')})) || [],
        busStops: busToEdit.busStops || [],
      });
    } else {
      form.reset({
        busNumber: '',
        driver: '',
        driverPhoneNumber: '',
        capacity: 40,
        model: '',
        engineType: 'diesel',
        averageDailyMileage: 10,
        tireCondition: 'good',
        lastOilChange: undefined,
        insuranceExpiry: undefined,
        inspectionCertificateExpiry: undefined,
        driverLicenseExpiry: undefined,
        mileage: undefined,
        students: [],
        busStops: [],
      });
    }
  }, [busToEdit, form]);

  const handleAddBusStop = () => {
    if (busStopInput.trim() !== '') {
      appendBusStop(busStopInput.trim());
      setBusStopInput('');
    }
  };

  const handleAddStudent = () => {
    if (studentFields.length >= capacity) {
        toast({
            variant: "destructive",
            title: "Capacity Reached",
            description: `This bus can only hold ${capacity} students.`
        });
        return;
    }
    appendStudent({ name: '', parentEmail: '', parentPhoneNumber: '' });
  };


  async function onSubmit(values: BusFormValues) {
    setIsSaving(true);
    try {
        let scheduleResult: GenerateMaintenanceScheduleOutput;

        if (!isProPlan && (!busToEdit || !busToEdit.maintenanceSchedule?.length)) {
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
                    <Link href="/dashboard/billing" className="font-bold text-primary underline" onClick={() => onOpenChange(false)}>
                    Upgrade to a Pro plan
                    </Link>
                    {' '}for AI-powered maintenance scheduling.
                </p>
                ),
            });
        } else if (isProPlan) {
            const aiInput = {
                ...values,
                yearOfManufacturing: busToEdit?.yearOfManufacturing || new Date().getFullYear(),
                lastOilChange: format(values.lastOilChange, 'yyyy-MM-dd'),
                insuranceExpiry: format(values.insuranceExpiry, 'yyyy-MM-dd'),
                inspectionCertificateExpiry: format(values.inspectionCertificateExpiry, 'yyyy-MM-dd'),
            };
            scheduleResult = await generateMaintenanceSchedule(aiInput as any);
        } else {
            scheduleResult = { maintenanceSchedule: busToEdit?.maintenanceSchedule || [] };
        }
      
      const newMaintenanceSchedule: MaintenanceTask[] = scheduleResult.maintenanceSchedule.map((task, index) => ({
        id: `task-${Date.now()}-${index}`,
        ...task,
        completed: false,
      }));

      const finalBusData = {
        ...values,
        lastOilChange: format(values.lastOilChange, 'yyyy-MM-dd'),
        insuranceExpiry: format(values.insuranceExpiry, 'yyyy-MM-dd'),
        inspectionCertificateExpiry: format(values.inspectionCertificateExpiry, 'yyyy-MM-dd'),
        driverLicenseExpiry: format(values.driverLicenseExpiry, 'yyyy-MM-dd'),
        driverPhoneNumber: `+91${values.driverPhoneNumber}`,
        maintenanceSchedule: busToEdit ? [...busToEdit.maintenanceSchedule.filter(t => t.completed), ...newMaintenanceSchedule] : newMaintenanceSchedule,
        students: values.students?.map(s => ({...s, parentPhoneNumber: `+91${s.parentPhoneNumber}`})) || [],
      };
      
      onBusSave(finalBusData as any, busToEdit?.id);

      toast({
        title: `Bus ${busToEdit ? 'updated' : 'added'} successfully`,
        description: `${finalBusData.busNumber} details have been saved.`,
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
                    <h3 className="text-lg font-medium mb-4">Bus & Driver Details</h3>
                     <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        <FormField control={form.control} name="busNumber" render={({ field }) => (
                            <FormItem><FormLabel>Bus Number</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                        )} />
                        <FormField control={form.control} name="model" render={({ field }) => (
                            <FormItem><FormLabel>Model</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                        )} />
                        <FormField control={form.control} name="driver" render={({ field }) => (
                            <FormItem><FormLabel>Driver Name</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                        )} />
                        <FormField control={form.control} name="driverPhoneNumber" render={({ field }) => (
                            <FormItem><FormLabel>Driver's Phone</FormLabel><FormControl><PhoneNumberInput {...field} /></FormControl><FormMessage /></FormItem>
                        )} />
                        <FormField control={form.control} name="capacity" render={({ field }) => (
                            <FormItem><FormLabel>Max Seating Capacity</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem>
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
                </div>

                <div className="border p-4 rounded-md space-y-4">
                     <div>
                        <FormLabel>Bus Stops</FormLabel>
                        <div className="flex gap-2 mt-2">
                        <Input value={busStopInput} onChange={(e) => setBusStopInput(e.target.value)} placeholder="Enter bus stop location"/>
                        <Button type="button" onClick={handleAddBusStop}>Add</Button>
                        </div>
                        <div className="flex flex-wrap gap-2 pt-2">
                        {busStopFields.map((field, index) => (
                            <Badge key={field.id} variant="secondary" className="flex items-center gap-1">
                            {field.value}
                            <button type="button" onClick={() => removeBusStop(index)} className="rounded-full hover:bg-muted-foreground/20 p-0.5">
                                <XIcon className="h-3 w-3" />
                            </button>
                            </Badge>
                        ))}
                        </div>
                    </div>
                </div>

                <div className="border p-4 rounded-md space-y-4">
                    <div>
                        <div className="flex justify-between items-center mb-2">
                             <FormLabel>Assigned Students ({studentFields.length}/{capacity})</FormLabel>
                             <Button type="button" size="sm" variant="outline" onClick={handleAddStudent}>
                                 <PlusCircle className="mr-2 h-4 w-4" /> Add Student
                             </Button>
                        </div>
                        
                         <div className="space-y-2">
                            {studentFields.map((field, index) => (
                                <div key={field.id} className="grid grid-cols-1 sm:grid-cols-3 gap-2 items-center">
                                    <FormField
                                        control={form.control}
                                        name={`students.${index}.name`}
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormControl>
                                                    <Input {...field} placeholder="Student Name" />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                        />
                                    <FormField
                                        control={form.control}
                                        name={`students.${index}.parentEmail`}
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormControl>
                                                    <Input {...field} placeholder="Parent's Email" />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                        />
                                    <div className="flex gap-2 items-center">
                                         <FormField
                                            control={form.control}
                                            name={`students.${index}.parentPhoneNumber`}
                                            render={({ field }) => (
                                                <FormItem className="flex-1">
                                                    <FormControl>
                                                        <PhoneNumberInput {...field} placeholder="Parent's Phone" />
                                                    </FormControl>
                                                    <FormMessage />
                                                </FormItem>
                                            )}
                                            />
                                        <Button type="button" variant="ghost" size="icon" onClick={() => removeStudent(index)}>
                                            <Trash className="h-4 w-4 text-destructive" />
                                        </Button>
                                    </div>
                                </div>
                            ))}
                            {studentFields.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">No students assigned.</p>}
                             <FormMessage>{form.formState.errors.students?.message}</FormMessage>
                        </div>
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
