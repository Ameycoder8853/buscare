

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
  id: string; // Unique ID for the student
  name: string;
  class: string;
  parentUserId: string; // Links to the parent's Firebase Auth UID
  parentContact: string;
  emergencyContact: string;
  pickupStop: Stop;
  notes?: string;
  // For authentication purposes when creating parent accounts
  parentEmail?: string;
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
  id: string; // vehicleId
  schoolId: string; 
  regNo: string;
  model: string;
  brand: string;
  insuranceExpiry: string; // YYYY-MM-DD
  fitnessExpiry: string; // YYYY-MM-DD
  driverAssigned: string; // Driver's user ID
  documents?: { [key: string]: string }; // Map of document name to storage URL
  
  // Merged from previous structure
  capacity: number;
  yearOfManufacturing: number;
  mileage: number;
  
  // New tracking fields
  assignedRouteId?: string;
  liveLocation?: {
      lat: number;
      lng: number;
      timestamp: string;
  };
  activeTripId?: string;
  
  // Existing fields that are still relevant
  driverEmail: string; // For login purposes
  status: 'active' | 'disabled' | 'in_trip' | 'emergency';
  students: string[]; // Array of student IDs
  maintenanceSchedule: MaintenanceTask[];
}
