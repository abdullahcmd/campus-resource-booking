export type Role = 'student' | 'staff';

export type Resource = {
  id: string;
  name: string;
  building: string;
  floor: number;
  capacity: number;
  features: string[];
  description: string;
  status: 'available' | 'maintenance';
};

export const BOOKING_STATUSES = ['pending', 'confirmed', 'completed'] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export type Booking = {
  id: string;
  resourceId: string;
  resourceName: string;
  username: string;
  /** ISO 8601 */
  startTime: string;
  /** ISO 8601 */
  endTime: string;
  purpose: string;
  status: BookingStatus;
};

export type PageMeta = { page: number; limit: number; total: number; totalPages: number };
