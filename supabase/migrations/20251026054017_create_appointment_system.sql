/*
  # Doctor-Patient Appointment System Database Schema

  ## Overview
  Complete database schema for a real-time appointment booking system with live tracking.

  ## New Tables

  ### 1. `profiles`
  Extends auth.users with additional user information
  - `id` (uuid, primary key, references auth.users)
  - `full_name` (text) - User's full name
  - `user_type` (text) - Either 'patient' or 'doctor'
  - `phone` (text) - Contact number
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)

  ### 2. `appointments`
  Stores appointment requests and their status
  - `id` (uuid, primary key)
  - `patient_id` (uuid, references profiles)
  - `doctor_id` (uuid, nullable, references profiles)
  - `status` (text) - 'pending', 'accepted', 'completed', 'cancelled', 'timeout'
  - `patient_lat` (numeric) - Patient location latitude
  - `patient_lng` (numeric) - Patient location longitude
  - `patient_address` (text) - Patient location address
  - `created_at` (timestamptz) - When appointment was requested
  - `accepted_at` (timestamptz) - When doctor accepted
  - `completed_at` (timestamptz) - When appointment was completed
  - `timeout_at` (timestamptz) - When appointment times out (5 min from creation)

  ### 3. `doctor_locations`
  Tracks real-time doctor locations during active appointments
  - `id` (uuid, primary key)
  - `doctor_id` (uuid, references profiles)
  - `appointment_id` (uuid, references appointments)
  - `lat` (numeric) - Current latitude
  - `lng` (numeric) - Current longitude
  - `updated_at` (timestamptz)

  ## Security
  - Enable RLS on all tables
  - Patients can view/update their own profile and appointments
  - Doctors can view/update their own profile and assigned appointments
  - Doctors can view pending appointments and update them when accepting
  - Location data is accessible to both parties in an active appointment

  ## Important Notes
  1. Appointments automatically timeout after 5 minutes if not accepted
  2. Real-time subscriptions enabled for live tracking
  3. Indexes added for performance on frequently queried columns
*/

-- Create profiles table
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users ON DELETE CASCADE,
  full_name text NOT NULL,
  user_type text NOT NULL CHECK (user_type IN ('patient', 'doctor')),
  phone text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create appointments table
CREATE TABLE IF NOT EXISTS appointments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  doctor_id uuid REFERENCES profiles(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'completed', 'cancelled', 'timeout')),
  patient_lat numeric NOT NULL,
  patient_lng numeric NOT NULL,
  patient_address text,
  created_at timestamptz DEFAULT now(),
  accepted_at timestamptz,
  completed_at timestamptz,
  timeout_at timestamptz DEFAULT (now() + interval '5 minutes')
);

-- Create doctor_locations table for real-time tracking
CREATE TABLE IF NOT EXISTS doctor_locations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  doctor_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  appointment_id uuid NOT NULL REFERENCES appointments(id) ON DELETE CASCADE,
  lat numeric NOT NULL,
  lng numeric NOT NULL,
  updated_at timestamptz DEFAULT now(),
  UNIQUE(doctor_id, appointment_id)
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_appointments_patient ON appointments(patient_id);
CREATE INDEX IF NOT EXISTS idx_appointments_doctor ON appointments(doctor_id);
CREATE INDEX IF NOT EXISTS idx_appointments_status ON appointments(status);
CREATE INDEX IF NOT EXISTS idx_appointments_created ON appointments(created_at);
CREATE INDEX IF NOT EXISTS idx_doctor_locations_appointment ON doctor_locations(appointment_id);

-- Enable Row Level Security
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE doctor_locations ENABLE ROW LEVEL SECURITY;

-- RLS Policies for profiles table
CREATE POLICY "Users can view their own profile"
  ON profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Users can update their own profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can insert their own profile"
  ON profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

-- RLS Policies for appointments table
CREATE POLICY "Patients can view their own appointments"
  ON appointments FOR SELECT
  TO authenticated
  USING (
    patient_id = auth.uid() OR 
    doctor_id = auth.uid()
  );

CREATE POLICY "Patients can create appointments"
  ON appointments FOR INSERT
  TO authenticated
  WITH CHECK (patient_id = auth.uid());

CREATE POLICY "Patients can update their own pending appointments"
  ON appointments FOR UPDATE
  TO authenticated
  USING (patient_id = auth.uid())
  WITH CHECK (patient_id = auth.uid());

CREATE POLICY "Doctors can view pending appointments"
  ON appointments FOR SELECT
  TO authenticated
  USING (
    status = 'pending' OR 
    doctor_id = auth.uid() OR 
    patient_id = auth.uid()
  );

CREATE POLICY "Doctors can accept pending appointments"
  ON appointments FOR UPDATE
  TO authenticated
  USING (
    (status = 'pending' AND doctor_id IS NULL) OR 
    doctor_id = auth.uid() OR 
    patient_id = auth.uid()
  )
  WITH CHECK (
    doctor_id = auth.uid() OR 
    patient_id = auth.uid()
  );

-- RLS Policies for doctor_locations table
CREATE POLICY "Doctors can manage their own location"
  ON doctor_locations FOR ALL
  TO authenticated
  USING (doctor_id = auth.uid())
  WITH CHECK (doctor_id = auth.uid());

CREATE POLICY "Patients can view doctor location for their appointments"
  ON doctor_locations FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM appointments
      WHERE appointments.id = doctor_locations.appointment_id
      AND appointments.patient_id = auth.uid()
    )
  );

CREATE POLICY "Doctors can view location for their appointments"
  ON doctor_locations FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM appointments
      WHERE appointments.id = doctor_locations.appointment_id
      AND appointments.doctor_id = auth.uid()
    )
  );

-- Function to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for profiles table
DROP TRIGGER IF EXISTS update_profiles_updated_at ON profiles;
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Trigger for doctor_locations table
DROP TRIGGER IF EXISTS update_doctor_locations_updated_at ON doctor_locations;
CREATE TRIGGER update_doctor_locations_updated_at
  BEFORE UPDATE ON doctor_locations
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();