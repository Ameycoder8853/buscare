
'use client';

import { useState } from 'react';
import { useFormContext } from 'react-hook-form';
import { FormField, FormItem, FormLabel, FormControl, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { CalendarIcon, Eye, EyeOff } from 'lucide-react';
import { Calendar } from '@/components/ui/calendar';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { PhoneNumberInput } from '../ui/phone-number-input';

export default function DriverDetailsStep() {
  const { control } = useFormContext();
  const [showDriverPassword, setShowDriverPassword] = useState(false);
  const [showDriverConfirmPassword, setShowDriverConfirmPassword] = useState(false);

  return (
     <Card>
        <CardHeader>
            <CardTitle>Step 2: Driver Details</CardTitle>
            <CardDescription>Provide the information for the bus driver.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField control={control} name="driver" render={({ field }) => (
                    <FormItem><FormLabel>Driver Name</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={control} name="driverPhoneNumber" render={({ field }) => (
                    <FormItem><FormLabel>Driver's Phone</FormLabel><FormControl><PhoneNumberInput {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={control} name="driverEmail" render={({ field }) => (
                    <FormItem><FormLabel>Driver's Email</FormLabel><FormControl><Input type="email" {...field} placeholder="driver@example.com" /></FormControl><FormMessage /></FormItem>
                )} />
                 <FormField control={control} name="driverLicenseExpiry" render={({ field }) => (
                  <FormItem className="flex flex-col"><FormLabel>Driver License Expiry</FormLabel>
                    <Popover><PopoverTrigger asChild>
                      <FormControl><Button variant={"outline"} className={cn("pl-3 text-left font-normal", !field.value && "text-muted-foreground")}>
                        {field.value ? format(field.value, "PPP") : <span>Pick a date</span>}<CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                      </Button></FormControl>
                    </PopoverTrigger><PopoverContent className="w-auto p-0" align="start"><Calendar mode="single" selected={field.value} onSelect={field.onChange} initialFocus /></PopoverContent></Popover>
                  <FormMessage /></FormItem>
                )} />
                 <FormField control={control} name="driverPassword" render={({ field }) => (
                <FormItem><FormLabel>Driver's Password</FormLabel>
                    <FormControl>
                        <div className="relative">
                            <Input type={showDriverPassword ? "text" : "password"} {...field} placeholder="Create password for driver" />
                            <Button type="button" variant="ghost" size="icon" className="absolute top-0 right-0 h-full px-3" onClick={() => setShowDriverPassword(!showDriverPassword)}>
                                {showDriverPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                            </Button>
                        </div>
                    </FormControl>
                <FormMessage /></FormItem>
              )} />
               <FormField control={control} name="driverConfirmPassword" render={({ field }) => (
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
            </div>
        </CardContent>
    </Card>
  );
}
