import { useState, useEffect, useRef } from 'react';
import { io } from 'socket.io-client';

export function useSocket({ customerId, onNewNotification, onNotificationUpdated, onNotificationsDeleted, onSyncCatchup, onNotificationsRead, onPreferencesUpdated, onCatalogUpdated }) {
    const [connected, setConnected] = useState(false);
    const [reconnectAttempts, setReconnectAttempts] = useState(0);
    const [latencyMs, setLatencyMs] = useState(null);
    const [catchupNotice, setCatchupNotice] = useState(null);
    
    const socketRef = useRef(null);
    const lastSyncTimeRef = useRef(new Date().toISOString());
    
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
        if (!customerId)
            return;

        const apiOrigin = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
        const isVercelSameOrigin =
            typeof window !== 'undefined' &&
            window.location.hostname.endsWith('.vercel.app') &&
            !apiOrigin;

        // Vercel serverless functions do not host persistent Socket.IO WebSockets; stay gracefully in HTTP polling/in-app mode
        if (isVercelSameOrigin) {
            return;
        }

        const socket = io(apiOrigin || '/', {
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
        
        socket.on('customer_registered', (data) => {
            if (data?.serverTime) {
                lastSyncTimeRef.current = data.serverTime;
            }
        });
        
        socket.on('reconnect_attempt', (attempt) => {
            setReconnectAttempts(attempt);
            setConnected(false);
        });
        
        socket.on('disconnect', () => {
            setConnected(false);
        });
        
        socket.on('new_notification', (notification) => {
            lastSyncTimeRef.current = new Date().toISOString();
            callbacksRef.current.onNewNotification?.(notification);
        });
        
        socket.on('notification_updated', (notification) => {
            callbacksRef.current.onNotificationUpdated?.(notification);
        });
        
        socket.on('notifications_deleted', (data) => {
            if (data?.deletedIds) {
                callbacksRef.current.onNotificationsDeleted?.(data.deletedIds);
            }
        });
        
        socket.on('sync_catchup', (data) => {
            lastSyncTimeRef.current = data.serverTime;
            if (data.missedCount > 0) {
                setCatchupNotice(`Recovered ${data.missedCount} missed notification(s) after reconnecting.`);
                setTimeout(() => setCatchupNotice(null), 5000);
            }
            callbacksRef.current.onSyncCatchup?.(data.notifications, data.missedCount);
        });
        
        socket.on('notifications_read', (data) => {
            callbacksRef.current.onNotificationsRead?.(data.markedIds, data.unreadCount);
        });
        
        socket.on('preferences_updated', (prefs) => {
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
        if (!socket)
            return;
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
