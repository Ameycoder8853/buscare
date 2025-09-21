
'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import Logo from '@/components/logo';
import { useSignInWithEmailAndPassword, useSignInWithGoogle } from 'react-firebase-hooks/auth';
import { auth, db } from '@/lib/firebase/config';
import { FormEvent, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Eye, EyeOff } from 'lucide-react';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { collection, getDocs, query, where, doc, getDoc, setDoc } from 'firebase/firestore';
import { Separator } from '@/components/ui/separator';

type Role = 'admin' | 'parent' | 'driver';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<Role>('admin');
  const [showPassword, setShowPassword] = useState(false);
  const [signInWithEmailAndPassword, user, loading, error] = useSignInWithEmailAndPassword(auth);
  const [signInWithGoogle, googleUser, googleLoading, googleError] = useSignInWithGoogle(auth);
  const router = useRouter();
  const { toast } = useToast();
  const [isLoggingIn, setIsLoggingIn] = useState(false);


  const handleLogin = async () => {
    setIsLoggingIn(true);
    try {
        const res = await signInWithEmailAndPassword(email, password);
        if (res) {
            const user = res.user;
            // TODO: In a real app, you'd check a `users` collection for the role claim.
            // For this demo, we'll route based on the selected role radio button.
            localStorage.setItem('schoolId', user.uid); // For Admin
            
            if (role === 'admin') {
                 router.push('/dashboard');
            } else if (role === 'parent') {
                router.push('/parent/dashboard');
            } else if (role === 'driver') {
                router.push('/driver/dashboard');
            }
        }
    } catch (e) {
      console.error(e);
    } finally {
        setIsLoggingIn(false);
    }
  }


  const handleSignIn = async (e: FormEvent) => {
    e.preventDefault();
    await handleLogin();
  };

  useEffect(() => {
    const authError = error || googleError;
    if (authError) {
       switch (authError.code) {
        case 'auth/invalid-credential':
        case 'auth/wrong-password':
          toast({
              variant: 'destructive',
              title: 'Invalid Credentials',
              description: 'The email or password you entered is incorrect.',
          });
          break;
        case 'auth/user-not-found':
          toast({
            variant: 'destructive',
            title: 'Account Not Found',
            description: (
              <span>
                No account found for this email. Please{' '}
                <Link href="/signup" className="underline font-bold">
                  sign up
                </Link>
                .
              </span>
            ),
          });
          break;
        case 'auth/network-request-failed':
          toast({
              variant: 'destructive',
              title: 'Network Error',
              description: 'Could not connect to Firebase. Please ensure your Firebase API keys in the .env file are correct and restart your server.',
          });
          break;
        default:
          toast({
            variant: 'destructive',
            title: 'An unexpected error occurred',
            description: `Error: ${authError.code} - ${authError.message}`,
          });
          break;
       }
    }
  }, [error, googleError, toast]);

  const isLoading = loading || isLoggingIn || googleLoading;

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background p-4">
      <div className="w-full max-w-md">
        <Card>
          <CardHeader className="text-center">
            <div className="mb-4 flex justify-center">
              <Logo />
            </div>
            <CardTitle className="font-headline text-2xl">Welcome Back to BusCare</CardTitle>
            <CardDescription>Enter your credentials to access your dashboard.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
                <div className="space-y-2">
                <Label>Sign in as</Label>
                 <RadioGroup defaultValue="admin" onValueChange={(value) => setRole(value as Role)} className="grid grid-cols-3 gap-4">
                    <div>
                    <RadioGroupItem value="admin" id="admin" className="peer sr-only" />
                    <Label htmlFor="admin" className="flex h-full flex-col items-center justify-center rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary">
                        Admin
                    </Label>
                    </div>
                     <div>
                    <RadioGroupItem value="driver" id="driver" className="peer sr-only" />
                    <Label htmlFor="driver" className="flex h-full flex-col items-center justify-center rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary">
                        Driver
                    </Label>
                    </div>
                    <div>
                    <RadioGroupItem value="parent" id="parent" className="peer sr-only" />
                    <Label htmlFor="parent" className="flex h-full flex-col items-center justify-center rounded-md border-2 border-muted bg-popover p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary">
                        Parent
                    </Label>
                    </div>
                </RadioGroup>
            </div>
             <form onSubmit={handleSignIn}>
                <div className="space-y-4 mt-4">
                    <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input id="email" type="email" placeholder="you@example.com" required value={email} onChange={(e) => setEmail(e.target.value)} />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="password">Password</Label>
                        <div className="relative">
                        <Input id="password" type={showPassword ? 'text' : 'password'} required value={password} onChange={(e) => setPassword(e.target.value)} />
                            <Button type="button" variant="ghost" size="icon" className="absolute top-0 right-0 h-full px-3" onClick={() => setShowPassword(!showPassword)}>
                            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                            </Button>
                        </div>
                    </div>
                </div>
                <div className="mt-6 flex flex-col gap-4">
                    <Button type="submit" className="w-full" disabled={isLoading}>
                    {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Sign In
                    </Button>
                </div>
            </form>
            </div>
            <div className="mt-4 text-center text-sm">
              Don't have a school account?{' '}
              <Link href="/signup" className="underline">
                Register here
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
