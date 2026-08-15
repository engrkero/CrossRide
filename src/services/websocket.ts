import { FleetVehicle, Trip, ThreatAlert, ImmutableAuditLog, TelemetryPacket } from '../types';

type MessageCallback = (data: any) => void;

class RealtimeHub {
  private ws: WebSocket | null = null;
  private listeners: Map<string, Set<MessageCallback>> = new Map();
  private isConnecting = false;
  private reconnectInterval = 2000;
  private isConnected = false;

  constructor() {
    this.init();
  }

  public init() {
    if (typeof window === 'undefined') return;
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }
    this.connect();
  }

  private connect() {
    if (this.isConnecting) return;
    this.isConnecting = true;

    try {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/ws`;
      this.ws = new WebSocket(wsUrl);

      this.ws.onopen = () => {
        this.isConnected = true;
        this.isConnecting = false;
        this.broadcastLocal('connection_status', { connected: true });
        // Subscribe to all rooms
        this.send('subscribe', { channel: 'all_events' });
      };

      this.ws.onmessage = (event) => {
        try {
          const packet = JSON.parse(event.data);
          const { event: eventName, data } = packet;
          if (eventName) {
            this.broadcastLocal(eventName, data);
          }
        } catch {
          // Ignore malformed
        }
      };

      this.ws.onclose = () => {
        this.isConnected = false;
        this.isConnecting = false;
        this.broadcastLocal('connection_status', { connected: false });
        setTimeout(() => this.connect(), this.reconnectInterval);
      };

      this.ws.onerror = () => {
        if (this.ws) {
          this.ws.close();
        }
      };
    } catch {
      this.isConnecting = false;
      setTimeout(() => this.connect(), this.reconnectInterval);
    }
  }

  public on(event: string, callback: MessageCallback) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(callback);
    return () => {
      this.off(event, callback);
    };
  }

  public off(event: string, callback: MessageCallback) {
    if (this.listeners.has(event)) {
      this.listeners.get(event)!.delete(callback);
    }
  }

  public broadcastLocal(event: string, data: any) {
    if (this.listeners.has(event)) {
      this.listeners.get(event)!.forEach((cb) => {
        try {
          cb(data);
        } catch (e) {
          console.error('Error in local listener:', e);
        }
      });
    }
  }

  public send(action: string, payload: any) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ action, ...payload }));
    }
  }

  public getStatus() {
    return this.isConnected;
  }
}

export const realtimeHub = new RealtimeHub();

// Typed helper subscriptions
export function subscribeToFleetUpdates(cb: (vehicles: FleetVehicle[]) => void) {
  return realtimeHub.on('fleet_updated', cb);
}

export function subscribeToTripUpdates(cb: (trip: Trip) => void) {
  return realtimeHub.on('trip_updated', cb);
}

export function subscribeToThreatAlerts(cb: (alert: ThreatAlert) => void) {
  return realtimeHub.on('threat_detected', cb);
}

export function subscribeToAuditLogs(cb: (log: ImmutableAuditLog) => void) {
  return realtimeHub.on('audit_logged', cb);
}

export function subscribeToTelemetry(cb: (telemetry: TelemetryPacket) => void) {
  return realtimeHub.on('telemetry_stream', cb);
}

export function subscribeToSlaEvents(cb: (data: { tripId: string; type: string; amount: number; message: string }) => void) {
  return realtimeHub.on('sla_event', cb);
}
