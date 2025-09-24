

'use client';

import { useState, useEffect, useRef } from 'react';
import { useAuthState } from 'react-firebase-hooks/auth';
import { auth, db, storage } from '@/lib/firebase/config';
import { collection, addDoc, query, where, onSnapshot, doc, deleteDoc, getDoc, updateDoc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2, Trash, ArrowLeft, Pencil, Camera, Eye, EyeOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useToast } from '@/hooks/use-toast';
import type { Manager, SchoolProfile } from '@/types';
import { useRouter, useSearchParams } from 'next/navigation';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { PhoneNumberInput } from '@/components/ui/phone-number-input';
import { motion } from 'framer-motion';

const managerFormSchema = z.object({
  name: z.string().min(1, 'Manager name is required.'),
  email: z.string().email('Invalid email address.'),
  password: z.string().min(6, 'Password must be at least 6 characters.'),
  confirmPassword: z.string().min(6, 'Password must be at least 6 characters.'),
}).refine(data => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

const profileFormSchema = z.object({
    name: z.string().min(1, 'School name is required.'),
    email: z.string().email('Invalid email address.'),
    phone: z.string().regex(/^\d{10}$/, 'Must be a valid 10-digit Indian mobile number.'),
    address: z.string().min(1, 'Address is required.'),
    city: z.string().min(1, 'City is required.'),
    district: z.string().min(1, 'District is required.'),
    pincode: z.string().min(1, 'Pincode is required.'),
    principalName: z.string().min(1, "Principal's name is required."),
    principalPhoneNumber: z.string().regex(/^\d{10}$/, 'Must be a valid 10-digit Indian mobile number.'),
    photoURL: z.string().optional(),
});

type ManagerFormValues = z.infer<typeof managerFormSchema>;
type ProfileFormValues = z.infer<typeof profileFormSchema>;

export default function SettingsPage() {
  const [user, loadingAuth] = useAuthState(auth);
  const [managers, setManagers] = useState<Manager[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isManager, setIsManager] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [schoolProfile, setSchoolProfile] = useState<SchoolProfile | null>(null);
  const { toast } = useToast();
  const router = useRouter();
  const searchParams = useSearchParams();
  const view = searchParams.get('view') || 'profile';
  const fileInputRef = useRef<HTMLInputElement>(null);


  const managerForm = useForm<ManagerFormValues>({
    resolver: zodResolver(managerFormSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      confirmPassword: '',
    },
  });

  const profileForm = useForm<ProfileFormValues>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: {
        name: '',
        email: '',
        phone: '',
        address: '',
        city: '',
        district: '',
        pincode: '',
        principalName: '',
        principalPhoneNumber: '',
        photoURL: '',
    }
  });

  useEffect(() => {
    const managerEmail = localStorage.getItem('managerEmail');
    if (managerEmail) {
      setIsManager(true);
    }
  }, []);

  useEffect(() => {
    const schoolId = localStorage.getItem('schoolId') || user?.uid;
    if (schoolId) {
      setLoadingData(true);
      const schoolDocRef = doc(db, 'schools', schoolId);
      const unsubscribeSchool = onSnapshot(schoolDocRef, (doc) => {
        if (doc.exists()) {
          const data = doc.data() as SchoolProfile;
          setSchoolProfile(data);
          profileForm.reset({
              ...data,
              phone: data.phone ? data.phone.replace('+91', '') : '',
              principalPhoneNumber: data.principalPhoneNumber ? data.principalPhoneNumber.replace('+91', '') : '',
          });
        }
        if (view === 'profile') setLoadingData(false);
      });

      if (user && !isManager && view === 'team') {
        const q = query(collection(db, 'managers'), where('schoolId', '==', user.uid));
        const unsubscribeManagers = onSnapshot(q, (querySnapshot) => {
          const managersData: Manager[] = [];
          querySnapshot.forEach((doc) => {
            managersData.push({ id: doc.id, ...doc.data() } as Manager);
          });
          setManagers(managersData);
          setLoadingData(false);
        });
        return () => {
          unsubscribeSchool();
          unsubscribeManagers();
        }
      } else {
         setLoadingData(false);
      }
      return () => unsubscribeSchool();
    } else if (!loadingAuth) {
        setLoadingData(false);
    }
  }, [user, view, isManager, profileForm, loadingAuth]);


  const onManagerSubmit = async (values: ManagerFormValues) => {
    if (!user) return;
    setIsSaving(true);
    try {
      const { confirmPassword, ...managerData } = values;
      await addDoc(collection(db, 'managers'), {
        ...managerData,
        schoolId: user.uid,
      });
      toast({
        title: 'Manager Added',
        description: `${values.name} can now manage the school's buses.`,
      });
      managerForm.reset();
    } catch (error) {
      console.error('Error adding manager:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to add manager. Please try again.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleProfilePictureUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const schoolId = user?.uid || localStorage.getItem('schoolId');
    const file = e.target.files?.[0];
    if (!file || !schoolId) return;

    setIsSaving(true);
    try {
        const storageRef = ref(storage, `profile_pictures/${schoolId}/${file.name}`);
        await uploadBytes(storageRef, file);
        const photoURL = await getDownloadURL(storageRef);
        
        const schoolDocRef = doc(db, 'schools', schoolId);
        await updateDoc(schoolDocRef, { photoURL });
        
        profileForm.setValue('photoURL', photoURL);
        
        toast({
            title: 'Profile Picture Updated',
            description: 'Your new profile picture has been saved.',
        });
    } catch (error) {
         console.error('Error uploading profile picture:', error);
        toast({
            variant: 'destructive',
            title: 'Upload Error',
            description: 'Failed to upload new profile picture.',
        });
    } finally {
        setIsSaving(false);
    }
  }

  const onProfileSubmit = async (values: ProfileFormValues) => {
    const schoolId = user?.uid || localStorage.getItem('schoolId');
    if (!schoolId) return;
    setIsSaving(true);
    try {
      const schoolDocRef = doc(db, 'schools', schoolId);
      await updateDoc(schoolDocRef, {
        ...values,
        phone: `+91${values.phone}`,
        principalPhoneNumber: `+91${values.principalPhoneNumber}`,
      });
       toast({
        title: 'Profile Updated',
        description: `Your school's profile has been updated successfully.`,
      });
      setIsEditing(false);
    } catch (error) {
         console.error('Error updating profile:', error);
        toast({
            variant: 'destructive',
            title: 'Error',
            description: 'Failed to update profile. Please try again.',
        });
    } finally {
        setIsSaving(false);
    }
  }

  const handleCancelEdit = () => {
    if(schoolProfile) {
      profileForm.reset({
        ...schoolProfile,
        phone: schoolProfile.phone ? schoolProfile.phone.replace('+91', '') : '',
        principalPhoneNumber: schoolProfile.principalPhoneNumber ? schoolProfile.principalPhoneNumber.replace('+91', '') : '',
      });
    }
    setIsEditing(false);
  }

  const deleteManager = async (managerId: string) => {
    await deleteDoc(doc(db, "managers", managerId));
     toast({
        title: 'Manager Removed',
        description: `The manager has been removed successfully.`,
      });
  };
  
  const getTitle = () => {
    if (view === 'team') return 'Team Management';
    return 'School Profile';
  }

  const getDescription = () => {
    if (view === 'team') return "Add or remove managers for your school.";
    return "Update your school's public information."
  }
  
  const isLoading = loadingAuth || loadingData;
  const photoURL = profileForm.watch('photoURL');

  return (
    <div className="flex min-h-screen w-full flex-col bg-muted/40">
       <header className="sticky top-0 z-30 flex h-auto min-h-16 items-center gap-4 border-b bg-background px-4 md:px-6 justify-between flex-wrap py-2">
           <div className="flex items-center gap-4">
                <Button variant="outline" size="icon" className="h-8 w-8 flex-shrink-0" onClick={() => router.push('/dashboard')}>
                    <ArrowLeft className="h-4 w-4" />
                    <span className="sr-only">Back</span>
                </Button>
                <div>
                    <h1 className="font-headline text-lg sm:text-2xl font-bold md:text-3xl">{getTitle()}</h1>
                    <p className="text-xs sm:text-sm text-muted-foreground">{getDescription()}</p>
                </div>
            </div>
      </header>
       <motion.main 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="flex-1 p-4 sm:px-6 sm:py-0 md:gap-8 md:p-6"
        >
        <div className="max-w-4xl mx-auto">
            {isLoading ? (
                 <div className="flex justify-center items-center py-16">
                    <Loader2 className="h-12 w-12 animate-spin text-primary" />
                </div>
            ) : view === 'profile' && schoolProfile ? (
                <Card>
                    <CardHeader>
                        <div className="flex justify-between items-start flex-wrap gap-4">
                            <div className='flex items-center gap-4'>
                                <div className='relative flex-shrink-0'>
                                    <Avatar className="h-16 w-16 sm:h-20 sm:w-20">
                                        {photoURL && <AvatarImage src={photoURL} alt="School Logo" />}
                                        <AvatarFallback>{schoolProfile?.name?.charAt(0).toUpperCase()}</AvatarFallback>
                                    </Avatar>
                                     <input type="file" ref={fileInputRef} onChange={handleProfilePictureUpload} accept="image/*" className="hidden" />
                                    <Button size="icon" className="absolute bottom-0 right-0 h-6 w-6 sm:h-7 sm:w-7 rounded-full" onClick={() => fileInputRef.current?.click()} disabled={isSaving}>
                                        <Camera className="h-4 w-4" />
                                    </Button>
                                </div>
                                <div>
                                    <CardTitle className="text-xl sm:text-2xl">School Profile</CardTitle>
                                    <CardDescription className="text-sm sm:text-base">View and update your school's public information.</CardDescription>
                                </div>
                            </div>
                            {!isEditing && (
                                <Button variant="outline" onClick={() => setIsEditing(true)}>
                                    <Pencil className="mr-2 h-4 w-4" />
                                    Edit Profile
                                </Button>
                            )}
                        </div>
                    </CardHeader>
                    <CardContent>
                        <Form {...profileForm}>
                            <form onSubmit={profileForm.handleSubmit(onProfileSubmit)} className="space-y-4">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <FormField control={profileForm.control} name="name" render={({ field }) => (
                                        <FormItem><FormLabel>School Name</FormLabel><FormControl><Input {...field} readOnly={!isEditing} /></FormControl><FormMessage /></FormItem>
                                    )} />
                                    <FormField control={profileForm.control} name="email" render={({ field }) => (
                                        <FormItem><FormLabel>Email Address</FormLabel><FormControl><Input type="email" {...field} readOnly /></FormControl><FormMessage /></FormItem>
                                    )} />
                                    <FormField control={profileForm.control} name="phone" render={({ field }) => (
                                        <FormItem><FormLabel>School Phone Number</FormLabel><FormControl><PhoneNumberInput {...field} readOnly={!isEditing} /></FormControl><FormMessage /></FormItem>
                                    )} />
                                    <FormField control={profileForm.control} name="address" render={({ field }) => (
                                        <FormItem><FormLabel>Address</FormLabel><FormControl><Input {...field} readOnly={!isEditing} /></FormControl><FormMessage /></FormItem>
                                    )} />
                                    <FormField control={profileForm.control} name="city" render={({ field }) => (
                                        <FormItem><FormLabel>City</FormLabel><FormControl><Input {...field} readOnly={!isEditing} /></FormControl><FormMessage /></FormItem>
                                    )} />
                                    <FormField control={profileForm.control} name="district" render={({ field }) => (
                                        <FormItem><FormLabel>District</FormLabel><FormControl><Input {...field} readOnly={!isEditing} /></FormControl><FormMessage /></FormItem>
                                    )} />
                                    <FormField control={profileForm.control} name="pincode" render={({ field }) => (
                                        <FormItem><FormLabel>Pincode</FormLabel><FormControl><Input {...field} readOnly={!isEditing} /></FormControl><FormMessage /></FormItem>
                                    )} />
                                    <FormField control={profileForm.control} name="principalName" render={({ field }) => (
                                        <FormItem><FormLabel>Principal's Name</FormLabel><FormControl><Input {...field} readOnly={!isEditing} /></FormControl><FormMessage /></FormItem>
                                    )} />
                                     <FormField control={profileForm.control} name="principalPhoneNumber" render={({ field }) => (
                                        <FormItem><FormLabel>Principal's Phone Number</FormLabel><FormControl><PhoneNumberInput {...field} readOnly={!isEditing} /></FormControl><FormMessage /></FormItem>
                                    )} />
                                </div>
                                {isEditing && (
                                    <div className="flex justify-end gap-2">
                                        <Button type="button" variant="ghost" onClick={handleCancelEdit} disabled={isSaving}>Cancel</Button>
                                        <Button type="submit" disabled={isSaving}>
                                            {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                            Save Changes
                                        </Button>
                                    </div>
                                )}
                            </form>
                        </Form>
                    </CardContent>
                </Card>
            ) : view === 'team' && !isManager ? (
                 <Card>
                    <CardHeader>
                    <CardTitle>Team Management</CardTitle>
                    <CardDescription>Add or remove managers for your school.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                        <div>
                            <h3 className="font-medium mb-4">Add New Manager</h3>
                            <Form {...managerForm}>
                                <form onSubmit={managerForm.handleSubmit(onManagerSubmit)} className="space-y-4">
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
                                        <FormField control={managerForm.control} name="name" render={({ field }) => (
                                            <FormItem><FormLabel>Name</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                                        )} />
                                        <FormField control={managerForm.control} name="email" render={({ field }) => (
                                            <FormItem><FormLabel>Email</FormLabel><FormControl><Input type="email" {...field} /></FormControl><FormMessage /></FormItem>
                                        )} />
                                        <FormField control={managerForm.control} name="password" render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Password</FormLabel>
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
                                        <FormField control={managerForm.control} name="confirmPassword" render={({ field }) => (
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
                                    <Button type="submit" disabled={isSaving}>
                                    {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                        Add Manager
                                    </Button>
                                </form>
                            </Form>
                        </div>
                        <div className="space-y-4">
                            <h3 className="font-medium">Current Managers</h3>
                            {managers.length > 0 ? (
                                <ul className="space-y-2">
                                    {managers.map(manager => (
                                        <li key={manager.id} className="flex items-center justify-between rounded-md border p-3 flex-wrap">
                                        <div>
                                                <p className="font-semibold">{manager.name}</p>
                                                <p className="text-sm text-muted-foreground">{manager.email}</p>
                                        </div>
                                            <Button variant="ghost" size="icon" onClick={() => deleteManager(manager.id)}>
                                                <Trash className="h-4 w-4 text-destructive" />
                                                <span className="sr-only">Remove manager</span>
                                            </Button>
                                        </li>
                                    ))}
                                </ul>
                            ) : (
                                <p className="text-muted-foreground text-sm">No managers have been added yet.</p>
                            )}
                        </div>
                    </CardContent>
                </Card>
            ) : null}
        </div>
       </motion.main>
    </div>
  );
}
