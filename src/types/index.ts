

export interface Stop {
  name: string;
  lat: number;
  lng: number;
}

export interface Route {
  id: string;
  name: string;
  stops: Stop[];
}

export interface MaintenanceTask {
  id: string;
  task: string;
  dueDate: string;
  priority: 'High' | 'Medium' | 'Low' | string;
  completed: boolean;
}

export interface Student {
  id: string;
  name: string;
  class: string;
  // parentUserId: string; // This can be implicitly linked via the parent document
  parentContact: string;
  emergencyContact: string;
  pickupStop: Stop;
  notes?: string;

  // Fields for creating parent user accounts
  parentEmail?: string;
  password?: string; // This should not be stored long-term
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
    plan?: 'free' | 'pro_monthly' | 'pro_yearly';
    subscriptionId?: string;
    subscriptionStatus?: 'active' | 'cancelled' | 'expired';
    subscriptionEndDate?: string; // ISO String
}

export interface TripLog {
    tripId: string;
    startTime: string; // ISO String
    endTime?: string; // ISO String
    status: 'ongoing' | 'completed' | 'cancelled';
}

export interface AttendanceEntry {
    studentId: string;
    status: 'checked-in' | 'checked-out';
    timestamp: string; // ISO String
}

export interface AttendanceLog {
    logId: string;
    tripId: string;
    entries: AttendanceEntry[];
}


export interface Bus {
  id: string; // Corresponds to Firestore document ID
  schoolId: string; 
  
  // Vehicle Management Fields
  regNo: string;
  vin?: string;
  model: string;
  brand: string;
  chassisNumber?: string;
  purchaseDate?: string; // ISO String
  taxDueDate?: string; // ISO String
  insurancePolicyNo?: string;
  insuranceCompany?: string;
  insuranceExpiry: string; // ISO String
  fitnessExpiry: string; // ISO String
  driverAssigned?: string; // Driver's user ID or name
  documents?: { [key: string]: string }; // Map of document name to storage URL
  photos?: string[]; // URLs to vehicle photos

  // Core properties from previous model
  capacity: number;
  mileage: number;
  
  // Tracking & Status Fields
  assignedRouteId?: string;
  liveLocation?: {
      lat: number;
      lng: number;
      timestamp: string;
  };
  activeTripId?: string;
  status: 'active' | 'disabled' | 'in_trip' | 'emergency';
  
  // Student & Driver access fields
  driverEmail: string; // Used for driver login
  students: string[]; // Array of student IDs assigned to this bus
  
  // Maintenance
  maintenanceSchedule: MaintenanceTask[];
}
