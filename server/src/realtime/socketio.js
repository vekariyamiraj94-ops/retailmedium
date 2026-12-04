import { Server } from 'socket.io';
import { db } from '../db/store.js';
import { MarkReadBatchSchema } from '@supermarket/shared';

export class SocketIOManager {
    io = null;
    customerSocketMap = new Map(); // customerId -> Set of socketIds
    
    initialize(server) {
        this.io = new Server(server, {
            cors: {
                origin: '*',
                methods: ['GET', 'POST']
            },
            pingInterval: 15000,
            pingTimeout: 20000
        });
        
        this.io.on('connection', (socket) => {
            let currentCustomerId = null;
            
            // Customer browser registers its anonymous customerId and optional lastSyncTimestamp
            socket.on('register_customer', async (data) => {
                const { customerId, lastSyncTimestamp } = data || {};
                if (!customerId || typeof customerId !== 'string') {
                    socket.emit('register_error', { message: 'Valid customerId required' });
                    return;
                }
                
                // Leave previous customer room if re-registering
                if (currentCustomerId && currentCustomerId !== customerId) {
                    socket.leave(`customer:${currentCustomerId}`);
                }
                
                currentCustomerId = customerId;
                socket.join('all_customers');
                socket.join(`customer:${customerId}`);
                
                if (!this.customerSocketMap.has(customerId)) {
                    this.customerSocketMap.set(customerId, new Set());
                }
                this.customerSocketMap.get(customerId).add(socket.id);
                
                const { unreadCount } = await db.getNotifications({ customerId, limit: 200 });
                
                socket.emit('customer_registered', {
                    success: true,
                    customerId,
                    unreadCount,
                    serverTime: new Date().toISOString()
                });
                
                // Reconnection catch-up: recover missed notifications since lastSyncTimestamp
                if (lastSyncTimestamp) {
                    const parsedTime = Date.parse(lastSyncTimestamp);
                    if (!Number.isNaN(parsedTime)) {
                        const { items } = await db.getNotifications({
                            customerId,
                            status: 'all',
                            since: lastSyncTimestamp,
                            limit: 100
                        });
                        
                        socket.emit('sync_catchup', {
                            notifications: items,
                            missedCount: items.length,
                            serverTime: new Date().toISOString()
                        });
                    }
                }
            });
            
            // Heartbeat latency measurement
            socket.on('ping_latency', (data) => {
                socket.emit('pong_latency', {
                    clientTime: data?.clientTime || Date.now(),
                    serverTime: Date.now()
                });
            });
            
            // Real-time Mark Read handler with multi-tab sync
            socket.on('mark_read', async (payload) => {
                try {
                    const validated = MarkReadBatchSchema.parse(payload);
                    const { markedIds, unreadCount } = await db.markNotificationsRead(validated.customerId, {
                        notificationIds: validated.notificationIds,
                        markAll: validated.markAll,
                        readBeforeTimestamp: validated.readBeforeTimestamp,
                        idempotencyKey: validated.idempotencyKey
                    });
                    
                    this.io?.to(`customer:${validated.customerId}`).emit('notifications_read', {
                        markedIds,
                        unreadCount,
                        readBeforeTimestamp: validated.readBeforeTimestamp
                    });
                }
                catch (err) {
                    socket.emit('error_event', { message: 'Failed to process mark read', error: err?.message });
                }
            });
            
            socket.on('disconnect', () => {
                if (currentCustomerId && this.customerSocketMap.has(currentCustomerId)) {
                    const set = this.customerSocketMap.get(currentCustomerId);
                    set.delete(socket.id);
                    if (set.size === 0) {
                        this.customerSocketMap.delete(currentCustomerId);
                    }
                }
            });
        });
        
        console.log('🔌 [Socket.IO] Customer real-time notification hub initialized');
    }
    
    broadcastToAllCustomers(event, payload) {
        if (!this.io)
            return;
        this.io.to('all_customers').emit(event, payload);
    }
    
    emitToCustomer(customerId, event, payload) {
        if (!this.io)
            return;
        this.io.to(`customer:${customerId}`).emit(event, payload);
    }
    
    getConnectedCustomerCount() {
        return this.customerSocketMap.size;
    }
    
    getConnectedSocketCount() {
        if (!this.io)
            return 0;
        return this.io.sockets.sockets.size;
    }
}

export const socketManager = new SocketIOManager();
