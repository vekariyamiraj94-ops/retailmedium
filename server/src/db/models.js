import mongoose, { Schema } from 'mongoose';

const AdminSchema = new Schema({
    id: { type: String, required: true, unique: true, index: true },
    username: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, index: true },
    avatarUrl: { type: String, default: '' },
    password: { type: String, required: true },
    role: { type: String, enum: ['admin'], default: 'admin', required: true }
});

const CategorySchema = new Schema({
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true },
    slug: { type: String, required: true, unique: true },
    description: { type: String, default: '' },
    icon: { type: String, default: '🛒' },
    imageUrl: { type: String, required: true },
    isEnabled: { type: Boolean, default: true, index: true },
    displayOrder: { type: Number, default: 99, index: true },
    createdAt: { type: String, required: true },
    updatedAt: { type: String, required: true }
});

const ProductVariantSubSchema = new Schema({
    size: { type: String, required: true },
    price: { type: Number, required: true },
    discountedPrice: { type: Number, default: null },
    stockQuantity: { type: Number, required: true, default: 0 }
}, { _id: false });

const ProductSchema = new Schema({
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, index: true },
    brand: { type: String, default: 'Retailmedium Fresh' },
    categoryId: { type: String, required: true, index: true },
    description: { type: String, required: true },
    price: { type: Number, required: true },
    discountedPrice: { type: Number, default: null },
    unit: { type: String, required: true },
    packSize: { type: String, default: '' },
    stockQuantity: { type: Number, required: true, default: 0, min: 0 },
    soldQuantity: { type: Number, required: true, default: 0, min: 0 },
    isAvailable: { type: Boolean, default: true, index: true },
    isFeatured: { type: Boolean, default: false },
    isNewArrival: { type: Boolean, default: false },
    variants: { type: [ProductVariantSubSchema], default: [] },
    imageUrl: { type: String, required: true },
    createdAt: { type: String, required: true, index: true },
    updatedAt: { type: String, required: true }
});

const OfferSchema = new Schema({
    id: { type: String, required: true, unique: true, index: true },
    title: { type: String, required: true },
    description: { type: String, required: true },
    discountPercentage: { type: Number, required: true },
    startDate: { type: String, required: true },
    expiryDate: { type: String, required: true },
    productIds: { type: [String], default: [] },
    isEnabled: { type: Boolean, default: true, index: true },
    createdAt: { type: String, required: true },
    updatedAt: { type: String, required: true }
});

const SiteSettingsSchema = new Schema({
    key: { type: String, required: true, unique: true, enum: ['homepage', 'company'] },
    value: { type: Schema.Types.Mixed, required: true },
    updatedAt: { type: String, required: true }
});

const NotificationSchema = new Schema({
    id: { type: String, required: true, unique: true, index: true },
    title: { type: String, required: true },
    message: { type: String, required: true },
    type: {
        type: String,
        enum: ['new_product', 'special_offer', 'discount', 'festival_offer', 'general_announcement', 'stock_update'],
        required: true,
        index: true
    },
    targetAudience: { type: String, enum: ['all_customers'], default: 'all_customers' },
    priority: { type: String, enum: ['normal', 'important', 'urgent'], default: 'normal' },
    imageUrl: { type: String, default: '' },
    createdAt: { type: String, required: true, index: true },
    updatedAt: { type: String },
    createdBy: { type: String, required: true },
    channels: {
        inApp: { type: Boolean, default: true },
        email: { type: Boolean, default: false },
        push: { type: Boolean, default: true }
    },
    deliveryStatus: { type: Schema.Types.Mixed, required: true }
});

const CustomerPreferenceSchema = new Schema({
    customerId: { type: String, required: true, unique: true, index: true },
    inApp: { type: Boolean, default: true },
    email: { type: Boolean, default: false },
    emailAddress: { type: String, default: '' },
    push: { type: Boolean, default: false },
    updatedAt: { type: Date, default: Date.now }
});

const CustomerReadSchema = new Schema({
    customerId: { type: String, required: true, index: true },
    notificationId: { type: String, required: true, index: true },
    readAt: { type: String, required: true }
});
CustomerReadSchema.index({ customerId: 1, notificationId: 1 }, { unique: true });

const PushSubSchema = new Schema({
    customerId: { type: String, required: true, unique: true, index: true },
    endpoint: { type: String, required: true },
    keys: {
        p256dh: { type: String, required: true },
        auth: { type: String, required: true }
    },
    permission: { type: String, enum: ['granted', 'denied', 'default'], default: 'default' },
    updatedAt: { type: Date, default: Date.now }
});

const ActivityLogSchema = new Schema({
    id: { type: String, required: true, unique: true },
    action: { type: String, required: true },
    entityType: {
        type: String,
        enum: ['product', 'category', 'notification', 'auth', 'offer', 'settings', 'order'],
        required: true
    },
    summary: { type: String, required: true },
    timestamp: { type: String, required: true, index: true }
});

const OrderCustomerDetailsSubSchema = new Schema({
    fullName: { type: String, required: true },
    mobileNumber: { type: String, required: true, index: true },
    email: { type: String, default: '' },
    houseNo: { type: String, required: true },
    streetArea: { type: String, required: true },
    landmark: { type: String, default: '' },
    city: { type: String, required: true },
    state: { type: String, required: true },
    pinCode: { type: String, required: true },
    deliveryInstructions: { type: String, default: '' }
}, { _id: false });

const OrderItemSubSchema = new Schema({
    productId: { type: String, required: true, index: true },
    name: { type: String, required: true },
    brand: { type: String, default: '' },
    categoryId: { type: String, required: true, index: true },
    categoryName: { type: String, default: '' },
    imageUrl: { type: String, required: true },
    packSize: { type: String, default: '' },
    mrp: { type: Number, required: true },
    sellingPrice: { type: Number, required: true },
    discount: { type: Number, default: 0 },
    quantity: { type: Number, required: true, min: 1 },
    lineTotal: { type: Number, required: true },
    variantIndex: { type: Number }
}, { _id: false });

const OrderSchema = new Schema({
    orderId: { type: String, required: true, unique: true, index: true },
    customerId: { type: String, default: '' },
    customerDetails: { type: OrderCustomerDetailsSubSchema, required: true },
    items: { type: [OrderItemSubSchema], required: true },
    totalQuantity: { type: Number, required: true },
    mrpTotal: { type: Number, required: true },
    discountTotal: { type: Number, required: true },
    subtotal: { type: Number, required: true },
    deliveryCharge: { type: Number, required: true },
    totalAmount: { type: Number, required: true },
    paymentMethod: { type: String, enum: ['COD'], default: 'COD', required: true },
    paymentStatus: {
        type: String,
        enum: ['Pending', 'Paid', 'Refunded'],
        default: 'Pending',
        required: true
    },
    orderStatus: {
        type: String,
        enum: ['Order Placed', 'Confirmed', 'Processing', 'Out for Delivery', 'Delivered', 'Cancelled'],
        default: 'Order Placed',
        required: true,
        index: true
    },
    stockDeducted: { type: Boolean, default: true, required: true },
    stockRestored: { type: Boolean, default: false, required: true },
    createdAt: { type: String, required: true, index: true },
    updatedAt: { type: String, required: true }
});

export const AdminModel = mongoose.models.Admin || mongoose.model('Admin', AdminSchema);
export const CategoryModel = mongoose.models.Category || mongoose.model('Category', CategorySchema);
export const ProductModel = mongoose.models.Product || mongoose.model('Product', ProductSchema);
export const OfferModel = mongoose.models.Offer || mongoose.model('Offer', OfferSchema);
export const SiteSettingsModel = mongoose.models.SiteSettings || mongoose.model('SiteSettings', SiteSettingsSchema);
export const NotificationModel = mongoose.models.Notification || mongoose.model('Notification', NotificationSchema);
export const CustomerPreferenceModel = mongoose.models.CustomerPreference ||
    mongoose.model('CustomerPreference', CustomerPreferenceSchema);
export const CustomerReadModel = mongoose.models.CustomerRead || mongoose.model('CustomerRead', CustomerReadSchema);
export const PushSubModel = mongoose.models.PushSub || mongoose.model('PushSub', PushSubSchema);
export const ActivityLogModel = mongoose.models.ActivityLog || mongoose.model('ActivityLog', ActivityLogSchema);
export const OrderModel = mongoose.models.Order || mongoose.model('Order', OrderSchema);
