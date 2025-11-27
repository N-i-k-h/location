import { useEffect, useState } from 'react';
import { supabase, Appointment } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { Calendar, User, MapPin, Clock, CheckCircle, XCircle } from 'lucide-react';

interface AppointmentHistoryProps {
  userType: 'patient' | 'doctor';
}

export const AppointmentHistory = ({ userType }: AppointmentHistoryProps) => {
  const { profile } = useAuth();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadHistory();
  }, [profile?.id, userType]);

  const loadHistory = async () => {
    if (!profile?.id) return;

    setLoading(true);

    const query = supabase
      .from('appointments')
      .select(`
        *,
        patient:profiles!appointments_patient_id_fkey(*),
        doctor:profiles!appointments_doctor_id_fkey(*)
      `)
      .in('status', ['completed', 'cancelled', 'timeout'])
      .order('created_at', { ascending: false });

    if (userType === 'patient') {
      query.eq('patient_id', profile.id);
    } else {
      query.eq('doctor_id', profile.id);
    }

    const { data } = await query;
    setAppointments(data || []);
    setLoading(false);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="h-5 w-5 text-green-600" />;
      case 'cancelled':
        return <XCircle className="h-5 w-5 text-red-600" />;
      case 'timeout':
        return <Clock className="h-5 w-5 text-yellow-600" />;
      default:
        return null;
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'completed':
        return 'Completed';
      case 'cancelled':
        return 'Cancelled';
      case 'timeout':
        return 'No Doctor Available';
      default:
        return status;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-green-100 text-green-800';
      case 'cancelled':
        return 'bg-red-100 text-red-800';
      case 'timeout':
        return 'bg-yellow-100 text-yellow-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-2xl shadow-lg p-8">
        <p className="text-center text-gray-600">Loading appointment history...</p>
      </div>
    );
  }

  if (appointments.length === 0) {
    return (
      <div className="bg-white rounded-2xl shadow-lg p-8">
        <p className="text-center text-gray-600">No appointment history yet</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold text-gray-900">Appointment History</h2>
      {appointments.map((appointment) => (
        <div key={appointment.id} className="bg-white rounded-2xl shadow-lg p-6">
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center gap-2">
              {getStatusIcon(appointment.status)}
              <span
                className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(
                  appointment.status
                )}`}
              >
                {getStatusText(appointment.status)}
              </span>
            </div>
            <div className="flex items-center gap-2 text-gray-600">
              <Calendar className="h-4 w-4" />
              <span className="text-sm">{formatDate(appointment.created_at)}</span>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div className="flex items-center gap-2">
              <User className="h-5 w-5 text-gray-600" />
              <div>
                <p className="text-sm text-gray-600">
                  {userType === 'patient' ? 'Doctor' : 'Patient'}
                </p>
                <p className="font-medium text-gray-900">
                  {userType === 'patient'
                    ? appointment.doctor?.full_name || 'Not assigned'
                    : appointment.patient?.full_name}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2">
              <MapPin className="h-5 w-5 text-gray-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm text-gray-600">Location</p>
                <p className="text-sm font-medium text-gray-900">
                  {appointment.patient_address}
                </p>
              </div>
            </div>
          </div>

          {appointment.accepted_at && (
            <div className="mt-4 pt-4 border-t border-gray-200">
              <div className="flex items-center gap-4 text-sm text-gray-600">
                <span>Accepted: {formatDate(appointment.accepted_at)}</span>
                {appointment.completed_at && (
                  <span>Completed: {formatDate(appointment.completed_at)}</span>
                )}
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
};
