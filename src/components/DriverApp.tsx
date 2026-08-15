import React, { useState, useEffect } from 'react';
import { 
  Car, 
  MapPin, 
  Clock, 
  Shield, 
  PhoneCall, 
  Battery, 
  Thermometer, 
  Gauge, 
  ArrowRight,
  User,
  Check
} from 'lucide-react';
import { FleetVehicle, Trip, UserWallet } from '../types';
import { updateTripState, fetchWallet, triggerLiveSos } from '../services/api';
import { ThreeVehicleCanvas } from './ThreeVehicleCanvas';
import confetti from 'canvas-confetti';

interface DriverAppProps {
  assignedVehicle: FleetVehicle;
  activeTrip: Trip | null;
  onTripUpdated: (trip: Trip) => void;
  onOpenSos: (tripToken: string) => void;
}

export const DriverApp: React.FC<DriverAppProps> = ({
  assignedVehicle,
  activeTrip,
  onTripUpdated,
  onOpenSos,
}) => {
  const [driverWallet, setDriverWallet] = useState<UserWallet | null>(null);
  const [passengerGraceSeconds, setPassengerGraceSeconds] = useState(300); // 5 mins
  const [driverEtaSeconds, setDriverEtaSeconds] = useState(720); // 12 mins
  const [speed, setSpeed] = useState(42);
  const [isUpdating, setIsUpdating] = useState(false);

  // Load driver wallet
  useEffect(() => {
    fetchWallet(assignedVehicle.driverId).then(setDriverWallet).catch(() => {});
  }, [assignedVehicle.driverId]);

  // SLA Timer interval simulation
  useEffect(() => {
    const timer = setInterval(() => {
      if (activeTrip?.status === 'driver_arriving') {
        setDriverEtaSeconds((prev) => Math.max(0, prev - 1));
      }
      if (activeTrip?.status === 'driver_arriving' && driverEtaSeconds === 0) {
        setPassengerGraceSeconds((prev) => Math.max(0, prev - 1));
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [activeTrip?.status, driverEtaSeconds]);

  // Speed telemetry simulation
  useEffect(() => {
    const speedTimer = setInterval(() => {
      if (activeTrip?.status === 'in_progress') {
        setSpeed(Math.floor(38 + Math.random() * 25));
      } else {
        setSpeed(0);
      }
    }, 3000);
    return () => clearInterval(speedTimer);
  }, [activeTrip?.status]);

  // Advance Trip Status
  const handleAdvanceStatus = async (nextStatus: Trip['status']) => {
    if (!activeTrip) return;
    setIsUpdating(true);
    try {
      const updated = await updateTripState(activeTrip.id, nextStatus);
      onTripUpdated(updated);
      if (nextStatus === 'completed') {
        confetti({ particleCount: 60, spread: 70 });
      }
    } catch (e: any) {
      alert('Failed to update trip: ' + e.message);
    } finally {
      setIsUpdating(false);
    }
  };

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  return (
    <div className="w-full min-h-[calc(100vh-4rem)] bg-slate-50 text-slate-900 p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        
        {/* Cockpit Top Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-white border border-slate-200/90 shadow-sm">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-slate-900 text-white flex items-center justify-center font-bold">
              <Car className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold text-slate-950 font-display">Driver Cockpit</h1>
                <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  On Shift
                </span>
              </div>
              <p className="text-xs text-slate-500 font-medium">
                Chauffeur: <strong className="text-slate-900">{assignedVehicle.driverName}</strong> (ID: {assignedVehicle.driverId})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="px-4 py-2 rounded-xl bg-slate-50 border border-slate-200 text-right">
              <span className="text-xs text-slate-500 font-medium">Shift Earnings</span>
              <p className="text-lg font-bold text-slate-950 font-display">
                ${driverWallet?.balance.toFixed(2) || '384.20'}
              </p>
            </div>

            <button
              onClick={() => {
                if (activeTrip) {
                  triggerLiveSos(activeTrip.id, 'Driver Emergency Trigger').then(res => onOpenSos(res.tripToken));
                }
              }}
              className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs flex items-center gap-1.5 shadow-sm transition-all"
            >
              <PhoneCall className="w-4 h-4" />
              <span>SOS Dispatch</span>
            </button>
          </div>
        </div>

        {/* Assigned Vehicle Telemetry Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <Car className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs text-slate-500 font-medium">Assigned Vehicle</p>
              <p className="text-sm font-bold text-slate-950">{assignedVehicle.plate}</p>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <Battery className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs text-slate-500 font-medium">Battery Level</p>
              <p className="text-sm font-bold text-slate-950">{assignedVehicle.batteryLevel}% Hybrid</p>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Thermometer className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs text-slate-500 font-medium">Cabin Temperature</p>
              <p className="text-sm font-bold text-slate-950">{assignedVehicle.cabinTemp}°C</p>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Gauge className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs text-slate-500 font-medium">Live Telemetry</p>
              <p className="text-sm font-bold text-slate-950">{speed} km/h</p>
            </div>
          </div>
        </div>

        {/* Active Trip Workflow Panel */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Left: Active Ride Controls (7 Cols) */}
          <div className="lg:col-span-7 space-y-6">
            <div className="p-6 rounded-2xl bg-white border border-slate-200/90 shadow-sm space-y-6">
              
              <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                <div>
                  <span className="text-xs font-bold text-blue-600 uppercase tracking-wide">
                    Assigned Dispatch Route
                  </span>
                  <h3 className="text-lg font-bold text-slate-950 font-display mt-0.5">
                    {activeTrip ? `Trip #${activeTrip.id.substring(0, 10)}` : 'No Active Dispatch'}
                  </h3>
                </div>

                {activeTrip && (
                  <span className="px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-800 border border-slate-200 capitalize">
                    {activeTrip.status.replace('_', ' ')}
                  </span>
                )}
              </div>

              {activeTrip ? (
                <div className="space-y-5">
                  {/* Route Steps */}
                  <div className="space-y-3">
                    <div className="flex items-start gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                      <MapPin className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <div>
                        <span className="text-xs font-semibold text-slate-500 uppercase">Pickup Location</span>
                        <p className="text-sm font-semibold text-slate-900 mt-0.5">{activeTrip.pickup.address}</p>
                      </div>
                    </div>

                    {activeTrip.additionalStops?.map((stop, idx) => (
                      <div key={idx} className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200">
                        <MapPin className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                        <div>
                          <span className="text-xs font-semibold text-slate-500 uppercase">Waypoint Stop {idx + 1}</span>
                          <p className="text-sm font-medium text-slate-900 mt-0.5">{stop.address}</p>
                        </div>
                      </div>
                    ))}

                    <div className="flex items-start gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                      <MapPin className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                      <div>
                        <span className="text-xs font-semibold text-slate-500 uppercase">Final Destination</span>
                        <p className="text-sm font-semibold text-slate-900 mt-0.5">{activeTrip.dropoff.address}</p>
                      </div>
                    </div>
                  </div>

                  {/* Passenger Privacy Information */}
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-700 uppercase">Guest Information</span>
                      <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                        Encrypted PII
                      </span>
                    </div>
                    <p className="text-sm font-bold text-slate-900">{activeTrip.passengerName}</p>
                    <p className="text-xs text-slate-500 font-mono">Encrypted Phone: {activeTrip.passengerPhoneEncrypted.substring(0, 24)}...</p>
                  </div>

                  {/* Punctuality Timers */}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-center">
                      <span className="text-xs text-slate-500 font-medium">Estimated Arrival ETA</span>
                      <p className="text-2xl font-bold text-slate-950 font-display mt-1">{formatTime(driverEtaSeconds)}</p>
                      <p className="text-[11px] text-slate-500 mt-0.5">20-Min SLA Threshold</p>
                    </div>

                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-center">
                      <span className="text-xs text-slate-500 font-medium">Passenger Boarding Grace</span>
                      <p className="text-2xl font-bold text-slate-950 font-display mt-1">{formatTime(passengerGraceSeconds)}</p>
                      <p className="text-[11px] text-slate-500 mt-0.5">5-Min Free Waiting</p>
                    </div>
                  </div>

                  {/* Trip Stage Progression Buttons */}
                  <div className="pt-2">
                    {activeTrip.status === 'driver_arriving' && (
                      <button
                        onClick={() => handleAdvanceStatus('in_progress')}
                        disabled={isUpdating}
                        className="w-full py-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-sm transition-all"
                      >
                        {isUpdating ? 'Updating...' : 'Confirm Passenger Boarded → Start Trip'}
                      </button>
                    )}

                    {activeTrip.status === 'in_progress' && (
                      <button
                        onClick={() => handleAdvanceStatus('completed')}
                        disabled={isUpdating}
                        className="w-full py-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-sm transition-all"
                      >
                        {isUpdating ? 'Updating...' : 'Arrived at Destination → Complete Trip'}
                      </button>
                    )}

                    {activeTrip.status === 'completed' && (
                      <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-center text-emerald-800 text-sm font-semibold">
                        Trip Completed. Fare settled to your wallet balance.
                      </div>
                    )}
                  </div>

                </div>
              ) : (
                <div className="p-12 text-center text-slate-500 text-sm">
                  Ready for new dispatch. Keep app open to receive instant ride assignments.
                </div>
              )}

            </div>
          </div>

          {/* Right: 3D Vehicle Studio & Security Status (5 Cols) */}
          <div className="lg:col-span-5 space-y-6">
            
            <div className="h-[280px] w-full">
              <ThreeVehicleCanvas 
                tier={assignedVehicle.tier} 
                speedKmH={speed}
                interactive={true}
              />
            </div>

            <div className="p-6 rounded-2xl bg-white border border-slate-200/90 shadow-sm space-y-3">
              <h4 className="text-base font-bold text-slate-950 font-display">
                Company Fleet Vehicle Profile
              </h4>
              <div className="space-y-2 text-xs text-slate-600 font-medium">
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span>Model</span>
                  <span className="font-semibold text-slate-900">{assignedVehicle.model}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span>License Plate</span>
                  <span className="font-semibold text-slate-900">{assignedVehicle.plate}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span>Odometer</span>
                  <span className="font-semibold text-slate-900">{assignedVehicle.odometer.toLocaleString()} km</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span>Dashcam Status</span>
                  <span className="font-semibold text-emerald-600">Online & Encrypted</span>
                </div>
              </div>
            </div>

          </div>

        </div>

      </div>
    </div>
  );
};
