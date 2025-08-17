
'use client';

import { useFormContext } from 'react-hook-form';
import { FormField, FormItem, FormLabel, FormControl, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { CalendarIcon, XIcon } from 'lucide-react';
import { Calendar } from '@/components/ui/calendar';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Badge } from '../ui/badge';
import { useState } from 'react';

export default function BusDetailsStep() {
  const { control, watch, setValue } = useFormContext();
  const [busStopInput, setBusStopInput] = useState('');

  const handleAddBusStop = () => {
    if (busStopInput.trim() !== '') {
      const currentBusStops = watch('busStops') || [];
      setValue('busStops', [...currentBusStops, busStopInput.trim()]);
      setBusStopInput('');
    }
  };

  const handleRemoveBusStop = (stopToRemove: string) => {
    const currentBusStops = watch('busStops') || [];
    setValue('busStops', currentBusStops.filter((stop:string) => stop !== stopToRemove));
  };


  return (
    <Card>
        <CardHeader>
            <CardTitle>Step 1: Bus Details</CardTitle>
            <CardDescription>Enter the main details for the new bus.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField control={control} name="busNumber" render={({ field }) => (
                <FormItem><FormLabel>Bus Number</FormLabel><FormControl><Input {...field} placeholder="e.g., B-12" /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={control} name="model" render={({ field }) => (
                <FormItem><FormLabel>Model</FormLabel><FormControl><Input {...field} placeholder="e.g., Tata Marcopolo" /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={control} name="yearOfManufacturing" render={({ field }) => (
                <FormItem><FormLabel>Year of Manufacturing</FormLabel><FormControl><Input type="number" {...field} placeholder={`e.g., ${new Date().getFullYear()}`} /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={control} name="capacity" render={({ field }) => (
                <FormItem><FormLabel>Max Seating Capacity</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={control} name="mileage" render={({ field }) => (
                <FormItem><FormLabel>Current Mileage (km)</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem>
              )} />
               <FormField control={control} name="engineType" render={({ field }) => (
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
              <FormField control={control} name="averageDailyMileage" render={({ field }) => (
                <FormItem><FormLabel>Avg. Daily Mileage (km)</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem>
              )} />
                <FormField control={control} name="lastOilChange" render={({ field }) => (
                  <FormItem className="flex flex-col"><FormLabel>Last Oil Change</FormLabel>
                    <Popover><PopoverTrigger asChild>
                      <FormControl><Button variant={"outline"} className={cn("pl-3 text-left font-normal", !field.value && "text-muted-foreground")}>
                        {field.value ? format(field.value, "PPP") : <span>Pick a date</span>}<CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                      </Button></FormControl>
                    </PopoverTrigger><PopoverContent className="w-auto p-0" align="start"><Calendar mode="single" selected={field.value} onSelect={field.onChange} initialFocus /></PopoverContent></Popover>
                  <FormMessage /></FormItem>
                )} />
                <FormField control={control} name="tireCondition" render={({ field }) => (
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
               <FormField control={control} name="insuranceExpiry" render={({ field }) => (
                  <FormItem className="flex flex-col"><FormLabel>Insurance Expiry</FormLabel>
                    <Popover><PopoverTrigger asChild>
                      <FormControl><Button variant={"outline"} className={cn("pl-3 text-left font-normal", !field.value && "text-muted-foreground")}>
                        {field.value ? format(field.value, "PPP") : <span>Pick a date</span>}<CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                      </Button></FormControl>
                    </PopoverTrigger><PopoverContent className="w-auto p-0" align="start"><Calendar mode="single" selected={field.value} onSelect={field.onChange} initialFocus /></PopoverContent></Popover>
                  <FormMessage /></FormItem>
                )} />
                <FormField control={control} name="inspectionCertificateExpiry" render={({ field }) => (
                  <FormItem className="flex flex-col"><FormLabel>Inspection Expiry</FormLabel>
                    <Popover><PopoverTrigger asChild>
                      <FormControl><Button variant={"outline"} className={cn("pl-3 text-left font-normal", !field.value && "text-muted-foreground")}>
                        {field.value ? format(field.value, "PPP") : <span>Pick a date</span>}<CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                      </Button></FormControl>
                    </PopoverTrigger><PopoverContent className="w-auto p-0" align="start"><Calendar mode="single" selected={field.value} onSelect={field.onChange} initialFocus /></PopoverContent></Popover>
                  <FormMessage /></FormItem>
                )} />
            </div>
             <div className="space-y-2 rounded-md border p-4">
                <FormLabel>Bus Stops</FormLabel>
                <div className="flex gap-2">
                  <Input value={busStopInput} onChange={(e) => setBusStopInput(e.target.value)} placeholder="Enter bus stop location"/>
                  <Button type="button" onClick={handleAddBusStop}>Add</Button>
                </div>
                 <div className="flex flex-wrap gap-2 pt-2">
                  {watch('busStops')?.map((stop: string) => (
                     <Badge key={stop} variant="secondary" className="flex items-center gap-1">
                      {stop}
                      <button type="button" onClick={() => handleRemoveBusStop(stop)} className="rounded-full hover:bg-muted-foreground/20 p-0.5">
                        <XIcon className="h-3 w-3" />
                      </button>
                    </Badge>
                  ))}
                </div>
              </div>
        </CardContent>
    </Card>
  );
}
