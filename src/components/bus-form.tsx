'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { format, parseISO } from 'date-fns';
import { CalendarIcon, Loader2 } from 'lucide-react';
import { useState } from 'react';
import type { Bus, MaintenanceTask } from '@/types';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { generateMaintenanceSchedule } from '@/ai/flows/generate-maintenance-schedule';

const formSchema = z.object({
  busNumber: z.string().min(1, 'Bus number is required'),
  driver: z.string().min(1, 'Driver name is required'),
  capacity: z.coerce.number().min(1, 'Capacity is required'),
  model: z.string().min(1, 'Model is required'),
  engineType: z.enum(['diesel', 'gasoline', 'electric']),
  mileage: z.coerce.number().min(0, 'Mileage is required'),
  averageDailyMileage: z.coerce.number().min(0, 'Average daily mileage is required'),
  lastOilChange: z.date({ required_error: 'Last oil change date is required.' }),
  tireCondition: z.enum(['new', 'good', 'worn']),
  insuranceExpiry: z.date({ required_error: 'Insurance expiry date is required.' }),
  inspectionCertificateExpiry: z.date({ required_error: 'Inspection certificate expiry is required.' }),
});

type BusFormValues = z.infer<typeof formSchema>;

interface BusFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onBusSave: (bus: Bus) => void;
  busToEdit?: Bus | null;
}

export function BusForm({ open, onOpenChange, onBusSave, busToEdit }: BusFormProps) {
  const { toast } = useToast();
  const [isSaving, setIsSaving] = useState(false);

  const form = useForm<BusFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: busToEdit
      ? {
          ...busToEdit,
          lastOilChange: parseISO(busToEdit.lastOilChange),
          insuranceExpiry: parseISO(busToEdit.insuranceExpiry),
          inspectionCertificateExpiry: parseISO(busToEdit.inspectionCertificateExpiry),
        }
      : {
          busNumber: '',
          driver: '',
          capacity: 40,
          model: '',
          engineType: 'diesel',
          mileage: 50000,
          averageDailyMileage: 100,
          tireCondition: 'good',
        },
  });

  async function onSubmit(values: BusFormValues) {
    setIsSaving(true);
    try {
      const aiInput = {
        ...values,
        lastOilChange: format(values.lastOilChange, 'yyyy-MM-dd'),
        insuranceExpiry: format(values.insuranceExpiry, 'yyyy-MM-dd'),
        inspectionCertificateExpiry: format(values.inspectionCertificateExpiry, 'yyyy-MM-dd'),
      };

      const result = await generateMaintenanceSchedule(aiInput);
      
      const newMaintenanceSchedule: MaintenanceTask[] = result.maintenanceSchedule.map((task, index) => ({
        id: busToEdit ? `task-edit-${Date.now()}-${index}` :`task-new-${Date.now()}-${index}`,
        task: task.task,
        dueDate: task.dueDate,
        priority: task.priority,
        completed: false,
      }));

      const finalBusData: Bus = {
        id: busToEdit?.id || `bus-${Date.now()}`,
        ...values,
        lastOilChange: format(values.lastOilChange, 'yyyy-MM-dd'),
        insuranceExpiry: format(values.insuranceExpiry, 'yyyy-MM-dd'),
        inspectionCertificateExpiry: format(values.inspectionCertificateExpiry, 'yyyy-MM-dd'),
        maintenanceSchedule: busToEdit ? [...busToEdit.maintenanceSchedule.filter(t => t.completed), ...newMaintenanceSchedule] : newMaintenanceSchedule,
      };

      onBusSave(finalBusData);
      toast({
        title: `Bus ${busToEdit ? 'updated' : 'added'} successfully`,
        description: `${finalBusData.busNumber} is now in your fleet.`,
      });
      onOpenChange(false);
      form.reset();
    } catch (error) {
      console.error('Failed to generate maintenance schedule:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to generate maintenance schedule. Please try again.',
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
                <FormItem><FormLabel>Driver</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={form.control} name="capacity" render={({ field }) => (
                <FormItem><FormLabel>Capacity</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={form.control} name="engineType" render={({ field }) => (
                <FormItem>
                  <FormLabel>Engine Type</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl><SelectTrigger><SelectValue placeholder="Select engine type" /></SelectTrigger></FormControl>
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
                <FormItem><FormLabel>Mileage</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={form.control} name="averageDailyMileage" render={({ field }) => (
                <FormItem><FormLabel>Avg. Daily Mileage</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem>
              )} />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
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
