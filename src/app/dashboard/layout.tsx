
'use client';

import { useAuthState } from 'react-firebase-hooks/auth';
import { auth } from '@/lib/firebase/config';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { ChatBot } from '@/components/chat-bot';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [user, loading] = useAuthState(auth);
  const router = useRouter();
  const [isVerified, setIsVerified] = useState(false);

  useEffect(() => {
    const managerEmail = localStorage.getItem('managerEmail');
    if (loading) {
      return; // Wait for auth state to resolve
    }
    if (user || managerEmail) {
      setIsVerified(true);
    } else {
      router.push('/signin');
    }
  }, [user, loading, router]);

  if (!isVerified) {
    return (
        <div className="flex min-h-screen w-full flex-col items-center justify-center bg-muted/40">
            <Loader2 className="h-16 w-16 animate-spin" />
            <p className="text-muted-foreground mt-4">Loading...</p>
        </div>
    );
  }

  return (
    <>
        {children}
        <ChatBot />
    </>
  );
}
