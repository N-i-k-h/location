# Doctor-Patient Appointment System

A real-time appointment booking system with live location tracking, built with React, TypeScript, Supabase, and Leaflet maps.

## Features

### Patient Features
- Register and login with email/password
- Book appointments by selecting location on map
- Real-time appointment status updates
- 5-minute timeout if no doctor accepts
- Live tracking of doctor location when appointment is accepted
- View appointment history

### Doctor Features
- Register and login with email/password
- View pending appointment requests with patient location
- Accept appointments with live countdown timer
- Share real-time location with patient during active appointment
- View appointment history

### System Features
- Real-time updates using Supabase Realtime
- Interactive maps with Leaflet
- Automatic location tracking
- Appointment timeout mechanism (5 minutes)
- Row Level Security (RLS) for data protection

## Tech Stack

- **Frontend**: React 18, TypeScript, Vite
- **Styling**: Tailwind CSS
- **Database**: Supabase (PostgreSQL)
- **Authentication**: Supabase Auth
- **Maps**: Leaflet, React-Leaflet
- **Icons**: Lucide React
- **Real-time**: Supabase Realtime subscriptions

## Project Structure

```
project/
├── src/
│   ├── components/
│   │   ├── auth/
│   │   │   ├── Login.tsx              # Login page
│   │   │   └── Register.tsx           # Registration page with user type selection
│   │   ├── patient/
│   │   │   └── PatientDashboard.tsx   # Patient main dashboard
│   │   ├── doctor/
│   │   │   └── DoctorDashboard.tsx    # Doctor main dashboard
│   │   ├── appointments/
│   │   │   ├── PendingAppointments.tsx      # Doctor view of pending requests
│   │   │   ├── AppointmentStatus.tsx        # Current appointment status
│   │   │   ├── AppointmentHistory.tsx       # Past appointments
│   │   │   └── DoctorLocationUpdater.tsx    # Live location tracking component
│   │   └── maps/
│   │       ├── LocationPicker.tsx     # Patient location selection
│   │       └── LiveTrackingMap.tsx    # Real-time tracking map
│   ├── contexts/
│   │   └── AuthContext.tsx            # Authentication context and hooks
│   ├── lib/
│   │   └── supabase.ts                # Supabase client and TypeScript types
│   ├── App.tsx                        # Main app component with routing logic
│   ├── main.tsx                       # Application entry point
│   └── index.css                      # Global styles
├── .env                               # Environment variables (Supabase credentials)
├── package.json
├── tsconfig.json
├── vite.config.ts
└── tailwind.config.js
```

## Database Schema

### Tables

#### `profiles`
- Extends Supabase auth.users with additional information
- Fields: id, full_name, user_type (patient/doctor), phone, timestamps

#### `appointments`
- Stores all appointment requests and their status
- Fields: id, patient_id, doctor_id, status, patient location (lat/lng/address), timestamps
- Status: pending, accepted, completed, cancelled, timeout
- Automatic timeout after 5 minutes if not accepted

#### `doctor_locations`
- Real-time tracking of doctor locations during active appointments
- Fields: id, doctor_id, appointment_id, lat, lng, updated_at

### Security (Row Level Security)

All tables have RLS enabled with policies ensuring:
- Users can only access their own data
- Patients can view their appointments
- Doctors can view pending appointments and their assigned appointments
- Location data is shared only between patient and doctor in active appointments

## Setup Instructions

### Prerequisites
- Node.js 18+ installed
- Supabase account (already configured)

### Installation

1. **Install Dependencies**
   ```bash
   npm install
   ```

2. **Environment Variables**
   The `.env` file is already configured with your Supabase credentials:
   ```
   VITE_SUPABASE_URL=your_supabase_url
   VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
   ```

3. **Database Setup**
   The database schema has already been applied with the migration. It includes:
   - Three tables: profiles, appointments, doctor_locations
   - Row Level Security policies
   - Automatic triggers for timestamps
   - Indexes for performance

### Running the Application

1. **Development Mode**
   ```bash
   npm run dev
   ```
   The app will run on `http://localhost:5173`

2. **Production Build**
   ```bash
   npm run build
   npm run preview
   ```

## Usage Guide

### For Patients

1. **Register**
   - Select "Patient" user type
   - Fill in name, email, password, and phone
   - Click Register

2. **Book Appointment**
   - Click "Choose Location" button
   - Allow browser location access or manually select on map
   - Confirm location to book appointment
   - Wait for doctor to accept (max 5 minutes)

3. **During Appointment**
   - View doctor's real-time location on map
   - See estimated distance and arrival time
   - Status updates automatically

4. **View History**
   - Click "History" tab to see past appointments

### For Doctors

1. **Register**
   - Select "Doctor" user type
   - Fill in name, email, password, and phone
   - Click Register

2. **Accept Appointments**
   - View pending requests with patient location
   - See countdown timer (5 minutes)
   - Click "Accept Appointment" to start

3. **During Appointment**
   - Your location is automatically shared with patient
   - View patient location on map
   - Navigate to patient location

4. **View History**
   - Click "History" tab to see past appointments

## Key Features Explained

### 5-Minute Timeout
- When a patient books an appointment, doctors have 5 minutes to accept
- A countdown timer shows remaining time
- If no doctor accepts within 5 minutes, status changes to "timeout"
- Patient receives notification and can book new appointment

### Real-time Location Tracking
- Once doctor accepts, their location is tracked automatically
- Location updates every few seconds using browser geolocation
- Patient sees doctor's live position on map
- Distance calculation shows how far doctor is

### Real-time Updates
- All status changes happen in real-time using Supabase subscriptions
- No need to refresh the page
- Instant notifications when appointment is accepted

### Security
- All user data is protected with Row Level Security
- Users can only access their own data
- Location sharing only during active appointments
- Secure authentication with Supabase Auth

## API Integration Points

### Supabase Functions Used
- `supabase.auth.signUp()` - User registration
- `supabase.auth.signInWithPassword()` - User login
- `supabase.auth.signOut()` - User logout
- `supabase.from('table').select()` - Query data
- `supabase.from('table').insert()` - Create records
- `supabase.from('table').update()` - Update records
- `supabase.channel().on()` - Real-time subscriptions

### External APIs
- OpenStreetMap Nominatim - Reverse geocoding (coordinates to address)
- Browser Geolocation API - User location tracking

## Troubleshooting

### Location Not Working
- Ensure browser has location permissions enabled
- Check if HTTPS is enabled (required for geolocation)
- Try "Use Current Location" button

### Real-time Updates Not Working
- Check internet connection
- Verify Supabase credentials in .env
- Check browser console for errors

### Build Errors
- Run `npm install` to ensure all dependencies are installed
- Clear node_modules and reinstall if needed
- Check TypeScript errors with `npm run typecheck`

## Development Commands

```bash
npm run dev          # Start development server
npm run build        # Build for production
npm run preview      # Preview production build
npm run lint         # Run ESLint
npm run typecheck    # Check TypeScript types
```

## Future Enhancements

- Add in-app messaging between doctor and patient
- Implement payment integration
- Add appointment scheduling for future dates
- Doctor availability calendar
- Patient medical history
- Push notifications
- Multiple appointment types
- Rating and review system

## License

This project is private and confidential.
