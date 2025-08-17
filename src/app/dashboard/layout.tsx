
'use client';

import { useAuthState } from 'react-firebase-hooks/auth';
import { auth } from '@/lib/firebase/config';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import { ChatBot } from '@/components/chat-bot';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [user, loading, error] = useAuthState(auth);
  const router = useRouter();

  useEffect(() => {
    const managerEmail = localStorage.getItem('managerEmail');
    if (!loading && !user && !managerEmail) {
      router.push('/signin');
    }
  }, [user, loading, router]);
  
  if (loading) {
    return (
        <div className="flex min-h-screen w-full flex-col items-center justify-center bg-muted/40">
            <Loader2 className="h-16 w-16 animate-spin" />
            <p className="text-muted-foreground mt-4">Loading...</p>
        </div>
    );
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
