
'use server';

import { doc, getDoc, updateDoc, collection, getDocs, writeBatch, query, where } from "firebase/firestore";
import { db } from "./firebase/config";
import type { SchoolProfile, Bus } from "@/types";
import { add } from "date-fns";
import crypto from "crypto";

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
        throw new Error("Razorpay Key Secret is not configured on the server.");
    }
    
    // Step 1: Verify the signature
    const body = razorpayPaymentId + '|' + razorpaySubscriptionId;

    const expectedSignature = crypto
        .createHmac('sha256', keySecret)
        .update(body.toString())
        .digest('hex');
        
    if (expectedSignature !== razorpaySignature) {
        throw new Error("Invalid Razorpay signature.");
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
        subscriptionId: razorpaySubscriptionId || null, // Ensure null instead of undefined
        paymentId: razorpayPaymentId,
        subscriptionStatus: 'active',
        subscriptionEndDate: endDate.toISOString(),
    };

    await updateDoc(schoolDocRef, subscriptionData);
    await checkAndUpdateBusStatuses({ schoolId });
}

interface CancelSubscriptionArgs {
    schoolId: string;
    subscriptionId: string;
}

export async function cancelSubscription(args: CancelSubscriptionArgs) {
    const { schoolId, subscriptionId } = args;
    await fakeCancelRazorpaySubscription(subscriptionId);
    
    const schoolDocRef = doc(db, 'schools', schoolId);
    await updateDoc(schoolDocRef, {
        subscriptionStatus: 'cancelled' // Will remain 'active' until expiry date via check function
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

    if (schoolProfile.plan && schoolProfile.plan !== 'free') {
        if (schoolProfile.subscriptionEndDate && new Date(schoolProfile.subscriptionEndDate) > new Date()) {
             // A plan is active if it's not 'cancelled', or if it is 'cancelled' but still within the end date.
            isPlanActive = schoolProfile.subscriptionStatus !== 'expired';
        }
    }
    
    // If plan has expired, update status to free
    if (!isPlanActive && schoolProfile.plan !== 'free') {
        await updateDoc(schoolDocRef, {
            plan: 'free',
            subscriptionStatus: 'expired'
        });
    }

    // Now, update bus statuses based on final plan state
    const busesRef = collection(db, 'buses');
    const q = query(busesRef, where('schoolId', '==', schoolId));
    const busesSnapshot = await getDocs(q);
    const buses = busesSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Bus[];

    const batch = writeBatch(db);
    const busLimit = 2;

    buses.forEach((bus, index) => {
        const busRef = doc(db, 'buses', bus.id);
        if (isPlanActive) {
            if (bus.status === 'disabled') {
                batch.update(busRef, { status: 'active' });
            }
        } else {
            // Free plan logic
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
