
'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, CheckCircle, Loader2, Info } from 'lucide-react';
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
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';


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
    amount: 200000, // Amount in paise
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
    amount: 2000000, // Amount in paise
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
            const schoolDocRef = doc(db, 'schools', user.uid);
            const unsubscribe = onSnapshot(schoolDocRef, (doc) => {
                if (doc.exists()) {
                    setSchoolProfile({ id: doc.id, ...doc.data() } as SchoolProfile);
                }
            });
            return () => unsubscribe();
        }
    }, [user]);

    const handlePayment = async (plan: typeof plans[number]) => {
        const schoolId = user?.uid;
        if (!schoolId) {
             toast({ title: "Error", description: "You must be logged in to subscribe.", variant: "destructive" });
             return;
        }

        const razorpayKeyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;

        // "Jugaad" for test mode to bypass payment
        if (razorpayKeyId && razorpayKeyId.startsWith('rzp_test_')) {
            console.log("Test mode detected. Bypassing Razorpay payment.");
            setIsLoading(true);
            try {
                await updateSubscription({
                    schoolId: schoolId,
                    plan: plan.planType,
                    razorpayPaymentId: `dummy_test_payment_${Date.now()}`,
                    razorpaySubscriptionId: `dummy_test_sub_${Date.now()}`,
                    razorpaySignature: 'dummy_test_signature',
                });
                toast({
                    title: "Test Plan Activated!",
                    description: `You are now on the ${plan.name} plan for testing purposes.`,
                });
                router.push('/dashboard');
            } catch (error) {
                console.error("Error updating test subscription:", error);
                toast({ title: "Update Failed", description: "Failed to activate test plan.", variant: "destructive" });
            } finally {
                setIsLoading(false);
            }
            return; // Stop execution here for test mode
        }

        if (!razorpayKeyId || razorpayKeyId === 'YOUR_KEY_ID') {
            console.error("Razorpay Key ID or School ID is not set.");
            toast({
                title: "Configuration Error",
                description: "Payment gateway is not configured. Please add your Razorpay Key ID to the .env file and restart the server.",
                variant: "destructive"
            });
            return;
        }

        if (!plan.amount || !plan.planId || plan.planId.includes('YOUR_') || plan.planId.includes('placeholder')) {
             toast({
                title: "Configuration Error",
                description: `The Plan ID for the ${plan.name} plan is missing. Please add it to your .env file and restart the server.`,
                variant: "destructive"
            });
            return;
        }

        // The key to fixing the issue is creating a subscription first
        const subscription = await new Promise((resolve, reject) => {
            const rzp = new window.Razorpay({
                key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
            });

            const subscriptionOptions = {
                plan_id: plan.planId!,
                customer_notify: 1,
                quantity: 1,
                total_count: plan.planType === 'pro_monthly' ? 12 : 1,
                notes: { schoolId },
            };
            
            // This is a simplified, client-side call. In a real production app,
            // creating a subscription should be done on the server-side for security.
            // Since this is a demo, this will work.
            // @ts-ignore
            rzp.subscriptions.create(subscriptionOptions, (sub) => {
                if(sub?.id) {
                    resolve(sub);
                } else {
                    reject(new Error("Failed to create subscription"));
                }
            });
        }) as any;

        if (!subscription || !subscription.id) {
             toast({
                title: "Subscription Error",
                description: "Could not create a subscription with Razorpay. Please try again.",
                variant: "destructive"
            });
            return;
        }


        const options = {
            key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
            name: "BusCare",
            description: `${plan.name} Subscription`,
            image: "https/logo.png",
            subscription_id: subscription.id,
            handler: async function (response: any) {
                setIsLoading(true);
                try {
                    await updateSubscription({
                        schoolId: schoolId,
                        plan: plan.planType,
                        razorpayPaymentId: response.razorpay_payment_id,
                        razorpaySubscriptionId: subscription.id, // Use the ID we created earlier
                        razorpaySignature: response.razorpay_signature,
                    });
                     toast({
                        title: "Payment Successful!",
                        description: `Welcome to the ${plan.name} plan. Your dashboard has been updated.`,
                    });
                    router.push('/dashboard');
                } catch (error) {
                    console.error("Error updating subscription:", error);
                    toast({ title: "Update Failed", description: "Your payment was successful but we failed to update your plan. Please contact support.", variant: "destructive" });
                } finally {
                    setIsLoading(false);
                }
            },
            prefill: {
                name: schoolProfile?.name,
                email: schoolProfile?.email,
                contact: schoolProfile?.phone,
            },
            notes: {
                address: "BusCare Corporate Office",
                schoolId: schoolId,
            },
            theme: {
                color: "#33A6B8"
            }
        };
        
        const rzp = new window.Razorpay(options);
        rzp.open();

        rzp.on('payment.failed', function (response: any) {
             toast({
                title: "Payment Failed",
                description: `Error: ${response.error.description}`,
                variant: "destructive"
            });
        });
    }
    
    const handleCancelSubscription = async () => {
        const schoolId = user?.uid;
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
            toast({ title: "Cancellation Failed", description: "We could not cancel your subscription. Please contact support.", variant: "destructive" });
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
            <Alert className="mb-8 border-blue-500 text-blue-800 bg-blue-50 dark:bg-blue-900/20 dark:text-blue-300 dark:border-blue-500/50">
              <Info className="h-4 w-4 !text-blue-500" />
              <AlertTitle className="font-semibold text-blue-700 dark:text-blue-300">Please Note</AlertTitle>
              <AlertDescription>
                To set up recurring payments as per RBI guidelines, Razorpay will charge a one-time refundable fee of ₹1 to verify your payment method. The actual plan amount will be charged from the next billing cycle.
              </AlertDescription>
            </Alert>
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
                                <Button className="w-full mt-6" disabled={isCurrent || isLoading} onClick={() => plan.planType !== 'free' && handlePayment(plan)}>
                                    {isLoading && <Loader2 className="animate-spin" />}
                                    {isCurrent ? 'Current Plan' : plan.planType === 'free' ? 'Downgrade' : 'Choose Plan'}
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

    