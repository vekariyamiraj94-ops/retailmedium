export {
  ALLOWED_IMAGE_TYPES,
  MAX_IMAGE_SIZE_BYTES,
  ImageFileMetaSchema,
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
  OfferInputSchema,
  HomepageSettingsSchema,
  BranchInfoSchema,
  AboutHighlightSchema,
  CompanyInfoSettingsSchema,
  OrderStatusEnum,
  CustomerDetailsSchema,
  OrderCartItemSchema,
  PlaceOrderSchema,
  ValidateCartSchema,
  UpdateOrderStatusSchema
} from './schemas';

export * from './types';

export const FREE_DELIVERY_THRESHOLD = 499;
export const STANDARD_DELIVERY_CHARGE = 29;

export function calculateDeliveryCharge(subtotal: number): number {
  if (subtotal <= 0) return 0;
  return subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : STANDARD_DELIVERY_CHARGE;
}

export function formatINR(amount: number): string {
  if (typeof amount !== 'number' || Number.isNaN(amount)) return '₹0';
  const isWhole = Math.abs(amount - Math.round(amount)) < 0.001;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: isWhole ? 0 : 2,
    maximumFractionDigits: 2
  }).format(amount);
}

export function formatZodErrors(error: any): Record<string, string> {
  const formatted: Record<string, string> = {};
  if (error && error.errors && Array.isArray(error.errors)) {
    for (const issue of error.errors) {
      const path = issue.path.join('.');
      if (!formatted[path]) {
        formatted[path] = issue.message;
      }
    }
  }
  return formatted;
}
