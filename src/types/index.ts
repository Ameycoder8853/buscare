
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
  parentPhoneNumber: string;
  // This password is for the parent's account, not the student.
  // In a real-world app, this would be handled more securely,
  // likely by sending an invite link rather than setting a password directly.
  password?: string;
}

export interface Manager {
    id: string;
    schoolId: string;
    name: string;
    email: string;
}

export interface SchoolProfile {
    id: string;
    name: string;
    email: string;
    phone: string;
    address: string;
    city: string;
    district: string;
    pincode: string;
    principalName: string;
    principalPhoneNumber: string;
    photoURL?: string;

    // Subscription details
    plan?: 'free' | 'pro_monthly' | 'pro_yearly';
    subscriptionId?: string;
    subscriptionStatus?: 'active' | 'cancelled' | 'expired';
    subscriptionEndDate?: string; // ISO String
}

export interface Bus {
  id: string;
  schoolId?: string; // Foreign key to the school
  busNumber: string;
  driver: string;
  driverEmail: string;
  driverPhoneNumber: string;
  driverLicenseExpiry: string; // YYYY-MM-DD
  capacity: number;
  model: string;
  yearOfManufacturing: number;
  engineType: 'diesel' | 'gasoline' | 'electric';
  mileage: number; // in kilometers
  averageDailyMileage: number; // in kilometers
  lastOilChange: string; // YYYYY-MM-DD
  tireCondition: 'new' | 'good' | 'worn';
  insuranceExpiry: string; // YYYY-MM-DD
  inspectionCertificateExpiry: string; // YYYY-MM-DD
  maintenanceSchedule: MaintenanceTask[];
  students: Student[];
  busStops: string[];
  status: 'active' | 'disabled';
}
