import React, { createContext, useContext, useEffect, useState, useRef, useCallback } from 'react';
import api from '../api/client';

export interface TelemetryEventData {
  event_id?: number | string;
  user_id: string;
  session_id?: string;
  event_type: string;
  resource?: string;
  sensitivity?: string;
  timestamp?: string;
  risk_score: number;
  severity?: string;
  source?: string;
  alert_generated?: boolean;
  alert_details?: any;
  reasons?: string[];
}

export interface SystemHealthData {
  apiStatus: 'Operational' | 'Degraded' | 'Offline';
  apiLatencyMs: number;
  wsStatus: 'Connected' | 'Reconnecting' | 'Disconnected';
  databaseStatus: 'Healthy' | 'Degraded' | 'Offline';
  mlEngineStatus: 'Ready' | 'Training' | 'Error';
  aiEngineStatus: 'Ready' | 'Standby';
  activeWsClients: number;
  lastChecked: string;
}

interface TelemetryContextType {
  wsConnected: boolean;
  wsStatusMessage: string;
  liveEvents: TelemetryEventData[];
  recentAlerts: Array<{ id: string | number; user_id: string; description: string; risk_score: number; severity: string; timestamp: string }>;
  unreadAlertsCount: number;
  clearUnreadAlerts: () => void;
  systemHealth: SystemHealthData;
  operatingMode: 'LIVE' | 'SIMULATION';
  setOperatingMode: (mode: 'LIVE' | 'SIMULATION') => void;
  refreshHealth: () => Promise<void>;
}

const TelemetryContext = createContext<TelemetryContextType | undefined>(undefined);

export const TelemetryProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [wsConnected, setWsConnected] = useState(false);
  const [wsStatusMessage, setWsStatusMessage] = useState('SYSTEM LIVE');
  const [liveEvents, setLiveEvents] = useState<TelemetryEventData[]>([]);
  const [recentAlerts, setRecentAlerts] = useState<Array<{ id: string | number; user_id: string; description: string; risk_score: number; severity: string; timestamp: string }>>([]);
  const [unreadAlertsCount, setUnreadAlertsCount] = useState(0);
  const [operatingMode, setOperatingMode] = useState<'LIVE' | 'SIMULATION'>('LIVE');

  const [systemHealth, setSystemHealth] = useState<SystemHealthData>({
    apiStatus: 'Operational',
    apiLatencyMs: 12,
    wsStatus: 'Connected',
    databaseStatus: 'Healthy',
    mlEngineStatus: 'Ready',
    aiEngineStatus: 'Ready',
    activeWsClients: 1,
    lastChecked: new Date().toLocaleTimeString(),
  });

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<any>(null);
  const hadConnectionRef = useRef(false);

  const clearUnreadAlerts = () => {
    setUnreadAlertsCount(0);
  };

  // Health check fetcher
  const refreshHealth = useCallback(async () => {
    const start = performance.now();
    try {
      const res = await api.get('/health');
      const latency = Math.round(performance.now() - start);
      setSystemHealth((prev) => ({
        ...prev,
        apiStatus: 'Operational',
        apiLatencyMs: latency,
        databaseStatus: 'Healthy',
        mlEngineStatus: 'Ready',
        aiEngineStatus: 'Ready',
        activeWsClients: res.data.active_ws_clients || prev.activeWsClients,
        lastChecked: new Date().toLocaleTimeString(),
      }));
    } catch (err) {
      setSystemHealth((prev) => ({
        ...prev,
        apiStatus: 'Offline',
        databaseStatus: 'Offline',
        lastChecked: new Date().toLocaleTimeString(),
      }));
    }
  }, []);

  // Connect WebSocket
  const connectWebSocket = useCallback(() => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';

const wsUrl = import.meta.env.VITE_WS_URL ||
  `${protocol}//${window.location.host}/ws/telemetry`;

    try {
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        setWsConnected(true);
        setSystemHealth((prev) => ({ ...prev, wsStatus: 'Connected' }));
        if (hadConnectionRef.current) {
          setWsStatusMessage('TELEMETRY RESTORED');
          setTimeout(() => setWsStatusMessage('SYSTEM LIVE'), 4000);
        } else {
          setWsStatusMessage('SYSTEM LIVE');
        }
        hadConnectionRef.current = true;
      };

      ws.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data);
          if (payload.type === 'TELEMETRY_EVENT' && payload.data) {
            const ev = payload.data as TelemetryEventData;
            setLiveEvents((prev) => [ev, ...prev.slice(0, 49)]);

            if (ev.alert_generated || ev.risk_score >= 60) {
              const alertItem = {
                id: ev.event_id || Date.now(),
                user_id: ev.user_id,
                description: ev.alert_details?.description || `${ev.event_type.replace(/_/g, ' ')} on ${ev.resource || 'restricted resource'}`,
                risk_score: ev.risk_score,
                severity: ev.severity || (ev.risk_score >= 80 ? 'CRITICAL' : 'HIGH'),
                timestamp: ev.timestamp || new Date().toISOString(),
              };
              setRecentAlerts((prev) => [alertItem, ...prev.slice(0, 19)]);
              setUnreadAlertsCount((c) => c + 1);
            }
          }
        } catch (e) {
          // ignore parsing error
        }
      };

      ws.onerror = () => {
        setWsConnected(false);
        setSystemHealth((prev) => ({ ...prev, wsStatus: 'Disconnected' }));
        setWsStatusMessage('TELEMETRY CONNECTION LOST');
      };

      ws.onclose = () => {
        setWsConnected(false);
        setSystemHealth((prev) => ({ ...prev, wsStatus: 'Reconnecting' }));
        setWsStatusMessage('TELEMETRY CONNECTION LOST');
        // Reconnect after 3 seconds
        reconnectTimeoutRef.current = setTimeout(() => {
          connectWebSocket();
        }, 3000);
      };
    } catch (e) {
      setWsConnected(false);
      setSystemHealth((prev) => ({ ...prev, wsStatus: 'Disconnected' }));
      setWsStatusMessage('TELEMETRY CONNECTION LOST');
    }
  }, []);

  useEffect(() => {
    connectWebSocket();
    refreshHealth();
    const healthInterval = setInterval(refreshHealth, 15000);

    // Initial alerts fetch from API
    api.get('/alerts')
      .then((res) => {
        if (Array.isArray(res.data)) {
          const alerts = res.data.slice(0, 8).map((a: any) => ({
            id: a.id,
            user_id: a.user?.username || `U${a.user_id || 102}`,
            description: a.description || 'Threat anomaly detected',
            risk_score: a.risk_score || 75,
            severity: a.severity || 'HIGH',
            timestamp: a.created_at || new Date().toISOString(),
          }));
          setRecentAlerts(alerts);
        }
      })
      .catch(() => {});

    return () => {
      if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current);
      if (wsRef.current) wsRef.current.close();
      clearInterval(healthInterval);
    };
  }, [connectWebSocket, refreshHealth]);

  return (
    <TelemetryContext.Provider
      value={{
        wsConnected,
        wsStatusMessage,
        liveEvents,
        recentAlerts,
        unreadAlertsCount,
        clearUnreadAlerts,
        systemHealth,
        operatingMode,
        setOperatingMode,
        refreshHealth,
      }}
    >
      {children}
    </TelemetryContext.Provider>
  );
};

export const useTelemetry = () => {
  const context = useContext(TelemetryContext);
  if (!context) {
    throw new Error('useTelemetry must be used within a TelemetryProvider');
  }
  return context;
};
