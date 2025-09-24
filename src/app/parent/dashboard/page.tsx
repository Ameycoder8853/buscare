

'use client';

import { useEffect, useState } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '@/lib/firebase/config';
import type { Bus } from '@/types';
import { Loader2 } from 'lucide-react';
import Logo from '@/components/logo';
import { Button } from '@/components/ui/button';
import { BusCard } from '@/components/bus-card';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';

export default function ParentDashboardPage() {
  const [buses, setBuses] = useState<Bus[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const parentEmail = localStorage.getItem('parentEmail');
    if (parentEmail) {
      // A more robust query would be better, but for this demo, we filter client-side
      const unsubscribe = onSnapshot(collection(db, 'buses'), (querySnapshot) => {
        const busesData: Bus[] = [];
        querySnapshot.forEach((doc) => {
          const busData = { id: doc.id, ...doc.data() } as Bus;
          if (busData.students?.some(s => s.parentEmail === parentEmail)) {
            busesData.push(busData);
          }
        });
        setBuses(busesData);
        setLoading(false);
      }, (error) => {
        console.error("Error fetching buses:", error);
        setLoading(false);
      });

      return () => unsubscribe();
    } else {
      setLoading(false);
    }
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('parentEmail');
    router.push('/signin');
  };
  
  const parentEmail = typeof window !== 'undefined' ? localStorage.getItem('parentEmail') : '';


  return (
    <div className="flex min-h-screen w-full flex-col bg-muted/40">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-4 border-b bg-background px-4 md:px-6">
            <Logo />
            <div className="ml-auto flex items-center gap-4">
                <p className="text-sm text-muted-foreground">{parentEmail}</p>
                <Button variant="outline" onClick={handleLogout}>Logout</Button>
            </div>
      </header>
       <motion.main 
         initial={{ opacity: 0, y: 20 }}
         animate={{ opacity: 1, y: 0 }}
         transition={{ duration: 0.5 }}
         className="flex-1 p-4 sm:px-6 sm:py-0 md:gap-8 md:p-6"
        >
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="font-headline text-2xl font-bold md:text-3xl">Parent Dashboard</h1>
            <p className="text-muted-foreground">View details for your child's bus.</p>
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center items-center py-16">
            <Loader2 className="h-12 w-12 animate-spin text-primary" />
          </div>
        ) : (
             buses.length > 0 ? (
                <div className="grid gap-4 md:grid-cols-1 lg:grid-cols-2 xl:grid-cols-3">
                  {buses.map(bus => (
                    <BusCard
                      key={bus.id}
                      bus={bus}
                      viewMode="parent"
                    />
                  ))}
                </div>
              ) : (
                <div className="text-center py-16">
                    <p className="text-lg font-semibold">No bus information found.</p>
                    <p className="text-muted-foreground">Your child has not been assigned to a bus yet.</p>
                  </div>
              )
        )}
      </motion.main>
    </div>
  );
}

    
