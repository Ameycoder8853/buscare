
'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, CheckCircle, Info, Loader2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import type { SchoolProfile } from '@/types';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase/config';
import { useAuthState } from 'react-firebase-hooks/auth';
import { auth } from '@/lib/firebase/config';
import { updateSubscription, cancelSubscription } from '@/lib/actions';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Alert, AlertTitle, AlertDescription as AlertDescriptionComponent } from '@/components/ui/alert';

const plans = [
  {
    name: 'Free',
    price: '₹0',
    period: 'Forever',
    description: 'For schools just getting started.',
    features: [
      'Manage up to 2 buses',
      'Basic Maintenance Tracking',
      'Driver & Parent Access',
    ],
    planType: 'free',
    planId: null,
  },
  {
    name: 'Pro Monthly',
    price: '₹2000',
    period: '/ month',
    description: 'For growing schools that need more power.',
    features: [
      'Unlimited buses',
      'AI Maintenance Schedule Generation',
      'AI-Powered Chatbot Assistant',
      'Team Management',
      'Priority Support',
    ],
    isPopular: true,
    planId: process.env.NEXT_PUBLIC_RAZORPAY_PLAN_ID_MONTHLY,
    planType: 'pro_monthly',
  },
  {
    name: 'Pro Yearly',
    price: '₹20,000',
    period: '/ year',
    description: 'For established schools saving on a yearly plan.',
    features: [
        'Unlimited buses',
        'AI Maintenance Schedule Generation',
        'AI-Powered Chatbot Assistant',
        'Team Management',
        'Priority Support',
    ],
    planId: process.env.NEXT_PUBLIC_RAZORPAY_PLAN_ID_YEARLY,
    planType: 'pro_yearly',
  },
];

declare global {
    interface Window {
        Razorpay: any;
    }
}

export default function BillingPage() {
    const router = useRouter();
    const { toast } = useToast();
    const [user] = useAuthState(auth);
    const [schoolProfile, setSchoolProfile] = useState<SchoolProfile | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [isEnvConfigured, setIsEnvConfigured] = useState(true);

    useEffect(() => {
        const script = document.createElement('script');
        script.src = 'https://checkout.razorpay.com/v1/checkout.js';
        script.async = true;
        document.body.appendChild(script);

        return () => {
            document.body.removeChild(script);
        }
    }, []);

    useEffect(() => {
        if (!process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || !process.env.NEXT_PUBLIC_RAZORPAY_PLAN_ID_MONTHLY || !process.env.NEXT_PUBLIC_RAZORPAY_PLAN_ID_YEARLY || !process.env.RAZORPAY_KEY_SECRET) {
            setIsEnvConfigured(false);
        }
    }, []);

    useEffect(() => {
        if(user) {
            const schoolId = localStorage.getItem('schoolId') || user.uid;
            const schoolDocRef = doc(db, 'schools', schoolId);
            const unsubscribe = onSnapshot(schoolDocRef, (doc) => {
                if (doc.exists()) {
                    setSchoolProfile({ id: doc.id, ...doc.data() } as SchoolProfile);
                }
            });
            return () => unsubscribe();
        }
    }, [user]);

    const handlePayment = async (plan: typeof plans[number]) => {
        setIsLoading(true);
        const schoolId = localStorage.getItem('schoolId') || user?.uid;
        if (!schoolId) {
             toast({ title: "Error", description: "You must be logged in to subscribe.", variant: "destructive" });
             setIsLoading(false);
             return;
        }

        const razorpayKeyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
        if (!razorpayKeyId) {
            toast({ title: "Configuration Error", description: "Razorpay Key ID is not set. Please set NEXT_PUBLIC_RAZORPAY_KEY_ID in your .env file.", variant: "destructive" });
            setIsLoading(false);
            return;
        }

        if (!plan.planId) {
            const envVarName = plan.planType === 'pro_monthly' ? 'NEXT_PUBLIC_RAZORPAY_PLAN_ID_MONTHLY' : 'NEXT_PUBLIC_RAZORPAY_PLAN_ID_YEARLY';
            toast({ title: "Configuration Error", description: `The Plan ID for ${plan.name} is not set. Please set ${envVarName} in your .env file.`, variant: "destructive" });
            setIsLoading(false);
            return;
        }
        
        const successHandler = async (response: any) => {
            setIsLoading(true); // Keep loading state during server action
            try {
                await updateSubscription({
                    schoolId: schoolId,
                    plan: plan.planType,
                    razorpayPaymentId: response.razorpay_payment_id,
                    razorpaySubscriptionId: response.razorpay_subscription_id,
                    razorpaySignature: response.razorpay_signature,
                });
                 toast({
                    title: "Payment Successful!",
                    description: `Welcome to the ${plan.name} plan. Your dashboard has been updated.`,
                });
                router.push('/dashboard');
            } catch (error) {
                console.error("Error updating subscription:", error);
                const errorMessage = error instanceof Error ? error.message : "An unknown error occurred.";
                toast({ title: "Update Failed", description: `Your payment was successful but we failed to update your plan. Please contact support. Error: ${errorMessage}`, variant: "destructive" });
            } finally {
                // This will be reached after the success handler completes
                setIsLoading(false);
            }
        };
        
        const options = {
            key: razorpayKeyId,
            subscription_id: plan.planId,
            name: "BusCare",
            description: `BusCare ${plan.name} Subscription`,
            handler: successHandler,
            modal: {
                ondismiss: function() {
                    console.log('Checkout form closed');
                    setIsLoading(false); // Stop loading if user closes the modal
                }
            },
            prefill: {
                name: schoolProfile?.name || '',
                email: schoolProfile?.email || '',
                contact: schoolProfile?.phone || '',
            },
            notes: {
                address: "BusCare Corporate Office",
                schoolId: schoolId,
                plan: plan.name,
            },
            theme: {
                color: "#33A6B8"
            }
        };
        
        if (!window.Razorpay) {
            toast({ title: "Error", description: "Razorpay SDK not loaded. Please check your internet connection and refresh.", variant: "destructive" });
            setIsLoading(false);
            return;
        }
        
        try {
            const rzp = new window.Razorpay(options);
            rzp.open();

            rzp.on('payment.failed', function (response: any) {
                console.error('Payment Failed:', response);
                toast({
                    title: "Payment Failed",
                    description: `Error: ${response.error.description}`,
                    variant: "destructive"
                });
                setIsLoading(false);
            });
        } catch (error) {
            console.error("Error creating Razorpay instance:", error);
            toast({
                title: "Error",
                description: "Could not initiate payment. Please check the console for errors.",
                variant: "destructive"
            });
            setIsLoading(false);
        }
    }
    
    const handleCancelSubscription = async () => {
        const schoolId = localStorage.getItem('schoolId') || user?.uid;
        if (!schoolId || !schoolProfile?.subscriptionId) {
            toast({ title: "Error", description: "No active subscription found to cancel.", variant: "destructive" });
            return;
        }
        setIsLoading(true);
        try {
            await cancelSubscription({ schoolId, subscriptionId: schoolProfile.subscriptionId });
            toast({ title: "Subscription Cancelled", description: "Your Pro plan has been cancelled. You will retain Pro features until the end of your billing period." });
        } catch (error) {
            console.error("Error cancelling subscription:", error);
            const errorMessage = error instanceof Error ? error.message : "An unknown error occurred.";
            toast({ title: "Cancellation Failed", description: `We could not cancel your subscription. Please contact support. Error: ${errorMessage}`, variant: "destructive" });
        } finally {
            setIsLoading(false);
        }
    };
    
    const currentPlan = schoolProfile?.plan || 'free';
    const isSubscribed = currentPlan.startsWith('pro_') && schoolProfile?.subscriptionStatus === 'active';

  return (
    <div className="flex min-h-screen w-full flex-col bg-muted/40">
        <header className="sticky top-0 z-30 flex h-auto min-h-16 items-center gap-4 border-b bg-background px-4 md:px-6 flex-wrap py-2">
           <div className="flex items-center gap-4">
                <Button variant="outline" size="icon" className="h-8 w-8 flex-shrink-0" onClick={() => router.push('/dashboard')}>
                    <ArrowLeft className="h-4 w-4" />
                    <span className="sr-only">Back</span>
                </Button>
                <div>
                    <h1 className="font-headline text-lg sm:text-2xl font-bold md:text-3xl">Billing & Plans</h1>
                    <p className="text-xs sm:text-sm text-muted-foreground">Manage your subscription and billing details.</p>
                </div>
            </div>
      </header>
       <main className="flex-1 p-4 sm:px-6 sm:py-0 md:gap-8 md:p-6">
        <div className="max-w-5xl mx-auto py-8">
            {!isEnvConfigured && (
                <Alert variant="destructive" className="mb-8">
                    <Info className="h-4 w-4" />
                    <AlertTitle>Configuration Error</AlertTitle>
                    <AlertDescriptionComponent>
                        Your Razorpay environment variables are not fully configured. Please set the following in your `.env` file and restart the server:
                        <ul className="list-disc pl-5 mt-2 font-mono text-xs">
                            <li>`NEXT_PUBLIC_RAZORPAY_KEY_ID`</li>
                            <li>`NEXT_PUBLIC_RAZORPAY_PLAN_ID_MONTHLY`</li>
                            <li>`NEXT_PUBLIC_RAZORPAY_PLAN_ID_YEARLY`</li>
                             <li>`RAZORPAY_KEY_SECRET`</li>
                        </ul>
                    </AlertDescriptionComponent>
                </Alert>
            )}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                {plans.map((plan) => {
                    const isCurrent = plan.planType === currentPlan;
                    return (
                        <Card key={plan.name} className={`flex flex-col ${plan.isPopular ? 'border-primary shadow-lg' : ''}`}>
                            {plan.isPopular && (
                                <div className="bg-primary text-primary-foreground text-xs font-bold uppercase tracking-wider text-center py-1 rounded-t-lg">
                                    Most Popular
                                </div>
                            )}
                            <CardHeader className="text-center">
                                <CardTitle className="text-2xl font-headline">{plan.name}</CardTitle>
                                <CardDescription>{plan.description}</CardDescription>
                            </CardHeader>
                            <CardContent className="flex-grow flex flex-col justify-between">
                                <div>
                                    <div className="text-center mb-6">
                                        <span className="text-4xl font-bold">{plan.price}</span>
                                        <span className="text-muted-foreground">{plan.period}</span>
                                    </div>
                                    <ul className="space-y-3">
                                        {plan.features.map((feature) => (
                                            <li key={feature} className="flex items-center gap-2">
                                                <CheckCircle className="h-5 w-5 text-green-500" />
                                                <span>{feature}</span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                                <Button className="w-full mt-6" disabled={isCurrent || isLoading || !isEnvConfigured} onClick={() => plan.planType !== 'free' && handlePayment(plan)}>
                                    {isLoading && <Loader2 className="animate-spin" />}
                                    {isCurrent ? 'Current Plan' : plan.planType === 'free' ? 'Downgrade not available' : 'Choose Plan'}
                                </Button>
                            </CardContent>
                             {isCurrent && isSubscribed && (
                                <CardFooter>
                                    <AlertDialog>
                                        <AlertDialogTrigger asChild>
                                             <Button variant="outline" className="w-full" disabled={isLoading}>Cancel Subscription</Button>
                                        </AlertDialogTrigger>
                                        <AlertDialogContent>
                                            <AlertDialogHeader>
                                                <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                                <AlertDialogDescription>
                                                    Your subscription will be cancelled, but you'll retain access to Pro features until your billing period ends.
                                                </AlertDialogDescription>
                                            </AlertDialogHeader>
                                            <AlertDialogFooter>
                                                <AlertDialogCancel>Back</AlertDialogCancel>
                                                <AlertDialogAction onClick={handleCancelSubscription} disabled={isLoading}>
                                                    {isLoading ? <Loader2 className='animate-spin' /> : 'Confirm Cancellation'}
                                                </AlertDialogAction>
                                            </AlertDialogFooter>
                                        </AlertDialogContent>
                                    </AlertDialog>
                                </CardFooter>
                            )}
                        </Card>
                    )
                })}
            </div>
        </div>
       </main>
    </div>
  );
}

    