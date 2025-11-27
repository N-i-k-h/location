import { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { supabase, Appointment } from '../../lib/supabase';
import { MapPin, Clock, LogOut, History } from 'lucide-react';
import { LocationPicker } from '../maps/LocationPicker';
import { AppointmentStatus } from '../appointments/AppointmentStatus';
import { AppointmentHistory } from '../appointments/AppointmentHistory';

export const PatientDashboard = () => {
  const { profile, signOut } = useAuth();
  const [view, setView] = useState<'book' | 'current' | 'history'>('book');
  const [currentAppointment, setCurrentAppointment] = useState<Appointment | null>(null);
  const [showLocationPicker, setShowLocationPicker] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadCurrentAppointment();

    const channel = supabase
      .channel('patient-appointments')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'appointments',
          filter: `patient_id=eq.${profile?.id}`,
        },
        () => {
          loadCurrentAppointment();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [profile?.id]);

  const loadCurrentAppointment = async () => {
    if (!profile?.id) return;

    const { data } = await supabase
      .from('appointments')
      .select(`
        *,
        doctor:profiles!appointments_doctor_id_fkey(*)
      `)
      .eq('patient_id', profile.id)
      .in('status', ['pending', 'accepted'])
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    setCurrentAppointment(data);
    if (data) {
      setView('current');
    }
  };

  const handleBookAppointment = async (lat: number, lng: number, address: string) => {
    setLoading(true);
    try {
      const { error } = await supabase.from('appointments').insert({
        patient_id: profile?.id,
        patient_lat: lat,
        patient_lng: lng,
        patient_address: address,
        status: 'pending',
      });

      if (error) throw error;

      setShowLocationPicker(false);
      await loadCurrentAppointment();
    } catch (error) {
      console.error('Error booking appointment:', error);
      alert('Failed to book appointment');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-cyan-50">
      <div className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Welcome, {profile?.full_name}
            </h1>
            <p className="text-gray-600 text-sm">Patient Dashboard</p>
          </div>
          <button
            onClick={signOut}
            className="flex items-center gap-2 px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <LogOut className="h-5 w-5" />
            Sign Out
          </button>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="flex gap-4 mb-6">
          <button
            onClick={() => setView('book')}
            disabled={!!currentAppointment}
            className={`flex items-center gap-2 px-6 py-3 rounded-lg font-medium transition-all ${
              view === 'book'
                ? 'bg-blue-600 text-white shadow-lg'
                : 'bg-white text-gray-700 hover:bg-gray-50'
            } ${currentAppointment ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            <MapPin className="h-5 w-5" />
            Book Appointment
          </button>
          <button
            onClick={() => setView('current')}
            disabled={!currentAppointment}
            className={`flex items-center gap-2 px-6 py-3 rounded-lg font-medium transition-all ${
              view === 'current'
                ? 'bg-blue-600 text-white shadow-lg'
                : 'bg-white text-gray-700 hover:bg-gray-50'
            } ${!currentAppointment ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            <Clock className="h-5 w-5" />
            Current Appointment
          </button>
          <button
            onClick={() => setView('history')}
            className={`flex items-center gap-2 px-6 py-3 rounded-lg font-medium transition-all ${
              view === 'history'
                ? 'bg-blue-600 text-white shadow-lg'
                : 'bg-white text-gray-700 hover:bg-gray-50'
            }`}
          >
            <History className="h-5 w-5" />
            History
          </button>
        </div>

        {view === 'book' && !currentAppointment && (
          <div className="bg-white rounded-2xl shadow-lg p-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">
              Book an Appointment
            </h2>
            <p className="text-gray-600 mb-6">
              Select your location to request a doctor visit
            </p>

            {!showLocationPicker ? (
              <button
                onClick={() => setShowLocationPicker(true)}
                className="flex items-center gap-2 bg-blue-600 text-white px-6 py-3 rounded-lg font-medium hover:bg-blue-700 transition-colors"
              >
                <MapPin className="h-5 w-5" />
                Choose Location
              </button>
            ) : (
              <LocationPicker
                onLocationSelect={handleBookAppointment}
                loading={loading}
                onCancel={() => setShowLocationPicker(false)}
              />
            )}
          </div>
        )}

        {view === 'current' && currentAppointment && (
          <AppointmentStatus appointment={currentAppointment} userType="patient" />
        )}

        {view === 'history' && <AppointmentHistory userType="patient" />}
      </div>
    </div>
  );
};
