
'use client';

import { useAuthState } from 'react-firebase-hooks/auth';
import { auth } from '@/lib/firebase/config';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Loader2, MailWarning, Send } from 'lucide-react';
import { ChatBot } from '@/components/chat-bot';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { sendVerificationEmail } from '@/lib/actions';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [user, loading, error] = useAuthState(auth);
  const router = useRouter();
  const { toast } = useToast();
  const [isSendingVerification, setIsSendingVerification] = useState(false);

  useEffect(() => {
    const managerEmail = localStorage.getItem('managerEmail');
    if (!loading && !user && !managerEmail) {
      router.push('/signin');
    }
  }, [user, loading, router]);
  
  const handleResendVerification = async () => {
    if (!user || !user.email) return;
    setIsSendingVerification(true);
    try {
      const result = await sendVerificationEmail(user.email);
      if (result.success) {
        toast({
            title: 'Verification Email Sent',
            description: 'A new verification link has been sent to your email address.',
        });
      } else {
        toast({
            variant: 'destructive',
            title: 'Error',
            description: result.error || 'Failed to send verification email. Please try again.',
        });
      }
    } catch (error) {
      console.error(error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'An unexpected error occurred while sending the verification email.',
      });
    } finally {
      setIsSendingVerification(false);
    }
  };


  if (loading) {
    return (
        <div className="flex min-h-screen w-full flex-col items-center justify-center bg-muted/40">
            <Loader2 className="h-16 w-16 animate-spin" />
            <p className="text-muted-foreground mt-4">Loading...</p>
        </div>
    );
  }

  // User is logged in, but their email is not verified
  if (user && !user.emailVerified) {
    return (
       <div className="flex min-h-screen w-full flex-col items-center justify-center bg-muted/40 p-4">
          <Card className="w-full max-w-md">
            <CardHeader className="text-center">
              <div className="mx-auto bg-primary/10 p-3 rounded-full w-fit">
                <MailWarning className="h-10 w-10 text-primary" />
              </div>
              <CardTitle className="mt-4">Verify Your Email</CardTitle>
              <CardDescription>
                We've sent a verification link to <strong>{user.email}</strong>. Please check your inbox and click the link to continue.
              </CardDescription>
            </CardHeader>
            <CardContent className="text-center text-sm text-muted-foreground">
              <p>Once you've verified, you may need to refresh this page.</p>
            </CardContent>
            <CardFooter className="flex-col gap-4">
                <Button onClick={handleResendVerification} disabled={isSendingVerification} className="w-full">
                  {isSendingVerification ? <Loader2 className="animate-spin" /> : <Send />}
                  <span>Resend Verification Link</span>
                </Button>
                 <Button variant="outline" onClick={() => auth.signOut()} className="w-full">
                  Sign Out
                </Button>
            </CardFooter>
          </Card>
        </div>
    )
  }

  // User is logged in via email/pass and verified, or is a manager
  if (user || localStorage.getItem('managerEmail')) {
    return (
      <>
          {children}
          <ChatBot />
      </>
    );
  }
  
  // Fallback for edge cases, might show briefly during redirects
  return (
    <div className="flex min-h-screen w-full flex-col items-center justify-center bg-muted/40">
        <Loader2 className="h-16 w-16 animate-spin" />
        <p className="text-muted-foreground mt-4">Redirecting...</p>
    </div>
);
}
