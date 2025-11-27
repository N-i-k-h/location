import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { Navigation } from 'lucide-react';

interface DoctorLocationUpdaterProps {
  appointmentId: string;
}

export const DoctorLocationUpdater = ({ appointmentId }: DoctorLocationUpdaterProps) => {
  const { profile } = useAuth();
  const [isTracking, setIsTracking] = useState(false);
  const [watchId, setWatchId] = useState<number | null>(null);

  useEffect(() => {
    startTracking();
    return () => {
      stopTracking();
    };
  }, [appointmentId, profile?.id]);

  const startTracking = () => {
    if (!navigator.geolocation) {
      alert('Geolocation is not supported by your browser');
      return;
    }

    const id = navigator.geolocation.watchPosition(
      (position) => {
        updateLocation(position.coords.latitude, position.coords.longitude);
      },
      (error) => {
        console.error('Error tracking location:', error);
      },
      {
        enableHighAccuracy: true,
        maximumAge: 10000,
        timeout: 5000,
      }
    );

    setWatchId(id);
    setIsTracking(true);
  };

  const stopTracking = () => {
    if (watchId !== null) {
      navigator.geolocation.clearWatch(watchId);
      setWatchId(null);
      setIsTracking(false);
    }
  };

  const updateLocation = async (lat: number, lng: number) => {
    if (!profile?.id) return;

    try {
      const { error } = await supabase.from('doctor_locations').upsert(
        {
          doctor_id: profile.id,
          appointment_id: appointmentId,
          lat,
          lng,
        },
        {
          onConflict: 'doctor_id,appointment_id',
        }
      );

      if (error) throw error;
    } catch (error) {
      console.error('Error updating location:', error);
    }
  };

  return (
    <div className="mt-4 bg-blue-50 border border-blue-200 rounded-lg p-4">
      <div className="flex items-center gap-2">
        <Navigation className={`h-5 w-5 ${isTracking ? 'text-blue-600' : 'text-gray-400'}`} />
        <div>
          <p className="text-sm font-medium text-blue-900">
            {isTracking ? 'Live tracking active' : 'Location tracking disabled'}
          </p>
          <p className="text-xs text-blue-700">
            Your location is being shared with the patient in real-time
          </p>
        </div>
      </div>
    </div>
  );
};
