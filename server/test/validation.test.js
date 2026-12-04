import { describe, it, expect } from 'vitest';
import { AdminLoginSchema, CategoryInputSchema, ProductInputSchema, CreateNotificationSchema, UpdateNotificationSchema, BulkDeleteNotificationsSchema, CustomerPreferencesSchema, MarkReadBatchSchema, ImageFileMetaSchema, CustomerDetailsSchema, PlaceOrderSchema, formatINR } from '@supermarket/shared';

describe('Shared Validation Schemas (Client + Server Identical Rules)', () => {
    describe('AdminLoginSchema', () => {
        it('accepts valid admin username or email with password', () => {
            expect(AdminLoginSchema.safeParse({ identifier: 'admin', password: 'admin123' }).success).toBe(true);
            expect(AdminLoginSchema.safeParse({ identifier: 'admin@retailmedium.com', password: 'admin123' }).success).toBe(true);
        });
        
        it('rejects malformed email or short password', () => {
            expect(AdminLoginSchema.safeParse({ identifier: 'bad@email', password: 'admin123' }).success).toBe(false);
            expect(AdminLoginSchema.safeParse({ identifier: 'admin', password: '123' }).success).toBe(false);
        });
    });
    
    describe('CategoryInputSchema', () => {
        it('accepts valid category with image URL or /uploads path', () => {
            expect(CategoryInputSchema.safeParse({
                name: 'Organic Produce',
                description: 'Fresh local greens',
                icon: '🥬',
                imageUrl: '/uploads/img-sample.png'
            }).success).toBe(true);
        });
        
        it('rejects missing name or invalid image URL', () => {
            expect(CategoryInputSchema.safeParse({
                name: 'A',
                imageUrl: 'not-a-valid-image'
            }).success).toBe(false);
        });
    });
    
    describe('ProductInputSchema', () => {
        const validProduct = {
            name: 'Fresh Organic Apples',
            categoryId: 'cat-fruits-veg',
            description: 'Crisp sweet organic orchard apples.',
            price: 5.99,
            discountedPrice: 4.49,
            unit: 'kg',
            stockQuantity: 30,
            isAvailable: true,
            isFeatured: false,
            imageUrl: 'https://images.unsplash.com/photo-1560806887-1e4cd0b6cbd6?w=500'
        };
        
        it('accepts valid product with discounted price lower than regular price', () => {
            expect(ProductInputSchema.safeParse(validProduct).success).toBe(true);
        });
        
        it('rejects discountedPrice >= regular price and negative stock', () => {
            expect(ProductInputSchema.safeParse({ ...validProduct, discountedPrice: 6.5 }).success).toBe(false);
            expect(ProductInputSchema.safeParse({ ...validProduct, stockQuantity: -3 }).success).toBe(false);
            expect(ProductInputSchema.safeParse({ ...validProduct, price: 0 }).success).toBe(false);
        });
    });
    
    describe('CreateNotificationSchema', () => {
        it('accepts valid customer broadcast notification', () => {
            expect(CreateNotificationSchema.safeParse({
                title: 'Flash 30% Off Bakery!',
                message: 'Enjoy fresh sourdough loaves at 30% discount today.',
                type: 'discount',
                targetAudience: 'all_customers',
                priority: 'urgent',
                channels: { inApp: true, email: false, push: true }
            }).success).toBe(true);
        });
        
        it('rejects notification with all channels disabled', () => {
            expect(CreateNotificationSchema.safeParse({
                title: 'Test Notice',
                message: 'Hello customers!',
                type: 'general_announcement',
                channels: { inApp: false, email: false, push: false }
            }).success).toBe(false);
        });
    });
    
    describe('UpdateNotificationSchema & BulkDeleteNotificationsSchema', () => {
        it('validates notification edits and bulk delete payload', () => {
            expect(UpdateNotificationSchema.safeParse({
                title: 'Updated Festive Offer',
                message: 'Save ₹100 on basmati rice today.',
                type: 'festival_offer',
                priority: 'important'
            }).success).toBe(true);
            
            expect(BulkDeleteNotificationsSchema.safeParse({ ids: [] }).success).toBe(false);
            expect(BulkDeleteNotificationsSchema.safeParse({ ids: ['notif-1', 'notif-2'] }).success).toBe(true);
        });
    });
    
    describe('formatINR helper', () => {
        it('formats Indian Rupees in en-IN locale', () => {
            expect(formatINR(50)).toBe('₹50');
            expect(formatINR(199)).toBe('₹199');
            expect(formatINR(1499)).toBe('₹1,499');
            expect(formatINR(12999)).toBe('₹12,999');
        });
    });
    
    describe('CustomerPreferencesSchema', () => {
        it('requires valid email when email channel is enabled', () => {
            expect(CustomerPreferencesSchema.safeParse({
                customerId: 'cust-123456',
                inApp: true,
                email: true,
                emailAddress: '',
                push: false
            }).success).toBe(false);
            
            expect(CustomerPreferencesSchema.safeParse({
                customerId: 'cust-123456',
                inApp: true,
                email: true,
                emailAddress: 'shopper@example.com',
                push: false
            }).success).toBe(true);
        });
    });
    
    describe('ImageFileMetaSchema', () => {
        it('validates allowed image types and max 2MB size', () => {
            expect(ImageFileMetaSchema.safeParse({ mimetype: 'image/png', size: 102400 }).success).toBe(true);
            expect(ImageFileMetaSchema.safeParse({ mimetype: 'application/pdf', size: 1024 }).success).toBe(false);
            expect(ImageFileMetaSchema.safeParse({ mimetype: 'image/jpeg', size: 5 * 1024 * 1024 }).success).toBe(false);
        });
    });
    
    describe('MarkReadBatchSchema', () => {
        it('requires ISO timestamp and idempotencyKey', () => {
            expect(MarkReadBatchSchema.safeParse({
                customerId: 'cust-123456',
                markAll: true,
                readBeforeTimestamp: new Date().toISOString(),
                idempotencyKey: 'idemp-abc123'
            }).success).toBe(true);
        });
    });
    
    describe('CustomerDetailsSchema & PlaceOrderSchema (COD Checkout)', () => {
        const validCustomer = {
            fullName: 'Rohan Mehta',
            mobileNumber: '9876543210',
            email: 'rohan@example.com',
            houseNo: 'Flat 204, Green Palms',
            streetArea: '100 Feet Road, Indiranagar',
            landmark: 'Near Metro Station',
            city: 'Bengaluru',
            state: 'Karnataka',
            pinCode: '560038',
            deliveryInstructions: 'Ring the bell once'
        };
        
        it('accepts valid Indian mobile number, 6-digit PIN code, and COD order', () => {
            expect(CustomerDetailsSchema.safeParse(validCustomer).success).toBe(true);
            expect(PlaceOrderSchema.safeParse({
                customerDetails: validCustomer,
                items: [{ productId: 'prod-amul-taaza', quantity: 2 }],
                paymentMethod: 'COD'
            }).success).toBe(true);
        });
        
        it('rejects invalid Indian mobile numbers, invalid PIN codes, and empty carts', () => {
            expect(CustomerDetailsSchema.safeParse({ ...validCustomer, mobileNumber: '12345' }).success).toBe(false);
            expect(CustomerDetailsSchema.safeParse({ ...validCustomer, mobileNumber: '1234567890' }).success).toBe(false);
            expect(CustomerDetailsSchema.safeParse({ ...validCustomer, pinCode: '012345' }).success).toBe(false);
            expect(PlaceOrderSchema.safeParse({
                customerDetails: validCustomer,
                items: [],
                paymentMethod: 'COD'
            }).success).toBe(false);
        });
    });
});
