import { useState, useEffect, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import { NotificationItem, CustomerPreferences } from '@supermarket/shared';

interface UseSocketOptions {
  customerId: string;
  onNewNotification?: (notification: NotificationItem) => void;
  onNotificationUpdated?: (notification: NotificationItem) => void;
  onNotificationsDeleted?: (deletedIds: string[]) => void;
  onSyncCatchup?: (notifications: NotificationItem[], missedCount: number) => void;
  onNotificationsRead?: (markedIds: string[], unreadCount: number) => void;
  onPreferencesUpdated?: (prefs: CustomerPreferences) => void;
  onCatalogUpdated?: () => void;
}

export function useSocket({
  customerId,
  onNewNotification,
  onNotificationUpdated,
  onNotificationsDeleted,
  onSyncCatchup,
  onNotificationsRead,
  onPreferencesUpdated,
  onCatalogUpdated
}: UseSocketOptions) {
  const [connected, setConnected] = useState(false);
  const [reconnectAttempts, setReconnectAttempts] = useState(0);
  const [latencyMs, setLatencyMs] = useState<number | null>(null);
  const [catchupNotice, setCatchupNotice] = useState<string | null>(null);

  const socketRef = useRef<Socket | null>(null);
  const lastSyncTimeRef = useRef<string>(new Date().toISOString());

  // Store latest callbacks in refs so socket doesn't tear down on callback identity changes
  const callbacksRef = useRef({
    onNewNotification,
    onNotificationUpdated,
    onNotificationsDeleted,
    onSyncCatchup,
    onNotificationsRead,
    onPreferencesUpdated,
    onCatalogUpdated
  });

  useEffect(() => {
    callbacksRef.current = {
      onNewNotification,
      onNotificationUpdated,
      onNotificationsDeleted,
      onSyncCatchup,
      onNotificationsRead,
      onPreferencesUpdated,
      onCatalogUpdated
    };
  }, [
    onNewNotification,
    onNotificationUpdated,
    onNotificationsDeleted,
    onSyncCatchup,
    onNotificationsRead,
    onPreferencesUpdated,
    onCatalogUpdated
  ]);

  useEffect(() => {
    if (!customerId) return;

    const socket = io('/', {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 10000,
      randomizationFactor: 0.5
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      setConnected(true);
      setReconnectAttempts(0);

      socket.emit('register_customer', {
        customerId,
        lastSyncTimestamp: lastSyncTimeRef.current
      });
    });

    socket.on('customer_registered', (data: { serverTime: string }) => {
      if (data?.serverTime) {
        lastSyncTimeRef.current = data.serverTime;
      }
    });

    socket.on('reconnect_attempt', (attempt: number) => {
      setReconnectAttempts(attempt);
      setConnected(false);
    });

    socket.on('disconnect', () => {
      setConnected(false);
    });

    socket.on('new_notification', (notification: NotificationItem) => {
      lastSyncTimeRef.current = new Date().toISOString();
      callbacksRef.current.onNewNotification?.(notification);
    });

    socket.on('notification_updated', (notification: NotificationItem) => {
      callbacksRef.current.onNotificationUpdated?.(notification);
    });

    socket.on('notifications_deleted', (data: { deletedIds: string[] }) => {
      if (data?.deletedIds) {
        callbacksRef.current.onNotificationsDeleted?.(data.deletedIds);
      }
    });

    socket.on(
      'sync_catchup',
      (data: { notifications: NotificationItem[]; missedCount: number; serverTime: string }) => {
        lastSyncTimeRef.current = data.serverTime;
        if (data.missedCount > 0) {
          setCatchupNotice(`Recovered ${data.missedCount} missed notification(s) after reconnecting.`);
          setTimeout(() => setCatchupNotice(null), 5000);
        }
        callbacksRef.current.onSyncCatchup?.(data.notifications, data.missedCount);
      }
    );

    socket.on('notifications_read', (data: { markedIds: string[]; unreadCount: number }) => {
      callbacksRef.current.onNotificationsRead?.(data.markedIds, data.unreadCount);
    });

    socket.on('preferences_updated', (prefs: CustomerPreferences) => {
      callbacksRef.current.onPreferencesUpdated?.(prefs);
    });

    socket.on('catalog_updated', () => {
      callbacksRef.current.onCatalogUpdated?.();
    });

    const pingInterval = setInterval(() => {
      if (socket.connected) {
        const start = Date.now();
        socket.emit('ping_latency', { clientTime: start });
        socket.once('pong_latency', () => {
          setLatencyMs(Date.now() - start);
        });
      }
    }, 15000);

    return () => {
      clearInterval(pingInterval);
      socket.disconnect();
    };
  }, [customerId]);

  const simulateDrop = () => {
    const socket = socketRef.current;
    if (!socket) return;
    socket.disconnect();
    setTimeout(() => {
      socket.connect();
    }, 4000);
  };

  return {
    connected,
    reconnectAttempts,
    latencyMs,
    catchupNotice,
    simulateDrop
  };
}
