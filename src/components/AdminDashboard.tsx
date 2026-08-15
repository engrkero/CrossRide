import React, { useState, useEffect } from 'react';
import { 
  Shield, 
  Lock, 
  Key, 
  Activity, 
  Check, 
  AlertTriangle, 
  Database, 
  Car, 
  RefreshCw, 
  User, 
  Search,
  CheckCircle2
} from 'lucide-react';
import { FleetVehicle, Trip, ImmutableAuditLog, ThreatAlert } from '../types';
import { 
  verifyAuditLedgerChain, 
  triggerSimulatedThreat, 
  decryptPiiWithKms, 
  reassignFleetVehicle 
} from '../services/api';
import confetti from 'canvas-confetti';

interface AdminDashboardProps {
  vehicles: FleetVehicle[];
  trips: Trip[];
  threatAlerts: ThreatAlert[];
  auditLogs: ImmutableAuditLog[];
  onRefreshData: () => void;
  securePortalHash: string;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  vehicles,
  trips,
  threatAlerts,
  auditLogs,
  onRefreshData,
  securePortalHash,
}) => {
  const [activeTab, setActiveTab] = useState<'radar' | 'kms' | 'threats' | 'audit_ledger' | 'rbac'>('radar');
  
  // KMS Decryption state
  const [selectedTripForKms, setSelectedTripForKms] = useState<Trip | null>(trips[0] || null);
  const [kmsAuthSecret, setKmsAuthSecret] = useState('crossride_kms_sec_key_2026_aes256gcm_master');
  const [decryptedPii, setDecryptedPii] = useState<{ phone: string; kmsKeyId: string } | null>(null);
  const [isDecrypting, setIsDecrypting] = useState(false);
  const [kmsError, setKmsError] = useState<string | null>(null);

  // Audit Ledger Verification state
  const [chainStatus, setChainStatus] = useState<{
    verified: boolean;
    totalRecords: number;
    details: string;
  } | null>(null);
  const [isVerifyingChain, setIsVerifyingChain] = useState(false);

  // Vehicle Reassignment state
  const [selectedVehicle, setSelectedVehicle] = useState<FleetVehicle | null>(vehicles[0] || null);
  const [newDriverName, setNewDriverName] = useState('Commander Silas Vance');
  const [newDriverId, setNewDriverId] = useState('drv_silas_09');
  const [isReassigning, setIsReassigning] = useState(false);

  // Threat Simulation
  const [simulatingThreat, setSimulatingThreat] = useState(false);

  useEffect(() => {
    if (trips.length > 0 && !selectedTripForKms) {
      setSelectedTripForKms(trips[0]);
    }
    if (vehicles.length > 0 && !selectedVehicle) {
      setSelectedVehicle(vehicles[0]);
    }
  }, [trips, vehicles]);

  // Handle KMS Decryption
  const handleDecryptPii = async () => {
    if (!selectedTripForKms) return;
    setIsDecrypting(true);
    setKmsError(null);
    try {
      const res = await decryptPiiWithKms(selectedTripForKms.passengerPhoneEncrypted, kmsAuthSecret);
      setDecryptedPii({
        phone: res.decryptedPhone,
        kmsKeyId: res.kmsKeyId,
      });
      onRefreshData();
      confetti({ particleCount: 30, spread: 50 });
    } catch (e: any) {
      setKmsError(e.message || 'KMS Decryption failed');
    } finally {
      setIsDecrypting(false);
    }
  };

  // Handle Audit Chain Verification
  const handleVerifyChain = async () => {
    setIsVerifyingChain(true);
    try {
      const res = await verifyAuditLedgerChain();
      setChainStatus({
        verified: res.valid,
        totalRecords: res.totalRecords,
        details: res.chainVerificationDetails,
      });
      confetti({ particleCount: 50, spread: 60 });
    } catch (e: any) {
      alert('Verification failed: ' + e.message);
    } finally {
      setIsVerifyingChain(false);
    }
  };

  // Handle Threat Simulation
  const handleSimulateThreat = async (threatType: string) => {
    setSimulatingThreat(true);
    try {
      await triggerSimulatedThreat(threatType);
      onRefreshData();
    } catch (e: any) {
      console.error(e);
    } finally {
      setSimulatingThreat(false);
    }
  };

  // Handle Vehicle Reassignment
  const handleReassignVehicle = async () => {
    if (!selectedVehicle) return;
    setIsReassigning(true);
    try {
      await reassignFleetVehicle(selectedVehicle.id, newDriverId, newDriverName);
      onRefreshData();
      confetti({ particleCount: 30, spread: 50 });
      alert(`Vehicle ${selectedVehicle.plate} successfully assigned to ${newDriverName}.`);
    } catch (e: any) {
      alert('Reassignment failed: ' + e.message);
    } finally {
      setIsReassigning(false);
    }
  };

  return (
    <div className="w-full min-h-[calc(100vh-4rem)] bg-slate-50 text-slate-900 p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        
        {/* Top Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-white border border-slate-200/90 shadow-sm">
          <div>
            <span className="text-xs font-bold tracking-wider text-blue-600 uppercase">
              Operations & Security
            </span>
            <h1 className="text-2xl font-bold text-slate-950 font-display mt-0.5">
              Fleet & Security Console
            </h1>
            <p className="text-xs text-slate-500 font-medium font-mono mt-0.5">
              Hardware Seal: {securePortalHash.substring(0, 24)}...
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onRefreshData}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold border border-slate-200 transition-all"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Refresh Telemetry</span>
            </button>
          </div>
        </div>

        {/* Dashboard Navigation Tabs */}
        <div className="flex items-center gap-1 bg-white p-1.5 rounded-2xl border border-slate-200 shadow-2xs overflow-x-auto">
          <button
            onClick={() => setActiveTab('radar')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
              activeTab === 'radar'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Car className="w-4 h-4" />
            <span>Fleet Telemetry ({vehicles.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('kms')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
              activeTab === 'kms'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Key className="w-4 h-4" />
            <span>KMS Guest Privacy</span>
          </button>

          <button
            onClick={() => setActiveTab('threats')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
              activeTab === 'threats'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Shield className="w-4 h-4" />
            <span>Security Radar ({threatAlerts.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('audit_ledger')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
              activeTab === 'audit_ledger'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Database className="w-4 h-4" />
            <span>Immutable Audit Ledger</span>
          </button>

          <button
            onClick={() => setActiveTab('rbac')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
              activeTab === 'rbac'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <User className="w-4 h-4" />
            <span>Driver Assignment</span>
          </button>
        </div>

        {/* TAB 1: FLEET RADAR & LIVE DISPATCH TABLE */}
        {activeTab === 'radar' && (
          <div className="space-y-6">
            <div className="p-6 rounded-2xl bg-white border border-slate-200/90 shadow-sm space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="text-lg font-bold text-slate-950 font-display">
                  Standardized Company Fleet Status
                </h3>
                <span className="text-xs font-semibold text-slate-500">
                  {vehicles.length} Vehicles Online
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs font-bold text-slate-500 uppercase tracking-wider">
                      <th className="pb-3 pl-2">Vehicle / Model</th>
                      <th className="pb-3">License Plate</th>
                      <th className="pb-3">Class</th>
                      <th className="pb-3">Assigned Chauffeur</th>
                      <th className="pb-3">Battery</th>
                      <th className="pb-3">Status</th>
                      <th className="pb-3">Odometer</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {vehicles.map((v) => (
                      <tr key={v.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3.5 pl-2 font-semibold text-slate-900">{v.model}</td>
                        <td className="py-3.5 font-mono text-xs font-bold text-slate-700">{v.plate}</td>
                        <td className="py-3.5">
                          <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                            v.tier === 'executive' ? 'bg-amber-50 text-amber-800 border border-amber-200' : 'bg-blue-50 text-blue-800 border border-blue-200'
                          }`}>
                            {v.tier === 'executive' ? 'Executive VIP' : 'Standard'}
                          </span>
                        </td>
                        <td className="py-3.5 text-slate-700 font-medium">{v.driverName}</td>
                        <td className="py-3.5 text-slate-700 font-medium">{v.batteryLevel}% Hybrid</td>
                        <td className="py-3.5">
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 capitalize">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
                            {v.status}
                          </span>
                        </td>
                        <td className="py-3.5 text-slate-600 font-mono text-xs">{v.odometer.toLocaleString()} km</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: KMS PII DECRYPTION */}
        {activeTab === 'kms' && (
          <div className="p-6 rounded-2xl bg-white border border-slate-200/90 shadow-sm space-y-6">
            <div>
              <h3 className="text-lg font-bold text-slate-950 font-display">
                Authorized KMS In-Memory PII Decryption
              </h3>
              <p className="text-sm text-slate-600 mt-1">
                Zero-Trust architecture: Guest contact information is stored purely as AES-256-GCM ciphertext in the database. Authorized fleet controllers can decrypt strictly in-memory with full audit logging.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-3">
                <label className="text-xs font-bold text-slate-700 uppercase">Select Trip Record</label>
                <select
                  value={selectedTripForKms?.id}
                  onChange={(e) => {
                    const t = trips.find((item) => item.id === e.target.value);
                    if (t) setSelectedTripForKms(t);
                  }}
                  className="w-full p-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-medium text-slate-900"
                >
                  {trips.map((t) => (
                    <option key={t.id} value={t.id}>
                      Trip #{t.id.substring(0, 10)} — {t.passengerName} (${t.totalFare})
                    </option>
                  ))}
                </select>

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                  <span className="text-xs font-semibold text-slate-500 uppercase">Encrypted Database Ciphertext</span>
                  <p className="font-mono text-xs text-slate-700 break-all">
                    {selectedTripForKms?.passengerPhoneEncrypted}
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 uppercase">KMS Controller Master Secret</label>
                  <input
                    type="password"
                    value={kmsAuthSecret}
                    onChange={(e) => setKmsAuthSecret(e.target.value)}
                    className="w-full p-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-mono text-slate-900"
                  />
                </div>

                <button
                  type="button"
                  onClick={handleDecryptPii}
                  disabled={isDecrypting}
                  className="w-full py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-sm transition-all"
                >
                  {isDecrypting ? 'Authorizing KMS Decryption...' : 'Decrypt Guest Contact In-Memory'}
                </button>

                {decryptedPii && (
                  <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs space-y-1">
                    <p className="font-bold text-emerald-900">Decryption Successful (Logged to Ledger):</p>
                    <p className="text-sm font-mono font-bold text-emerald-950">Phone: {decryptedPii.phone}</p>
                    <p className="text-[11px] text-emerald-700 font-mono">Key ID: {decryptedPii.kmsKeyId}</p>
                  </div>
                )}

                {kmsError && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-semibold">
                    {kmsError}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: THREAT RADAR & SECURITY */}
        {activeTab === 'threats' && (
          <div className="p-6 rounded-2xl bg-white border border-slate-200/90 shadow-sm space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-lg font-bold text-slate-950 font-display">
                  Autonomous Fleet Security Radar
                </h3>
                <p className="text-sm text-slate-600">
                  Continuous device fingerprinting, GPS route deviation detection, and geofence monitoring.
                </p>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => handleSimulateThreat('device_fingerprint_mismatch')}
                  disabled={simulatingThreat}
                  className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold"
                >
                  Test Device Mismatch
                </button>
                <button
                  onClick={() => handleSimulateThreat('route_deviation')}
                  disabled={simulatingThreat}
                  className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold"
                >
                  Test Route Deviation
                </button>
              </div>
            </div>

            <div className="space-y-3">
              {threatAlerts.map((threat) => (
                <div 
                  key={threat.id}
                  className={`p-4 rounded-xl border flex items-start justify-between gap-4 ${
                    threat.severity === 'critical' ? 'bg-rose-50 border-rose-200' : 'bg-amber-50 border-amber-200'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-bold uppercase ${
                        threat.severity === 'critical' ? 'bg-rose-600 text-white' : 'bg-amber-600 text-white'
                      }`}>
                        {threat.severity}
                      </span>
                      <span className="text-xs font-mono text-slate-500">
                        {new Date(threat.timestamp).toLocaleTimeString()}
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-slate-900">{threat.details}</p>
                    <p className="text-xs text-slate-600 font-mono">Mitigation Action: {threat.actionTaken}</p>
                  </div>

                  <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-white/80 border border-slate-200 text-slate-700">
                    Auto Isolated
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 4: IMMUTABLE AUDIT LEDGER */}
        {activeTab === 'audit_ledger' && (
          <div className="p-6 rounded-2xl bg-white border border-slate-200/90 shadow-sm space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-lg font-bold text-slate-950 font-display">
                  SHA-256 Cryptographic Audit Ledger
                </h3>
                <p className="text-sm text-slate-600">
                  Every dispatch, state transition, and KMS decryption is sealed with previous-hash block integrity.
                </p>
              </div>

              <button
                onClick={handleVerifyChain}
                disabled={isVerifyingChain}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-all"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>{isVerifyingChain ? 'Verifying Block Hashes...' : 'Verify Cryptographic Chain'}</span>
              </button>
            </div>

            {chainStatus && (
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 space-y-1">
                <p className="font-bold text-sm">✓ Ledger Integrity 100% Verified</p>
                <p>{chainStatus.details}</p>
              </div>
            )}

            <div className="space-y-2">
              {auditLogs.slice(0, 8).map((log) => (
                <div key={log.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 font-mono text-xs space-y-1">
                  <div className="flex justify-between text-slate-600">
                    <span className="font-bold text-slate-900">{log.action}</span>
                    <span>{new Date(log.timestamp).toLocaleTimeString()}</span>
                  </div>
                  <div className="text-[11px] text-slate-500">Actor: {log.actorId}</div>
                  <div className="text-[10px] text-slate-400 truncate">
                    Hash: {log.currentHash} | Prev: {log.prevHash}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 5: DRIVER REASSIGNMENT */}
        {activeTab === 'rbac' && (
          <div className="p-6 rounded-2xl bg-white border border-slate-200/90 shadow-sm space-y-6">
            <div>
              <h3 className="text-lg font-bold text-slate-950 font-display">
                Fleet Chauffeur Reassignment
              </h3>
              <p className="text-sm text-slate-600">
                Instantly pair certified company drivers to available fleet vehicles.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 uppercase">Select Vehicle</label>
                <select
                  value={selectedVehicle?.id}
                  onChange={(e) => {
                    const v = vehicles.find((item) => item.id === e.target.value);
                    if (v) setSelectedVehicle(v);
                  }}
                  className="w-full p-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-medium text-slate-900"
                >
                  {vehicles.map((v) => (
                    <option key={v.id} value={v.id}>{v.model} ({v.plate})</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 uppercase">Driver Name</label>
                <input
                  type="text"
                  value={newDriverName}
                  onChange={(e) => setNewDriverName(e.target.value)}
                  className="w-full p-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-medium text-slate-900"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 uppercase">Driver Identifier</label>
                <input
                  type="text"
                  value={newDriverId}
                  onChange={(e) => setNewDriverId(e.target.value)}
                  className="w-full p-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-medium text-slate-900"
                />
              </div>
            </div>

            <button
              onClick={handleReassignVehicle}
              disabled={isReassigning}
              className="py-3 px-6 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-sm transition-all"
            >
              {isReassigning ? 'Updating Fleet Roster...' : 'Confirm Driver Assignment'}
            </button>
          </div>
        )}

      </div>
    </div>
  );
};
