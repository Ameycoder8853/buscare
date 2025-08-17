
'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import Logo from '@/components/logo';
import { useCreateUserWithEmailAndPassword, useSignInWithGoogle } from 'react-firebase-hooks/auth';
import { auth, db } from '@/lib/firebase/config';
import { FormEvent, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import { Loader2, Eye, EyeOff } from 'lucide-react';
import { Separator } from '@/components/ui/separator';
import { sendVerificationEmail } from '@/lib/actions';
import { add } from 'date-fns';
import { PhoneNumberInput } from '@/components/ui/phone-number-input';
import { z } from 'zod';

const signupSchema = z.object({
    schoolName: z.string().min(1, 'School name is required.'),
    email: z.string().email('Invalid email address.'),
    password: z.string().min(6, 'Password must be at least 6 characters.'),
    confirmPassword: z.string().min(6, 'Password must be at least 6 characters.'),
    address: z.string().min(1, 'Address is required.'),
    city: z.string().min(1, 'City is required.'),
    pincode: z.string().min(6, 'Pincode must be 6 digits.').max(6, 'Pincode must be 6 digits.'),
    district: z.string().min(1, 'District is required.'),
    principalName: z.string().min(1, "Principal's name is required."),
    principalPhoneNumber: z.string().regex(/^\d{10}$/, 'Must be a valid 10-digit Indian mobile number.'),
    phone: z.string().regex(/^\d{10}$/, 'Must be a valid 10-digit Indian mobile number.'),
}).refine(data => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});


export default function RegisterPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [schoolName, setSchoolName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [district, setDistrict] = useState('');
  const [pincode, setPincode] = useState('');
  const [principalName, setPrincipalName] = useState('');
  const [principalPhoneNumber, setPrincipalPhoneNumber] = useState('');
  
  const [createUserWithEmailAndPassword, user, loading, error] = useCreateUserWithEmailAndPassword(auth);
  const [signInWithGoogle, googleUser, googleLoading, googleError] = useSignInWithGoogle(auth);
  
  const router = useRouter();
  const { toast } = useToast();
  
  const isLoading = loading || googleLoading;

  const handleGoogleSignUp = async () => {
    try {
        const res = await signInWithGoogle();
        if (res) {
            const user = res.user;
            const schoolDocRef = doc(db, 'schools', user.uid);
            const schoolDoc = await getDoc(schoolDocRef);

            if (!schoolDoc.exists()) {
                 await setDoc(schoolDocRef, {
                    name: user.displayName || 'New School',
                    email: user.email,
                    photoURL: user.photoURL || '',
                    phone: '',
                    address: '',
                    city: '',
                    district: '',
                    pincode: '',
                    principalName: '',
                    principalPhoneNumber: '',
                });
            }
             // For Google sign-in, Firebase handles verification if required by project settings.
             // We can just route them.
            router.push('/dashboard');
        }
    } catch(e) {
        console.error(e);
        toast({ variant: 'destructive', title: 'Error', description: 'Could not sign up with Google.'});
    }
  }


  const handleSignUp = async (e: FormEvent) => {
    e.preventDefault();

    const formData = {
        schoolName, email, password, confirmPassword, address, city, pincode, district, principalName, principalPhoneNumber, phone
    };

    const result = signupSchema.safeParse(formData);

    if (!result.success) {
        const firstError = result.error.errors[0];
        toast({
            variant: 'destructive',
            title: `Invalid Input: ${firstError.path[0]}`,
            description: firstError.message,
        });
        return;
    }

    try {
      const res = await createUserWithEmailAndPassword(email, password);
      if (res) {
        await setDoc(doc(db, 'schools', res.user.uid), {
          name: schoolName,
          email,
          phone: `+91${phone}`,
          address,
          city,
          district,
          pincode,
          principalName,
          principalPhoneNumber: `+91${principalPhoneNumber}`,
          photoURL: '', // Initially no photo for email signup
        });
        
        const verificationResult = await sendVerificationEmail(email);
        if (verificationResult.success) {
             router.push('/auth/verify-email');
        } else {
             toast({
                variant: 'destructive',
                title: 'Could not send verification email',
                description: verificationResult.error || 'Please try again later.',
            });
        }
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    const authError = error || googleError;
    if (authError) {
      toast({
        variant: 'destructive',
        title: 'Error creating account',
        description: authError.message,
      });
    }
  }, [error, googleError, toast]);


  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background p-4">
      <div className="w-full max-w-md">
        <Card>
          <CardHeader className="text-center">
             <div className="mb-4 flex justify-center">
              <Logo />
            </div>
            <CardTitle className="font-headline text-2xl">Create a School Account</CardTitle>
            <CardDescription>Join BusCare to streamline your bus fleet management.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSignUp}>
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2 md:col-span-2">
                        <Label htmlFor="school-name">School Name</Label>
                        <Input id="school-name" placeholder="Delhi Public School" required value={schoolName} onChange={e => setSchoolName(e.target.value)} />
                    </div>
                    <div className="space-y-2 md:col-span-2">
                        <Label htmlFor="email">Email</Label>
                        <Input id="email" type="email" placeholder="principal@example.com" required value={email} onChange={e => setEmail(e.target.value)} />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="password">Password</Label>
                        <div className="relative">
                            <Input id="password" type={showPassword ? "text" : "password"} required value={password} onChange={e => setPassword(e.target.value)} />
                             <Button type="button" variant="ghost" size="icon" className="absolute top-0 right-0 h-full px-3" onClick={() => setShowPassword(!showPassword)}>
                                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                             </Button>
                        </div>
                    </div>
                     <div className="space-y-2">
                        <Label htmlFor="confirm-password">Confirm Password</Label>
                        <div className="relative">
                            <Input id="confirm-password" type={showConfirmPassword ? "text" : "password"} required value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} />
                             <Button type="button" variant="ghost" size="icon" className="absolute top-0 right-0 h-full px-3" onClick={() => setShowConfirmPassword(!showConfirmPassword)}>
                                {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                             </Button>
                        </div>
                    </div>
                     <div className="space-y-2 md:col-span-2">
                        <Label htmlFor="address">Address</Label>
                        <Input id="address" placeholder="123, MG Road" required value={address} onChange={e => setAddress(e.target.value)} />
                    </div>
                     <div className="space-y-2">
                        <Label htmlFor="city">City</Label>
                        <Input id="city" placeholder="Bengaluru" required value={city} onChange={e => setCity(e.target.value)} />
                    </div>
                     <div className="space-y-2">
                        <Label htmlFor="pincode">Pincode</Label>
                        <Input id="pincode" placeholder="560001" required value={pincode} onChange={e => setPincode(e.target.value)} />
                    </div>
                    <div className="space-y-2 md:col-span-2">
                        <Label htmlFor="district">District</Label>
                        <Input id="district" placeholder="Bengaluru Urban" required value={district} onChange={e => setDistrict(e.target.value)} />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="principal-name">Principal's Name</Label>
                        <Input id="principal-name" placeholder="Anjali Sharma" required value={principalName} onChange={e => setPrincipalName(e.target.value)} />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="principal-phone">Principal's Phone</Label>
                        <PhoneNumberInput id="principal-phone" required value={principalPhoneNumber} onChange={e => setPrincipalPhoneNumber(e.target.value)} />
                    </div>
                     <div className="space-y-2 md:col-span-2">
                        <Label htmlFor="phone">School Phone Number</Label>
                        <PhoneNumberInput id="phone" required value={phone} onChange={e => setPhone(e.target.value)} />
                    </div>
                </div>
              </div>
              <Button type="submit" className="mt-6 w-full" disabled={isLoading}>
                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Sign Up with Email
              </Button>
            </form>

            <div className="my-4 flex items-center">
                <Separator className="flex-1" />
                <span className="mx-4 text-xs text-muted-foreground">OR</span>
                <Separator className="flex-1" />
            </div>

            <Button variant="outline" className="w-full" onClick={handleGoogleSignUp} disabled={isLoading}>
                 {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Sign Up with Google
            </Button>
            
            <div className="mt-4 text-center text-sm">
              Already have an account?{' '}
              <Link href="/signin" className="underline">
                Sign in
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
