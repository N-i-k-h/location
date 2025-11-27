import { useEffect, useState } from 'react';
import { supabase, Appointment } from '../../lib/supabase';
import { MapPin, Clock, User, CheckCircle } from 'lucide-react';
import { MapContainer, TileLayer, Marker } from 'react-leaflet';
import { Icon } from 'leaflet';
import 'leaflet/dist/leaflet.css';

interface PendingAppointmentsProps {
  onAccept: (appointmentId: string) => void;
}

const markerIcon = new Icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

export const PendingAppointments = ({ onAccept }: PendingAppointmentsProps) => {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadPendingAppointments();

    const channel = supabase
      .channel('pending-appointments')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'appointments',
        },
        () => {
          loadPendingAppointments();
        }
      )
      .subscribe();

    const interval = setInterval(() => {
      checkTimeouts();
    }, 10000);

    return () => {
      supabase.removeChannel(channel);
      clearInterval(interval);
    };
  }, []);

  const loadPendingAppointments = async () => {
    setLoading(true);
    const { data } = await supabase
      .from('appointments')
      .select(`
        *,
        patient:profiles!appointments_patient_id_fkey(*)
      `)
      .eq('status', 'pending')
      .order('created_at', { ascending: false });

    setAppointments(data || []);
    setLoading(false);
  };

  const checkTimeouts = async () => {
    const now = new Date();
    const timeoutIds = appointments
      .filter((apt) => new Date(apt.timeout_at) <= now)
      .map((apt) => apt.id);

    if (timeoutIds.length > 0) {
      await supabase
        .from('appointments')
        .update({ status: 'timeout' })
        .in('id', timeoutIds);

      loadPendingAppointments();
    }
  };

  const getTimeRemaining = (timeoutAt: string) => {
    const remaining = new Date(timeoutAt).getTime() - Date.now();
    const minutes = Math.floor(remaining / 60000);
    const seconds = Math.floor((remaining % 60000) / 1000);
    return remaining > 0 ? `${minutes}:${seconds.toString().padStart(2, '0')}` : 'Expired';
  };

  if (loading) {
    return (
      <div className="bg-white rounded-2xl shadow-lg p-8">
        <p className="text-center text-gray-600">Loading pending appointments...</p>
      </div>
    );
  }

  if (appointments.length === 0) {
    return (
      <div className="bg-white rounded-2xl shadow-lg p-8">
        <p className="text-center text-gray-600">No pending appointment requests</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {appointments.map((appointment) => (
        <div key={appointment.id} className="bg-white rounded-2xl shadow-lg p-6">
          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <User className="h-5 w-5 text-gray-600" />
                <div>
                  <p className="font-medium text-gray-900">
                    {appointment.patient?.full_name}
                  </p>
                  <p className="text-sm text-gray-600">{appointment.patient?.phone}</p>
                </div>
              </div>

              <div className="flex items-start gap-2 mb-4">
                <MapPin className="h-5 w-5 text-gray-600 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-gray-700">Location</p>
                  <p className="text-sm text-gray-600">{appointment.patient_address}</p>
                </div>
              </div>

              <div className="flex items-center gap-2 mb-4">
                <Clock className="h-5 w-5 text-gray-600" />
                <div>
                  <p className="text-sm font-medium text-gray-700">Time Remaining</p>
                  <p className="text-sm text-red-600 font-mono">
                    {getTimeRemaining(appointment.timeout_at)}
                  </p>
                </div>
              </div>

              <button
                onClick={() => onAccept(appointment.id)}
                className="w-full bg-green-600 text-white py-3 rounded-lg font-medium hover:bg-green-700 transition-colors flex items-center justify-center gap-2"
              >
                <CheckCircle className="h-5 w-5" />
                Accept Appointment
              </button>
            </div>

            <div className="h-64 rounded-lg overflow-hidden border-2 border-gray-300">
              <MapContainer
                center={[appointment.patient_lat, appointment.patient_lng]}
                zoom={15}
                style={{ height: '100%', width: '100%' }}
              >
                <TileLayer
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                />
                <Marker
                  position={[appointment.patient_lat, appointment.patient_lng]}
                  icon={markerIcon}
                />
              </MapContainer>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};
