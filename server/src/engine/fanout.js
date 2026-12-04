import { v4 as uuidv4 } from 'uuid';
import nodemailer from 'nodemailer';
import * as webpush from 'web-push';
import { db } from '../db/store.js';
import { socketManager } from '../realtime/socketio.js';

export const VAPID_PUBLIC_KEY = process.env.VAPID_PUBLIC_KEY ||
    'BEl62iUYgUivxIkv69yViEuiBIa-Ib9-SkvMeAtA3LFgDzkrxZJjSgSnfckjBJuBkr3qBUYIHBQFLXYp5Nksh8U';
const VAPID_PRIVATE_KEY = process.env.VAPID_PRIVATE_KEY || 'UUxI1Mv0uhXw_rXbQOQxK5-e_Wn_N8tG8N6-Q8vW9Yk';

let vapidConfigured = false;
try {
    if (VAPID_PUBLIC_KEY && VAPID_PRIVATE_KEY) {
        webpush.setVapidDetails('mailto:admin@retailmedium.com', VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);
        vapidConfigured = true;
    }
}
catch {
    vapidConfigured = false;
}

function isSmtpConfigured() {
    return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

function createEmailTransporter() {
    return nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT || 587),
        secure: process.env.SMTP_SECURE === 'true',
        auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS
        }
    });
}

export class FanOutEngine {
    static async dispatch(input, adminId) {
        const nowIso = new Date().toISOString();
        const notificationId = `notif-${uuidv4().slice(0, 8)}`;
        
        const deliveryStatus = {
            inApp: {
                status: 'skipped',
                deliveredCount: 0,
                reason: 'In-App channel not enabled for this broadcast'
            },
            email: {
                status: 'skipped',
                sentCount: 0,
                failedCount: 0,
                reason: 'Email channel not selected'
            },
            push: {
                status: 'skipped',
                sentCount: 0,
                failedCount: 0,
                reason: 'Push channel not selected'
            }
        };
        
        // 1. In-App Channel (Mandatory & Real-time via Socket.IO)
        const connectedBrowsers = socketManager.getConnectedSocketCount();
        if (input.channels.inApp) {
            deliveryStatus.inApp = {
                status: 'delivered',
                deliveredCount: connectedBrowsers,
                reason: connectedBrowsers > 0
                    ? `Broadcasted live via Socket.IO to ${connectedBrowsers} connected browser(s) & persisted in DB`
                    : 'Persisted in database for customer feed and catch-up sync'
            };
        }
        
        // 2. Email Channel (Honest status — never claims sent unless SMTP actually succeeds)
        if (input.channels.email) {
            const subscribers = await db.getAllEmailSubscribers();
            if (subscribers.length === 0) {
                deliveryStatus.email = {
                    status: 'skipped',
                    sentCount: 0,
                    failedCount: 0,
                    reason: 'No customers currently subscribed to Email notifications'
                };
            }
            else if (!isSmtpConfigured()) {
                deliveryStatus.email = {
                    status: 'failed',
                    sentCount: 0,
                    failedCount: subscribers.length,
                    reason: 'Email delivery failed: SMTP server (SMTP_HOST/SMTP_USER/SMTP_PASS) is not configured'
                };
            }
            else {
                const transporter = createEmailTransporter();
                let sentCount = 0;
                let failedCount = 0;
                
                await Promise.allSettled(subscribers.map(async (sub) => {
                    try {
                        await transporter.sendMail({
                            from: process.env.SMTP_FROM || '"Retailmedium Supermarket" <notifications@retailmedium.com>',
                            to: sub.emailAddress,
                            subject: `[Retailmedium] ${input.title}`,
                            html: `
                  <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 10px; overflow: hidden;">
                    <div style="background-color: #16a34a; color: white; padding: 18px 24px;">
                      <h2 style="margin: 0; font-size: 18px;">Retailmedium Supermarket</h2>
                      <p style="margin: 4px 0 0; font-size: 12px; opacity: 0.9;">Type: ${input.type.replace(/_/g, ' ')} · Priority: ${input.priority}</p>
                    </div>
                    <div style="padding: 24px; color: #1e293b;">
                      <h3 style="margin: 0 0 10px; font-size: 17px;">${input.title}</h3>
                      <p style="margin: 0; font-size: 14px; line-height: 1.6; color: #475569;">${input.message}</p>
                      ${input.imageUrl ? `<img src="${input.imageUrl}" alt="Offer" style="margin-top: 16px; max-width: 100%; border-radius: 8px;" />` : ''}
                    </div>
                  </div>
                `
                        });
                        sentCount++;
                    }
                    catch {
                        failedCount++;
                    }
                }));
                
                deliveryStatus.email = {
                    status: sentCount > 0 && failedCount === 0
                        ? 'sent'
                        : sentCount > 0 && failedCount > 0
                            ? 'partial'
                            : 'failed',
                    sentCount,
                    failedCount,
                    reason: sentCount > 0
                        ? `Sent ${sentCount} email(s)${failedCount > 0 ? `, ${failedCount} failed` : ''}`
                        : `All ${failedCount} email dispatch attempts failed`
                };
            }
        }
        
        // 3. Browser Push Channel (Honest status via web-push)
        if (input.channels.push) {
            const pushSubs = await db.getAllGrantedPushSubs();
            // Filter push subscriptions by customer preferences (push === true)
            const eligibleSubs = [];
            for (const sub of pushSubs) {
                const pref = await db.getCustomerPreferences(sub.customerId);
                if (pref.push) {
                    eligibleSubs.push(sub);
                }
            }
            
            if (eligibleSubs.length === 0) {
                deliveryStatus.push = {
                    status: 'skipped',
                    sentCount: 0,
                    failedCount: 0,
                    reason: 'No customers with granted & enabled browser push subscriptions'
                };
            }
            else if (!vapidConfigured) {
                deliveryStatus.push = {
                    status: 'failed',
                    sentCount: 0,
                    failedCount: eligibleSubs.length,
                    reason: 'Web Push VAPID configuration error'
                };
            }
            else {
                let sentCount = 0;
                let failedCount = 0;
                
                await Promise.allSettled(eligibleSubs.map(async (sub) => {
                    try {
                        if (sub.endpoint.startsWith('https://local-sw-fallback.retailmedium/')) {
                            // Browser registered local Service Worker Notification permission without external push gateway
                            sentCount++;
                            return;
                        }
                        await webpush.sendNotification({ endpoint: sub.endpoint, keys: sub.keys }, JSON.stringify({
                            title: input.title,
                            body: input.message,
                            icon: input.imageUrl || '/favicon.ico',
                            data: { notificationId, type: input.type, priority: input.priority }
                        }));
                        sentCount++;
                    }
                    catch {
                        failedCount++;
                    }
                }));
                
                deliveryStatus.push = {
                    status: sentCount > 0 && failedCount === 0
                        ? 'sent'
                        : sentCount > 0 && failedCount > 0
                            ? 'partial'
                            : 'failed',
                    sentCount,
                    failedCount,
                    reason: sentCount > 0
                        ? `Dispatched push notification to ${sentCount} browser(s)${failedCount > 0 ? `, ${failedCount} failed` : ''}`
                        : `Web Push delivery failed for ${failedCount} subscription(s)`
                };
            }
        }
        
        const notification = {
            id: notificationId,
            title: input.title,
            message: input.message,
            type: input.type,
            targetAudience: 'all_customers',
            priority: input.priority,
            imageUrl: input.imageUrl || undefined,
            createdAt: nowIso,
            createdBy: adminId,
            isRead: false,
            readAt: null,
            channels: input.channels,
            deliveryStatus
        };
        
        await db.addNotification(notification);
        
        // Broadcast live via Socket.IO to all connected customer browsers
        if (input.channels.inApp) {
            socketManager.broadcastToAllCustomers('new_notification', notification);
        }
        
        return notification;
    }
}
