
export interface MaintenanceTask {
  id: string;
  task: string;
  dueDate: string;
  priority: 'High' | 'Medium' | 'Low' | string;
  completed: boolean;
}

export interface Bus {
  id: string;
  schoolId?: string; // Foreign key to the school
  busNumber: string;
  driver: string;
  capacity: number;
  model: string;
  engineType: 'diesel' | 'gasoline' | 'electric';
  mileage: number;
  averageDailyMileage: number;
  lastOilChange: string; // YYYY-MM-DD
  tireCondition: 'new' | 'good' | 'worn';
  insuranceExpiry: string; // YYYY-MM-DD
  inspectionCertificateExpiry: string; // YYYY-MM-DD
  maintenanceSchedule: MaintenanceTask[];
}
