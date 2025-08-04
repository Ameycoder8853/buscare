
'use client';

import { useEffect, useState } from 'react';
import { collection, query, where, onSnapshot, doc, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase/config';
import type { Bus } from '@/types';
import { Loader2 } from 'lucide-react';
import Logo from '@/components/logo';
import { Button } from '@/components/ui/button';
import { BusCard } from '@/components/bus-card';
import { useRouter } from 'next/navigation';
import { BusForm } from '@/components/bus-form';

export default function DriverDashboardPage() {
  const [bus, setBus] = useState<Bus | null>(null);
  const [loading, setLoading] = useState(true);
  const [driverEmail, setDriverEmail] = useState<string | null>(null);
  const router = useRouter();
  const [isFormOpen, setIsFormOpen] = useState(false);

  useEffect(() => {
    const email = localStorage.getItem('driverEmail');
    setDriverEmail(email);
  }, []);

  useEffect(() => {
    if (driverEmail) {
      const q = query(
        collection(db, 'buses'),
        where('driverEmail', '==', driverEmail)
      );

      const unsubscribe = onSnapshot(q, (querySnapshot) => {
        if (!querySnapshot.empty) {
          const busData = { id: querySnapshot.docs[0].id, ...querySnapshot.docs[0].data() } as Bus;
          setBus(busData);
        } else {
          setBus(null);
        }
        setLoading(false);
      }, (error) => {
        console.error("Error fetching bus:", error);
        setLoading(false);
      });

      return () => unsubscribe();
    } else {
      setLoading(false);
    }
  }, [driverEmail]);

  const handleLogout = () => {
    localStorage.removeItem('driverEmail');
    router.push('/signin');
  };

  const handleEditBus = () => {
    setIsFormOpen(true);
  };

  const handleBusSave = async (busData: Omit<Bus, 'id' | 'schoolId'>, busId?: string) => {
    if (busId) {
      const busRef = doc(db, 'buses', busId);
      await updateDoc(busRef, busData);
    }
  };

  const handleTaskToggle = async (busId: string, taskId: string, completed: boolean) => {
    const busRef = doc(db, 'buses', busId);
    if (bus) {
      const updatedSchedule = bus.maintenanceSchedule.map(task =>
        task.id === taskId ? { ...task, completed } : task
      );
      await updateDoc(busRef, { maintenanceSchedule: updatedSchedule });
    }
  };


  return (
    <div className="flex min-h-screen w-full flex-col bg-muted/40">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-4 border-b bg-background px-4 md:px-6">
            <Logo />
            <div className="ml-auto flex items-center gap-4">
                <p className="text-sm text-muted-foreground">{driverEmail}</p>
                <Button variant="outline" onClick={handleLogout}>Logout</Button>
            </div>
      </header>
       <main className="flex-1 p-4 sm:px-6 sm:py-0 md:gap-8 md:p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="font-headline text-2xl font-bold md:text-3xl">Driver Dashboard</h1>
            <p className="text-muted-foreground">View and manage details for your assigned bus.</p>
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center items-center py-16">
            <Loader2 className="h-12 w-12 animate-spin text-primary" />
          </div>
        ) : (
             bus ? (
                <div className="grid gap-4 md:grid-cols-1 lg:grid-cols-2">
                    <BusCard
                      key={bus.id}
                      bus={bus}
                      onEdit={handleEditBus}
                      onTaskToggle={handleTaskToggle}
                      viewMode="driver"
                    />
                </div>
              ) : (
                <div className="text-center py-16">
                    <p className="text-lg font-semibold">No bus assigned.</p>
                    <p className="text-muted-foreground">Please contact your school administrator.</p>
                  </div>
              )
        )}
      </main>
      {bus && (
        <BusForm
            open={isFormOpen}
            onOpenChange={setIsFormOpen}
            onBusSave={handleBusSave}
            busToEdit={bus}
        />
      )}
    </div>
  );
}
