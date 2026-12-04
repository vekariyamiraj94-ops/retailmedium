import { z } from 'zod';

// Allowed image upload constraints (identical on client & server)
export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'] as const;
export const MAX_IMAGE_SIZE_BYTES = 2 * 1024 * 1024; // 2 MB

export const ImageFileMetaSchema = z.object({
  mimetype: z.enum(ALLOWED_IMAGE_TYPES, {
    errorMap: () => ({ message: 'Only JPEG, PNG, WebP, or GIF image files are allowed' })
  }),
  size: z
    .number()
    .positive('Image file cannot be empty')
    .max(MAX_IMAGE_SIZE_BYTES, 'Image file size must not exceed 2 MB')
});

const imageUrlValidator = z
  .string()
  .trim()
  .refine(
    (val) => {
      if (!val) return false;
      if (val.startsWith('/uploads/') || val.startsWith('http://') || val.startsWith('https://')) {
        return true;
      }
      if (/^data:image\/(jpeg|png|webp|gif);base64,/.test(val)) {
        return true;
      }
      return false;
    },
    { message: 'Please provide a valid image URL or upload an image file (JPEG, PNG, WebP, GIF)' }
  );

const optionalImageUrlValidator = z
  .string()
  .trim()
  .optional()
  .or(z.literal(''))
  .refine(
    (val) => {
      if (!val || val === '') return true;
      return (
        val.startsWith('/uploads/') ||
        val.startsWith('http://') ||
        val.startsWith('https://') ||
        /^data:image\/(jpeg|png|webp|gif);base64,/.test(val)
      );
    },
    { message: 'Optional image must be a valid URL or uploaded JPEG/PNG/WebP/GIF image' }
  );

export const ProductUnitEnum = z.enum([
  'kg',
  'g',
  'litre',
  'ml',
  'packet',
  'piece',
  'dozen',
  'bottle',
  'box',
  'pack'
]);

export const NotificationTypeEnum = z.enum([
  'new_product',
  'special_offer',
  'discount',
  'festival_offer',
  'general_announcement',
  'stock_update'
]);

export const NotificationPriorityEnum = z.enum(['normal', 'important', 'urgent']);

// 1. Admin Login Schema (Username or Email + Password)
export const AdminLoginSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(3, 'Username or email must be at least 3 characters')
    .max(100, 'Username or email cannot exceed 100 characters')
    .refine(
      (val) => !val.includes('@') || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val),
      'Please enter a valid email address'
    ),
  password: z
    .string()
    .min(6, 'Password must be at least 6 characters')
    .max(128, 'Password cannot exceed 128 characters'),
  rememberMe: z.boolean().optional().default(false)
});

// 1b. Admin Profile Update Schema
export const AdminProfileUpdateSchema = z
  .object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
    username: z.string().trim().min(3, 'Username must be at least 3 characters').max(40),
    email: z.string().trim().email('Please enter a valid email address'),
    avatarUrl: optionalImageUrlValidator,
    currentPassword: z.string().optional().or(z.literal('')),
    newPassword: z.string().optional().or(z.literal(''))
  })
  .refine(
    (d) =>
      !d.newPassword ||
      (d.newPassword.length >= 6 && !!d.currentPassword && d.currentPassword.length >= 6),
    {
      message: 'Current password and new password (min 6 characters) are required to change password',
      path: ['newPassword']
    }
  );

// 2. Category Creation and Update Schema
export const CategoryInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Category name must be at least 2 characters')
    .max(80, 'Category name cannot exceed 80 characters'),
  description: z
    .string()
    .trim()
    .max(300, 'Description cannot exceed 300 characters')
    .optional()
    .default(''),
  icon: z.string().trim().max(20, 'Icon cannot exceed 20 characters').optional().default('🛒'),
  imageUrl: imageUrlValidator,
  isEnabled: z.boolean().optional().default(true),
  displayOrder: z.coerce.number().int().min(1).max(999).optional().default(99)
});

// 3. Product Variant & Creation/Update Schemas
export const ProductVariantSchema = z
  .object({
    size: z.string().trim().min(1, 'Size label is required').max(40, 'Size cannot exceed 40 characters'),
    price: z.coerce
      .number({ invalid_type_error: 'Variant price must be a valid number' })
      .positive('Variant price must be greater than ₹0')
      .max(1000000),
    discountedPrice: z.preprocess(
      (val) => (val === '' || val === null || val === undefined || Number.isNaN(Number(val)) ? null : Number(val)),
      z.number().positive('Discounted price must be greater than ₹0').nullable().optional()
    ),
    stockQuantity: z.coerce
      .number({ invalid_type_error: 'Variant stock must be a valid number' })
      .int('Stock quantity must be a whole number')
      .min(0, 'Stock quantity cannot be negative')
      .max(1000000)
  })
  .refine(
    (data) => data.discountedPrice == null || data.discountedPrice < data.price,
    { message: 'Discounted price must be strictly less than regular price', path: ['discountedPrice'] }
  );

export const ProductInputSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'Product name must be at least 2 characters')
      .max(120, 'Product name cannot exceed 120 characters'),
    brand: z.string().trim().max(80, 'Brand cannot exceed 80 characters').optional().default('Retailmedium Fresh'),
    categoryId: z.string().trim().min(1, 'Please select a product category'),
    description: z
      .string()
      .trim()
      .min(5, 'Product description must be at least 5 characters')
      .max(1000, 'Product description cannot exceed 1000 characters'),
    price: z.coerce
      .number({ invalid_type_error: 'Price must be a valid number' })
      .positive('Price must be greater than ₹0')
      .max(1000000, 'Price is too high'),
    discountedPrice: z.preprocess(
      (val) => (val === '' || val === null || val === undefined || Number.isNaN(Number(val)) ? null : Number(val)),
      z.number().positive('Discounted price must be greater than 0').nullable().optional()
    ),
    unit: ProductUnitEnum,
    packSize: z.string().trim().max(60, 'Pack size cannot exceed 60 characters').optional().default(''),
    stockQuantity: z.coerce
      .number({ invalid_type_error: 'Stock quantity must be a valid number' })
      .int('Stock quantity must be a whole number')
      .min(0, 'Stock quantity cannot be negative')
      .max(1000000, 'Stock quantity is too high'),
    soldQuantity: z.coerce
      .number()
      .int()
      .min(0)
      .optional()
      .default(0),
    isAvailable: z.boolean().default(true),
    isFeatured: z.boolean().default(false),
    isNewArrival: z.boolean().optional().default(false),
    variants: z.array(ProductVariantSchema).optional().default([]),
    imageUrl: imageUrlValidator
  })
  .refine(
    (data) => {
      if (data.discountedPrice !== null && data.discountedPrice !== undefined) {
        return data.discountedPrice < data.price;
      }
      return true;
    },
    {
      message: 'Discounted price must be strictly less than regular price',
      path: ['discountedPrice']
    }
  );

export const StockUpdateSchema = z.object({
  stockQuantity: z.coerce.number().int().min(0, 'Stock cannot be negative').max(1000000),
  isAvailable: z.boolean().optional(),
  variantIndex: z.coerce.number().int().min(0).optional()
});

// 4. Notification Creation Schema (Admin -> Customers)
export const CreateNotificationSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(3, 'Notification title must be at least 3 characters')
      .max(120, 'Notification title cannot exceed 120 characters'),
    message: z
      .string()
      .trim()
      .min(5, 'Notification message must be at least 5 characters')
      .max(1000, 'Notification message cannot exceed 1000 characters'),
    type: NotificationTypeEnum,
    targetAudience: z.literal('all_customers').default('all_customers'),
    priority: NotificationPriorityEnum.default('normal'),
    imageUrl: optionalImageUrlValidator,
    channels: z
      .object({
        inApp: z.boolean().default(true),
        email: z.boolean().default(false),
        push: z.boolean().default(true)
      })
      .default({ inApp: true, email: false, push: true })
  })
  .refine(
    (data) => data.channels.inApp || data.channels.email || data.channels.push,
    {
      message: 'At least one delivery channel must be enabled',
      path: ['channels', 'inApp']
    }
  );

// 4b. Notification Update Schema (Admin edits notification content)
export const UpdateNotificationSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, 'Notification title must be at least 3 characters')
    .max(120, 'Notification title cannot exceed 120 characters'),
  message: z
    .string()
    .trim()
    .min(5, 'Notification message must be at least 5 characters')
    .max(1000, 'Notification message cannot exceed 1000 characters'),
  type: NotificationTypeEnum,
  priority: NotificationPriorityEnum.default('normal'),
  imageUrl: optionalImageUrlValidator
});

// 4c. Bulk Delete Notifications Schema
export const BulkDeleteNotificationsSchema = z.object({
  ids: z
    .array(z.string().trim().min(1))
    .min(1, 'Please select at least one notification to delete')
});

// 5. Customer Notification Preferences Schema
export const CustomerPreferencesSchema = z
  .object({
    customerId: z.string().trim().min(6, 'Valid customer identifier is required'),
    inApp: z.boolean().default(true),
    email: z.boolean().default(false),
    emailAddress: z
      .string()
      .trim()
      .email('Please enter a valid email address')
      .optional()
      .or(z.literal('')),
    push: z.boolean().default(false)
  })
  .refine(
    (data) => {
      if (data.email && (!data.emailAddress || data.emailAddress.trim() === '')) {
        return false;
      }
      return true;
    },
    {
      message: 'Email address is required when Email notifications are enabled',
      path: ['emailAddress']
    }
  );

// 6. Mark Read Batch Schema (Concurrency-safe & Idempotent)
export const MarkReadBatchSchema = z
  .object({
    customerId: z.string().trim().min(6, 'Customer identifier is required'),
    notificationIds: z.array(z.string()).optional(),
    markAll: z.boolean().optional(),
    readBeforeTimestamp: z
      .string()
      .datetime({ message: 'readBeforeTimestamp must be a valid ISO 8601 datetime' }),
    idempotencyKey: z.string().min(6, 'Idempotency key is required')
  })
  .refine(
    (data) => {
      const hasIds = Array.isArray(data.notificationIds) && data.notificationIds.length > 0;
      return hasIds || data.markAll === true;
    },
    {
      message: 'Provide notificationIds or set markAll to true',
      path: ['markAll']
    }
  );

// 7. Web Push Subscription Schema
export const PushSubscriptionSchema = z.object({
  customerId: z.string().trim().min(6, 'Customer identifier is required'),
  endpoint: z.string().url('Push endpoint must be a valid URL'),
  keys: z.object({
    p256dh: z.string().min(10, 'Valid p256dh key required'),
    auth: z.string().min(6, 'Valid auth secret required')
  }),
  permission: z.enum(['granted', 'denied', 'default'])
});

// 8. Query Filter Schemas
export const NotificationFilterSchema = z.object({
  customerId: z.string().optional(),
  status: z.enum(['all', 'unread', 'read']).default('all'),
  type: z.string().optional(),
  limit: z.coerce.number().min(1).max(200).default(100),
  since: z.string().datetime().optional()
});

export const ProductFilterSchema = z.object({
  search: z.string().optional(),
  categoryId: z.string().optional(),
  minPrice: z.preprocess(
    (v) => (v === '' || v === undefined ? undefined : Number(v)),
    z.number().min(0).optional()
  ),
  maxPrice: z.preprocess(
    (v) => (v === '' || v === undefined ? undefined : Number(v)),
    z.number().min(0).optional()
  ),
  sort: z.enum(['newest', 'price_asc', 'price_desc']).default('newest'),
  featured: z.enum(['true', 'false']).optional(),
  newArrivals: z.enum(['true', 'false']).optional(),
  offersOnly: z.enum(['true', 'false']).optional(),
  includeUnavailable: z.enum(['true', 'false']).optional()
});

// 9. Offers & Discounts Schema
export const OfferInputSchema = z.object({
  title: z.string().trim().min(3, 'Offer title must be at least 3 characters').max(100),
  description: z.string().trim().min(5, 'Offer description must be at least 5 characters').max(300),
  discountPercentage: z.coerce
    .number({ invalid_type_error: 'Discount percentage must be a number' })
    .min(1, 'Minimum discount is 1%')
    .max(90, 'Maximum discount is 90%'),
  startDate: z.string().trim().min(4, 'Start date is required'),
  expiryDate: z.string().trim().min(4, 'Expiry date is required'),
  productIds: z.array(z.string().trim().min(1)).min(1, 'Assign at least one product to this offer'),
  isEnabled: z.boolean().optional().default(true)
});

// 10. Homepage CMS Schema
export const HomepageSettingsSchema = z.object({
  heroBadge: z.string().trim().min(3).max(120),
  heroHeading: z.string().trim().min(5).max(160),
  heroDescription: z.string().trim().min(10).max(500),
  heroImageUrl: imageUrlValidator,
  announcementEnabled: z.boolean().default(true),
  announcementText: z.string().trim().max(260).default(''),
  promoBannerEnabled: z.boolean().default(true),
  promoBannerTitle: z.string().trim().max(140).default(''),
  promoBannerSubtitle: z.string().trim().max(260).default(''),
  featuredProductIds: z.array(z.string()).default([]),
  popularCategoryIds: z.array(z.string()).default([])
});

// 11. About Us & Contact CMS Schema
export const BranchInfoSchema = z.object({
  name: z.string().trim().min(2).max(100),
  address: z.string().trim().min(3).max(200),
  hours: z.string().trim().min(3).max(100)
});

export const AboutHighlightSchema = z.object({
  title: z.string().trim().min(2).max(80),
  description: z.string().trim().min(5).max(240)
});

export const CompanyInfoSettingsSchema = z.object({
  storeName: z.string().trim().min(2).max(80),
  tagline: z.string().trim().min(2).max(140),
  aboutHeading: z.string().trim().min(3).max(160),
  aboutSummary: z.string().trim().min(10).max(1200),
  aboutMission: z.string().trim().min(5).max(600),
  aboutHighlights: z.array(AboutHighlightSchema).min(1).max(6),
  address: z.string().trim().min(5).max(240),
  city: z.string().trim().min(2).max(100),
  phone: z.string().trim().min(6).max(40),
  email: z.string().trim().email('Please enter a valid contact email'),
  openingHours: z.string().trim().min(3).max(120),
  branches: z.array(BranchInfoSchema).default([]),
  socialLinks: z
    .object({
      instagram: z.string().trim().max(200).optional().default(''),
      facebook: z.string().trim().max(200).optional().default(''),
      whatsapp: z.string().trim().max(100).optional().default('')
    })
    .default({ instagram: '', facebook: '', whatsapp: '' })
});

// 12. Customer Checkout & Order Schemas (Cash on Delivery)
export const OrderStatusEnum = z.enum([
  'Order Placed',
  'Confirmed',
  'Processing',
  'Out for Delivery',
  'Delivered',
  'Cancelled'
]);

export const CustomerDetailsSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, 'Full name must be at least 2 characters')
    .max(100, 'Full name cannot exceed 100 characters'),
  mobileNumber: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, 'Please enter a valid 10-digit Indian mobile number'),
  email: z
    .string()
    .trim()
    .email('Please enter a valid email address')
    .optional()
    .or(z.literal('')),
  houseNo: z
    .string()
    .trim()
    .min(1, 'House / Flat Number is required')
    .max(100, 'House / Flat Number cannot exceed 100 characters'),
  streetArea: z
    .string()
    .trim()
    .min(2, 'Street / Area is required')
    .max(200, 'Street / Area cannot exceed 200 characters'),
  landmark: z
    .string()
    .trim()
    .max(150, 'Landmark cannot exceed 150 characters')
    .optional()
    .or(z.literal('')),
  city: z
    .string()
    .trim()
    .min(2, 'City is required')
    .max(100, 'City cannot exceed 100 characters'),
  state: z
    .string()
    .trim()
    .min(2, 'State is required')
    .max(100, 'State cannot exceed 100 characters'),
  pinCode: z
    .string()
    .trim()
    .regex(/^[1-9]\d{5}$/, 'Please enter a valid 6-digit Indian PIN code'),
  deliveryInstructions: z
    .string()
    .trim()
    .max(300, 'Delivery instructions cannot exceed 300 characters')
    .optional()
    .or(z.literal(''))
});

export const OrderCartItemSchema = z.object({
  productId: z.string().trim().min(1, 'Product ID is required'),
  quantity: z.coerce
    .number({ invalid_type_error: 'Quantity must be a valid number' })
    .int('Quantity must be a whole number')
    .min(1, 'Quantity must be at least 1')
    .max(500, 'Quantity cannot exceed 500 per item'),
  variantIndex: z.coerce.number().int().min(0).optional()
});

export const PlaceOrderSchema = z.object({
  customerId: z.string().trim().optional(),
  customerDetails: CustomerDetailsSchema,
  items: z.array(OrderCartItemSchema).min(1, 'Your cart is empty'),
  paymentMethod: z.literal('COD').default('COD')
});

export const ValidateCartSchema = z.object({
  items: z.array(OrderCartItemSchema).min(1, 'Cart cannot be empty')
});

export const UpdateOrderStatusSchema = z.object({
  orderStatus: OrderStatusEnum
});
