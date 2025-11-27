import { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import { Icon } from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { supabase, DoctorLocation } from '../../lib/supabase';
import { Navigation } from 'lucide-react';

const patientIcon = new Icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

const doctorIcon = new Icon({
  iconUrl: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIyNSIgaGVpZ2h0PSI0MSIgdmlld0JveD0iMCAwIDI1IDQxIj48cGF0aCBmaWxsPSIjMTBiOTgxIiBkPSJNMTIuNSAwQzUuNiAwIDAgNS42IDAgMTIuNWMwIDkuNCAxMi41IDI4LjUgMTIuNSAyOC41czEyLjUtMTkuMSAxMi41LTI4LjVDMjUgNS42IDE5LjQgMCAxMi41IDB6bTAgMTcuNWMtMi44IDAtNS0yLjItNS01czIuMi01IDUtNSA1IDIuMiA1IDUtMi4yIDUtNSA1eiIvPjwvc3ZnPg==',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

interface LiveTrackingMapProps {
  appointmentId: string;
  patientLat: number;
  patientLng: number;
  userType: 'patient' | 'doctor';
}

function MapUpdater({ center }: { center: [number, number] }) {
  const map = useMap();
  useEffect(() => {
    map.setView(center);
  }, [center, map]);
  return null;
}

export const LiveTrackingMap = ({
  appointmentId,
  patientLat,
  patientLng,
  userType,
}: LiveTrackingMapProps) => {
  const [doctorLocation, setDoctorLocation] = useState<DoctorLocation | null>(null);
  const [center, setCenter] = useState<[number, number]>([patientLat, patientLng]);

  useEffect(() => {
    loadDoctorLocation();

    const channel = supabase
      .channel(`doctor-location-${appointmentId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'doctor_locations',
          filter: `appointment_id=eq.${appointmentId}`,
        },
        () => {
          loadDoctorLocation();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [appointmentId]);

  useEffect(() => {
    if (userType === 'doctor' && doctorLocation) {
      setCenter([doctorLocation.lat, doctorLocation.lng]);
    }
  }, [doctorLocation, userType]);

  const loadDoctorLocation = async () => {
    const { data } = await supabase
      .from('doctor_locations')
      .select('*')
      .eq('appointment_id', appointmentId)
      .maybeSingle();

    if (data) {
      setDoctorLocation(data);
    }
  };

  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const R = 6371;
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  const distance = doctorLocation
    ? calculateDistance(patientLat, patientLng, doctorLocation.lat, doctorLocation.lng)
    : null;

  return (
    <div className="space-y-4">
      {distance !== null && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
          <div className="flex items-center gap-2">
            <Navigation className="h-5 w-5 text-green-600" />
            <div>
              <p className="text-sm font-medium text-green-900">
                Doctor is {distance.toFixed(2)} km away
              </p>
              <p className="text-xs text-green-700">
                Estimated arrival: {Math.ceil(distance * 3)} minutes
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="h-96 rounded-lg overflow-hidden border-2 border-gray-300">
        <MapContainer center={center} zoom={14} style={{ height: '100%', width: '100%' }}>
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          />
          <MapUpdater center={center} />
          <Marker position={[patientLat, patientLng]} icon={patientIcon}>
            <Popup>Patient Location</Popup>
          </Marker>
          {doctorLocation && (
            <Marker position={[doctorLocation.lat, doctorLocation.lng]} icon={doctorIcon}>
              <Popup>Doctor Location</Popup>
            </Marker>
          )}
        </MapContainer>
      </div>
    </div>
  );
};
