
'use server';

import 'dotenv/config';
import { doc, getDoc, updateDoc, collection, getDocs, writeBatch, query, where } from "firebase/firestore";
import { db, firebaseConfig } from "./firebase/config";
import type { SchoolProfile, Bus } from "@/types";
import { add } from "date-fns";
import crypto from "crypto";
import { getAuth } from 'firebase-admin/auth';
import { getAdminApp } from "./firebase/admin-config";
import Razorpay from 'razorpay';

interface CreateCustomerArgs {
    name: string;
    email: string;
    phone: string;
}

// New function to create a customer in Razorpay
async function createRazorpayCustomer(args: CreateCustomerArgs) {
    const { name, email, phone } = args;
    const keyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    if (!keyId || !keySecret || keySecret === 'YOUR_RAZORPAY_KEY_SECRET') {
        throw new Error('Razorpay API keys are not configured correctly.');
    }
    
    const instance = new Razorpay({
        key_id: keyId,
        key_secret: keySecret,
    });

    try {
        const customer = await instance.customers.create({
            name,
            email,
            contact: phone,
        });
        return customer;
    } catch (error) {
        console.error("Error creating Razorpay customer:", error);
        // Check if customer already exists
        if ((error as any).error?.code === 'BAD_REQUEST_ERROR' && (error as any).error?.field === 'email') {
            // In a real app, you'd fetch the existing customer. For this demo, we'll just re-throw.
            throw new Error(`A customer with email ${email} may already exist.`);
        }
        throw error;
    }
}


interface CreateSubscriptionArgs {
    planId: string;
    planType: string;
    schoolName: string;
    schoolEmail: string;
    schoolPhone: string;
}

export async function createSubscription(args: CreateSubscriptionArgs): Promise<{ id: string } | { error: string }> {
    const { planId, planType, schoolName, schoolEmail, schoolPhone } = args;
    const keyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    if (!keyId || !keySecret) {
        return { error: 'Razorpay API keys are not configured on the server. Please check your .env file and restart your server.' };
    }
     if (keySecret === 'YOUR_RAZORPAY_KEY_SECRET') {
        return { error: 'Your Razorpay Key Secret is still set to the placeholder value. Please update it in your .env file.' };
    }

    try {
        const instance = new Razorpay({
            key_id: keyId,
            key_secret: keySecret,
        });

        // Step 1: Create a customer in Razorpay
        const customer = await createRazorpayCustomer({ name: schoolName, email: schoolEmail, phone: schoolPhone });
        
        // Set a long total_count for recurring plans to keep them 'active'
        const total_count = planType === 'pro_yearly' ? 5 : 60; // 5 years or 60 months

        const subscription = await instance.subscriptions.create({
            plan_id: planId,
            customer_id: customer.id,
            customer_notify: 1,
            total_count: total_count,
        });

        return { id: subscription.id };
    } catch (error: any) {
        console.error("Error creating Razorpay subscription:", error);
        let errorMessage = "An unknown error occurred while creating the subscription.";
         if (error.error && error.error.description) {
            errorMessage = `Razorpay Error: ${error.error.description}`;
        } else if (error instanceof Error) {
            errorMessage = `Failed to create subscription: ${error.message}`;
        }
        return { error: errorMessage };
    }
}


// This is a placeholder for a real API call to Razorpay
// In a real app, this would be an SDK call to `razorpay.subscriptions.cancel`
const fakeCancelRazorpaySubscription = async (subscriptionId: string) => {
    console.log(`Simulating cancellation for Razorpay subscription: ${subscriptionId}`);
    await new Promise(res => setTimeout(res, 500)); // Simulate network delay
    return { id: subscriptionId, status: 'cancelled' };
}

interface UpdateSubscriptionArgs {
    schoolId: string;
    plan: string;
    razorpayPaymentId: string;
    razorpaySubscriptionId: string;
    razorpaySignature: string;
}

export async function updateSubscription(args: UpdateSubscriptionArgs) {
    const { schoolId, plan, razorpayPaymentId, razorpaySubscriptionId, razorpaySignature } = args;

    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    if (!keySecret) {
        throw new Error("Razorpay Key Secret is not configured on the server. Please set `RAZORPAY_KEY_SECRET` in your .env file.");
    }
    
    // For subscriptions, the signature is created with payment_id and subscription_id
    const body = razorpayPaymentId + "|" + razorpaySubscriptionId;
    
    const expectedSignature = crypto
        .createHmac("sha256", keySecret)
        .update(body.toString())
        .digest("hex");


    if (expectedSignature !== razorpaySignature) {
       throw new Error("Invalid Razorpay signature. Payment could not be verified.");
    }


    // Step 2: If signature is valid, update the database
    const schoolDocRef = doc(db, 'schools', schoolId);

    let endDate: Date;
    if (plan === 'pro_monthly') {
        endDate = add(new Date(), { months: 1 });
    } else if (plan === 'pro_yearly') {
        endDate = add(new Date(), { years: 1 });
    } else {
        throw new Error("Invalid plan type");
    }

    const subscriptionData = {
        plan: plan,
        subscriptionId: razorpaySubscriptionId,
        paymentId: razorpayPaymentId,
        subscriptionStatus: 'active',
        subscriptionEndDate: endDate.toISOString(),
    };

    await updateDoc(schoolDocRef, subscriptionData);
    // After updating subscription, ensure buses are enabled
    await checkAndUpdateBusStatuses({ schoolId });
}

interface CancelSubscriptionArgs {
    schoolId: string;
    subscriptionId: string;
}

export async function cancelSubscription(args: CancelSubscriptionArgs) {
    const { schoolId, subscriptionId } = args;
    // In a real app, this would call the Razorpay API to cancel the subscription.
    // We simulate this call here.
    await fakeCancelRazorpaySubscription(subscriptionId);
    
    const schoolDocRef = doc(db, 'schools', schoolId);
    // We only update the status. The checkAndUpdateBusStatuses function will handle downgrading
    // the plan to 'free' after the subscriptionEndDate has passed.
    await updateDoc(schoolDocRef, {
        subscriptionStatus: 'cancelled'
    });
}


interface CheckBusStatusArgs {
    schoolId: string;
}

export async function checkAndUpdateBusStatuses(args: CheckBusStatusArgs) {
    const { schoolId } = args;
    const schoolDocRef = doc(db, 'schools', schoolId);
    const schoolDoc = await getDoc(schoolDocRef);

    if (!schoolDoc.exists()) {
        console.error("School not found");
        return;
    }

    const schoolProfile = schoolDoc.data() as SchoolProfile;
    let isPlanActive = false;
    let currentPlanIsPro = schoolProfile.plan?.startsWith('pro_');

    // Check if the current pro plan is still active
    if (currentPlanIsPro && schoolProfile.subscriptionEndDate && (schoolProfile.subscriptionStatus === 'active' || schoolProfile.subscriptionStatus === 'cancelled')) {
        if (new Date(schoolProfile.subscriptionEndDate) > new Date()) {
             isPlanActive = true;
        }
    }
    
    // If the plan is no longer active and it was a pro plan, downgrade it.
    if (!isPlanActive && currentPlanIsPro) {
        await updateDoc(schoolDocRef, {
            plan: 'free',
            subscriptionStatus: 'expired'
        });
         currentPlanIsPro = false; // Update local state after downgrade
    }

    // Now, update bus statuses based on the final plan state
    const busesRef = collection(db, 'buses');
    const q = query(busesRef, where('schoolId', '==', schoolId));
    const busesSnapshot = await getDocs(q);
    const buses = busesSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Bus[];

    const batch = writeBatch(db);
    const busLimit = 2;

    buses.forEach((bus, index) => {
        const busRef = doc(db, 'buses', bus.id);
        // If plan is Pro, all buses should be active
        if (isPlanActive) {
            if (bus.status === 'disabled') {
                batch.update(busRef, { status: 'active' });
            }
        } else {
            // Free plan logic: disable buses over the limit
            if (index >= busLimit && bus.status === 'active') {
                batch.update(busRef, { status: 'disabled' });
            } else if (index < busLimit && bus.status === 'disabled') {
                // Also re-enable buses if they fall under the limit again
                 batch.update(busRef, { status: 'active' });
            }
        }
    });

    await batch.commit();
}


export async function sendVerificationEmail(email: string): Promise<{ success: boolean, error?: string }> {
  try {
    const adminApp = getAdminApp();
    const auth = getAuth(adminApp);
    // Note: In a real app, you would check if a user with this email exists first.
    // auth.getUserByEmail(email)
    const link = await auth.generateEmailVerificationLink(email);
    // You would use a real email sending service here (e.g., SendGrid, Mailgun)
    // For this demo, we'll just log it to the console.
    console.log('------- EMAIL VERIFICATION LINK (normally sent by email) -------');
    console.log(link);
    console.log('----------------------------------------------------------------');
    // For this demo, we'll just return success.
    return { success: true };
  } catch (error: any) {
    console.error('Error sending verification email:', error);
    
    // Provide a more user-friendly error message
    let errorMessage = 'An unknown error occurred while sending the verification email.';
    if (error.code === 'auth/user-not-found') {
        errorMessage = 'No user found with this email address.';
    } else if (error.code === 'auth/too-many-requests') {
        errorMessage = 'We have sent too many verification emails to this address recently. Please try again later.';
    } else if (error instanceof Error) {
        errorMessage = error.message;
    }

    return { success: false, error: errorMessage };
  }
}
