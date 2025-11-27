import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type UserType = 'patient' | 'doctor';

export interface Profile {
  id: string;
  full_name: string;
  user_type: UserType;
  phone?: string;
  created_at: string;
  updated_at: string;
}

export interface Appointment {
  id: string;
  patient_id: string;
  doctor_id?: string;
  status: 'pending' | 'accepted' | 'completed' | 'cancelled' | 'timeout';
  patient_lat: number;
  patient_lng: number;
  patient_address?: string;
  created_at: string;
  accepted_at?: string;
  completed_at?: string;
  timeout_at: string;
  patient?: Profile;
  doctor?: Profile;
}

export interface DoctorLocation {
  id: string;
  doctor_id: string;
  appointment_id: string;
  lat: number;
  lng: number;
  updated_at: string;
}
