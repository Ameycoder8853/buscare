
'use client';

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { auth } from "@/lib/firebase/config";
import { Loader2, MailCheck, Send } from "lucide-react";
import { useAuthState } from "react-firebase-hooks/auth";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { sendVerificationEmail } from "@/lib/actions";


export default function VerifyEmailPage() {
    const [user, loading] = useAuthState(auth);
    const { toast } = useToast();
    const router = useRouter();
    const [isSendingVerification, setIsSendingVerification] = useState(false);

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
                description: 'An unexpected error occurred. Please try again.',
            });
        } finally {
            setIsSendingVerification(false);
        }
    };

    if (loading) {
        return (
            <div className="flex min-h-screen w-full flex-col items-center justify-center bg-muted/40">
                <Loader2 className="h-16 w-16 animate-spin" />
            </div>
        );
    }
    
    if (!user) {
        // This shouldn't happen if they just signed up, but as a fallback
        router.push('/signup');
        return null;
    }

    if (user.emailVerified) {
        router.push('/dashboard');
        return null;
    }

    return (
        <div className="flex min-h-screen w-full flex-col items-center justify-center bg-muted/40 p-4">
             <Card className="w-full max-w-md">
                <CardHeader className="text-center">
                <div className="mx-auto bg-primary/10 p-3 rounded-full w-fit">
                    <MailCheck className="h-10 w-10 text-primary" />
                </div>
                <CardTitle className="mt-4">Check Your Inbox</CardTitle>
                <CardDescription>
                    A verification link has been sent to <strong>{user.email}</strong>. Please click the link to verify your account.
                </CardDescription>
                </CardHeader>
                 <CardContent className="text-center text-sm text-muted-foreground">
                    <p>You can close this tab after you've verified.</p>
                </CardContent>
                <CardFooter className="flex-col gap-2">
                    <p className="text-xs text-muted-foreground">Didn't receive an email?</p>
                    <Button onClick={handleResendVerification} disabled={isSendingVerification} variant="secondary" className="w-full">
                        {isSendingVerification ? <Loader2 className="animate-spin" /> : <Send />}
                        <span>Resend Link</span>
                    </Button>
                     <Button variant="outline" onClick={() => auth.signOut()} className="w-full mt-2">
                        Sign Out
                    </Button>
                </CardFooter>
          </Card>
        </div>
    )
}
