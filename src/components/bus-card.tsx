

'use client';

import type { Bus, Student } from '@/types';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { MaintenanceList } from '@/components/maintenance-list';
import { BusFront, Calendar, MoreVertical, User, Users, Phone, MapPin, ShieldCheck, FileText, AlertTriangle, Route as RouteIcon, ShieldAlert } from 'lucide-react';
import { Badge } from './ui/badge';
import { format } from 'date-fns';
import { Alert, AlertDescription } from './ui/alert';
import Image from 'next/image';
import { motion } from 'framer-motion';

type ViewMode = 'school' | 'parent' | 'driver';

interface BusCardProps {
  bus: Bus;
  onEdit?: (bus: Bus) => void;
  onDelete?: (busId: string) => void;
  onTaskToggle?: (busId: string, taskId: string, completed: boolean) => void;
  viewMode?: ViewMode;
}

export function BusCard({ bus, onEdit, onDelete, onTaskToggle, viewMode = 'school' }: BusCardProps) {
  const upcomingTasks = bus.maintenanceSchedule.filter(task => !task.completed).length;

  const isBusDisabled = bus.status === 'disabled';
  const isEmergency = bus.status === 'emergency';
  const canEdit = (viewMode === 'school' || viewMode === 'driver') && !isBusDisabled;
  const canDelete = viewMode === 'school';
  const isParentView = viewMode === 'parent';
  
  const cardVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0 },
  };

  return (
    <motion.div variants={cardVariants}>
      <Card 
        className={`flex flex-col overflow-hidden transition-all h-full hover:shadow-lg ${isBusDisabled ? 'bg-muted/50 border-dashed' : ''} ${isEmergency ? 'border-destructive shadow-lg' : ''}`}
        >
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div>
           <div className="flex items-center gap-2">
            <CardTitle className="font-headline text-xl">{bus.regNo} - {bus.brand} {bus.model}</CardTitle>
            {isBusDisabled && <Badge variant="destructive">Disabled</Badge>}
            {bus.status === 'in_trip' && <Badge variant="secondary">In Trip</Badge>}
            {isEmergency && <Badge variant="destructive" className="animate-pulse">EMERGENCY</Badge>}
          </div>
          <div className="flex items-center gap-2">
            <User className="h-4 w-4 text-muted-foreground" /> 
            <CardDescription>Driver: {bus.driverAssigned || 'N/A'}</CardDescription>
          </div>
        </div>
        {(canDelete || viewMode === 'driver') && (
            <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8 flex-shrink-0">
                <MoreVertical className="h-4 w-4" />
                <span className="sr-only">More options</span>
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
                {canEdit && onEdit && <DropdownMenuItem onClick={() => onEdit(bus)}>Edit Details</DropdownMenuItem>}
                {viewMode === 'driver' && <DropdownMenuItem>Start Trip</DropdownMenuItem>}
                {canDelete && onDelete && (
                    <DropdownMenuItem onClick={() => onDelete(bus.id)} className="text-destructive">
                    Delete
                    </DropdownMenuItem>
                )}
            </DropdownMenuContent>
            </DropdownMenu>
        )}
      </CardHeader>
      <CardContent className="flex-grow space-y-4">
         {isBusDisabled && (viewMode === 'driver' || viewMode === 'parent') && (
            <Alert variant="destructive">
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription>
                    This bus is temporarily disabled. Contact admin for details.
                </AlertDescription>
            </Alert>
        )}
        <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
          <div className="flex items-center gap-2 text-muted-foreground">
            <Users className="h-4 w-4" /> <span className="text-foreground">{bus.capacity} Seats</span>
          </div>
           <div className="flex items-center gap-2 text-muted-foreground">
            <RouteIcon className="h-4 w-4" /> <span className="text-foreground">Route: {bus.assignedRouteId || 'Not Assigned'}</span>
          </div>
          <div className="flex items-center gap-2 text-muted-foreground">
            <BusFront className="h-4 w-4" /> <span className="text-foreground">{bus.mileage.toLocaleString()} km</span>
          </div>
          <div className="flex items-center gap-2 text-muted-foreground capitalize">
            <FileText className="h-4 w-4" /> <span className="text-foreground">Fitness: {bus.fitnessExpiry ? format(new Date(bus.fitnessExpiry), 'MM/dd/yy') : 'N/A'}</span>
          </div>
           <div className="flex items-center gap-2 text-muted-foreground">
            <ShieldCheck className="h-4 w-4" /> <span className="text-foreground">Insurance: {bus.insuranceExpiry ? format(new Date(bus.insuranceExpiry), 'MM/dd/yy') : 'N/A'}</span>
          </div>
        </div>
        
        {viewMode === 'driver' && (
            <Button variant="destructive" className="w-full gap-2">
                <ShieldAlert className="h-5 w-5" />
                Emergency
            </Button>
        )}


        <Accordion type="multiple" className="w-full" defaultValue={['maintenance']} disabled={isBusDisabled}>
          {isParentView && (
            <AccordionItem value="location">
              <AccordionTrigger className="rounded-md bg-muted/50 px-4 py-2 text-sm font-semibold hover:no-underline">
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4" />
                  <span>Live Location</span>
                </div>
              </AccordionTrigger>
              <AccordionContent className="pt-2 px-4 space-y-2">
                <div className="relative aspect-video w-full rounded-md overflow-hidden">
                  <Image src="https://picsum.photos/seed/map/600/400" alt="Map placeholder" fill className="object-cover" data-ai-hint="map" />
                   <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
                   <div className="absolute bottom-2 left-2">
                       <Button size="sm">View Live Map</Button>
                   </div>
                </div>
                <p className="text-xs text-muted-foreground text-center">Live tracking is active during trip hours.</p>
              </AccordionContent>
            </AccordionItem>
          )}

          <AccordionItem value="maintenance">
            <AccordionTrigger className="rounded-md bg-muted/50 px-4 py-2 text-sm font-semibold hover:no-underline">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                <span>{upcomingTasks} Upcoming Maintenance</span>
              </div>
            </AccordionTrigger>
            <AccordionContent className="pt-2">
               <MaintenanceList
                tasks={bus.maintenanceSchedule}
                onTaskToggle={onTaskToggle ? (taskId, completed) => onTaskToggle(bus.id, taskId, completed) : undefined}
                isReadOnly={!canEdit || isBusDisabled}
              />
            </AccordionContent>
          </AccordionItem>

          {!isParentView && (
            <AccordionItem value="students">
                <AccordionTrigger className="rounded-md bg-muted/50 px-4 py-2 text-sm font-semibold hover:no-underline">
                <div className="flex items-center gap-2">
                    <Users className="h-4 w-4" />
                    <span>{bus.students?.length || 0} Students on this route</span>
                </div>
                </AccordionTrigger>
                <AccordionContent className="pt-2 px-1 space-y-2">
                {bus.students?.length > 0 ? (
                    bus.students.map((student: Student, index: number) => (
                      <div key={index} className="text-sm p-2 rounded-md bg-background flex justify-between items-start">
                        <div>
                          <p className="font-medium">{student.name}</p>
                          <p className="text-xs text-muted-foreground">Class: {student.class}</p>
                           <p className="text-xs text-muted-foreground">Pickup: {student.pickupStop}</p>
                           <p className="text-xs text-muted-foreground">Drop: {student.dropStop}</p>
                        </div>
                         <div className="flex items-center gap-1">
                            <Button variant="ghost" size="icon" className="h-7 w-7"><Phone className="h-4 w-4" /></Button>
                         </div>
                      </div>
                    ))
                ) : (
                    <p className="text-sm text-muted-foreground p-4 text-center">No students assigned.</p>
                )}
                </AccordionContent>
            </AccordionItem>
          )}

          <AccordionItem value="documents" className="border-b-0">
            <AccordionTrigger className="rounded-md bg-muted/50 px-4 py-2 text-sm font-semibold hover:no-underline">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4" />
                <span>Documents</span>
              </div>
            </AccordionTrigger>
            <AccordionContent className="pt-2 px-4">
              {bus.documents && Object.keys(bus.documents).length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {Object.entries(bus.documents).map(([name, url]) => <Button asChild variant="link" key={name}><a href={url} target="_blank" rel="noopener noreferrer">{name}</a></Button>)}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">No documents uploaded.</p>
              )}
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </CardContent>
      </Card>
    </motion.div>
  );
}

    
