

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
import { updateSubscription, cancelSubscription, createSubscription } from '@/lib/actions';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Alert, AlertTitle, AlertDescription as AlertDescriptionComponent } from '@/components/ui/alert';
import { motion } from 'framer-motion';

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
    price: '₹200',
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
    price: '₹2000',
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
        if (!schoolId || !user || !plan.planId || !schoolProfile) {
            toast({ title: "Error", description: "Could not initiate payment. User or plan not found.", variant: "destructive" });
            setIsLoading(false);
            return;
        }

        try {
            // Step 1: Create a subscription on the server
            const subscriptionResult = await createSubscription({ 
                planId: plan.planId, 
                planType: plan.planType,
                schoolName: schoolProfile.name,
                schoolEmail: schoolProfile.email,
                schoolPhone: schoolProfile.phone,
            });
            
            if ('error' in subscriptionResult) {
                throw new Error(subscriptionResult.error);
            }

            const subscription_id = subscriptionResult.id;

            // Step 2: Open Razorpay Checkout with the subscription_id
            const options = {
                key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
                subscription_id: subscription_id,
                name: "BusCare Pro",
                description: `Subscription for ${plan.name}`,
                handler: async function (response: any) {
                    try {
                        await updateSubscription({
                            schoolId: schoolId,
                            plan: plan.planType,
                            razorpayPaymentId: response.razorpay_payment_id,
                            razorpaySubscriptionId: response.razorpay_subscription_id,
                            razorpaySignature: response.razorpay_signature
                        });
                        toast({
                            title: "Payment Successful!",
                            description: `Your ${plan.name} plan is now active.`,
                        });
                    } catch (err: any) {
                        toast({
                            variant: 'destructive',
                            title: 'Payment Verification Failed',
                            description: err.message || 'An error occurred while updating your subscription.',
                        });
                    }
                },
                prefill: {
                    name: schoolProfile?.name || 'School Admin',
                    email: user.email,
                    contact: schoolProfile?.phone || '',
                },
                theme: {
                    color: "#33A6B8",
                },
            };
            
            const rzp = new window.Razorpay(options);
            rzp.open();

        } catch (error: any) {
             toast({
                variant: 'destructive',
                title: 'Subscription Error',
                description: error.message || 'Could not create a subscription. Please try again.',
            });
        } finally {
            setIsLoading(false);
        }
    };
    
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
       <motion.main 
         initial={{ opacity: 0, y: 20 }}
         animate={{ opacity: 1, y: 0 }}
         transition={{ duration: 0.5 }}
         className="flex-1 p-4 sm:px-6 sm:py-0 md:gap-8 md:p-6"
        >
        <div className="max-w-7xl mx-auto py-8">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                {plans.map((plan, index) => {
                    const isCurrent = plan.planType === currentPlan;
                    return (
                        <motion.div
                            key={plan.name}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.5, delay: index * 0.1 }}
                        >
                        <Card className={`flex flex-col h-full ${plan.isPopular ? 'border-primary shadow-lg' : ''}`}>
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
                                <Button className="w-full mt-6" disabled={isCurrent || isLoading} onClick={() => plan.planType !== 'free' && handlePayment(plan)}>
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
                        </motion.div>
                    )
                })}
            </div>
        </div>
       </motion.main>
    </div>
  );
}


