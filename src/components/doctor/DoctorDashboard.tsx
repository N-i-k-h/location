import { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { supabase, Appointment } from '../../lib/supabase';
import { Stethoscope, LogOut, History, Clock } from 'lucide-react';
import { PendingAppointments } from '../appointments/PendingAppointments';
import { AppointmentStatus } from '../appointments/AppointmentStatus';
import { AppointmentHistory } from '../appointments/AppointmentHistory';

export const DoctorDashboard = () => {
  const { profile, signOut } = useAuth();
  const [view, setView] = useState<'pending' | 'current' | 'history'>('pending');
  const [currentAppointment, setCurrentAppointment] = useState<Appointment | null>(null);

  useEffect(() => {
    loadCurrentAppointment();

    const channel = supabase
      .channel('doctor-appointments')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'appointments',
          filter: `doctor_id=eq.${profile?.id}`,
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
        patient:profiles!appointments_patient_id_fkey(*)
      `)
      .eq('doctor_id', profile.id)
      .eq('status', 'accepted')
      .order('accepted_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    setCurrentAppointment(data);
    if (data) {
      setView('current');
    }
  };

  const handleAcceptAppointment = async (appointmentId: string) => {
    try {
      const { error } = await supabase
        .from('appointments')
        .update({
          doctor_id: profile?.id,
          status: 'accepted',
          accepted_at: new Date().toISOString(),
        })
        .eq('id', appointmentId);

      if (error) throw error;

      await loadCurrentAppointment();
    } catch (error) {
      console.error('Error accepting appointment:', error);
      alert('Failed to accept appointment');
    }
  };

  // --- NEW: mark appointment as completed ---
  const handleCompleteAppointment = async (appointmentId: string) => {
    try {
      const { error } = await supabase
        .from('appointments')
        .update({
          status: 'completed',
          completed_at: new Date().toISOString(),
        })
        .eq('id', appointmentId);

      if (error) throw error;

      // refresh current appointment list and switch to history
      await loadCurrentAppointment();
      setView('history');
    } catch (error) {
      console.error('Error completing appointment:', error);
      alert('Failed to mark appointment as completed');
    }
  };
  // --- end new code ---

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-teal-50">
      <div className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Dr. {profile?.full_name}
            </h1>
            <p className="text-gray-600 text-sm">Doctor Dashboard</p>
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
            onClick={() => setView('pending')}
            disabled={!!currentAppointment}
            className={`flex items-center gap-2 px-6 py-3 rounded-lg font-medium transition-all ${
              view === 'pending'
                ? 'bg-green-600 text-white shadow-lg'
                : 'bg-white text-gray-700 hover:bg-gray-50'
            } ${currentAppointment ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            <Stethoscope className="h-5 w-5" />
            Pending Requests
          </button>
          <button
            onClick={() => setView('current')}
            disabled={!currentAppointment}
            className={`flex items-center gap-2 px-6 py-3 rounded-lg font-medium transition-all ${
              view === 'current'
                ? 'bg-green-600 text-white shadow-lg'
                : 'bg-white text-gray-700 hover:bg-gray-50'
            } ${!currentAppointment ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            <Clock className="h-5 w-5" />
            Active Appointment
          </button>
          <button
            onClick={() => setView('history')}
            className={`flex items-center gap-2 px-6 py-3 rounded-lg font-medium transition-all ${
              view === 'history'
                ? 'bg-green-600 text-white shadow-lg'
                : 'bg-white text-gray-700 hover:bg-gray-50'
            }`}
          >
            <History className="h-5 w-5" />
            History
          </button>
        </div>

        {view === 'pending' && !currentAppointment && (
          <PendingAppointments onAccept={handleAcceptAppointment} />
        )}

        {view === 'current' && currentAppointment && (
          <>
            <AppointmentStatus appointment={currentAppointment} userType="doctor" />

            {/* NEW: Mark as completed button */}
            <div className="mt-4">
              <button
                onClick={() => handleCompleteAppointment(currentAppointment.id)}
                className="px-4 py-2 bg-green-700 text-white rounded-md hover:bg-green-800 transition"
              >
                Mark as completed
              </button>
            </div>
          </>
        )}

        {view === 'history' && <AppointmentHistory userType="doctor" />}
      </div>
    </div>
  );
};
