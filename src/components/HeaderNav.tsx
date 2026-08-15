import React, { useState, useEffect } from 'react';
import { 
  Shield, 
  Car, 
  User, 
  Lock, 
  AlertTriangle, 
  Globe, 
  Video,
  Key
} from 'lucide-react';

interface HeaderNavProps {
  currentTab: 'landing' | 'passenger' | 'driver' | 'admin' | 'sos';
  onSelectTab: (tab: 'landing' | 'passenger' | 'driver' | 'admin' | 'sos') => void;
  isConnected: boolean;
  activeThreatsCount: number;
  activeSosTripToken?: string;
  securePortalHash: string;
}

export const HeaderNav: React.FC<HeaderNavProps> = ({
  currentTab,
  onSelectTab,
  isConnected,
  activeThreatsCount,
  activeSosTripToken,
  securePortalHash,
}) => {
  const [ping, setPing] = useState(14);

  useEffect(() => {
    const interval = setInterval(() => {
      setPing(Math.floor(10 + Math.random() * 8));
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  return (
    <header className="sticky top-0 z-50 w-full bg-white/95 backdrop-blur-md border-b border-slate-200/90 shadow-xs transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        
        {/* Brand Logo & Status */}
        <div className="flex items-center gap-3">
          <button 
            onClick={() => onSelectTab('landing')}
            className="flex items-center gap-3 text-left group focus:outline-none"
          >
            <div className="w-9 h-9 rounded-xl bg-slate-900 text-white flex items-center justify-center shadow-sm group-hover:bg-slate-800 transition-all">
              <Shield className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-lg tracking-tight text-slate-900 font-display">
                  CrossRide
                </span>
                <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                  Fleet
                </span>
              </div>
              <p className="text-xs text-slate-500 font-medium">
                Executive Chauffeur Service
              </p>
            </div>
          </button>

          <div className="hidden md:flex items-center gap-2 pl-3 border-l border-slate-200">
            <span className={`h-2 w-2 rounded-full ${isConnected ? 'bg-emerald-500' : 'bg-rose-500'}`} />
            <span className="text-xs font-medium text-slate-500">
              {isConnected ? `Live Dispatch (${ping}ms)` : 'Reconnecting...'}
            </span>
          </div>
        </div>

        {/* Persona Switcher Tabs (Segmented Control) */}
        <nav className="flex items-center gap-1 bg-slate-100/90 p-1 rounded-xl border border-slate-200">
          <button
            onClick={() => onSelectTab('landing')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              currentTab === 'landing'
                ? 'bg-white text-slate-950 shadow-xs border border-slate-200/80'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
            }`}
          >
            <Globe className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Overview</span>
          </button>

          <button
            onClick={() => onSelectTab('passenger')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              currentTab === 'passenger'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
            }`}
          >
            <User className="w-3.5 h-3.5" />
            <span>Passenger</span>
          </button>

          <button
            onClick={() => onSelectTab('driver')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              currentTab === 'driver'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
            }`}
          >
            <Car className="w-3.5 h-3.5" />
            <span>Driver Cockpit</span>
          </button>

          <button
            onClick={() => onSelectTab('admin')}
            className={`relative flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              currentTab === 'admin'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
            }`}
          >
            <Lock className="w-3.5 h-3.5" />
            <span>Security & Fleet</span>
            {activeThreatsCount > 0 && (
              <span className="flex h-4 px-1.5 items-center justify-center rounded-full bg-rose-600 text-[10px] font-bold text-white">
                {activeThreatsCount}
              </span>
            )}
          </button>

          <button
            onClick={() => onSelectTab('sos')}
            className={`relative flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              currentTab === 'sos'
                ? 'bg-rose-600 text-white shadow-xs'
                : 'text-rose-700 hover:bg-rose-50'
            }`}
          >
            <Video className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Live SOS</span>
            {activeSosTripToken && (
              <span className="flex h-2 w-2 rounded-full bg-rose-500 animate-ping" />
            )}
          </button>
        </nav>

        {/* Security Key Badge */}
        <div className="hidden lg:flex items-center gap-3">
          <div className="px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs font-mono text-slate-500 flex items-center gap-2">
            <Key className="w-3.5 h-3.5 text-slate-400" />
            <span>KMS Key Active</span>
          </div>
        </div>

      </div>
    </header>
  );
};
