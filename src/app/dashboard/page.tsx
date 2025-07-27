'use client';

import { useState, useMemo } from 'react';
import { isPast } from 'date-fns';
import { PlusCircle } from 'lucide-react';
import type { Bus } from '@/types';
import { initialBuses } from '@/lib/data';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { UserNav } from '@/components/user-nav';
import { BusCard } from '@/components/bus-card';
import { BusForm } from '@/components/bus-form';
import Logo from '@/components/logo';

export default function DashboardPage() {
  const [buses, setBuses] = useState<Bus[]>(initialBuses);
  const [filter, setFilter] = useState<'all' | 'overdue'>('all');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingBus, setEditingBus] = useState<Bus | null>(null);

  const handleEditBus = (bus: Bus) => {
    setEditingBus(bus);
    setIsFormOpen(true);
  };

  const handleDeleteBus = (busId: string) => {
    setBuses(prev => prev.filter(bus => bus.id !== busId));
  };
  
  const handleAddNewBus = () => {
    setEditingBus(null);
    setIsFormOpen(true);
  };

  const handleBusSave = (bus: Bus) => {
    setBuses(prev => {
      const index = prev.findIndex(b => b.id === bus.id);
      if (index > -1) {
        const newBuses = [...prev];
        newBuses[index] = bus;
        return newBuses;
      }
      return [bus, ...prev];
    });
  };

  const handleTaskToggle = (busId: string, taskId: string, completed: boolean) => {
    setBuses(prev =>
      prev.map(bus => {
        if (bus.id === busId) {
          return {
            ...bus,
            maintenanceSchedule: bus.maintenanceSchedule.map(task =>
              task.id === taskId ? { ...task, completed } : task
            ),
          };
        }
        return bus;
      })
    );
  };

  const filteredBuses = useMemo(() => {
    if (filter === 'overdue') {
      return buses.filter(bus =>
        bus.maintenanceSchedule.some(task => !task.completed && isPast(new Date(task.dueDate)))
      );
    }
    return buses;
  }, [buses, filter]);

  return (
    <div className="flex min-h-screen w-full flex-col bg-muted/40">
      <header className="sticky top-0 z-30 flex h-16 items-center gap-4 border-b bg-background px-4 md:px-6">
        <Logo />
        <div className="ml-auto flex items-center gap-4">
          <UserNav />
        </div>
      </header>
      <main className="flex-1 p-4 sm:px-6 sm:py-0 md:gap-8 md:p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="font-headline text-2xl font-bold md:text-3xl">Bus Fleet Dashboard</h1>
            <p className="text-muted-foreground">Manage and track your school buses.</p>
          </div>
          <Button onClick={handleAddNewBus} className="gap-1">
            <PlusCircle className="h-4 w-4" />
            <span>Add Bus</span>
          </Button>
        </div>

        <Tabs value={filter} onValueChange={(value) => setFilter(value as 'all' | 'overdue')}>
          <TabsList>
            <TabsTrigger value="all">All Buses</TabsTrigger>
            <TabsTrigger value="overdue">Overdue Maintenance</TabsTrigger>
          </TabsList>
          <TabsContent value="all">
            {filteredBuses.length > 0 ? (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {filteredBuses.map(bus => (
                  <BusCard
                    key={bus.id}
                    bus={bus}
                    onEdit={handleEditBus}
                    onDelete={handleDeleteBus}
                    onTaskToggle={handleTaskToggle}
                  />
                ))}
              </div>
            ) : (
               <div className="text-center py-16">
                  <p className="text-lg font-semibold">No buses found.</p>
                  <p className="text-muted-foreground">Click "Add Bus" to get started.</p>
                </div>
            )}
          </TabsContent>
          <TabsContent value="overdue">
           {filteredBuses.length > 0 ? (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {filteredBuses.map(bus => (
                  <BusCard
                    key={bus.id}
                    bus={bus}
                    onEdit={handleEditBus}
                    onDelete={handleDeleteBus}
                    onTaskToggle={handleTaskToggle}
                  />
                ))}
              </div>
            ) : (
                <div className="text-center py-16">
                  <p className="text-lg font-semibold">No buses with overdue maintenance.</p>
                  <p className="text-muted-foreground">Everything is up-to-date!</p>
                </div>
            )}
          </TabsContent>
        </Tabs>
      </main>
      <BusForm
        open={isFormOpen}
        onOpenChange={setIsFormOpen}
        onBusSave={handleBusSave}
        busToEdit={editingBus}
      />
    </div>
  );
}
