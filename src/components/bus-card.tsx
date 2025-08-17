
'use client';

import type { Bus, Student } from '@/types';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { MaintenanceList } from '@/components/maintenance-list';
import { BusFront, Calendar, MoreVertical, Thermometer, User, Users, Phone, MapPin, ShieldCheck, FileText, Mail, AlertTriangle, GanttChartSquare } from 'lucide-react';
import { Badge } from './ui/badge';
import { format } from 'date-fns';
import { Alert, AlertDescription } from './ui/alert';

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
  const canEdit = (viewMode === 'school' || viewMode === 'driver') && !isBusDisabled;
  const canDelete = viewMode === 'school';
  const isParentView = viewMode === 'parent';

  return (
    <Card className={`flex flex-col overflow-hidden transition-all hover:shadow-lg ${isBusDisabled ? 'bg-muted/50 border-dashed' : ''}`}>
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div>
           <div className="flex items-center gap-2">
            <CardTitle className="font-headline text-xl">{bus.busNumber} - {bus.model}</CardTitle>
            {isBusDisabled && <Badge variant="destructive">Disabled</Badge>}
          </div>
          <div className="flex items-center gap-2">
            <User className="h-4 w-4 text-muted-foreground" /> 
            <CardDescription>Driver: {bus.driver || 'N/A'}</CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Phone className="h-4 w-4 text-muted-foreground" /> 
            <CardDescription>{bus.driverPhoneNumber || 'N/A'}</CardDescription>
          </div>
        </div>
        {(canDelete) && (
            <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8 flex-shrink-0">
                <MoreVertical className="h-4 w-4" />
                <span className="sr-only">More options</span>
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
                {canEdit && onEdit && <DropdownMenuItem onClick={() => onEdit(bus)}>Edit</DropdownMenuItem>}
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
                    This bus is temporarily disabled in the app because the school's subscription has expired. It will be re-enabled once the subscription is renewed.
                </AlertDescription>
            </Alert>
        )}
        <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
          <div className="flex items-center gap-2 text-muted-foreground">
            <Users className="h-4 w-4" /> <span className="text-foreground">{bus.capacity} Seats</span>
          </div>
           <div className="flex items-center gap-2 text-muted-foreground">
            <GanttChartSquare className="h-4 w-4" /> <span className="text-foreground">MFG: {bus.yearOfManufacturing}</span>
          </div>
          <div className="flex items-center gap-2 text-muted-foreground">
            <BusFront className="h-4 w-4" /> <span className="text-foreground">{bus.mileage.toLocaleString()} km</span>
          </div>
          <div className="flex items-center gap-2 text-muted-foreground capitalize">
            <Thermometer className="h-4 w-4" /> <span className="text-foreground">{bus.engineType}</span>
          </div>
          <div className="flex items-center gap-2 text-muted-foreground capitalize">
            <User className="h-4 w-4" /> <span className="text-foreground">{bus.tireCondition} Tires</span>
          </div>
          <div className="flex items-center gap-2 text-muted-foreground">
            <FileText className="h-4 w-4" /> <span className="text-foreground">License Exp: {bus.driverLicenseExpiry ? format(new Date(bus.driverLicenseExpiry), 'MM/dd/yy') : 'N/A'}</span>
          </div>
           <div className="flex items-center gap-2 text-muted-foreground">
            <ShieldCheck className="h-4 w-4" /> <span className="text-foreground">Inspect Exp: {bus.inspectionCertificateExpiry ? format(new Date(bus.inspectionCertificateExpiry), 'MM/dd/yy') : 'N/A'}</span>
          </div>
        </div>

        <Accordion type="multiple" className="w-full" defaultValue={['maintenance']} disabled={isBusDisabled}>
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
                    <span>{bus.students?.length || 0} Students</span>
                </div>
                </AccordionTrigger>
                <AccordionContent className="pt-2 px-4 space-y-2">
                {bus.students?.length > 0 ? (
                    bus.students.map((student: Student, index: number) => (
                    <div key={index} className="text-sm flex justify-between items-center">
                        <span>{student.name}</span>
                        <div className="flex items-center gap-1 text-muted-foreground">
                        <Mail className="h-3 w-3" />
                        <span>{student.parentEmail}</span>
                        </div>
                    </div>
                    ))
                ) : (
                    <p className="text-sm text-muted-foreground">No students assigned.</p>
                )}
                </AccordionContent>
            </AccordionItem>
          )}
          <AccordionItem value="bus-stops" className="border-b-0">
            <AccordionTrigger className="rounded-md bg-muted/50 px-4 py-2 text-sm font-semibold hover:no-underline">
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4" />
                <span>{bus.busStops?.length || 0} Bus Stops</span>
              </div>
            </AccordionTrigger>
            <AccordionContent className="pt-2 px-4">
              {bus.busStops?.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {bus.busStops.map(stop => <Badge key={stop} variant="outline">{stop}</Badge>)}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">No bus stops assigned.</p>
              )}
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </CardContent>
    </Card>
  );
}
