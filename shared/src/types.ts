import { z } from 'zod';
import {
  ProductUnitEnum,
  NotificationTypeEnum,
  NotificationPriorityEnum,
  AdminLoginSchema,
  AdminProfileUpdateSchema,
  CategoryInputSchema,
  ProductVariantSchema,
  ProductInputSchema,
  StockUpdateSchema,
  CreateNotificationSchema,
  UpdateNotificationSchema,
  BulkDeleteNotificationsSchema,
  CustomerPreferencesSchema,
  MarkReadBatchSchema,
  PushSubscriptionSchema,
  NotificationFilterSchema,
  ProductFilterSchema,
  ImageFileMetaSchema,
  OfferInputSchema,
  HomepageSettingsSchema,
  CompanyInfoSettingsSchema,
  OrderStatusEnum,
  CustomerDetailsSchema,
  OrderCartItemSchema,
  PlaceOrderSchema,
  ValidateCartSchema,
  UpdateOrderStatusSchema
} from './schemas';

export type ProductUnit = z.infer<typeof ProductUnitEnum>;
export type NotificationType = z.infer<typeof NotificationTypeEnum>;
export type NotificationPriority = z.infer<typeof NotificationPriorityEnum>;

export type AdminLoginInput = z.infer<typeof AdminLoginSchema>;
export type AdminProfileUpdateInput = z.infer<typeof AdminProfileUpdateSchema>;
export type CategoryInput = z.infer<typeof CategoryInputSchema>;
export type ProductVariant = z.infer<typeof ProductVariantSchema>;
export type ProductInput = z.infer<typeof ProductInputSchema>;
export type StockUpdateInput = z.infer<typeof StockUpdateSchema>;
export type CreateNotificationInput = z.infer<typeof CreateNotificationSchema>;
export type UpdateNotificationInput = z.infer<typeof UpdateNotificationSchema>;
export type BulkDeleteNotificationsInput = z.infer<typeof BulkDeleteNotificationsSchema>;
export type CustomerPreferences = z.infer<typeof CustomerPreferencesSchema>;
export type MarkReadBatchInput = z.infer<typeof MarkReadBatchSchema>;
export type PushSubscriptionInput = z.infer<typeof PushSubscriptionSchema>;
export type NotificationFilterQuery = z.infer<typeof NotificationFilterSchema>;
export type ProductFilterQuery = z.infer<typeof ProductFilterSchema>;
export type ImageFileMeta = z.infer<typeof ImageFileMetaSchema>;
export type OfferInput = z.infer<typeof OfferInputSchema>;
export type HomepageSettings = z.infer<typeof HomepageSettingsSchema>;
export type CompanyInfoSettings = z.infer<typeof CompanyInfoSettingsSchema>;
export type OrderStatus = z.infer<typeof OrderStatusEnum>;
export type CustomerDetails = z.infer<typeof CustomerDetailsSchema>;
export type OrderCartItemInput = z.infer<typeof OrderCartItemSchema>;
export type PlaceOrderInput = z.infer<typeof PlaceOrderSchema>;
export type ValidateCartInput = z.infer<typeof ValidateCartSchema>;
export type UpdateOrderStatusInput = z.infer<typeof UpdateOrderStatusSchema>;

export interface AdminUser {
  id: string;
  username: string;
  name: string;
  email: string;
  avatarUrl?: string;
  role: 'admin';
}

export interface AuthResponse {
  token: string;
  admin: AdminUser;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  icon: string;
  imageUrl: string;
  isEnabled: boolean;
  displayOrder: number;
  productCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface Product {
  id: string;
  name: string;
  brand?: string;
  categoryId: string;
  categoryName?: string;
  description: string;
  price: number;
  discountedPrice: number | null;
  unit: ProductUnit;
  packSize?: string;
  stockQuantity: number;
  soldQuantity?: number;
  isAvailable: boolean;
  isFeatured: boolean;
  isNewArrival?: boolean;
  variants?: ProductVariant[];
  imageUrl: string;
  createdAt: string;
  updatedAt: string;
}

export interface Offer {
  id: string;
  title: string;
  description: string;
  discountPercentage: number;
  startDate: string;
  expiryDate: string;
  productIds: string[];
  isEnabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ChannelDeliveryStatus {
  inApp: {
    status: 'delivered' | 'skipped' | 'failed';
    deliveredCount: number;
    reason: string;
  };
  email: {
    status: 'sent' | 'partial' | 'skipped' | 'failed';
    sentCount: number;
    failedCount: number;
    reason: string;
  };
  push: {
    status: 'sent' | 'partial' | 'skipped' | 'failed';
    sentCount: number;
    failedCount: number;
    reason: string;
  };
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: NotificationType;
  targetAudience: 'all_customers';
  priority: NotificationPriority;
  imageUrl?: string;
  createdAt: string;
  updatedAt?: string;
  createdBy: string;
  isRead: boolean; // Computed per customerId
  readAt: string | null;
  channels: {
    inApp: boolean;
    email: boolean;
    push: boolean;
  };
  deliveryStatus: ChannelDeliveryStatus;
}

export interface ActivityLog {
  id: string;
  action: string;
  entityType: 'product' | 'category' | 'notification' | 'auth' | 'offer' | 'settings' | 'order';
  summary: string;
  timestamp: string;
}

export interface OrderItem {
  productId: string;
  name: string;
  brand: string;
  categoryId: string;
  categoryName: string;
  imageUrl: string;
  packSize: string;
  mrp: number;
  sellingPrice: number;
  discount: number;
  quantity: number;
  lineTotal: number;
  variantIndex?: number;
}

export interface Order {
  orderId: string;
  customerId?: string;
  customerDetails: CustomerDetails;
  items: OrderItem[];
  totalQuantity: number;
  mrpTotal: number;
  discountTotal: number;
  subtotal: number;
  deliveryCharge: number;
  totalAmount: number;
  paymentMethod: 'COD';
  paymentStatus: 'Pending' | 'Paid' | 'Refunded';
  orderStatus: OrderStatus;
  stockDeducted: boolean;
  stockRestored: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AdminOverviewStats {
  totalProducts: number;
  totalCategories: number;
  totalStockUnits: number;
  inStockProducts: number;
  lowStockProducts: number;
  outOfStockProducts: number;
  activeOffersCount: number;
  totalInventoryValue: number;
  totalNotificationsSent: number;
  totalOrders: number;
  pendingOrders: number;
  completedOrders: number;
  totalSales: number;
  dailyOrders: { date: string; orders: number; sales: number }[];
  monthlySales: { month: string; orders: number; sales: number }[];
  bestSellingProducts: { productId: string; name: string; soldQuantity: number; revenue: number }[];
  categorySales: { categoryId: string; name: string; unitsSold: number; revenue: number }[];
  categoryBreakdown: { name: string; count: number; stock: number }[];
  recentActivities: ActivityLog[];
}
