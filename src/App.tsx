import React, { useState, useEffect } from 'react';
import { FleetVehicle, Trip, ImmutableAuditLog, ThreatAlert, DeviceFingerprintData } from './types';
import { 
  fetchFleetVehicles, 
  fetchTrips, 
  fetchAuditLogs, 
  fetchThreatAlerts 
} from './services/api';
import { 
  realtimeHub, 
  subscribeToFleetUpdates, 
  subscribeToTripUpdates, 
  subscribeToThreatAlerts, 
  subscribeToAuditLogs, 
  subscribeToSlaEvents 
} from './services/websocket';
import { generateDeviceFingerprint } from './services/crypto';
import { HeaderNav } from './components/HeaderNav';
import { LandingPage } from './components/LandingPage';
import { PassengerApp } from './components/PassengerApp';
import { DriverApp } from './components/DriverApp';
import { AdminDashboard } from './components/AdminDashboard';
import { SosStreamView } from './components/SosStreamView';
import { ShieldCheck, AlertCircle, Bell, Zap, X } from 'lucide-react';

export default function App() {
  const [currentTab, setCurrentTab] = useState<'landing' | 'passenger' | 'driver' | 'admin' | 'sos'>('landing');
  const [vehicles, setVehicles] = useState<FleetVehicle[]>([]);
  const [trips, setTrips] = useState<Trip[]>([]);
  const [threatAlerts, setThreatAlerts] = useState<ThreatAlert[]>([]);
  const [auditLogs, setAuditLogs] = useState<ImmutableAuditLog[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const [fingerprint, setFingerprint] = useState<DeviceFingerprintData | null>(null);
  
  // Real-time Notification Banner
  const [notification, setNotification] = useState<{ message: string; type: 'sla' | 'threat' | 'sync' } | null>(null);

  const SECURE_PORTAL_HASH = 'x9f7a2d4e8c1b503';

  // Load initial data & generate hardware fingerprint
  const loadData = async () => {
    try {
      const [v, t, a, logs] = await Promise.all([
        fetchFleetVehicles(),
        fetchTrips(),
        fetchThreatAlerts(),
        fetchAuditLogs(),
      ]);
      setVehicles(v);
      setTrips(t);
      setThreatAlerts(a);
      setAuditLogs(logs);
    } catch (e) {
      console.error('Error fetching initial dataset:', e);
    }
  };

  useEffect(() => {
    loadData();
    generateDeviceFingerprint().then(setFingerprint).catch(console.error);

    // Subscribe to WebSocket events
    const unsubStatus = realtimeHub.on('connection_status', (data: { connected: boolean }) => {
      setIsConnected(data.connected);
    });

    const unsubFleet = subscribeToFleetUpdates((updatedVehicles) => {
      setVehicles(updatedVehicles);
    });

    const unsubTrip = subscribeToTripUpdates((updatedTrip) => {
      setTrips((prev) => {
        const index = prev.findIndex((t) => t.id === updatedTrip.id);
        if (index >= 0) {
          const next = [...prev];
          next[index] = updatedTrip;
          return next;
        }
        return [updatedTrip, ...prev];
      });
      setNotification({
        message: `Trip #${updatedTrip.id.substring(0, 10)} status updated to ${updatedTrip.status.toUpperCase()}`,
        type: 'sync',
      });
    });

    const unsubThreats = subscribeToThreatAlerts((alert) => {
      setThreatAlerts((prev) => [alert, ...prev]);
      setNotification({
        message: `🚨 WAF Threat Detected: ${alert.threatType} from IP ${alert.clientIp}`,
        type: 'threat',
      });
    });

    const unsubAudit = subscribeToAuditLogs((log) => {
      setAuditLogs((prev) => [...prev, log]);
    });

    const unsubSla = subscribeToSlaEvents((data) => {
      setNotification({
        message: `⚡ 2-Way SLA Guarantee Ticker: ${data.message}`,
        type: 'sla',
      });
    });

    return () => {
      unsubStatus();
      unsubFleet();
      unsubTrip();
      unsubThreats();
      unsubAudit();
      unsubSla();
    };
  }, []);

  // Find current active trip
  const activeTrip = trips.find((t) => t.status !== 'completed' && t.status !== 'cancelled') || trips[0] || null;
  const assignedVehicle = vehicles.find((v) => v.id === activeTrip?.vehicleId) || vehicles[0];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans selection:bg-blue-600 selection:text-white">
      
      {/* Real-time Notification Banner */}
      {notification && (
        <div className={`py-2.5 px-4 flex items-center justify-between text-xs font-medium border-b animate-slideDown ${
          notification.type === 'threat' 
            ? 'bg-rose-50 text-rose-800 border-rose-200' 
            : notification.type === 'sla'
            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
            : 'bg-blue-50 text-blue-800 border-blue-200'
        }`}>
          <div className="flex items-center gap-2 max-w-5xl mx-auto">
            {notification.type === 'threat' ? (
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            ) : (
              <Bell className="w-4 h-4 text-blue-600 shrink-0" />
            )}
            <span>{notification.message}</span>
          </div>
          <button 
            onClick={() => setNotification(null)}
            className="p-1 hover:bg-slate-200/60 rounded text-slate-500 hover:text-slate-900"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Top Header Navigation */}
      <HeaderNav
        currentTab={currentTab}
        onSelectTab={setCurrentTab}
        isConnected={isConnected}
        activeThreatsCount={threatAlerts.filter((t) => !t.resolved).length}
        activeSosTripToken={activeTrip?.status === 'sos_active' ? activeTrip.tripToken : undefined}
        securePortalHash={SECURE_PORTAL_HASH}
      />

      {/* Main View Switcher */}
      <main className="flex-1 flex flex-col">
        {currentTab === 'landing' && (
          <LandingPage
            onSelectPersona={(persona) => setCurrentTab(persona)}
            securePortalHash={SECURE_PORTAL_HASH}
          />
        )}

        {currentTab === 'passenger' && (
          <PassengerApp
            activeTrip={activeTrip}
            vehicles={vehicles}
            onTripCreated={(newTrip) => {
              setTrips([newTrip, ...trips]);
              setCurrentTab('passenger');
            }}
            onOpenSos={(token) => {
              setCurrentTab('sos');
            }}
          />
        )}

        {currentTab === 'driver' && assignedVehicle && (
          <DriverApp
            assignedVehicle={assignedVehicle}
            activeTrip={activeTrip}
            onTripUpdated={(updated) => {
              setTrips(trips.map((t) => (t.id === updated.id ? updated : t)));
            }}
            onOpenSos={(token) => {
              setCurrentTab('sos');
            }}
          />
        )}

        {currentTab === 'admin' && (
          <AdminDashboard
            vehicles={vehicles}
            trips={trips}
            threatAlerts={threatAlerts}
            auditLogs={auditLogs}
            onRefreshData={loadData}
            securePortalHash={SECURE_PORTAL_HASH}
          />
        )}

        {currentTab === 'sos' && (
          <SosStreamView
            tripToken={activeTrip?.tripToken || 'tk_sos_emergency_live'}
            trip={activeTrip}
            vehicle={assignedVehicle}
            onClose={() => setCurrentTab('passenger')}
          />
        )}
      </main>

      {/* Device Hardware Fingerprint Watermark Bar */}
      {fingerprint && (
        <div className="py-2 px-4 bg-white border-t border-slate-200 text-xs text-slate-500 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex h-1.5 w-1.5 rounded-full bg-emerald-500" />
            <span className="font-mono text-[11px]">Device Hash: {fingerprint.hash.substring(0, 16)}...</span>
            <span className="hidden sm:inline text-slate-300">|</span>
            <span className="hidden sm:inline font-mono text-[11px]">{fingerprint.metrics.webglRenderer}</span>
          </div>
          <div className="flex items-center gap-2 text-[11px]">
            <span>Cores: {fingerprint.metrics.cpuCores}</span>
            <span>•</span>
            <span>Timezone: {fingerprint.metrics.timezone}</span>
            <span>•</span>
            <span className="text-emerald-700 font-medium">Session Secure</span>
          </div>
        </div>
      )}

    </div>
  );
}
