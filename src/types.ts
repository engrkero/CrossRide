export type FleetTier = 'standard' | 'executive';

export interface FleetVehicle {
  id: string;
  plate: string;
  model: string;
  year: number;
  tier: FleetTier;
  driverId: string;
  driverName: string;
  driverPhone: string; // Encrypted in DB
  driverRating: number;
  status: 'available' | 'en_route_pickup' | 'on_trip' | 'maintenance' | 'offline';
  location: {
    lat: number;
    lng: number;
    heading: number;
    speed: number; // km/h
  };
  batteryLevel: number; // Hybrid/EV %
  fuelLevel: number; // %
  cabinTemp: number; // Celsius
  dashcamStatus: 'online' | 'standby' | 'streaming';
  odometer: number; // km
  lastMaintenance: string;
  currentTripId?: string;
  vinHash: string;
}

export interface Waypoint {
  id: string;
  address: string;
  lat: number;
  lng: number;
  stopOrder: number;
}

export interface Trip {
  id: string;
  tripToken: string;
  passengerId: string;
  passengerName: string;
  passengerPhoneEncrypted: string;
  passengerDecryptedPhone?: string;
  driverId?: string;
  vehicleId?: string;
  tier: FleetTier;
  status: 'pending' | 'accepted' | 'driver_arriving' | 'in_progress' | 'completed' | 'cancelled' | 'sos_active';
  pickup: Waypoint;
  dropoff: Waypoint;
  additionalStops: Waypoint[];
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
  // SLA tracking
  driverEtaMinutes: number;
  passengerBoardingGraceSeconds: number; // 300s (5 mins)
  driverArrivalDelayMinutes: number;
  slaViolations: {
    driverDelayCredited: boolean;
    passengerDelayCharged: boolean;
    creditAmount: number;
    surchargeAmount: number;
  };
  liveSosSession?: {
    active: boolean;
    rtspStreamUrl: string;
    incidentType: string;
    triggeredAt: string;
  };
}

export interface ImmutableAuditLog {
  id: string;
  sequenceNumber: number;
  timestamp: string;
  actorId: string;
  actorRole: 'admin' | 'ciso' | 'driver' | 'passenger' | 'system_cron' | 'waf_gateway';
  action: 'KMS_DECRYPT_PII' | 'VEHICLE_REASSIGN' | 'SLA_PENALTY_CREDIT' | 'SLA_SURCHARGE' | 'SOS_TRIGGER' | 'WALLET_TRANSFER' | 'WAF_BLOCK_ATTACK' | 'DEVICE_MFA_CHALLENGE' | 'OFFLINE_SMS_DISPATCH';
  entityId: string;
  entityType: 'trip' | 'fleet_vehicle' | 'user_pii' | 'wallet' | 'security_rule';
  payloadHash: string;
  previousHash: string;
  recordHash: string;
  metadata: Record<string, unknown>;
}

export interface ThreatAlert {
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

export interface UserWallet {
  userId: string;
  balance: number; // in USD / local currency
  currency: string;
  paystackVirtualAccount: {
    bankName: string;
    accountNumber: string;
    accountName: string;
  };
  zapQrCode: string;
  vouchers: {
    id: string;
    code: string;
    description: string;
    valueMinutes: number;
    used: boolean;
  }[];
  recentTransactions: {
    id: string;
    type: 'deposit' | 'trip_fare' | 'driver_payout' | 'sla_compensation' | 'referral_bonus' | 'wait_surcharge';
    amount: number;
    reference: string;
    timestamp: string;
    description: string;
  }[];
}

export interface DeviceFingerprintData {
  hash: string;
  metrics: {
    screenResolution: string;
    colorDepth: number;
    cpuCores: number;
    timezone: string;
    platform: string;
    webglRenderer: string;
    audioFingerprint: string;
    canvasHash: string;
  };
  trusted: boolean;
  lastSeen: string;
  ipAddress: string;
}

export interface TelemetryPacket {
  vehicleId: string;
  lat: number;
  lng: number;
  speed: number;
  heading: number;
  batteryPct: number;
  engineRpm: number;
  cabinTemp: number;
  dashcamStreaming: boolean;
  timestamp: string;
}
