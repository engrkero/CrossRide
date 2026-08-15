import { FleetVehicle, Trip, ImmutableAuditLog, ThreatAlert, UserWallet, DeviceFingerprintData, FleetTier } from '../types';

const API_BASE = '/api';

export async function fetchFleetVehicles(): Promise<FleetVehicle[]> {
  const res = await fetch(`${API_BASE}/fleet/vehicles`);
  if (!res.ok) throw new Error('Failed to fetch fleet vehicles');
  return res.json();
}

export async function fetchTrips(): Promise<Trip[]> {
  const res = await fetch(`${API_BASE}/trips`);
  if (!res.ok) throw new Error('Failed to fetch trips');
  return res.json();
}

export async function createNewTrip(payload: {
  passengerName: string;
  passengerPhone: string;
  tier: FleetTier;
  pickup: { address: string; lat: number; lng: number };
  dropoff: { address: string; lat: number; lng: number };
  additionalStops?: { address: string; lat: number; lng: number }[];
  referralCode?: string;
  paymentMethod: 'paystack_wallet' | 'paystack_virtual_acct' | 'zap_qr';
}): Promise<{ trip: Trip; encryptedPiiRef: string }> {
  const res = await fetch(`${API_BASE}/trips/create`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || 'Failed to create trip');
  }
  return res.json();
}

export async function updateTripState(tripId: string, status: Trip['status']): Promise<Trip> {
  const res = await fetch(`${API_BASE}/trips/${tripId}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status }),
  });
  if (!res.ok) throw new Error('Failed to update trip status');
  return res.json();
}

export async function fetchAuditLogs(): Promise<ImmutableAuditLog[]> {
  const res = await fetch(`${API_BASE}/security/audit-logs`);
  if (!res.ok) throw new Error('Failed to fetch audit logs');
  return res.json();
}

export async function verifyAuditLedgerChain(): Promise<{
  valid: boolean;
  totalRecords: number;
  genesisHash: string;
  latestHash: string;
  chainVerificationDetails: string;
}> {
  const res = await fetch(`${API_BASE}/security/verify-audit-chain`);
  if (!res.ok) throw new Error('Failed to verify audit ledger');
  return res.json();
}

export async function fetchThreatAlerts(): Promise<ThreatAlert[]> {
  const res = await fetch(`${API_BASE}/security/threat-alerts`);
  if (!res.ok) throw new Error('Failed to fetch threat alerts');
  return res.json();
}

export async function triggerSimulatedThreat(threatType: string): Promise<ThreatAlert> {
  const res = await fetch(`${API_BASE}/security/simulate-threat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ threatType }),
  });
  if (!res.ok) throw new Error('Failed to trigger threat simulation');
  return res.json();
}

export async function decryptPiiWithKms(encryptedCiphertext: string, authSecret: string): Promise<{
  decryptedPhone: string;
  kmsKeyId: string;
  auditLogId: string;
}> {
  const res = await fetch(`${API_BASE}/security/kms-decrypt`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ciphertext: encryptedCiphertext, authSecret }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || 'KMS authorization failed');
  }
  return res.json();
}

export async function fetchWallet(userId: string): Promise<UserWallet> {
  const res = await fetch(`${API_BASE}/wallet/${userId}`);
  if (!res.ok) throw new Error('Failed to fetch wallet');
  return res.json();
}

export async function topUpPaystackWallet(userId: string, amount: number): Promise<UserWallet> {
  const res = await fetch(`${API_BASE}/wallet/${userId}/top-up`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ amount }),
  });
  if (!res.ok) throw new Error('Failed to top-up wallet');
  return res.json();
}

export async function triggerLiveSos(tripId: string, reason: string): Promise<{
  sosSessionUrl: string;
  tripToken: string;
  rtspIngestUrl: string;
}> {
  const res = await fetch(`${API_BASE}/trips/${tripId}/sos`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ reason }),
  });
  if (!res.ok) throw new Error('Failed to initiate live SOS session');
  return res.json();
}

export async function reassignFleetVehicle(vehicleId: string, driverId: string, driverName: string): Promise<FleetVehicle> {
  const res = await fetch(`${API_BASE}/fleet/vehicles/${vehicleId}/reassign`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ driverId, driverName }),
  });
  if (!res.ok) throw new Error('Failed to reassign vehicle');
  return res.json();
}

export async function parseAndDispatchOfflineSms(payload: string): Promise<{
  success: boolean;
  tripId: string;
  tier: string;
  parsedGeohash: { pickup: string; dropoff: string };
  message: string;
}> {
  const res = await fetch(`${API_BASE}/dispatch/sms-webhook`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ payload }),
  });
  if (!res.ok) throw new Error('Failed to process offline SMS payload');
  return res.json();
}

export async function verifyDeviceFingerprint(fingerprint: DeviceFingerprintData): Promise<{
  trusted: boolean;
  requiresMfa: boolean;
  sessionId: string;
}> {
  const res = await fetch(`${API_BASE}/security/device-fingerprint`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(fingerprint),
  });
  if (!res.ok) throw new Error('Failed to verify device fingerprint');
  return res.json();
}
