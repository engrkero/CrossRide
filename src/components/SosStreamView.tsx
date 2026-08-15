import React, { useState, useEffect, useRef } from 'react';
import { 
  AlertTriangle, 
  PhoneCall, 
  Volume2, 
  Check, 
  ArrowLeft,
  Shield
} from 'lucide-react';
import { Trip, FleetVehicle } from '../types';

interface SosStreamViewProps {
  tripToken: string;
  trip: Trip | null;
  vehicle: FleetVehicle | null;
  onClose: () => void;
}

export const SosStreamView: React.FC<SosStreamViewProps> = ({
  tripToken,
  trip,
  vehicle,
  onClose,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isCopNotified, setIsCopNotified] = useState(false);
  const [audioLevel, setAudioLevel] = useState(42);

  // Dashcam canvas simulation (visual noise, timestamp watermark, road motion)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let frame = 0;

    const render = () => {
      frame++;
      const w = canvas.width;
      const h = canvas.height;

      // Dark in-cabin ambient
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, w, h);

      // Simulated cabin perspective lines & road motion
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(w * 0.2, h);
      ctx.lineTo(w * 0.45, h * 0.4);
      ctx.moveTo(w * 0.8, h);
      ctx.lineTo(w * 0.55, h * 0.4);
      ctx.stroke();

      // Road dash line moving
      const offset = (frame * 5) % 40;
      ctx.strokeStyle = '#60a5fa';
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let y = h * 0.4; y < h; y += 40) {
        ctx.moveTo(w * 0.5, y + offset);
        ctx.lineTo(w * 0.5, y + offset + 20);
      }
      ctx.stroke();

      // Dual Dashcam Watermark Overlay
      ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
      ctx.fillRect(10, 10, w - 20, 36);

      ctx.font = 'bold 12px monospace';
      ctx.fillStyle = '#ef4444';
      ctx.fillText(`● REC 4K [WEBRTC ENCRYPTED] - TRIP #${tripToken.substring(0, 8)}`, 20, 32);

      ctx.fillStyle = '#93c5fd';
      ctx.fillText(new Date().toISOString(), w - 240, 32);

      // Bottom Telemetry Watermark
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.fillRect(10, h - 45, w - 20, 35);

      ctx.fillStyle = '#e2e8f0';
      ctx.font = '11px monospace';
      ctx.fillText(`GPS: ${vehicle?.location.lat.toFixed(4) || '6.4281'}N, ${vehicle?.location.lng.toFixed(4) || '3.4219'}E | SPEED: ${vehicle?.location.speed || 45} KM/H | CABIN TEMP: ${vehicle?.cabinTemp || 21.5}°C`, 20, h - 22);

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => cancelAnimationFrame(animationFrameId);
  }, [tripToken, vehicle]);

  // Audio decibel flicker
  useEffect(() => {
    const audioInterval = setInterval(() => {
      setAudioLevel(Math.floor(35 + Math.random() * 25));
    }, 200);
    return () => clearInterval(audioInterval);
  }, []);

  const handleNotifyEmergency = () => {
    setIsCopNotified(true);
  };

  return (
    <div className="w-full min-h-[calc(100vh-4rem)] bg-slate-50 text-slate-900 p-4 sm:p-6 lg:p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        
        {/* Emergency Alert Banner */}
        <div className="p-5 rounded-2xl bg-white border-2 border-rose-600 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="p-3 rounded-xl bg-rose-600 text-white animate-pulse">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold text-slate-950 font-display">Live In-Cabin Emergency Stream</h1>
                <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200 uppercase">
                  Active
                </span>
              </div>
              <p className="text-xs text-slate-500 font-mono mt-0.5">
                Session Token: <strong>{tripToken}</strong>
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-xs font-semibold text-slate-700 transition-all"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Exit Emergency Stream</span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Main Video Dashcam Feed */}
          <div className="lg:col-span-8 space-y-4">
            <div className="relative aspect-video w-full rounded-2xl overflow-hidden border border-slate-200 bg-slate-950 shadow-sm">
              <canvas ref={canvasRef} width={800} height={450} className="w-full h-full object-cover" />
            </div>

            {/* Audio Wave Meter */}
            <div className="p-4 rounded-xl bg-white border border-slate-200 flex items-center justify-between text-xs shadow-xs">
              <div className="flex items-center gap-2 text-slate-700 font-semibold">
                <Volume2 className="w-4 h-4 text-blue-600" />
                <span>In-Cabin Microphone Audio Level</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-32 h-2.5 bg-slate-100 rounded-full overflow-hidden border border-slate-200">
                  <div 
                    className="h-full bg-blue-600 transition-all duration-100 rounded-full" 
                    style={{ width: `${Math.min(audioLevel * 1.5, 100)}%` }} 
                  />
                </div>
                <span className="text-slate-900 font-bold font-mono ml-1">{audioLevel} dB</span>
              </div>
            </div>
          </div>

          {/* Right Column: Emergency Broadcast & Dispatch Controls */}
          <div className="lg:col-span-4 space-y-5">
            <div className="p-6 rounded-2xl bg-white border border-slate-200/90 shadow-sm space-y-5">
              
              <div className="pb-3 border-b border-slate-100">
                <span className="text-xs font-bold text-rose-600 uppercase tracking-wide">Emergency Telemetry</span>
                <h3 className="text-base font-bold text-slate-950 mt-1 font-display">{vehicle?.model || '2026 Alphard Hybrid VIP'}</h3>
                <p className="text-xs font-mono text-slate-500">License Plate: {vehicle?.plate || 'CR-VIP-902'}</p>
              </div>

              <div className="space-y-2 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-slate-500 text-[11px] font-semibold uppercase">Assigned Chauffeur</span>
                  <p className="font-bold text-slate-900 mt-0.5">{vehicle?.driverName || 'Captain Marcus Thorne'}</p>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-slate-500 text-[11px] font-semibold uppercase">Passenger Encrypted Token</span>
                  <p className="font-mono text-slate-700 truncate mt-0.5">{trip?.passengerPhoneEncrypted || 'enc_aes256_pass_ref'}</p>
                </div>
              </div>

              {/* Responder Broadcast CTA */}
              <div className="pt-1">
                <button
                  onClick={handleNotifyEmergency}
                  disabled={isCopNotified}
                  className={`w-full py-3.5 rounded-xl font-bold text-xs transition-all flex items-center justify-center gap-2 shadow-sm ${
                    isCopNotified 
                      ? 'bg-emerald-600 text-white' 
                      : 'bg-rose-600 hover:bg-rose-700 text-white'
                  }`}
                >
                  {isCopNotified ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>911 & Fleet Security Dispatched</span>
                    </>
                  ) : (
                    <>
                      <PhoneCall className="w-4 h-4" />
                      <span>Broadcast Stream to Police & EMT</span>
                    </>
                  )}
                </button>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 space-y-1">
                <p className="font-semibold text-slate-900">Secure Dispatch Route URL:</p>
                <p className="font-mono text-[11px] text-blue-600 break-all">
                  https://crossride.fleet/sos/{tripToken}
                </p>
              </div>

            </div>
          </div>

        </div>

      </div>
    </div>
  );
};
