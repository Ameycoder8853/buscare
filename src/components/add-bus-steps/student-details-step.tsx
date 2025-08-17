
'use client';

import { useState } from 'react';
import { useFormContext } from 'react-hook-form';
import { z } from 'zod';
import { useToast } from '@/hooks/use-toast';
import { FormLabel } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { XIcon, Eye, EyeOff } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import type { Student } from '@/types';
import { PhoneNumberInput } from '../ui/phone-number-input';


const studentSchema = z.object({
  name: z.string().min(1, "Student name can't be empty"),
  parentEmail: z.string().email("Invalid email for parent"),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  parentPhoneNumber: z.string().regex(/^\d{10}$/, 'Must be a valid 10-digit Indian mobile number.'),
});

export default function StudentDetailsStep() {
    const { control, watch, setValue } = useFormContext();
    const { toast } = useToast();
    const [studentNameInput, setStudentNameInput] = useState('');
    const [parentEmailInput, setParentEmailInput] = useState('');
    const [parentPasswordInput, setParentPasswordInput] = useState('');
    const [parentConfirmPasswordInput, setParentConfirmPasswordInput] = useState('');
    const [parentPhoneNumberInput, setParentPhoneNumberInput] = useState('');
    const [showParentPassword, setShowParentPassword] = useState(false);
    const [showParentConfirmPassword, setShowParentConfirmPassword] = useState(false);

    const students = watch('students') || [];
    const capacity = watch('capacity');

    const handleAddStudent = () => {
        if (students.length >= capacity) {
             toast({
                variant: 'destructive',
                title: 'Bus Capacity Reached',
                description: `You cannot add more than ${capacity} students to this bus.`,
            });
            return;
        }

        const studentName = studentNameInput.trim();
        const parentEmail = parentEmailInput.trim();
        const parentPassword = parentPasswordInput.trim();
        const parentConfirmPassword = parentConfirmPasswordInput.trim();
        const parentPhoneNumber = parentPhoneNumberInput.trim();

        if (!studentName || !parentEmail || !parentPassword || !parentConfirmPassword || !parentPhoneNumber) {
            toast({
                variant: 'destructive',
                title: 'Missing Information',
                description: 'Please fill out all fields to add a student.',
            });
            return;
        }

        if(parentPassword !== parentConfirmPassword) {
            toast({
                variant: 'destructive',
                title: 'Parent passwords do not match',
            });
            return;
        }

        const result = studentSchema.safeParse({ name: studentName, parentEmail: parentEmail, password: parentPassword, parentPhoneNumber: parentPhoneNumber });

        if (result.success) {
            const currentStudents = watch('students') || [];
            setValue('students', [...currentStudents, { name: studentName, parentEmail: parentEmail, password: parentPassword, parentPhoneNumber: parentPhoneNumber }]);
            setStudentNameInput('');
            setParentEmailInput('');
            setParentPasswordInput('');
            setParentConfirmPasswordInput('');
            setParentPhoneNumberInput('');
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
        const currentStudents = watch('students') || [];
        setValue('students', currentStudents.filter((_: any, index: number) => index !== indexToRemove));
    };


  return (
     <Card>
        <CardHeader>
            <CardTitle>Step 3: Add Students</CardTitle>
            <CardDescription>Assign students to this bus and create parent accounts. You can add up to {capacity} students.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
             <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start border p-4 rounded-md">
                  <div className="space-y-1">
                     <FormLabel className="text-xs">Student Name</FormLabel>
                    <Input value={studentNameInput} onChange={(e) => setStudentNameInput(e.target.value)} placeholder="Student Name"/>
                  </div>
                  <div className="space-y-1">
                    <FormLabel className="text-xs">Parent's Email</FormLabel>
                    <Input type="email" value={parentEmailInput} onChange={(e) => setParentEmailInput(e.target.value)} placeholder="Parent's Email"/>
                  </div>
                  <div className="space-y-1">
                    <FormLabel className="text-xs">Parent's Phone</FormLabel>
                    <PhoneNumberInput value={parentPhoneNumberInput} onChange={(e) => setParentPhoneNumberInput(e.target.value)} placeholder="Parent's Phone Number"/>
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
                   <div className="space-y-1 sm:col-span-2">
                    <FormLabel className="text-xs">Confirm Parent's Password</FormLabel>
                    <div className="relative">
                        <Input value={parentConfirmPasswordInput} onChange={(e) => setParentConfirmPasswordInput(e.target.value)} placeholder="Confirm parent's password" type={showParentConfirmPassword ? 'text' : 'password'}/>
                        <Button type="button" variant="ghost" size="icon" className="absolute top-0 right-0 h-full px-3" onClick={() => setShowParentConfirmPassword(!showParentConfirmPassword)}>
                            {showParentConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </Button>
                    </div>
                  </div>
                   <div className="sm:col-span-2">
                    <Button type="button" onClick={handleAddStudent} className="w-full" disabled={students.length >= capacity}>Add Student</Button>
                </div>
            </div>
             <div className="space-y-2 pt-2">
                 <FormLabel>Assigned Students ({students.length}/{capacity})</FormLabel>
                 {watch('students')?.length > 0 ? (
                     <div className="flex flex-wrap gap-2">
                        {watch('students')?.map((student: Student, index: number) => (
                            <Badge key={index} variant="secondary" className="flex items-center gap-1">
                            {student.name} ({student.parentEmail})
                            <button type="button" onClick={() => handleRemoveStudent(index)} className="rounded-full hover:bg-muted-foreground/20 p-0.5">
                                <XIcon className="h-3 w-3" />
                            </button>
                            </Badge>
                        ))}
                    </div>
                 ): (
                    <p className="text-sm text-muted-foreground text-center py-4">No students have been added to this bus yet.</p>
                 )}
            </div>
        </CardContent>
    </Card>
  );
}
