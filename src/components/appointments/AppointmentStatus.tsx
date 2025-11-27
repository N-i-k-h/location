import { useEffect, useState } from 'react';
import { Appointment } from '../../lib/supabase';
import { LiveTrackingMap } from '../maps/LiveTrackingMap';
import { DoctorLocationUpdater } from './DoctorLocationUpdater';
import { Clock, CheckCircle, MapPin, User, AlertCircle } from 'lucide-react';

interface AppointmentStatusProps {
  appointment: Appointment;
  userType: 'patient' | 'doctor';
}

export const AppointmentStatus = ({ appointment, userType }: AppointmentStatusProps) => {
  const [timeElapsed, setTimeElapsed] = useState('');

  useEffect(() => {
    const updateTime = () => {
      const start = appointment.status === 'accepted'
        ? new Date(appointment.accepted_at!)
        : new Date(appointment.created_at);
      const now = new Date();
      const diff = now.getTime() - start.getTime();
      const minutes = Math.floor(diff / 60000);
      const seconds = Math.floor((diff % 60000) / 1000);
      setTimeElapsed(`${minutes}:${seconds.toString().padStart(2, '0')}`);
    };

    updateTime();
    const interval = setInterval(updateTime, 1000);

    return () => clearInterval(interval);
  }, [appointment]);

  const getStatusBadge = () => {
    if (appointment.status === 'pending') {
      return (
        <div className="inline-flex items-center gap-2 bg-yellow-100 text-yellow-800 px-4 py-2 rounded-full">
          <Clock className="h-4 w-4" />
          <span className="font-medium">Waiting for Doctor</span>
        </div>
      );
    }
    if (appointment.status === 'accepted') {
      return (
        <div className="inline-flex items-center gap-2 bg-green-100 text-green-800 px-4 py-2 rounded-full">
          <CheckCircle className="h-4 w-4" />
          <span className="font-medium">Doctor On The Way</span>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl shadow-lg p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-gray-900">
            {appointment.status === 'pending' ? 'Appointment Requested' : 'Active Appointment'}
          </h2>
          {getStatusBadge()}
        </div>

        {appointment.status === 'pending' && userType === 'patient' && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
            <div className="flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-blue-900">
                  Waiting for a doctor to accept your request
                </p>
                <p className="text-xs text-blue-700 mt-1">
                  If no doctor accepts within 5 minutes, you'll be able to make a new request
                </p>
              </div>
            </div>
          </div>
        )}

        {appointment.status === 'accepted' && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-6">
            <div className="flex items-start gap-3">
              <CheckCircle className="h-5 w-5 text-green-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-green-900">
                  Appointment Accepted! Doctor is on the way.
                </p>
                <p className="text-xs text-green-700 mt-1">
                  Please reach the location as soon as possible.
                </p>
              </div>
            </div>
          </div>
        )}

        <div className="grid md:grid-cols-2 gap-6 mb-6">
          <div>
            <div className="flex items-center gap-2 mb-4">
              <User className="h-5 w-5 text-gray-600" />
              <div>
                <p className="text-sm text-gray-600">
                  {userType === 'patient' ? 'Doctor' : 'Patient'}
                </p>
                <p className="font-medium text-gray-900">
                  {userType === 'patient'
                    ? appointment.doctor?.full_name || 'Waiting for assignment'
                    : appointment.patient?.full_name}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2 mb-4">
              <MapPin className="h-5 w-5 text-gray-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm text-gray-600">Patient Location</p>
                <p className="text-sm font-medium text-gray-900">
                  {appointment.patient_address}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-gray-600" />
              <div>
                <p className="text-sm text-gray-600">
                  {appointment.status === 'accepted' ? 'Time since accepted' : 'Time elapsed'}
                </p>
                <p className="text-sm font-medium text-gray-900 font-mono">{timeElapsed}</p>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-center bg-gray-50 rounded-lg p-6">
            <div className="text-center">
              <div className="text-4xl font-bold text-gray-900 mb-2">
                {appointment.status === 'pending' ? '⏱️' : '🚑'}
              </div>
              <p className="text-gray-600">
                {appointment.status === 'pending'
                  ? 'Finding available doctor'
                  : 'Doctor en route'}
              </p>
            </div>
          </div>
        </div>

        {appointment.status === 'accepted' && (
          <>
            <LiveTrackingMap
              appointmentId={appointment.id}
              patientLat={appointment.patient_lat}
              patientLng={appointment.patient_lng}
              userType={userType}
            />
            {userType === 'doctor' && <DoctorLocationUpdater appointmentId={appointment.id} />}
          </>
        )}
      </div>
    </div>
  );
};
