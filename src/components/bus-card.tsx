'use client';

import type { Bus } from '@/types';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { MaintenanceList } from '@/components/maintenance-list';
import { BusFront, Calendar, MoreVertical, Thermometer, User, Users } from 'lucide-react';

interface BusCardProps {
  bus: Bus;
  onEdit: (bus: Bus) => void;
  onDelete: (busId: string) => void;
  onTaskToggle: (busId: string, taskId: string, completed: boolean) => void;
}

export function BusCard({ bus, onEdit, onDelete, onTaskToggle }: BusCardProps) {
  const upcomingTasks = bus.maintenanceSchedule.filter(task => !task.completed).length;

  return (
    <Card className="flex flex-col overflow-hidden transition-all hover:shadow-lg">
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div>
          <CardTitle className="font-headline text-xl">{bus.busNumber} - {bus.model}</CardTitle>
          <CardDescription>Driver: {bus.driver}</CardDescription>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="h-8 w-8 flex-shrink-0">
              <MoreVertical className="h-4 w-4" />
              <span className="sr-only">More options</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => onEdit(bus)}>Edit</DropdownMenuItem>
            <DropdownMenuItem onClick={() => onDelete(bus.id)} className="text-destructive">
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </CardHeader>
      <CardContent className="flex-grow space-y-4">
        <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
          <div className="flex items-center gap-2 text-muted-foreground">
            <Users className="h-4 w-4" /> <span className="text-foreground">{bus.capacity} Seats</span>
          </div>
          <div className="flex items-center gap-2 text-muted-foreground">
            <BusFront className="h-4 w-4" /> <span className="text-foreground">{bus.mileage.toLocaleString()} mi</span>
          </div>
          <div className="flex items-center gap-2 text-muted-foreground capitalize">
            <Thermometer className="h-4 w-4" /> <span className="text-foreground">{bus.engineType}</span>
          </div>
          <div className="flex items-center gap-2 text-muted-foreground capitalize">
            <User className="h-4 w-4" /> <span className="text-foreground">{bus.tireCondition} Tires</span>
          </div>
        </div>

        <Accordion type="single" collapsible className="w-full">
          <AccordionItem value="maintenance" className="border-none">
            <AccordionTrigger className="rounded-md bg-muted/50 px-4 py-2 text-sm font-semibold hover:no-underline">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                <span>{upcomingTasks} Upcoming Maintenance</span>
              </div>
            </AccordionTrigger>
            <AccordionContent className="pt-2">
               <MaintenanceList
                tasks={bus.maintenanceSchedule}
                onTaskToggle={(taskId, completed) => onTaskToggle(bus.id, taskId, completed)}
              />
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </CardContent>
    </Card>
  );
}
