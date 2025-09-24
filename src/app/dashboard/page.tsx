

'use client';

import { useState, useMemo, useEffect } from 'react';
import { isPast } from 'date-fns';
import { PlusCircle, Loader2 } from 'lucide-react';
import type { Bus, SchoolProfile, Student } from '@/types';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { UserNav } from '@/components/user-nav';
import { BusCard } from '@/components/bus-card';
import { BusForm } from '@/components/bus-form';
import Logo from '@/components/logo';
import { useAuthState } from 'react-firebase-hooks/auth';
import { auth, db } from '@/lib/firebase/config';
import { collection, addDoc, onSnapshot, doc, updateDoc, deleteDoc, query, where, writeBatch } from 'firebase/firestore';
import { ThemeToggle } from '@/components/theme-toggle';
import { useToast } from '@/hooks/use-toast';
import Link from 'next/link';
import { checkAndUpdateBusStatuses } from '@/lib/actions';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';

export default function DashboardPage() {
  const [user, loadingAuth] = useAuthState(auth);
  const [buses, setBuses] = useState<Bus[]>([]);
  const [schoolProfile, setSchoolProfile] = useState<SchoolProfile | null>(null);
  const [loadingData, setLoadingData] = useState(true);
  const [filter, setFilter] = useState<'all' | 'overdue'>('all');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingBus, setEditingBus] = useState<Bus | null>(null);
  const { toast } = useToast();
  const router = useRouter();
  
  const isProPlan = schoolProfile?.plan?.startsWith('pro_') && schoolProfile?.subscriptionStatus === 'active';
  const busLimit = 2;
  const canAddBus = isProPlan || buses.length < busLimit;

  useEffect(() => {
    const schoolId = localStorage.getItem('schoolId') || user?.uid;
    if (schoolId) {
      setLoadingData(true);
      
      // Check and update bus statuses on load
      checkAndUpdateBusStatuses({ schoolId }).catch(console.error);

      const schoolUnsubscribe = onSnapshot(doc(db, 'schools', schoolId), (doc) => {
        if (doc.exists()) {
          setSchoolProfile({ id: doc.id, ...doc.data() } as SchoolProfile);
        }
      });
      
      const q = query(collection(db, 'buses'), where('schoolId', '==', schoolId));
      const busesUnsubscribe = onSnapshot(q, (querySnapshot) => {
        const busesData: Bus[] = [];
        querySnapshot.forEach((doc) => {
          busesData.push({ id: doc.id, ...doc.data() } as Bus);
        });
        setBuses(busesData);
        setLoadingData(false);
      }, (error) => {
        console.error("Error fetching buses:", error);
        setLoadingData(false);
      });

      return () => {
        schoolUnsubscribe();
        busesUnsubscribe();
      };
    } else if (!loadingAuth) {
      setLoadingData(false);
    }
  }, [user, loadingAuth]);

  const handleEditBus = (bus: Bus) => {
    setEditingBus(bus);
    setIsFormOpen(true);
  };

  const handleDeleteBus = async (busId: string) => {
    if (confirm('Are you sure you want to delete this bus? This action cannot be undone.')) {
        await deleteDoc(doc(db, "buses", busId));
        toast({ title: 'Bus Deleted', description: 'The bus has been removed from your fleet.' });
    }
  };
  
  const handleAddNewBus = () => {
     if (!canAddBus) {
      toast({
        title: 'Bus Limit Reached',
        description: (
          <p>
            You've reached the {busLimit}-bus limit for the free plan. Please{' '}
            <Link href="/dashboard/billing" className="font-bold text-primary underline">
              upgrade your plan
            </Link>{' '}
            to add more buses.
          </p>
        ),
        variant: 'destructive',
      });
      return;
    }
    setEditingBus(null);
    setIsFormOpen(true);
  };

  const handleBusSave = async (busData: Omit<Bus, 'id' | 'schoolId' | 'status'>, busId?: string) => {
    const schoolId = localStorage.getItem('schoolId') || user?.uid;
    if (!schoolId) return;

    if (busId) { // Existing bus
      const busRef = doc(db, 'buses', busId);
      await updateDoc(busRef, busData);
    } else { // New bus
      const newBusData = {
        ...busData,
        schoolId: schoolId,
        status: 'active' as const,
        maintenanceSchedule: [], // Start with an empty schedule
      };
      await addDoc(collection(db, 'buses'), newBusData);
    }
  };

  const handleTaskToggle = async (busId: string, taskId: string, completed: boolean) => {
    const busRef = doc(db, 'buses', busId);
    const bus = buses.find(b => b.id === busId);
    if (bus) {
      const updatedSchedule = bus.maintenanceSchedule.map(task =>
        task.id === taskId ? { ...task, completed } : task
      );
      await updateDoc(busRef, { maintenanceSchedule: updatedSchedule });
    }
  };

  const filteredBuses = useMemo(() => {
    if (filter === 'overdue') {
      return buses.filter(bus =>
        bus.maintenanceSchedule.some(task => !task.completed && isPast(new Date(task.dueDate)))
      );
    }
    return buses;
  }, [buses, filter]);
  
  const isLoading = loadingAuth || loadingData;

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
      },
    },
  };

  return (
    <div className="flex min-h-screen w-full flex-col bg-muted/40">
      <header className="sticky top-0 z-30 flex h-16 items-center gap-4 border-b bg-background px-4 md:px-6">
        <Logo />
        <div className="ml-auto flex items-center gap-4">
          <ThemeToggle />
          <UserNav />
        </div>
      </header>
      <motion.main 
         initial={{ opacity: 0, y: 20 }}
         animate={{ opacity: 1, y: 0 }}
         transition={{ duration: 0.5 }}
         className="flex-1 p-4 sm:px-6 sm:py-0 md:gap-8 md:p-6"
        >
        <div className="flex items-center justify-between mb-6 flex-wrap gap-4">
          <div>
            <h1 className="font-headline text-2xl font-bold md:text-3xl">Bus Fleet Dashboard</h1>
            <p className="text-muted-foreground">Manage and track your school buses.</p>
          </div>
          <Button onClick={() => router.push('/dashboard/add-bus')} className="gap-1" disabled={!canAddBus && !isLoading}>
            <PlusCircle className="h-4 w-4" />
            <span>Add Bus</span>
          </Button>
        </div>

        {isLoading ? (
          <div className="flex justify-center items-center py-16">
            <Loader2 className="h-12 w-12 animate-spin text-primary" />
          </div>
        ) : (
          <Tabs value={filter} onValueChange={(value) => setFilter(value as 'all' | 'overdue')}>
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="all">All Buses</TabsTrigger>
              <TabsTrigger value="overdue">Overdue Maintenance</TabsTrigger>
            </TabsList>
            <TabsContent value="all">
              {filteredBuses.length > 0 ? (
                <motion.div 
                    variants={containerVariants}
                    initial="hidden"
                    animate="visible"
                    className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
                    >
                  {filteredBuses.map(bus => (
                    <BusCard
                      key={bus.id}
                      bus={bus}
                      onEdit={handleEditBus}
                      onDelete={handleDeleteBus}
                      onTaskToggle={handleTaskToggle}
                      viewMode="school"
                    />
                  ))}
                </motion.div>
              ) : (
                <div className="text-center py-16">
                    <p className="text-lg font-semibold">No buses found.</p>
                    <p className="text-muted-foreground">Click "Add Bus" to get started.</p>
                  </div>
              )}
            </TabsContent>
            <TabsContent value="overdue">
            {filteredBuses.length > 0 ? (
                <motion.div 
                    variants={containerVariants}
                    initial="hidden"
                    animate="visible"
                    className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
                    >
                  {filteredBuses.map(bus => (
                    <BusCard
                      key={bus.id}
                      bus={bus}
                      onEdit={handleEditBus}
                      onDelete={handleDeleteBus}
                      onTaskToggle={handleTaskToggle}
                      viewMode="school"
                    />
                  ))}
                </motion.div>
              ) : (
                  <div className="text-center py-16">
                    <p className="text-lg font-semibold">No buses with overdue maintenance.</p>
                    <p className="text-muted-foreground">Everything is up-to-date!</p>
                  </div>
              )}
            </TabsContent>
          </Tabs>
        )}
      </motion.main>
      <BusForm
        open={isFormOpen}
        onOpenChange={(isOpen) => {
            setIsFormOpen(isOpen);
            if (!isOpen) setEditingBus(null);
        }}
        onBusSave={handleBusSave}
        busToEdit={editingBus}
      />
    </div>
  );
}

    
