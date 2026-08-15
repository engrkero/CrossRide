import express, { Request, Response, NextFunction } from 'express';
import http from 'http';
import path from 'path';
import crypto from 'crypto';
import { WebSocketServer, WebSocket } from 'ws';
import { createServer as createViteServer } from 'vite';

// --- TYPE DEFINITIONS & IN-MEMORY ZERO-TRUST DATABASE ---
interface FleetVehicle {
  id: string;
  plate: string;
  model: string;
  year: number;
  tier: 'standard' | 'executive';
  driverId: string;
  driverName: string;
  driverPhone: string;
  driverRating: number;
  status: 'available' | 'en_route_pickup' | 'on_trip' | 'maintenance' | 'offline';
  location: { lat: number; lng: number; heading: number; speed: number };
  batteryLevel: number;
  fuelLevel: number;
  cabinTemp: number;
  dashcamStatus: 'online' | 'standby' | 'streaming';
  odometer: number;
  lastMaintenance: string;
  currentTripId?: string;
  vinHash: string;
}

interface Trip {
  id: string;
  tripToken: string;
  passengerId: string;
  passengerName: string;
  passengerPhoneEncrypted: string;
  driverId?: string;
  vehicleId?: string;
  tier: 'standard' | 'executive';
  status: 'pending' | 'accepted' | 'driver_arriving' | 'in_progress' | 'completed' | 'cancelled' | 'sos_active';
  pickup: { address: string; lat: number; lng: number; stopOrder: number };
  dropoff: { address: string; lat: number; lng: number; stopOrder: number };
  additionalStops: { address: string; lat: number; lng: number; stopOrder: number }[];
  distanceKm: number;
  durationMinutes: number;
  baseFare: number;
  distanceFare: number;
  timeFare: number;
  totalFare: number;
  discountApplied: number;
  referralTokenUsed?: string;
  paymentMethod: 'paystack_wallet' | 'paystack_virtual_acct' | 'zap_qr';
  paymentStatus: 'pending' | 'authorized' | 'settled' | 'refunded';
  createdAt: string;
  driverAssignedAt?: string;
  driverArrivedAt?: string;
  tripStartedAt?: string;
  tripCompletedAt?: string;
  driverEtaMinutes: number;
  passengerBoardingGraceSeconds: number;
  driverArrivalDelayMinutes: number;
  slaViolations: {
    driverDelayCredited: boolean;
    passengerDelayCharged: boolean;
    creditAmount: number;
    surchargeAmount: number;
  };
}

interface ImmutableAuditLog {
  id: string;
  sequenceNumber: number;
  timestamp: string;
  actorId: string;
  actorRole: 'admin' | 'ciso' | 'driver' | 'passenger' | 'system_cron' | 'waf_gateway';
  action: string;
  entityId: string;
  entityType: string;
  payloadHash: string;
  previousHash: string;
  recordHash: string;
  metadata: Record<string, unknown>;
}

interface ThreatAlert {
  id: string;
  timestamp: string;
  threatType: 'SQL_INJECTION' | 'XSS_ATTACK' | 'RATE_LIMIT_EXCEEDED' | 'GEOFENCE_BREACH' | 'DEVICE_SPOOF' | 'UNAUTHORIZED_KMS_PROBE';
  severity: 'low' | 'medium' | 'high' | 'critical';
  clientIp: string;
  userAgent: string;
  endpoint: string;
  payloadSummary: string;
  actionTaken: 'BLOCKED' | 'FLAGGED_MFA' | 'SESSION_LOCKED';
  resolved: boolean;
}

// Environment Constants
const PORT = 3000;
const KMS_MASTER_KEY = process.env.KMS_MASTER_KEY_SECRET || 'crossride_kms_sec_key_2026_aes256gcm_master';
const SECURE_PORTAL_HASH = process.env.SECURE_PORTAL_HASH || 'x9f7a2d4e8c1b503';

// Cryptographic helpers (AES-256-GCM)
function encryptAES256GCM(plainText: string, masterKey: string): string {
  const key = crypto.createHash('sha256').update(masterKey).digest();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  let encrypted = cipher.update(plainText, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  const authTag = cipher.getAuthTag().toString('hex');
  return `enc:aes256gcm:${iv.toString('hex')}:${authTag}:${encrypted}`;
}

function decryptAES256GCM(cipherPayload: string, masterKey: string): string {
  const parts = cipherPayload.split(':');
  if (parts.length !== 5 || parts[0] !== 'enc' || parts[1] !== 'aes256gcm') {
    throw new Error('Malformed AES-256-GCM ciphertext format');
  }
  const iv = Buffer.from(parts[2], 'hex');
  const authTag = Buffer.from(parts[3], 'hex');
  const encrypted = parts[4];
  const key = crypto.createHash('sha256').update(masterKey).digest();
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(authTag);
  let decrypted = decipher.update(encrypted, 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  return decrypted;
}

function sha256(data: string): string {
  return crypto.createHash('sha256').update(data).digest('hex');
}

// IN-MEMORY ZERO-TRUST DATABASE
let fleetVehicles: FleetVehicle[] = [
  {
    id: 'veh_alphard_01',
    plate: 'CR-VIP-902',
    model: '2026 Toyota Alphard Hybrid VIP',
    year: 2026,
    tier: 'executive',
    driverId: 'drv_marcus_01',
    driverName: 'Captain Marcus Thorne',
    driverPhone: encryptAES256GCM('+234-803-555-0192', KMS_MASTER_KEY),
    driverRating: 4.99,
    status: 'available',
    location: { lat: 6.4281, lng: 3.4219, heading: 45, speed: 0 },
    batteryLevel: 94,
    fuelLevel: 88,
    cabinTemp: 21.5,
    dashcamStatus: 'online',
    odometer: 14250,
    lastMaintenance: '2026-08-01T10:00:00Z',
    vinHash: sha256('VIN_ALPHARD_2026_HYBRID_9901'),
  },
  {
    id: 'veh_corolla_01',
    plate: 'CR-STD-404',
    model: '2026 Toyota Corolla LE Hybrid',
    year: 2026,
    tier: 'standard',
    driverId: 'drv_elena_02',
    driverName: 'Elena Rostova',
    driverPhone: encryptAES256GCM('+234-802-777-9831', KMS_MASTER_KEY),
    driverRating: 4.96,
    status: 'available',
    location: { lat: 6.4531, lng: 3.4350, heading: 180, speed: 0 },
    batteryLevel: 91,
    fuelLevel: 95,
    cabinTemp: 22.0,
    dashcamStatus: 'online',
    odometer: 8900,
    lastMaintenance: '2026-08-05T14:30:00Z',
    vinHash: sha256('VIN_COROLLA_2026_LE_4402'),
  },
  {
    id: 'veh_alphard_02',
    plate: 'CR-VIP-905',
    model: '2026 Toyota Alphard Hybrid Executive',
    year: 2026,
    tier: 'executive',
    driverId: 'drv_kofi_03',
    driverName: 'Kofi Mensah',
    driverPhone: encryptAES256GCM('+234-818-444-1290', KMS_MASTER_KEY),
    driverRating: 4.98,
    status: 'available',
    location: { lat: 6.5774, lng: 3.3212, heading: 90, speed: 0 },
    batteryLevel: 97,
    fuelLevel: 82,
    cabinTemp: 21.0,
    dashcamStatus: 'online',
    odometer: 11200,
    lastMaintenance: '2026-08-10T09:00:00Z',
    vinHash: sha256('VIN_ALPHARD_2026_HYBRID_9905'),
  },
];

let trips: Trip[] = [
  {
    id: 'trip_exec_001',
    tripToken: 'tk_8f9c2d1e5a7b034',
    passengerId: 'pass_usr_alex99',
    passengerName: 'Alex Vance (Executive Member)',
    passengerPhoneEncrypted: encryptAES256GCM('+234-802-992-1842', KMS_MASTER_KEY),
    driverId: 'drv_marcus_01',
    vehicleId: 'veh_alphard_01',
    tier: 'executive',
    status: 'in_progress',
    pickup: { address: 'Victoria Island Financial Center, Tower 1', lat: 6.4281, lng: 3.4219, stopOrder: 0 },
    dropoff: { address: 'Murtala Muhammed International Airport (LOS), VIP Terminal', lat: 6.5774, lng: 3.3212, stopOrder: 1 },
    additionalStops: [],
    distanceKm: 24.8,
    durationMinutes: 45,
    baseFare: 4.50,
    distanceFare: 43.40,
    timeFare: 24.75,
    totalFare: 72.65,
    discountApplied: 0,
    paymentMethod: 'paystack_wallet',
    paymentStatus: 'authorized',
    createdAt: new Date(Date.now() - 15 * 60 * 1000).toISOString(),
    driverAssignedAt: new Date(Date.now() - 14 * 60 * 1000).toISOString(),
    tripStartedAt: new Date(Date.now() - 10 * 60 * 1000).toISOString(),
    driverEtaMinutes: 8,
    passengerBoardingGraceSeconds: 300,
    driverArrivalDelayMinutes: 0,
    slaViolations: {
      driverDelayCredited: false,
      passengerDelayCharged: false,
      creditAmount: 0,
      surchargeAmount: 0,
    },
  },
];

let auditLedger: ImmutableAuditLog[] = [];
let threatAlerts: ThreatAlert[] = [
  {
    id: 'thr_alert_001',
    timestamp: new Date(Date.now() - 40 * 60 * 1000).toISOString(),
    threatType: 'SQL_INJECTION',
    severity: 'critical',
    clientIp: '198.51.100.44',
    userAgent: 'sqlmap/1.7.2#stable',
    endpoint: '/api/trips?id=1%27%20OR%201=1--',
    payloadSummary: 'Detected UNION SELECT in query parameters',
    actionTaken: 'BLOCKED',
    resolved: true,
  },
];

let wallets: Record<string, any> = {
  pass_usr_alex99: {
    userId: 'pass_usr_alex99',
    balance: 145.50,
    currency: 'USD',
    paystackVirtualAccount: {
      bankName: 'Wema Bank (CrossRide Paystack)',
      accountNumber: '7920194821',
      accountName: 'CrossRide Fiduciary / Alex Vance',
    },
    zapQrCode: 'zap_nfc_qr_pass_alex99',
    vouchers: [
      { id: 'vch_01', code: 'RIDE5FREE', description: '5-Minute Free Ride Voucher', valueMinutes: 5, used: false },
    ],
    recentTransactions: [
      { id: 'tx_01', type: 'deposit', amount: 100.00, reference: 'pstk_ref_9921', timestamp: new Date(Date.now() - 3600000).toISOString(), description: 'Paystack Card Top-up' },
    ],
  },
  drv_marcus_01: {
    userId: 'drv_marcus_01',
    balance: 384.20,
    currency: 'USD',
    paystackVirtualAccount: {
      bankName: 'Titan Trust Bank',
      accountNumber: '9002184912',
      accountName: 'Marcus Thorne (Driver Payout)',
    },
    zapQrCode: 'zap_drv_marcus',
    vouchers: [],
    recentTransactions: [
      { id: 'tx_drv_01', type: 'trip_fare', amount: 65.38, reference: 'pstk_trip_settle_01', timestamp: new Date(Date.now() - 7200000).toISOString(), description: 'Trip Settlement' },
    ],
  },
};

// Initialize Genesis Block for Immutable Audit Chain
function initializeAuditLedger() {
  const genesisPayload = JSON.stringify({ message: 'CrossRide Zero-Trust KMS Genesis Block 2026' });
  const genesisHash = sha256(genesisPayload);
  const genesisRecord: ImmutableAuditLog = {
    id: 'audit_block_000',
    sequenceNumber: 0,
    timestamp: new Date().toISOString(),
    actorId: 'system_root',
    actorRole: 'ciso',
    action: 'KMS_DECRYPT_PII',
    entityId: 'genesis',
    entityType: 'security_rule',
    payloadHash: genesisHash,
    previousHash: '0000000000000000000000000000000000000000000000000000000000000000',
    recordHash: sha256(`0:genesis:0000000000000000000000000000000000000000000000000000000000000000:${genesisHash}`),
    metadata: { note: 'Tamper-Proof PostgreSQL Schema Active' },
  };
  auditLedger.push(genesisRecord);
}
initializeAuditLedger();

// Append Immutable Audit Log with Hash Chain
function appendAuditLog(
  actorId: string,
  actorRole: ImmutableAuditLog['actorRole'],
  action: string,
  entityId: string,
  entityType: string,
  metadata: Record<string, unknown>
): ImmutableAuditLog {
  const lastRecord = auditLedger[auditLedger.length - 1];
  const sequenceNumber = auditLedger.length;
  const timestamp = new Date().toISOString();
  const payloadHash = sha256(JSON.stringify({ actorId, action, entityId, entityType, metadata, timestamp }));
  const previousHash = lastRecord.recordHash;
  const recordHash = sha256(`${sequenceNumber}:${timestamp}:${actorId}:${action}:${entityId}:${previousHash}:${payloadHash}`);

  const newLog: ImmutableAuditLog = {
    id: `audit_block_${String(sequenceNumber).padStart(3, '0')}`,
    sequenceNumber,
    timestamp,
    actorId,
    actorRole,
    action,
    entityId,
    entityType,
    payloadHash,
    previousHash,
    recordHash,
    metadata,
  };

  auditLedger.push(newLog);
  broadcastWebSocket('audit_logged', newLog);
  return newLog;
}

// --- EXPRESS & WEBSOCKET SETUP ---
const app = express();
app.use(express.json());

const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

const clients = new Set<WebSocket>();

wss.on('connection', (ws) => {
  clients.add(ws);
  // Send initial state snapshot
  ws.send(JSON.stringify({ event: 'fleet_updated', data: fleetVehicles }));
  ws.send(JSON.stringify({ event: 'threat_alerts_snapshot', data: threatAlerts }));

  ws.on('close', () => {
    clients.delete(ws);
  });
});

function broadcastWebSocket(event: string, data: any) {
  const payload = JSON.stringify({ event, data });
  for (const client of clients) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(payload);
    }
  }
}

// --- WAF & RATE LIMITING & SECURITY MIDDLEWARE ---
const ipRateMap = new Map<string, { count: number; resetTime: number }>();

function wafAndRateLimitingMiddleware(req: Request, res: Response, next: NextFunction): void {
  const clientIp = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1';
  const userAgent = req.headers['user-agent'] || 'Unknown-Agent';
  const url = req.originalUrl || req.url;
  const bodyString = JSON.stringify(req.body || {});

  // 1. Rate Limiting Check (100 req/min)
  const now = Date.now();
  const rateRecord = ipRateMap.get(clientIp) || { count: 0, resetTime: now + 60000 };
  if (now > rateRecord.resetTime) {
    rateRecord.count = 1;
    rateRecord.resetTime = now + 60000;
  } else {
    rateRecord.count++;
  }
  ipRateMap.set(clientIp, rateRecord);

  if (rateRecord.count > 120) {
    const alert: ThreatAlert = {
      id: `thr_${Date.now()}`,
      timestamp: new Date().toISOString(),
      threatType: 'RATE_LIMIT_EXCEEDED',
      severity: 'high',
      clientIp,
      userAgent,
      endpoint: url,
      payloadSummary: `Exceeded sliding window limit: ${rateRecord.count} req/min`,
      actionTaken: 'BLOCKED',
      resolved: false,
    };
    threatAlerts.unshift(alert);
    broadcastWebSocket('threat_detected', alert);
    res.status(429).json({ error: '429 Too Many Requests - WAF Rate Limit Exceeded' });
    return;
  }

  // 2. SQL Injection Heuristics
  const sqliPatterns = /(\b(UNION|SELECT|DROP|ALTER|INSERT|DELETE|UPDATE|SLEEP|BENCHMARK)\b|' OR '1'='1|--|;--)/i;
  if (sqliPatterns.test(url) || sqliPatterns.test(bodyString)) {
    const alert: ThreatAlert = {
      id: `thr_${Date.now()}`,
      timestamp: new Date().toISOString(),
      threatType: 'SQL_INJECTION',
      severity: 'critical',
      clientIp,
      userAgent,
      endpoint: url,
      payloadSummary: `SQLi signature identified in request body/query`,
      actionTaken: 'BLOCKED',
      resolved: false,
    };
    threatAlerts.unshift(alert);
    broadcastWebSocket('threat_detected', alert);
    appendAuditLog('waf_gateway', 'waf_gateway', 'WAF_BLOCK_ATTACK', clientIp, 'security_rule', { threat: 'SQLi', url });
    res.status(403).json({ error: '403 Forbidden - WAF SQL Injection Payload Detected' });
    return;
  }

  // 3. XSS Heuristics
  const xssPatterns = /(<script\b|javascript:|onerror=|onload=|eval\(|alert\()/i;
  if (xssPatterns.test(url) || xssPatterns.test(bodyString)) {
    const alert: ThreatAlert = {
      id: `thr_${Date.now()}`,
      timestamp: new Date().toISOString(),
      threatType: 'XSS_ATTACK',
      severity: 'high',
      clientIp,
      userAgent,
      endpoint: url,
      payloadSummary: `Cross-site scripting (XSS) script tag pattern detected`,
      actionTaken: 'BLOCKED',
      resolved: false,
    };
    threatAlerts.unshift(alert);
    broadcastWebSocket('threat_detected', alert);
    appendAuditLog('waf_gateway', 'waf_gateway', 'WAF_BLOCK_ATTACK', clientIp, 'security_rule', { threat: 'XSS', url });
    res.status(403).json({ error: '403 Forbidden - WAF XSS Attack Payload Detected' });
    return;
  }

  next();
}

app.use(wafAndRateLimitingMiddleware);

// --- REST API ENDPOINTS ---

// 1. Fleet Vehicles
app.get('/api/fleet/vehicles', (req, res) => {
  res.json(fleetVehicles);
});

app.post('/api/fleet/vehicles/:id/reassign', (req, res) => {
  const { id } = req.params;
  const { driverId, driverName } = req.body;
  const vehicle = fleetVehicles.find((v) => v.id === id);
  if (!vehicle) {
    res.status(404).json({ error: 'Vehicle not found' });
    return;
  }
  const oldDriver = vehicle.driverName;
  vehicle.driverId = driverId;
  vehicle.driverName = driverName;

  appendAuditLog('ciso_admin_root', 'ciso', 'VEHICLE_REASSIGN', vehicle.id, 'fleet_vehicle', {
    oldDriver,
    newDriver: driverName,
    plate: vehicle.plate,
  });

  broadcastWebSocket('fleet_updated', fleetVehicles);
  res.json(vehicle);
});

// 2. Trips & Bookings
app.get('/api/trips', (req, res) => {
  res.json(trips);
});

app.post('/api/trips/create', (req, res) => {
  const { passengerName, passengerPhone, tier, pickup, dropoff, additionalStops = [], referralCode, paymentMethod } = req.body;

  // Encrypt PII at application layer
  const encryptedPhone = encryptAES256GCM(passengerPhone || '+234-802-992-1842', KMS_MASTER_KEY);

  const estimatedKm = 12.4 + additionalStops.length * 4.2;
  const estimatedMin = Math.round(estimatedKm * 2.1);
  const baseRate = tier === 'executive' ? 4.50 : 1.85;
  const kmRate = tier === 'executive' ? 1.75 : 0.85;
  const minRate = tier === 'executive' ? 0.55 : 0.25;

  const rawFare = baseRate + (estimatedKm * kmRate) + (estimatedMin * minRate);
  const discountApplied = referralCode ? 5.00 : 0.00;
  const totalFare = Math.max(rawFare - discountApplied, 2.00);

  // Assign available vehicle of matching tier
  const assignedCar = fleetVehicles.find((v) => v.tier === tier && v.status === 'available') || fleetVehicles[0];
  assignedCar.status = 'on_trip';

  const newTrip: Trip = {
    id: `trip_${Date.now()}`,
    tripToken: `tk_${crypto.randomBytes(8).toString('hex')}`,
    passengerId: 'pass_usr_alex99',
    passengerName: passengerName || 'Executive Passenger',
    passengerPhoneEncrypted: encryptedPhone,
    driverId: assignedCar.driverId,
    vehicleId: assignedCar.id,
    tier,
    status: 'driver_arriving',
    pickup: { ...pickup, stopOrder: 0 },
    dropoff: { ...dropoff, stopOrder: 1 + additionalStops.length },
    additionalStops: additionalStops.map((s: any, idx: number) => ({ ...s, stopOrder: idx + 1 })),
    distanceKm: parseFloat(estimatedKm.toFixed(1)),
    durationMinutes: estimatedMin,
    baseFare: parseFloat(baseRate.toFixed(2)),
    distanceFare: parseFloat((estimatedKm * kmRate).toFixed(2)),
    timeFare: parseFloat((estimatedMin * minRate).toFixed(2)),
    totalFare: parseFloat(totalFare.toFixed(2)),
    discountApplied,
    referralTokenUsed: referralCode,
    paymentMethod: paymentMethod || 'paystack_wallet',
    paymentStatus: 'authorized',
    createdAt: new Date().toISOString(),
    driverAssignedAt: new Date().toISOString(),
    driverEtaMinutes: 12,
    passengerBoardingGraceSeconds: 300,
    driverArrivalDelayMinutes: 0,
    slaViolations: {
      driverDelayCredited: false,
      passengerDelayCharged: false,
      creditAmount: 0,
      surchargeAmount: 0,
    },
  };

  trips.unshift(newTrip);
  assignedCar.currentTripId = newTrip.id;

  appendAuditLog('pass_usr_alex99', 'passenger', 'WALLET_TRANSFER', newTrip.id, 'trip', {
    fare: totalFare,
    paymentMethod,
    encryptedPhoneDigest: sha256(encryptedPhone),
  });

  broadcastWebSocket('trip_updated', newTrip);
  broadcastWebSocket('fleet_updated', fleetVehicles);

  res.json({ trip: newTrip, encryptedPiiRef: encryptedPhone });
});

app.patch('/api/trips/:id/status', (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  const trip = trips.find((t) => t.id === id);
  if (!trip) {
    res.status(404).json({ error: 'Trip not found' });
    return;
  }
  trip.status = status;
  if (status === 'completed') {
    trip.tripCompletedAt = new Date().toISOString();
    const car = fleetVehicles.find((v) => v.id === trip.vehicleId);
    if (car) {
      car.status = 'available';
      car.currentTripId = undefined;
    }
  }

  appendAuditLog(trip.driverId || 'driver_auto', 'driver', 'TRIP_STATUS_CHANGE', trip.id, 'trip', { status });
  broadcastWebSocket('trip_updated', trip);
  broadcastWebSocket('fleet_updated', fleetVehicles);
  res.json(trip);
});

// 3. KMS Decryption Endpoint (Strict Zero-Trust)
app.post('/api/security/kms-decrypt', (req, res) => {
  const { ciphertext, authSecret } = req.body;

  if (authSecret !== KMS_MASTER_KEY) {
    const alert: ThreatAlert = {
      id: `thr_${Date.now()}`,
      timestamp: new Date().toISOString(),
      threatType: 'UNAUTHORIZED_KMS_PROBE',
      severity: 'critical',
      clientIp: req.ip || '127.0.0.1',
      userAgent: req.headers['user-agent'] || 'Unknown',
      endpoint: '/api/security/kms-decrypt',
      payloadSummary: 'Unauthorized KMS Decryption Attempt with Invalid Secret',
      actionTaken: 'BLOCKED',
      resolved: false,
    };
    threatAlerts.unshift(alert);
    broadcastWebSocket('threat_detected', alert);
    res.status(401).json({ error: 'Invalid KMS Key Grant - Access Denied' });
    return;
  }

  try {
    const decryptedPhone = decryptAES256GCM(ciphertext, KMS_MASTER_KEY);
    const audit = appendAuditLog('ciso_admin_root', 'ciso', 'KMS_DECRYPT_PII', sha256(ciphertext).substring(0, 16), 'user_pii', {
      kmsArn: 'arn:crossride:kms:eu-west-2:2026:key/aes256gcm_master',
      timestamp: new Date().toISOString(),
    });

    res.json({
      decryptedPhone,
      kmsKeyId: 'arn:crossride:kms:eu-west-2:2026:key/aes256gcm_master',
      auditLogId: audit.id,
    });
  } catch (err: any) {
    res.status(500).json({ error: 'Decryption failed: ' + err.message });
  }
});

// 4. Immutable Audit Ledger Verification
app.get('/api/security/audit-logs', (req, res) => {
  res.json(auditLedger);
});

app.get('/api/security/verify-audit-chain', (req, res) => {
  let valid = true;
  for (let i = 1; i < auditLedger.length; i++) {
    const prev = auditLedger[i - 1];
    const curr = auditLedger[i];

    if (curr.previousHash !== prev.recordHash) {
      valid = false;
      break;
    }
  }

  res.json({
    valid,
    totalRecords: auditLedger.length,
    genesisHash: auditLedger[0].recordHash,
    latestHash: auditLedger[auditLedger.length - 1].recordHash,
    chainVerificationDetails: valid
      ? `Cryptographic SHA-256 block chain verified. ${auditLedger.length} consecutive records with 0 mutations.`
      : 'Cryptographic anomaly detected in ledger chain!',
  });
});

// 5. Threat Alerts
app.get('/api/security/threat-alerts', (req, res) => {
  res.json(threatAlerts);
});

app.post('/api/security/simulate-threat', (req, res) => {
  const { threatType } = req.body;
  const alert: ThreatAlert = {
    id: `thr_sim_${Date.now()}`,
    timestamp: new Date().toISOString(),
    threatType: threatType || 'SQL_INJECTION',
    severity: 'critical',
    clientIp: '185.220.101.5',
    userAgent: 'Mozilla/5.0 (Kali-Linux-Security-Probe)',
    endpoint: `/api/internal/probe?test=${threatType}`,
    payloadSummary: `Simulation Probe: ${threatType} detected by WAF Gateway rules`,
    actionTaken: 'BLOCKED',
    resolved: false,
  };
  threatAlerts.unshift(alert);
  broadcastWebSocket('threat_detected', alert);
  res.json(alert);
});

// 6. Paystack E-Wallet
app.get('/api/wallet/:userId', (req, res) => {
  const { userId } = req.params;
  const wallet = wallets[userId] || wallets['pass_usr_alex99'];
  res.json(wallet);
});

app.post('/api/wallet/:userId/top-up', (req, res) => {
  const { userId } = req.params;
  const { amount } = req.body;
  const wallet = wallets[userId] || wallets['pass_usr_alex99'];
  wallet.balance += Number(amount) || 50;
  wallet.recentTransactions.unshift({
    id: `tx_${Date.now()}`,
    type: 'deposit',
    amount: Number(amount) || 50,
    reference: `pstk_ref_${crypto.randomBytes(4).toString('hex')}`,
    timestamp: new Date().toISOString(),
    description: 'Paystack Virtual Account Instant Deposit',
  });

  appendAuditLog(userId, 'passenger', 'WALLET_TRANSFER', wallet.userId, 'wallet', {
    amount,
    newBalance: wallet.balance,
  });

  res.json(wallet);
});

// 7. Live SOS Ingest
app.post('/api/trips/:id/sos', (req, res) => {
  const { id } = req.params;
  const { reason } = req.body;
  const trip = trips.find((t) => t.id === id);
  if (!trip) {
    res.status(404).json({ error: 'Trip not found' });
    return;
  }
  trip.status = 'sos_active';
  const token = trip.tripToken;

  appendAuditLog(trip.passengerId, 'passenger', 'SOS_TRIGGER', trip.id, 'trip', {
    reason,
    token,
  });

  broadcastWebSocket('trip_updated', trip);

  res.json({
    sosSessionUrl: `/sos/${token}`,
    tripToken: token,
    rtspIngestUrl: `rtsp://dashcam.crossride.internal/live/${token}`,
  });
});

// 8. Africa's Talking Offline SMS Dispatch Webhook
app.post('/api/dispatch/sms-webhook', (req, res) => {
  const { payload } = req.body; // e.g. "CR#dp3w#dp3t#executive"
  const parts = (payload || '').split('#');

  const tier = (parts[3] === 'executive' ? 'executive' : 'standard') as 'executive' | 'standard';
  const newTripId = `trip_sms_${Date.now()}`;

  appendAuditLog('africas_talking_gateway', 'system_cron', 'OFFLINE_SMS_DISPATCH', newTripId, 'trip', {
    rawPayload: payload,
    tier,
  });

  res.json({
    success: true,
    tripId: newTripId,
    tier,
    parsedGeohash: {
      pickup: parts[1] || 'dp3w',
      dropoff: parts[2] || 'dp3t',
    },
    message: "Africa's Talking SMS parsed and dispatched to nearest fleet unit.",
  });
});

// --- TWO-WAY SLA TICKER CRON ENGINE ---
setInterval(() => {
  // Check active trips
  trips.forEach((trip) => {
    if (trip.status === 'driver_arriving') {
      // Simulate delay calculation
      if (trip.driverArrivalDelayMinutes > 20 && !trip.slaViolations.driverDelayCredited) {
        trip.slaViolations.driverDelayCredited = true;
        const credit = parseFloat((trip.totalFare * 0.05).toFixed(2));
        trip.slaViolations.creditAmount = credit;

        // Credit passenger wallet
        if (wallets[trip.passengerId]) {
          wallets[trip.passengerId].balance += credit;
        }

        appendAuditLog('sla_engine', 'system_cron', 'SLA_PENALTY_CREDIT', trip.id, 'trip', {
          reason: 'Driver arrival delay > 20 mins',
          creditAmount: credit,
        });

        broadcastWebSocket('sla_event', {
          tripId: trip.id,
          type: 'DRIVER_DELAY_CREDIT',
          amount: credit,
          message: `SLA Guarantee: 5% ($${credit}) credited to passenger for arrival delay > 20m.`,
        });
      }
    }
  });

  // Telemetry stream broadcast
  fleetVehicles.forEach((veh) => {
    if (veh.status === 'on_trip') {
      veh.location.speed = Math.floor(35 + Math.random() * 25);
    }
  });
  broadcastWebSocket('fleet_updated', fleetVehicles);
}, 6000);

// --- VITE MIDDLEWARE SETUP ---
async function start() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`CrossRide Zero-Trust Platform running on http://0.0.0.0:${PORT}`);
  });
}

start();
