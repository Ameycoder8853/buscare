
export interface MaintenanceTask {
  id: string;
  task: string;
  dueDate: string;
  priority: 'High' | 'Medium' | 'Low' | string;
  completed: boolean;
}

export interface Student {
  name: string;
  parentEmail: string;
}

export interface Bus {
  id: string;
  schoolId?: string; // Foreign key to the school
  busNumber: string;
  driver: string;
  driverPhoneNumber: string;
  driverLicenseExpiry: string; // YYYY-MM-DD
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
  students: Student[];
  busStops: string[];
}
