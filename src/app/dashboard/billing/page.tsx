
'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, CheckCircle } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useToast } from '@/hooks/use-toast';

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
    isCurrent: true,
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

    useEffect(() => {
        const script = document.createElement('script');
        script.src = 'https://checkout.razorpay.com/v1/checkout.js';
        script.async = true;
        document.body.appendChild(script);

        return () => {
            document.body.removeChild(script);
        }
    }, []);

    const handlePayment = (plan: typeof plans[number]) => {
        if (!process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID) {
            console.error("Razorpay Key ID is not set.");
            toast({
                title: "Configuration Error",
                description: "Payment gateway is not configured. Please contact support.",
                variant: "destructive"
            });
            return;
        }
        
        if (plan.isCurrent || !plan.amount || !plan.planId) {
             toast({
                title: "Configuration Error",
                description: `Plan ID for ${plan.name} is not configured. Please contact support.`,
                variant: "destructive"
            });
            return;
        }

        const options = {
            key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
            amount: plan.amount,
            currency: "INR",
            name: "BusCare",
            description: `${plan.name} Subscription`,
            image: "https/logo.png", // You can host a logo and link it here
            plan_id: plan.planId,
            handler: function (response: any) {
                // This function is called after a successful payment.
                // You would typically verify the payment on your backend here.
                console.log('Payment Response:', response);
                toast({
                    title: "Payment Successful!",
                    description: `Welcome to the ${plan.name} plan.`,
                });
                // Here you would update the user's subscription status in your database.
            },
            prefill: {
                // You can prefill customer details here if they are logged in
                // name: "Test User",
                // email: "test.user@example.com",
                // contact: "9999999999"
            },
            notes: {
                address: "BusCare Corporate Office"
            },
            theme: {
                color: "#33A6B8" // Matches your primary color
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


  return (
    <div className="flex min-h-screen w-full flex-col bg-muted/40">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-4 border-b bg-background px-4 md:px-6 justify-between">
           <div className="flex items-center gap-4">
                <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => router.push('/dashboard')}>
                    <ArrowLeft className="h-4 w-4" />
                    <span className="sr-only">Back</span>
                </Button>
                <div>
                    <h1 className="font-headline text-2xl font-bold md:text-3xl">Billing & Plans</h1>
                    <p className="text-muted-foreground">Manage your subscription and billing details.</p>
                </div>
            </div>
      </header>
       <main className="flex-1 p-4 sm:px-6 sm:py-0 md:gap-8 md:p-6">
        <div className="max-w-5xl mx-auto py-8">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                {plans.map((plan) => (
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
                             <Button className="w-full mt-6" disabled={plan.isCurrent} onClick={() => handlePayment(plan)}>
                                {plan.isCurrent ? 'Current Plan' : 'Choose Plan'}
                            </Button>
                        </CardContent>
                    </Card>
                ))}
            </div>
        </div>
       </main>
    </div>
  );
}
