
'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';

export default function DriverLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [isVerified, setIsVerified] = useState(false);

  useEffect(() => {
    const driverEmail = localStorage.getItem('driverEmail');
    if (!driverEmail) {
      router.push('/signin');
    } else {
      setIsVerified(true);
    }
  }, [router]);

  if (!isVerified) {
    return (
        <div className="flex min-h-screen w-full flex-col items-center justify-center bg-muted/40">
            <Loader2 className="h-16 w-16 animate-spin" />
            <p className="text-muted-foreground mt-4">Verifying...</p>
        </div>
    );
  }

  return <>{children}</>;
}
