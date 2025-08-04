
'use client';

import { useAuthState } from 'react-firebase-hooks/auth';
import { auth } from '@/lib/firebase/config';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [user, loading] = useAuthState(auth);
  const [isManager, setIsManager] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const managerEmail = localStorage.getItem('managerEmail');
    if (managerEmail) {
      setIsManager(true);
    }
  }, []);

  useEffect(() => {
    if (!loading) {
      if (!user && !isManager) {
        router.push('/signin');
      } else {
        setIsLoading(false);
      }
    }
  }, [user, loading, router, isManager]);

  if (isLoading) {
    return (
        <div className="flex min-h-screen w-full flex-col items-center justify-center bg-muted/40">
            <Loader2 className="h-16 w-16 animate-spin" />
            <p className="text-muted-foreground mt-4">Loading...</p>
        </div>
    );
  }

  if (user || isManager) {
    return <>{children}</>;
  }

  return null;
}
