import bcrypt from 'bcryptjs';
import { getInitialAdminPassword } from '../config/env.js';
import { ensureSeedImages } from './generateSeedImages.js';

/**
 * Build initial admin seed record on demand so dotenv & production validation
 * always run before reading ADMIN_PASSWORD.
 */
export function getSeedAdmins() {
    const initialPassword = getInitialAdminPassword();
    const passwordHash = bcrypt.hashSync(initialPassword, 10);

    return [
        {
            id: 'admin-1',
            username: 'admin',
            name: 'Store Administrator',
            email: 'admin@retailmedium.com',
            role: 'admin',
            passwordHash
        }
    ];
}

const now = Date.now();
const minsAgo = (m) => new Date(now - m * 60 * 1000).toISOString();
const hoursAgo = (h) => new Date(now - h * 3600 * 1000).toISOString();
const daysAgo = (d) => new Date(now - d * 86400 * 1000).toISOString();
const daysFromNow = (d) => new Date(now + d * 86400 * 1000).toISOString().slice(0, 10);
const todayISO = new Date(now).toISOString().slice(0, 10);

const u = (id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=800&q=80`;

/**
 * Legacy category -> New 18-category migration mapping so custom/existing products
 * are safely reassigned before old categories are deleted from MongoDB.
 */
export const OLD_TO_NEW_CATEGORY_MAP = {
    'cat-grocery': 'cat-atta-rice-dal',
    'cat-grocery-staples': 'cat-atta-rice-dal',
    'cat-dairy': 'cat-dairy-bread-eggs',
    'cat-dairy-bakery': 'cat-dairy-bread-eggs',
    'cat-dairy-products': 'cat-dairy-bread-eggs',
    'cat-fruits-veg': 'cat-fruits-veg',
    'cat-snacks': 'cat-snacks-munchies',
    'cat-snacks-biscuits': 'cat-snacks-munchies',
    'cat-beverages': 'cat-cold-drinks-juices',
    'cat-personal-care': 'cat-personal-care',
    'cat-household': 'cat-cleaning-essentials',
    'cat-household-cleaning': 'cat-cleaning-essentials',
    'cat-bakery': 'cat-bakery-biscuits',
    'cat-frozen': 'cat-breakfast-instant',
    'cat-frozen-foods': 'cat-breakfast-instant',
    'cat-spices-masalas': 'cat-masala-oil',
    'cat-pooja-essentials': 'cat-home-office'
};

/**
 * Exact 18 Blinkit-inspired Supermarket Categories in fixed display order.
 * Excludes Paan Corner and Chicken, Meat & Fish as required.
 */
export const SEED_CATEGORIES = [
    {
        id: 'cat-dairy-bread-eggs',
        name: 'Dairy, Bread & Eggs',
        slug: 'dairy-bread-eggs',
        description: 'Chilled milk, farm fresh eggs, creamy butter, cheese cubes, and morning sandwich breads.',
        icon: '🥛',
        imageUrl: '/uploads/categories/01-dairy-bread-eggs.png',
        isEnabled: true,
        displayOrder: 1,
        createdAt: daysAgo(14),
        updatedAt: daysAgo(14)
    },
    {
        id: 'cat-fruits-veg',
        name: 'Fruits & Vegetables',
        slug: 'fruits-vegetables',
        description: 'Handpicked orchard fruits and crisp daily farm vegetables.',
        icon: '🥦',
        imageUrl: '/uploads/categories/02-fruits-vegetables.png',
        isEnabled: true,
        displayOrder: 2,
        createdAt: daysAgo(14),
        updatedAt: daysAgo(14)
    },
    {
        id: 'cat-cold-drinks-juices',
        name: 'Cold Drinks & Juices',
        slug: 'cold-drinks-juices',
        description: 'Chilled sodas, sparkling colas, mango nectar, and refreshing packaged fruit juices.',
        icon: '🥤',
        imageUrl: '/uploads/categories/03-cold-drinks-juices.png',
        isEnabled: true,
        displayOrder: 3,
        createdAt: daysAgo(14),
        updatedAt: daysAgo(14)
    },
    {
        id: 'cat-snacks-munchies',
        name: 'Snacks & Munchies',
        slug: 'snacks-munchies',
        description: 'Crispy potato chips, masala puffs, Haldiram bhujia, and party crisp cans.',
        icon: '🍿',
        imageUrl: '/uploads/categories/04-snacks-munchies.png',
        isEnabled: true,
        displayOrder: 4,
        createdAt: daysAgo(14),
        updatedAt: daysAgo(14)
    },
    {
        id: 'cat-breakfast-instant',
        name: 'Breakfast & Instant Food',
        slug: 'breakfast-instant-food',
        description: 'Crunchy corn flakes, rolled oats, instant 2-minute noodles, and ready-to-cook poha.',
        icon: '🥣',
        imageUrl: '/uploads/categories/05-breakfast-instant-food.png',
        isEnabled: true,
        displayOrder: 5,
        createdAt: daysAgo(14),
        updatedAt: daysAgo(14)
    },
    {
        id: 'cat-sweet-tooth',
        name: 'Sweet Tooth',
        slug: 'sweet-tooth',
        description: 'Creamy milk chocolates, crispy wafers, colourful gems, and gift truffle boxes.',
        icon: '🍫',
        imageUrl: '/uploads/categories/06-sweet-tooth.png',
        isEnabled: true,
        displayOrder: 6,
        createdAt: daysAgo(14),
        updatedAt: daysAgo(14)
    },
    {
        id: 'cat-bakery-biscuits',
        name: 'Bakery & Biscuits',
        slug: 'bakery-biscuits',
        description: 'Glucose tea biscuits, cashew cookies, chocolate creme biscuits, and fresh breads.',
        icon: '🍪',
        imageUrl: '/uploads/categories/07-bakery-biscuits.png',
        isEnabled: true,
        displayOrder: 7,
        createdAt: daysAgo(14),
        updatedAt: daysAgo(14)
    },
    {
        id: 'cat-tea-coffee-milk',
        name: 'Tea, Coffee & Milk Drinks',
        slug: 'tea-coffee-milk-drinks',
        description: 'Kadak Assam CTC tea, roast instant coffee, and nutritious malt health drinks.',
        icon: '☕',
        imageUrl: '/uploads/categories/08-tea-coffee-milk-drinks.png',
        isEnabled: true,
        displayOrder: 8,
        createdAt: daysAgo(14),
        updatedAt: daysAgo(14)
    },
    {
        id: 'cat-atta-rice-dal',
        name: 'Atta, Rice & Dal',
        slug: 'atta-rice-dal',
        description: 'Chakki whole wheat atta, aged long-grain basmati rice, and unpolished Indian dals.',
        icon: '🌾',
        imageUrl: '/uploads/categories/09-atta-rice-dal.png',
        isEnabled: true,
        displayOrder: 9,
        createdAt: daysAgo(14),
        updatedAt: daysAgo(14)
    },
    {
        id: 'cat-masala-oil',
        name: 'Masala, Oil & More',
        slug: 'masala-oil-more',
        description: 'Pure haldi, garam masala, red chilli powder, iodised salt, and refined cooking oils.',
        icon: '🌶️',
        imageUrl: '/uploads/categories/10-masala-oil-more.png',
        isEnabled: true,
        displayOrder: 10,
        createdAt: daysAgo(14),
        updatedAt: daysAgo(14)
    },
    {
        id: 'cat-sauces-spreads',
        name: 'Sauces & Spreads',
        slug: 'sauces-spreads',
        description: 'Rich tomato ketchup, chocolate hazelnut Nutella, high-protein peanut butter, and mayo.',
        icon: '🫙',
        imageUrl: '/uploads/categories/11-sauces-spreads.png',
        isEnabled: true,
        displayOrder: 11,
        createdAt: daysAgo(14),
        updatedAt: daysAgo(14)
    },
    {
        id: 'cat-organic-healthy',
        name: 'Organic & Healthy Living',
        slug: 'organic-healthy-living',
        description: 'Raw forest honey, organic jaggery, green tea, omega chia seeds, and California almonds.',
        icon: '🌿',
        imageUrl: '/uploads/categories/12-organic-healthy-living.png',
        isEnabled: true,
        displayOrder: 12,
        createdAt: daysAgo(14),
        updatedAt: daysAgo(14)
    },
    {
        id: 'cat-baby-care',
        name: 'Baby Care',
        slug: 'baby-care',
        description: 'Soft breathable baby diapers, no-tears shampoo, gentle wipes, lotion, and powder.',
        icon: '🍼',
        imageUrl: '/uploads/categories/13-baby-care.png',
        isEnabled: true,
        displayOrder: 13,
        createdAt: daysAgo(14),
        updatedAt: daysAgo(14)
    },
    {
        id: 'cat-pharma-wellness',
        name: 'Pharma & Wellness',
        slug: 'pharma-wellness',
        description: 'Hydration ORS packs, bandages, digital thermometers, antiseptic liquids, and first-aid kits.',
        icon: '🩺',
        imageUrl: '/uploads/categories/14-pharma-wellness.png',
        isEnabled: true,
        displayOrder: 14,
        createdAt: daysAgo(14),
        updatedAt: daysAgo(14)
    },
    {
        id: 'cat-cleaning-essentials',
        name: 'Cleaning Essentials',
        slug: 'cleaning-essentials',
        description: 'Laundry detergents, lemon dishwash gels, toilet & floor disinfectants, and glass cleaners.',
        icon: '🧹',
        imageUrl: '/uploads/categories/15-cleaning-essentials.png',
        isEnabled: true,
        displayOrder: 15,
        createdAt: daysAgo(14),
        updatedAt: daysAgo(14)
    },
    {
        id: 'cat-home-office',
        name: 'Home & Office',
        slug: 'home-office',
        description: 'Adhesives, Fevicol & Fevistik, alkaline batteries, ruled notebooks, and gel pens.',
        icon: '📎',
        imageUrl: '/uploads/categories/16-home-office.png',
        isEnabled: true,
        displayOrder: 16,
        createdAt: daysAgo(14),
        updatedAt: daysAgo(14)
    },
    {
        id: 'cat-personal-care',
        name: 'Personal Care',
        slug: 'personal-care',
        description: 'Moisturising bathing bars, toothpaste, anti-dandruff shampoo, and daily skin creams.',
        icon: '🧴',
        imageUrl: '/uploads/categories/17-personal-care.png',
        isEnabled: true,
        displayOrder: 17,
        createdAt: daysAgo(14),
        updatedAt: daysAgo(14)
    },
    {
        id: 'cat-pet-care',
        name: 'Pet Care',
        slug: 'pet-care',
        description: 'Balanced Pedigree dog kibble, Whiskas cat meals, gentle pet shampoos, treats & bowls.',
        icon: '🐾',
        imageUrl: '/uploads/categories/18-pet-care.png',
        isEnabled: true,
        displayOrder: 18,
        createdAt: daysAgo(14),
        updatedAt: daysAgo(14)
    }
];

const RAW_PRODUCT_SEEDS = [
    // 1. Dairy, Bread & Eggs (5)
    {
        id: 'prod-amul-taaza',
        name: 'Amul Taaza Milk',
        brand: 'Amul',
        categoryId: 'cat-dairy-bread-eggs',
        description: 'Pasteurised toned fresh milk ideal for daily tea, coffee, smoothies, and homemade curd.',
        price: 72,
        discountedPrice: null,
        unit: 'litre',
        stockQuantity: 75,
        isAvailable: true,
        isFeatured: true,
        isNewArrival: false,
        variants: [
            { size: '500 ml', price: 29, discountedPrice: null, stockQuantity: 90 },
            { size: '1 Litre', price: 72, discountedPrice: null, stockQuantity: 75 }
        ],
        imageUrl: '/uploads/products/amul-milk.jpg',
        ageOffsetHours: 4
    },
    {
        id: 'prod-amul-gold',
        name: 'Amul Gold Milk',
        brand: 'Amul',
        categoryId: 'cat-dairy-bread-eggs',
        description: 'Rich full cream pasteurised milk with 6% milk fat for thick rabdi, kheer, and chai.',
        price: 82,
        discountedPrice: 78,
        unit: 'litre',
        stockQuantity: 54,
        isAvailable: true,
        isFeatured: false,
        isNewArrival: false,
        variants: [
            { size: '500 ml', price: 34, discountedPrice: null, stockQuantity: 64 },
            { size: '1 Litre', price: 82, discountedPrice: 78, stockQuantity: 54 }
        ],
        imageUrl: 'https://images.openfoodfacts.org/images/products/890/126/226/0107/front_en.3.400.jpg',
        ageOffsetHours: 6
    },
    {
        id: 'prod-amul-butter',
        name: 'Amul Butter',
        brand: 'Amul',
        categoryId: 'cat-dairy-bread-eggs',
        description: 'Classic salted pasteurised table butter — rich creamy taste for pav bhaji and toast.',
        price: 285,
        discountedPrice: 265,
        unit: 'pack',
        stockQuantity: 42,
        isAvailable: true,
        isFeatured: true,
        isNewArrival: false,
        variants: [
            { size: '100 g', price: 60, discountedPrice: null, stockQuantity: 80 },
            { size: '500 g', price: 285, discountedPrice: 265, stockQuantity: 42 }
        ],
        imageUrl: '/uploads/products/amul-butter.jpg',
        ageOffsetHours: 14
    },
    {
        id: 'prod-amul-cheese',
        name: 'Amul Cheese',
        brand: 'Amul',
        categoryId: 'cat-dairy-bread-eggs',
        description: 'Processed cheddar cheese cubes & blocks rich in calcium and protein for sandwiches and pasta.',
        price: 135,
        discountedPrice: 125,
        unit: 'pack',
        stockQuantity: 28,
        isAvailable: true,
        isFeatured: false,
        isNewArrival: false,
        variants: [
            { size: '200 g (8 Cubes)', price: 135, discountedPrice: 125, stockQuantity: 28 },
            { size: '400 g Block', price: 255, discountedPrice: 235, stockQuantity: 15 }
        ],
        imageUrl: u('photo-1701884781069-2d54feca4928'),
        ageOffsetHours: 18
    },
    {
        id: 'prod-farm-fresh-eggs',
        name: 'Farm Fresh Eggs',
        brand: 'Farm Fresh',
        categoryId: 'cat-dairy-bread-eggs',
        description: 'Hygienically cleaned high-protein white shell table eggs packed in cushioned trays.',
        price: 88,
        discountedPrice: 79,
        unit: 'dozen',
        stockQuantity: 36,
        isAvailable: true,
        isFeatured: false,
        isNewArrival: true,
        variants: [
            { size: '6 Eggs', price: 48, discountedPrice: 44, stockQuantity: 45 },
            { size: '12 Eggs', price: 88, discountedPrice: 79, stockQuantity: 36 },
            { size: '30 Eggs Tray', price: 210, discountedPrice: 189, stockQuantity: 16 }
        ],
        imageUrl: u('photo-1525351484163-7529414344d8'),
        ageOffsetHours: 5
    },
    
    // 2. Fruits & Vegetables (5)
    {
        id: 'prod-apple',
        name: 'Apple',
        brand: 'Shimla Harvest',
        categoryId: 'cat-fruits-veg',
        description: 'Crisp, naturally sweet Royal Gala & Shimla apples sourced fresh every morning.',
        price: 180,
        discountedPrice: 159,
        unit: 'kg',
        stockQuantity: 34,
        isAvailable: true,
        isFeatured: true,
        isNewArrival: true,
        variants: [
            { size: '500 g', price: 95, discountedPrice: 84, stockQuantity: 40 },
            { size: '1 kg', price: 180, discountedPrice: 159, stockQuantity: 34 }
        ],
        imageUrl: u('photo-1560806887-1e4cd0b6cbd6'),
        ageOffsetHours: 10
    },
    {
        id: 'prod-banana',
        name: 'Banana',
        brand: 'Farm Fresh',
        categoryId: 'cat-fruits-veg',
        description: 'Sweet ripe yellow Robusta & Yelakki bananas packed cleanly.',
        price: 60,
        discountedPrice: null,
        unit: 'dozen',
        stockQuantity: 48,
        isAvailable: true,
        isFeatured: false,
        isNewArrival: false,
        variants: [
            { size: '6 pcs', price: 32, discountedPrice: null, stockQuantity: 40 },
            { size: '1 Dozen', price: 60, discountedPrice: null, stockQuantity: 48 }
        ],
        imageUrl: u('photo-1571771894821-ce9b6c11b08e'),
        ageOffsetHours: 16
    },
    {
        id: 'prod-potato',
        name: 'Potato',
        brand: 'Agra Gold',
        categoryId: 'cat-fruits-veg',
        description: 'Clean, thin-skinned farm potatoes ideal for sabzi, aloo paratha, and fries.',
        price: 38,
        discountedPrice: 34,
        unit: 'kg',
        stockQuantity: 92,
        isAvailable: true,
        isFeatured: false,
        isNewArrival: false,
        variants: [
            { size: '1 kg', price: 38, discountedPrice: 34, stockQuantity: 92 },
            { size: '3 kg', price: 108, discountedPrice: 95, stockQuantity: 40 }
        ],
        imageUrl: u('photo-1518977676601-b5f4621a563f'),
        ageOffsetHours: 24
    },
    {
        id: 'prod-onion',
        name: 'Onion',
        brand: 'Nashik Red',
        categoryId: 'cat-fruits-veg',
        description: 'Crisp, flavourful Nashik red onions sorted for daily Indian gravies and salads.',
        price: 45,
        discountedPrice: 39,
        unit: 'kg',
        stockQuantity: 105,
        isAvailable: true,
        isFeatured: false,
        isNewArrival: false,
        variants: [
            { size: '1 kg', price: 45, discountedPrice: 39, stockQuantity: 105 },
            { size: '2 kg', price: 88, discountedPrice: 75, stockQuantity: 52 }
        ],
        imageUrl: u('photo-1618512496248-a076c9ee5345'),
        ageOffsetHours: 22
    },
    {
        id: 'prod-tomato',
        name: 'Tomato',
        brand: 'Farm Fresh',
        categoryId: 'cat-fruits-veg',
        description: 'Juicy vine-ripened red hybrid & country tomatoes.',
        price: 44,
        discountedPrice: 38,
        unit: 'kg',
        stockQuantity: 74,
        isAvailable: true,
        isFeatured: false,
        isNewArrival: false,
        variants: [
            { size: '500 g', price: 24, discountedPrice: 20, stockQuantity: 60 },
            { size: '1 kg', price: 44, discountedPrice: 38, stockQuantity: 74 }
        ],
        imageUrl: u('photo-1592924357228-91a4daadcfea'),
        ageOffsetHours: 19
    },
    
    // 3. Cold Drinks & Juices (5)
    {
        id: 'prod-coca-cola',
        name: 'Coca-Cola',
        brand: 'Coca-Cola',
        categoryId: 'cat-cold-drinks-juices',
        description: 'Chilled sparkling cola refreshment for house parties, lunches, and snacks.',
        price: 45,
        discountedPrice: null,
        unit: 'bottle',
        stockQuantity: 85,
        isAvailable: true,
        isFeatured: false,
        isNewArrival: false,
        variants: [
            { size: '750 ml Bottle', price: 45, discountedPrice: null, stockQuantity: 85 },
            { size: '2.25 Litre', price: 99, discountedPrice: 89, stockQuantity: 32 }
        ],
        imageUrl: u('photo-1717561396244-0d4b83d154a2'),
        ageOffsetHours: 36
    },
    {
        id: 'prod-pepsi',
        name: 'Pepsi',
        brand: 'PepsiCo',
        categoryId: 'cat-cold-drinks-juices',
        description: 'Bold refreshing fizz sparkling cola PET bottle.',
        price: 45,
        discountedPrice: 40,
        unit: 'bottle',
        stockQuantity: 72,
        isAvailable: true,
        isFeatured: false,
        isNewArrival: false,
        variants: [
            { size: '750 ml Bottle', price: 45, discountedPrice: 40, stockQuantity: 72 },
            { size: '2.25 Litre', price: 99, discountedPrice: 88, stockQuantity: 28 }
        ],
        imageUrl: u('photo-1675608942067-2a5f062797a2'),
        ageOffsetHours: 38
    },
    {
        id: 'prod-sprite',
        name: 'Sprite',
        brand: 'Coca-Cola',
        categoryId: 'cat-cold-drinks-juices',
        description: 'Clear crisp lemon-lime thirst quencher — chilled PET bottle.',
        price: 45,
        discountedPrice: null,
        unit: 'bottle',
        stockQuantity: 68,
        isAvailable: true,
        isFeatured: false,
        isNewArrival: false,
        variants: [
            { size: '750 ml Bottle', price: 45, discountedPrice: null, stockQuantity: 68 },
            { size: '2 Litre', price: 95, discountedPrice: 85, stockQuantity: 24 }
        ],
        imageUrl: 'https://images.openfoodfacts.org/images/products/890/176/403/2912/front_en.48.400.jpg',
        ageOffsetHours: 40
    },
    {
        id: 'prod-frooti',
        name: 'Frooti',
        brand: 'Parle Agro',
        categoryId: 'cat-cold-drinks-juices',
        description: 'Real ripe Alphonso mango juicy drink tetra pack loved by kids and families.',
        price: 75,
        discountedPrice: 65,
        unit: 'pack',
        stockQuantity: 60,
        isAvailable: true,
        isFeatured: false,
        isNewArrival: true,
        variants: [
            { size: '160 ml Mini', price: 12, discountedPrice: null, stockQuantity: 120 },
            { size: '1.2 Litre PET', price: 75, discountedPrice: 65, stockQuantity: 60 }
        ],
        imageUrl: 'https://images.openfoodfacts.org/images/products/890/257/900/1360/front_en.64.400.jpg',
        ageOffsetHours: 12
    },
    {
        id: 'prod-real-mango-juice',
        name: 'Real Mango Juice',
        brand: 'Dabur Real',
        categoryId: 'cat-cold-drinks-juices',
        description: '100% preservative-free mango fruit juice enriched with Vitamin A & C.',
        price: 130,
        discountedPrice: 112,
        unit: 'pack',
        stockQuantity: 44,
        isAvailable: true,
        isFeatured: false,
        isNewArrival: false,
        variants: [{ size: '1 Litre Tetra Pack', price: 130, discountedPrice: 112, stockQuantity: 44 }],
        imageUrl: u('photo-1568309344402-e55115e869fe'),
        ageOffsetHours: 20
    },
    
    // 4. Snacks & Munchies (5)
    {
        id: 'prod-lays-chips',
        name: "Lay's Chips",
        brand: "Lay's",
        categoryId: 'cat-snacks-munchies',
        description: 'Crispy Classic Salted & Magic Masala potato chips for anytime snacking.',
        price: 50,
        discountedPrice: 45,
        unit: 'packet',
        stockQuantity: 115,
        isAvailable: true,
        isFeatured: true,
        isNewArrival: false,
        variants: [
            { size: '50 g', price: 20, discountedPrice: null, stockQuantity: 140 },
            { size: '115 g Party Pack', price: 50, discountedPrice: 45, stockQuantity: 115 }
        ],
        imageUrl: '/uploads/products/lays-chips.jpg',
        ageOffsetHours: 15
    },
    {
        id: 'prod-kurkure',
        name: 'Kurkure',
        brand: 'Kurkure',
        categoryId: 'cat-snacks-munchies',
        description: 'Bold Masala Munch crunchy corn puffs bursting with desi spices.',
        price: 40,
        discountedPrice: 36,
        unit: 'packet',
        stockQuantity: 95,
        isAvailable: true,
        isFeatured: false,
        isNewArrival: false,
        variants: [
            { size: '75 g', price: 20, discountedPrice: null, stockQuantity: 130 },
            { size: '130 g Family Pack', price: 40, discountedPrice: 36, stockQuantity: 95 }
        ],
        imageUrl: u('photo-1713274788399-fe1aeaced159'),
        ageOffsetHours: 25
    },
    {
        id: 'prod-bingo',
        name: 'Bingo',
        brand: 'ITC Bingo!',
        categoryId: 'cat-snacks-munchies',
        description: 'Mad Angles Achaari Masti & Tedhe Medhe crispy triangular snack.',
        price: 35,
        discountedPrice: 30,
        unit: 'packet',
        stockQuantity: 80,
        isAvailable: true,
        isFeatured: false,
        isNewArrival: true,
        variants: [{ size: '130 g Pack', price: 35, discountedPrice: 30, stockQuantity: 80 }],
        imageUrl: u('photo-1607919966473-dd0aa8cf9085'),
        ageOffsetHours: 14
    },
    {
        id: 'prod-haldiram-bhujia',
        name: 'Haldiram Bhujia',
        brand: "Haldiram's",
        categoryId: 'cat-snacks-munchies',
        description: 'Authentic spiced Bikaneri & Aloo Bhujia sev traditional Indian namkeen.',
        price: 110,
        discountedPrice: 95,
        unit: 'packet',
        stockQuantity: 48,
        isAvailable: true,
        isFeatured: true,
        isNewArrival: false,
        variants: [
            { size: '200 g', price: 56, discountedPrice: 50, stockQuantity: 60 },
            { size: '400 g', price: 110, discountedPrice: 95, stockQuantity: 48 }
        ],
        imageUrl: '/uploads/products/aloo-bhujia.jpg',
        ageOffsetHours: 11
    },
    {
        id: 'prod-pringles',
        name: 'Pringles',
        brand: 'Pringles',
        categoryId: 'cat-snacks-munchies',
        description: 'Original stackable potato crisps sealed fresh in an iconic tall canister.',
        price: 125,
        discountedPrice: 109,
        unit: 'pack',
        stockQuantity: 30,
        isAvailable: true,
        isFeatured: false,
        isNewArrival: true,
        variants: [{ size: '107 g Can', price: 125, discountedPrice: 109, stockQuantity: 30 }],
        imageUrl: u('photo-1541592106381-b31e9677c0e5'),
        ageOffsetHours: 9
    },
    
    // 5. Breakfast & Instant Food (5)
    {
        id: 'prod-kelloggs-cornflakes',
        name: "Kellogg's Corn Flakes",
        brand: "Kellogg's",
        categoryId: 'cat-breakfast-instant',
        description: 'Golden toasted crunchy corn flakes fortified with iron & 8 essential vitamins.',
        price: 215,
        discountedPrice: 189,
        unit: 'box',
        stockQuantity: 36,
        isAvailable: true,
        isFeatured: false,
        isNewArrival: false,
        variants: [
            { size: '250 g Box', price: 115, discountedPrice: 102, stockQuantity: 40 },
            { size: '475 g Family Box', price: 215, discountedPrice: 189, stockQuantity: 36 }
        ],
        imageUrl: 'https://images.openfoodfacts.org/images/products/890/149/900/8183/front_en.14.400.jpg',
        ageOffsetHours: 26
    },
    {
        id: 'prod-maggi-noodles',
        name: 'Maggi Noodles',
        brand: 'Maggi',
        categoryId: 'cat-breakfast-instant',
        description: 'India’s favourite 2-Minute Masala instant noodles with classic tastemaker.',
        price: 84,
        discountedPrice: 78,
        unit: 'pack',
        stockQuantity: 110,
        isAvailable: true,
        isFeatured: true,
        isNewArrival: false,
        variants: [
            { size: '70 g Single', price: 14, discountedPrice: null, stockQuantity: 150 },
            { size: '420 g (6 Pack)', price: 84, discountedPrice: 78, stockQuantity: 110 }
        ],
        imageUrl: 'https://images.openfoodfacts.org/images/products/890/105/800/6292/front_en.3.400.jpg',
        ageOffsetHours: 12
    },
    {
        id: 'prod-yippee-noodles',
        name: 'Yippee Noodles',
        brand: 'Sunfeast YiPPee!',
        categoryId: 'cat-breakfast-instant',
        description: 'Long, non-sticky Magic Masala noodles cooked quick for evening hunger pangs.',
        price: 78,
        discountedPrice: 69,
        unit: 'pack',
        stockQuantity: 64,
        isAvailable: true,
        isFeatured: false,
        isNewArrival: false,
        variants: [{ size: '360 g (6 Pack)', price: 78, discountedPrice: 69, stockQuantity: 64 }],
        imageUrl: u('photo-1568347355280-d33fdf77d42a'),
        ageOffsetHours: 29
    },
    {
        id: 'prod-quaker-oats',
        name: 'Quaker Oats',
        brand: 'Quaker',
        categoryId: 'cat-breakfast-instant',
        description: '100% wholegrain rolled oats high in dietary fibre for heart-healthy breakfasts.',
        price: 210,
        discountedPrice: 179,
        unit: 'packet',
        stockQuantity: 42,
        isAvailable: true,
        isFeatured: false,
        isNewArrival: true,
        variants: [
            { size: '400 g', price: 99, discountedPrice: 89, stockQuantity: 48 },
            { size: '1 kg Pouch', price: 210, discountedPrice: 179, stockQuantity: 42 }
        ],
        imageUrl: u('photo-1494390248081-4e521a5940db'),
        ageOffsetHours: 14
    },
    {
        id: 'prod-mtr-poha',
        name: 'MTR Poha',
        brand: 'MTR',
        categoryId: 'cat-breakfast-instant',
        description: 'Traditional homestyle flattened rice Poha breakfast cup ready in just 3 minutes.',
        price: 45,
        discountedPrice: 39,
        unit: 'pack',
        stockQuantity: 38,
        isAvailable: true,
        isFeatured: false,
        isNewArrival: true,
        variants: [{ size: '80 g Ready Cup', price: 45, discountedPrice: 39, stockQuantity: 38 }],
        imageUrl: 'https://images.openfoodfacts.org/images/products/890/104/296/7325/front_en.33.400.jpg',
        ageOffsetHours: 8
    },
    
    // 6. Sweet Tooth (5)
    {
        id: 'prod-dairy-milk',
        name: 'Dairy Milk Chocolate',
        brand: 'Cadbury',
        categoryId: 'cat-sweet-tooth',
        description: 'Velvety smooth classic milk chocolate Silk & Family bar crafted from cocoa.',
        price: 110,
        discountedPrice: 99,
        unit: 'pack',
        stockQuantity: 65,
        isAvailable: true,
        isFeatured: true,
        isNewArrival: false,
        variants: [
            { size: '50 g', price: 45, discountedPrice: null, stockQuantity: 90 },
            { size: '130 g Family Bar', price: 110, discountedPrice: 99, stockQuantity: 65 }
        ],
        imageUrl: 'https://images.openfoodfacts.org/images/products/762/220/234/6385/front_en.10.400.jpg',
        ageOffsetHours: 10
    },
    {
        id: 'prod-kitkat',
        name: 'KitKat',
        brand: 'Nestlé',
        categoryId: 'cat-sweet-tooth',
        description: 'Crisp wafer fingers coated in smooth milk chocolate — Have a break.',
        price: 35,
        discountedPrice: 30,
        unit: 'pack',
        stockQuantity: 95,
        isAvailable: true,
        isFeatured: false,
        isNewArrival: false,
        variants: [
            { size: '38.5 g 4-Finger', price: 35, discountedPrice: 30, stockQuantity: 95 },
            { size: 'Share Bag (8 Bars)', price: 199, discountedPrice: 179, stockQuantity: 28 }
        ],
        imageUrl: u('photo-1505275350441-83dcda8eeef5'),
        ageOffsetHours: 18
    },
    {
        id: 'prod-5-star',
        name: '5 Star',
        brand: 'Cadbury',
        categoryId: 'cat-sweet-tooth',
        description: 'Chewy caramel & soft nougat smothered in rich milk chocolate.',
        price: 20,
        discountedPrice: null,
        unit: 'piece',
        stockQuantity: 130,
        isAvailable: true,
        isFeatured: false,
        isNewArrival: false,
        variants: [
            { size: '40 g Bar', price: 20, discountedPrice: null, stockQuantity: 130 },
            { size: '100 g Mega Pack', price: 50, discountedPrice: 45, stockQuantity: 54 }
        ],
        imageUrl: 'https://images.openfoodfacts.org/images/products/762/220/231/8078/front_en.14.400.jpg',
        ageOffsetHours: 23
    },
    {
        id: 'prod-gems',
        name: 'Gems',
        brand: 'Cadbury',
        categoryId: 'cat-sweet-tooth',
        description: 'Colourful crunchy sugar-shelled milk chocolate buttons kids adore.',
        price: 25,
        discountedPrice: null,
        unit: 'packet',
        stockQuantity: 85,
        isAvailable: true,
        isFeatured: false,
        isNewArrival: false,
        variants: [{ size: '23 g Pack', price: 25, discountedPrice: null, stockQuantity: 85 }],
        imageUrl: u('photo-1508185140592-283327020902'),
        ageOffsetHours: 27
    },
    {
        id: 'prod-ferrero-rocher',
        name: 'Ferrero Rocher',
        brand: 'Ferrero',
        categoryId: 'cat-sweet-tooth',
        description: 'Whole hazelnut rolled in smooth hazelnut cream, crisp wafer & roasted almond shell.',
        price: 549,
        discountedPrice: 479,
        unit: 'box',
        stockQuantity: 9,
        isAvailable: true,
        isFeatured: false,
        isNewArrival: true,
        variants: [
            { size: '16 Pieces (200 g Gift Box)', price: 549, discountedPrice: 479, stockQuantity: 9 },
            { size: '24 Pieces Premium Box', price: 895, discountedPrice: 799, stockQuantity: 6 }
        ],
        imageUrl: u('photo-1499636136210-6f4ee915583e'),
        ageOffsetHours: 7
    },
    
    // 7. Bakery & Biscuits (5)
    {
        id: 'prod-parle-g',
        name: 'Parle-G',
        brand: 'Parle',
        categoryId: 'cat-bakery-biscuits',
        description: 'Timeless Original Gluco biscuits perfect for dipping into hot morning chai.',
        price: 25,
        discountedPrice: null,
        unit: 'packet',
        stockQuantity: 155,
        isAvailable: true,
        isFeatured: false,
        isNewArrival: false,
        variants: [
            { size: '100 g', price: 10, discountedPrice: null, stockQuantity: 200 },
            { size: '250 g Family Pack', price: 25, discountedPrice: null, stockQuantity: 155 }
        ],
        imageUrl: '/uploads/products/parle-g.jpg',
        ageOffsetHours: 35
    },
    {
        id: 'prod-good-day',
        name: 'Britannia Good Day',
        brand: 'Britannia',
        categoryId: 'cat-bakery-biscuits',
        description: 'Rich golden baked butter and cashew cookies with delightful melt-in-mouth crunch.',
        price: 40,
        discountedPrice: 35,
        unit: 'packet',
        stockQuantity: 82,
        isAvailable: true,
        isFeatured: false,
        isNewArrival: false,
        variants: [
            { size: '100 g', price: 20, discountedPrice: null, stockQuantity: 120 },
            { size: '200 g', price: 40, discountedPrice: 35, stockQuantity: 82 }
        ],
        imageUrl: '/uploads/products/good-day.jpg',
        ageOffsetHours: 31
    },
    {
        id: 'prod-oreo',
        name: 'Oreo',
        brand: 'Cadbury Oreo',
        categoryId: 'cat-bakery-biscuits',
        description: 'Iconic chocolatey wafer cookies filled with sweet vanilla creme.',
        price: 35,
        discountedPrice: 30,
        unit: 'packet',
        stockQuantity: 76,
        isAvailable: true,
        isFeatured: false,
        isNewArrival: true,
        variants: [
            { size: '120 g Original', price: 35, discountedPrice: 30, stockQuantity: 76 },
            { size: '300 g Jumbo Pack', price: 80, discountedPrice: 69, stockQuantity: 42 }
        ],
        imageUrl: u('photo-1792436041759-5584dd591936'),
        ageOffsetHours: 11
    },
    {
        id: 'prod-bourbon',
        name: 'Bourbon',
        brand: 'Britannia',
        categoryId: 'cat-bakery-biscuits',
        description: 'Chocolate cream biscuits sprinkled with fine crystal sugar.',
        price: 40,
        discountedPrice: 35,
        unit: 'packet',
        stockQuantity: 68,
        isAvailable: true,
        isFeatured: false,
        isNewArrival: false,
        variants: [{ size: '150 g Pack', price: 40, discountedPrice: 35, stockQuantity: 68 }],
        imageUrl: 'https://images.openfoodfacts.org/images/products/890/600/138/5127/front_en.7.400.jpg',
        ageOffsetHours: 24
    },
    {
        id: 'prod-white-bread',
        name: 'White Bread',
        brand: 'Harvest Gold',
        categoryId: 'cat-bakery-biscuits',
        description: 'Soft, pillowy freshly sliced sandwich white bread loaf baked daily.',
        price: 45,
        discountedPrice: null,
        unit: 'packet',
        stockQuantity: 35,
        isAvailable: true,
        isFeatured: false,
        isNewArrival: false,
        variants: [{ size: '400 g Sliced Loaf', price: 45, discountedPrice: null, stockQuantity: 35 }],
        imageUrl: u('photo-1608198093002-ad4e005484ec'),
        ageOffsetHours: 4
    },
    
    // 8. Tea, Coffee & Milk Drinks (5)
    {
        id: 'prod-tata-tea-gold',
        name: 'Tata Tea Gold',
        brand: 'Tata Tea',
        categoryId: 'cat-tea-coffee-milk',
        description: 'Superior blend of Assam CTC leaves with 15% rich aroma long leaves.',
        price: 280,
        discountedPrice: 249,
        unit: 'packet',
        stockQuantity: 56,
        isAvailable: true,
        isFeatured: true,
        isNewArrival: false,
        variants: [
            { size: '250 g', price: 148, discountedPrice: 134, stockQuantity: 72 },
            { size: '500 g', price: 280, discountedPrice: 249, stockQuantity: 56 }
        ],
        imageUrl: 'https://images.openfoodfacts.org/images/products/890/105/200/0098/front_en.3.400.jpg',
        ageOffsetHours: 14
    },
    {
        id: 'prod-red-label-tea',
        name: 'Red Label Tea',
        brand: 'Brooke Bond',
        categoryId: 'cat-tea-coffee-milk',
        description: 'Natural strength & rich colour CTC tea leaves for refreshing family chai.',
        price: 260,
        discountedPrice: 235,
        unit: 'packet',
        stockQuantity: 48,
        isAvailable: true,
        isFeatured: false,
        isNewArrival: false,
        variants: [
            { size: '250 g', price: 135, discountedPrice: 122, stockQuantity: 55 },
            { size: '500 g', price: 260, discountedPrice: 235, stockQuantity: 48 }
        ],
        imageUrl: 'https://images.openfoodfacts.org/images/products/890/103/088/2548/front_en.14.400.jpg',
        ageOffsetHours: 21
    },
    {
        id: 'prod-nescafe-coffee',
        name: 'Nescafe Coffee',
        brand: 'Nescafé',
        categoryId: 'cat-tea-coffee-milk',
        description: '100% pure instant classic coffee granules crafted for unmistakably rich aroma.',
        price: 340,
        discountedPrice: 299,
        unit: 'bottle',
        stockQuantity: 36,
        isAvailable: true,
        isFeatured: false,
        isNewArrival: false,
        variants: [
            { size: '45 g Jar', price: 175, discountedPrice: 159, stockQuantity: 46 },
            { size: '90 g Glass Jar', price: 340, discountedPrice: 299, stockQuantity: 36 }
        ],
        imageUrl: u('photo-1556742526-795a8eac090e'),
        ageOffsetHours: 16
    },
    {
        id: 'prod-bru-coffee',
        name: 'Bru Coffee',
        brand: 'Bru',
        categoryId: 'cat-tea-coffee-milk',
        description: 'South Indian blend of 70% coffee & 30% chicory for thick, frothy coffee.',
        price: 245,
        discountedPrice: 219,
        unit: 'packet',
        stockQuantity: 40,
        isAvailable: true,
        isFeatured: false,
        isNewArrival: false,
        variants: [{ size: '200 g Super Saver Pack', price: 245, discountedPrice: 219, stockQuantity: 40 }],
        imageUrl: 'https://images.openfoodfacts.org/images/products/890/103/053/5895/front_en.3.400.jpg',
        ageOffsetHours: 29
    },
    {
        id: 'prod-bournvita',
        name: 'Bournvita',
        brand: 'Cadbury',
        categoryId: 'cat-tea-coffee-milk',
        description: 'Chocolate malt nutrition drink enriched with Vitamin D, Iron & Calcium.',
        price: 265,
        discountedPrice: 239,
        unit: 'bottle',
        stockQuantity: 32,
        isAvailable: true,
        isFeatured: false,
        isNewArrival: true,
        variants: [
            { size: '500 g Jar', price: 265, discountedPrice: 239, stockQuantity: 32 },
            { size: '1 kg Refill', price: 470, discountedPrice: 419, stockQuantity: 18 }
        ],
        imageUrl: u('photo-1576186726183-9bd8aa9fa6d9'),
        ageOffsetHours: 11
    },
    
    // 9. Atta, Rice & Dal (5)
    {
        id: 'prod-aashirvaad-atta',
        name: 'Aashirvaad Atta',
        brand: 'Aashirvaad',
        categoryId: 'cat-atta-rice-dal',
        description: '100% MP Sharbati whole wheat chakki atta for soft, fluffy rotis that stay fresh longer.',
        price: 295,
        discountedPrice: 269,
        unit: 'kg',
        stockQuantity: 45,
        isAvailable: true,
        isFeatured: true,
        isNewArrival: false,
        variants: [
            { size: '1 kg', price: 64, discountedPrice: 59, stockQuantity: 60 },
            { size: '5 kg', price: 295, discountedPrice: 269, stockQuantity: 45 },
            { size: '10 kg', price: 560, discountedPrice: 515, stockQuantity: 22 }
        ],
        imageUrl: '/uploads/products/aashirvaad-atta.jpg',
        ageOffsetHours: 120
    },
    {
        id: 'prod-basmati-rice',
        name: 'India Gate Basmati Rice',
        brand: 'India Gate',
        categoryId: 'cat-atta-rice-dal',
        description: 'Aged extra-long grain aromatic basmati rice ideal for celebratory biryani and pulao.',
        price: 599,
        discountedPrice: 549,
        unit: 'kg',
        stockQuantity: 35,
        isAvailable: true,
        isFeatured: true,
        isNewArrival: false,
        variants: [
            { size: '1 kg', price: 135, discountedPrice: 125, stockQuantity: 48 },
            { size: '5 kg', price: 599, discountedPrice: 549, stockQuantity: 35 }
        ],
        imageUrl: '/uploads/products/basmati-rice.jpg',
        ageOffsetHours: 96
    },
    {
        id: 'prod-fortune-chakki-atta',
        name: 'Fortune Chakki Atta',
        brand: 'Fortune',
        categoryId: 'cat-atta-rice-dal',
        description: 'Traditional chakki-ground whole wheat flour packed hygienically for everyday rotis.',
        price: 265,
        discountedPrice: 239,
        unit: 'kg',
        stockQuantity: 42,
        isAvailable: true,
        isFeatured: false,
        isNewArrival: false,
        variants: [{ size: '5 kg Pack', price: 265, discountedPrice: 239, stockQuantity: 42 }],
        imageUrl: u('photo-1612827788868-c8632040ab64'),
        ageOffsetHours: 70
    },
    {
        id: 'prod-toor-dal',
        name: 'Toor Dal',
        brand: 'Tata Sampann',
        categoryId: 'cat-atta-rice-dal',
        description: 'Unpolished protein-rich arhar toor dal retaining authentic taste and aroma.',
        price: 175,
        discountedPrice: 159,
        unit: 'kg',
        stockQuantity: 48,
        isAvailable: true,
        isFeatured: false,
        isNewArrival: false,
        variants: [
            { size: '500 g', price: 92, discountedPrice: 84, stockQuantity: 40 },
            { size: '1 kg', price: 175, discountedPrice: 159, stockQuantity: 48 }
        ],
        imageUrl: u('photo-1708436477916-f97964f3ccf1'),
        ageOffsetHours: 48
    },
    {
        id: 'prod-moong-dal',
        name: 'Moong Dal',
        brand: 'Tata Sampann',
        categoryId: 'cat-atta-rice-dal',
        description: 'Unpolished yellow split moong lentils easy to cook for khichdi and tadka dal.',
        price: 155,
        discountedPrice: 139,
        unit: 'kg',
        stockQuantity: 52,
        isAvailable: true,
        isFeatured: false,
        isNewArrival: false,
        variants: [{ size: '1 kg Pack', price: 155, discountedPrice: 139, stockQuantity: 52 }],
        imageUrl: 'https://images.openfoodfacts.org/images/products/890/404/392/6315/front_en.23.400.jpg',
        ageOffsetHours: 58
    },
    
    // 10. Masala, Oil & More (5)
    {
        id: 'prod-everest-turmeric',
        name: 'Everest Turmeric Powder',
        brand: 'Everest',
        categoryId: 'cat-masala-oil',
        description: 'High-curcumin pure Salem turmeric powder (Haldi) for rich flavour and natural golden colour.',
        price: 68,
        discountedPrice: 62,
        unit: 'packet',
        stockQuantity: 65,
        isAvailable: true,
        isFeatured: false,
        isNewArrival: false,
        variants: [
            { size: '100 g', price: 36, discountedPrice: null, stockQuantity: 80 },
            { size: '200 g', price: 68, discountedPrice: 62, stockQuantity: 65 }
        ],
        imageUrl: u('photo-1666818398897-381dd5eb9139'),
        ageOffsetHours: 35
    },
    {
        id: 'prod-mdh-garam-masala',
        name: 'MDH Garam Masala',
        brand: 'MDH',
        categoryId: 'cat-masala-oil',
        description: 'Iconic balanced blend of roasted Indian whole spices for aromatic curries and dals.',
        price: 92,
        discountedPrice: 84,
        unit: 'box',
        stockQuantity: 45,
        isAvailable: true,
        isFeatured: false,
        isNewArrival: false,
        variants: [{ size: '100 g Box', price: 92, discountedPrice: 84, stockQuantity: 45 }],
        imageUrl: u('photo-1701190884222-a2139c70ab84'),
        ageOffsetHours: 19
    },
    {
        id: 'prod-fortune-oil',
        name: 'Fortune Sunflower Oil',
        brand: 'Fortune',
        categoryId: 'cat-masala-oil',
        description: 'Light refined sunflower cooking oil enriched with Vitamins A & D for everyday frying.',
        price: 155,
        discountedPrice: 139,
        unit: 'litre',
        stockQuantity: 60,
        isAvailable: true,
        isFeatured: true,
        isNewArrival: false,
        variants: [
            { size: '1 Litre', price: 155, discountedPrice: 139, stockQuantity: 60 },
            { size: '5 Litre Can', price: 760, discountedPrice: 689, stockQuantity: 18 }
        ],
        imageUrl: '/uploads/products/sunflower-oil.jpg',
        ageOffsetHours: 80
    },
    {
        id: 'prod-tata-salt',
        name: 'Tata Salt',
        brand: 'Tata',
        categoryId: 'cat-masala-oil',
        description: 'Vacuum evaporated iodised crystal salt — Desh Ka Namak.',
        price: 28,
        discountedPrice: null,
        unit: 'kg',
        stockQuantity: 120,
        isAvailable: true,
        isFeatured: false,
        isNewArrival: false,
        variants: [
            { size: '500 g', price: 16, discountedPrice: null, stockQuantity: 90 },
            { size: '1 kg', price: 28, discountedPrice: null, stockQuantity: 120 }
        ],
        imageUrl: '/uploads/products/tata-salt.jpg',
        ageOffsetHours: 92
    },
    {
        id: 'prod-everest-chilli',
        name: 'Everest Red Chilli Powder',
        brand: 'Everest',
        categoryId: 'cat-masala-oil',
        description: 'Tikhalal crisp red chilli powder adding bold spice and vibrant crimson hue.',
        price: 115,
        discountedPrice: 99,
        unit: 'packet',
        stockQuantity: 50,
        isAvailable: true,
        isFeatured: false,
        isNewArrival: false,
        variants: [{ size: '200 g Pack', price: 115, discountedPrice: 99, stockQuantity: 50 }],
        imageUrl: u('photo-1547332226-395d746d139a'),
        ageOffsetHours: 33
    },
    
    // 11. Sauces & Spreads (5)
    {
        id: 'prod-kissan-ketchup',
        name: 'Kissan Tomato Ketchup',
        brand: 'Kissan',
        categoryId: 'cat-sauces-spreads',
        description: '100% real fresh tomato ketchup bottle — sweet & tangy accompaniment for samosas and fries.',
        price: 135,
        discountedPrice: 118,
        unit: 'bottle',
        stockQuantity: 48,
        isAvailable: true,
        isFeatured: false,
        isNewArrival: false,
        variants: [
            { size: '500 g Glass Bottle', price: 105, discountedPrice: 92, stockQuantity: 34 },
            { size: '900 g Squeeze Pouch', price: 135, discountedPrice: 118, stockQuantity: 48 }
        ],
        imageUrl: u('photo-1518013431117-eb1465fa5752'),
        ageOffsetHours: 24
    },
    {
        id: 'prod-maggi-sauce',
        name: 'Maggi Tomato Sauce',
        brand: 'Maggi',
        categoryId: 'cat-sauces-spreads',
        description: 'Rich Hot & Sweet tomato chilli sauce bottle — it’s different!',
        price: 145,
        discountedPrice: 129,
        unit: 'bottle',
        stockQuantity: 36,
        isAvailable: true,
        isFeatured: false,
        isNewArrival: false,
        variants: [{ size: '1 kg Glass Bottle', price: 145, discountedPrice: 129, stockQuantity: 36 }],
        imageUrl: u('photo-1741521312797-28c6e5466e65'),
        ageOffsetHours: 28
    },
    {
        id: 'prod-nutella',
        name: 'Nutella',
        brand: 'Ferrero',
        categoryId: 'cat-sauces-spreads',
        description: 'Smooth hazelnut cocoa spread in glass jar for pancakes, dosas, and toast.',
        price: 385,
        discountedPrice: 349,
        unit: 'bottle',
        stockQuantity: 24,
        isAvailable: true,
        isFeatured: true,
        isNewArrival: true,
        variants: [
            { size: '350 g Jar', price: 385, discountedPrice: 349, stockQuantity: 24 },
            { size: '750 g Family Jar', price: 799, discountedPrice: 719, stockQuantity: 10 }
        ],
        imageUrl: 'https://images.openfoodfacts.org/images/products/000/008/017/7173/front_en.511.400.jpg',
        ageOffsetHours: 10
    },
    {
        id: 'prod-peanut-butter',
        name: 'Peanut Butter',
        brand: 'Pintola',
        categoryId: 'cat-sauces-spreads',
        description: 'All-natural creamy & crunchy high-protein roasted peanut butter (30g protein/100g).',
        price: 299,
        discountedPrice: 249,
        unit: 'bottle',
        stockQuantity: 38,
        isAvailable: true,
        isFeatured: false,
        isNewArrival: true,
        variants: [{ size: '1 kg Jar', price: 299, discountedPrice: 249, stockQuantity: 38 }],
        imageUrl: 'https://images.openfoodfacts.org/images/products/360/858/012/4047/front_en.30.400.jpg',
        ageOffsetHours: 14
    },
    {
        id: 'prod-mayonnaise',
        name: 'Mayonnaise',
        brand: 'Dr. Oetker FunFoods',
        categoryId: 'cat-sauces-spreads',
        description: '100% vegetarian rich creamy classic veg mayonnaise for wraps, burgers & salads.',
        price: 110,
        discountedPrice: 95,
        unit: 'packet',
        stockQuantity: 42,
        isAvailable: true,
        isFeatured: false,
        isNewArrival: false,
        variants: [{ size: '250 g Pouch', price: 110, discountedPrice: 95, stockQuantity: 42 }],
        imageUrl: u('photo-1525426996102-52becb48ee14'),
        ageOffsetHours: 22
    },
    
    // 12. Organic & Healthy Living (5)
    {
        id: 'prod-organic-honey',
        name: 'Organic Honey',
        brand: 'Organic India',
        categoryId: 'cat-organic-healthy',
        description: '100% pure wild forest unprocessed raw honey NMR-tested with no added sugar.',
        price: 345,
        discountedPrice: 299,
        unit: 'bottle',
        stockQuantity: 30,
        isAvailable: true,
        isFeatured: false,
        isNewArrival: true,
        variants: [
            { size: '250 g Bottle', price: 185, discountedPrice: 165, stockQuantity: 35 },
            { size: '500 g Bottle', price: 345, discountedPrice: 299, stockQuantity: 30 }
        ],
        imageUrl: u('photo-1494390248081-4e521a5940db'),
        ageOffsetHours: 13
    },
    {
        id: 'prod-organic-jaggery',
        name: 'Organic Jaggery',
        brand: '24 Mantra Organic',
        categoryId: 'cat-organic-healthy',
        description: 'Unrefined chemical-free organic sugarcane gur powder rich in natural iron.',
        price: 95,
        discountedPrice: 85,
        unit: 'packet',
        stockQuantity: 44,
        isAvailable: true,
        isFeatured: false,
        isNewArrival: false,
        variants: [{ size: '500 g Pack', price: 95, discountedPrice: 85, stockQuantity: 44 }],
        imageUrl: u('photo-1568347355280-d33fdf77d42a'),
        ageOffsetHours: 32
    },
    {
        id: 'prod-green-tea',
        name: 'Green Tea',
        brand: 'Tetley / Lipton',
        categoryId: 'cat-organic-healthy',
        description: 'Antioxidant-rich honey lemon pure green tea bags for light refreshing mornings.',
        price: 175,
        discountedPrice: 149,
        unit: 'box',
        stockQuantity: 48,
        isAvailable: true,
        isFeatured: false,
        isNewArrival: false,
        variants: [{ size: '25 Tea Bags Box', price: 175, discountedPrice: 149, stockQuantity: 48 }],
        imageUrl: u('photo-1654713803623-3d2b9d39f6b3'),
        ageOffsetHours: 28
    },
    {
        id: 'prod-chia-seeds',
        name: 'Chia Seeds',
        brand: 'True Elements',
        categoryId: 'cat-organic-healthy',
        description: 'Raw nutrient-dense chia seeds packed with Omega-3, fibre, and plant protein.',
        price: 225,
        discountedPrice: 189,
        unit: 'packet',
        stockQuantity: 26,
        isAvailable: true,
        isFeatured: false,
        isNewArrival: true,
        variants: [{ size: '250 g Zip Pack', price: 225, discountedPrice: 189, stockQuantity: 26 }],
        imageUrl: u('photo-1615485291262-eee9f6529056'),
        ageOffsetHours: 16
    },
    {
        id: 'prod-almonds',
        name: 'Almonds',
        brand: 'Happilo',
        categoryId: 'cat-organic-healthy',
        description: '100% natural crunchy whole California Badam almonds packed fresh.',
        price: 450,
        discountedPrice: 399,
        unit: 'packet',
        stockQuantity: 32,
        isAvailable: true,
        isFeatured: true,
        isNewArrival: false,
        variants: [
            { size: '200 g', price: 235, discountedPrice: 209, stockQuantity: 40 },
            { size: '500 g Value Pack', price: 450, discountedPrice: 399, stockQuantity: 32 }
        ],
        imageUrl: u('photo-1690023614293-ac2ba2eb0731'),
        ageOffsetHours: 20
    },
    
    // 13. Baby Care (5)
    {
        id: 'prod-pampers-diapers',
        name: 'Pampers Diapers',
        brand: 'Pampers',
        categoryId: 'cat-baby-care',
        description: 'All-round soft cottony Active Baby diaper pants with up to 12-hour dryness.',
        price: 699,
        discountedPrice: 599,
        unit: 'pack',
        stockQuantity: 28,
        isAvailable: true,
        isFeatured: false,
        isNewArrival: false,
        variants: [
            { size: 'Medium (42 Pants)', price: 699, discountedPrice: 599, stockQuantity: 28 },
            { size: 'Large (38 Pants)', price: 699, discountedPrice: 599, stockQuantity: 24 }
        ],
        imageUrl: u('photo-1634856434683-6da6493a936f'),
        ageOffsetHours: 25
    },
    {
        id: 'prod-johnsons-baby-shampoo',
        name: "Johnson's Baby Shampoo",
        brand: "Johnson's",
        categoryId: 'cat-baby-care',
        description: 'No More Tears gentle pH-balanced mild baby hair cleanser bottle.',
        price: 245,
        discountedPrice: 215,
        unit: 'bottle',
        stockQuantity: 32,
        isAvailable: true,
        isFeatured: false,
        isNewArrival: false,
        variants: [{ size: '200 ml Bottle', price: 245, discountedPrice: 215, stockQuantity: 32 }],
        imageUrl: u('photo-1747921719174-2d385e2f52b5'),
        ageOffsetHours: 34
    },
    {
        id: 'prod-baby-wipes',
        name: 'Baby Wipes',
        brand: 'Himalaya Baby',
        categoryId: 'cat-baby-care',
        description: 'Alcohol-free aloe vera & Indian lotus ultra-soft moisturizing baby wipes.',
        price: 195,
        discountedPrice: 159,
        unit: 'pack',
        stockQuantity: 45,
        isAvailable: true,
        isFeatured: false,
        isNewArrival: true,
        variants: [{ size: '72 Wipes Pack', price: 195, discountedPrice: 159, stockQuantity: 45 }],
        imageUrl: u('photo-1556228720-195a672e8a03'),
        ageOffsetHours: 14
    },
    {
        id: 'prod-baby-lotion',
        name: 'Baby Lotion',
        brand: 'Himalaya Baby',
        categoryId: 'cat-baby-care',
        description: 'Clinically tested olive & almond oil nourishing daily baby body lotion.',
        price: 210,
        discountedPrice: 185,
        unit: 'bottle',
        stockQuantity: 8,
        isAvailable: true,
        isFeatured: false,
        isNewArrival: false,
        variants: [{ size: '200 ml Bottle', price: 210, discountedPrice: 185, stockQuantity: 8 }],
        imageUrl: u('photo-1739131285874-8d545cffef95'),
        ageOffsetHours: 40
    },
    {
        id: 'prod-baby-powder',
        name: 'Baby Powder',
        brand: "Johnson's",
        categoryId: 'cat-baby-care',
        description: 'Smooth mild classic talc baby powder keeping delicate baby skin cool & dry.',
        price: 165,
        discountedPrice: 149,
        unit: 'bottle',
        stockQuantity: 36,
        isAvailable: true,
        isFeatured: false,
        isNewArrival: false,
        variants: [{ size: '200 g Tin', price: 165, discountedPrice: 149, stockQuantity: 36 }],
        imageUrl: u('photo-1538724521430-54d1488cca27'),
        ageOffsetHours: 45
    },
    
    // 14. Pharma & Wellness (5)
    {
        id: 'prod-ors',
        name: 'ORS',
        brand: 'Electral / ORSL',
        categoryId: 'cat-pharma-wellness',
        description: 'WHO-formula oral rehydration electrolytes pack for quick energy and hydration.',
        price: 42,
        discountedPrice: 38,
        unit: 'pack',
        stockQuantity: 64,
        isAvailable: true,
        isFeatured: false,
        isNewArrival: false,
        variants: [
            { size: '200 ml Ready Drink', price: 42, discountedPrice: 38, stockQuantity: 64 },
            { size: '21 g Sachet Pack (3)', price: 66, discountedPrice: 59, stockQuantity: 50 }
        ],
        imageUrl: u('photo-1709468602131-5a2fa980869d'),
        ageOffsetHours: 22
    },
    {
        id: 'prod-band-aid',
        name: 'Band-Aid',
        brand: 'Johnson & Johnson',
        categoryId: 'cat-pharma-wellness',
        description: 'Washproof flexible antiseptic adhesive bandages for minor cuts and scrapes.',
        price: 60,
        discountedPrice: null,
        unit: 'box',
        stockQuantity: 72,
        isAvailable: true,
        isFeatured: false,
        isNewArrival: false,
        variants: [{ size: '20 Strips Pack', price: 60, discountedPrice: null, stockQuantity: 72 }],
        imageUrl: u('photo-1640545232337-5cb2c7b24ca8'),
        ageOffsetHours: 48
    },
    {
        id: 'prod-thermometer',
        name: 'Digital Thermometer',
        brand: 'Dr. Morepen',
        categoryId: 'cat-pharma-wellness',
        description: 'Fast 60-second precision fever reading digital clinical thermometer with beeper.',
        price: 249,
        discountedPrice: 199,
        unit: 'piece',
        stockQuantity: 18,
        isAvailable: true,
        isFeatured: false,
        isNewArrival: true,
        variants: [{ size: 'Standard LCD Unit', price: 249, discountedPrice: 199, stockQuantity: 18 }],
        imageUrl: u('photo-1740560516658-5a94b0b715ed'),
        ageOffsetHours: 14
    },
    {
        id: 'prod-antiseptic-liquid',
        name: 'Antiseptic Liquid',
        brand: 'Dettol',
        categoryId: 'cat-pharma-wellness',
        description: 'Trusted antiseptic liquid protecting against germs for first-aid, laundry & shaving.',
        price: 165,
        discountedPrice: 149,
        unit: 'bottle',
        stockQuantity: 42,
        isAvailable: true,
        isFeatured: false,
        isNewArrival: false,
        variants: [{ size: '250 ml Bottle', price: 165, discountedPrice: 149, stockQuantity: 42 }],
        imageUrl: u('photo-1584402710722-32f7be5bc98e'),
        ageOffsetHours: 36
    },
    {
        id: 'prod-first-aid-kit',
        name: 'Basic First Aid Products',
        brand: 'Retailmedium Care',
        categoryId: 'cat-pharma-wellness',
        description: 'Home essential medical kit including sterile gauze, cotton roll, antiseptic cream & tape.',
        price: 299,
        discountedPrice: 249,
        unit: 'box',
        stockQuantity: 15,
        isAvailable: true,
        isFeatured: false,
        isNewArrival: false,
        variants: [{ size: '12-Piece Family Kit', price: 299, discountedPrice: 249, stockQuantity: 15 }],
        imageUrl: u('photo-1616622236995-cb00e537365e'),
        ageOffsetHours: 50
    },
    
    // 15. Cleaning Essentials (5)
    {
        id: 'prod-surf-excel',
        name: 'Surf Excel',
        brand: 'Surf Excel',
        categoryId: 'cat-cleaning-essentials',
        description: 'Easy Wash stain-removal laundry detergent powder that removes tough stains in 1 wash.',
        price: 145,
        discountedPrice: 129,
        unit: 'packet',
        stockQuantity: 46,
        isAvailable: true,
        isFeatured: true,
        isNewArrival: false,
        variants: [
            { size: '1 kg', price: 145, discountedPrice: 129, stockQuantity: 46 },
            { size: '3 kg Value Pack', price: 410, discountedPrice: 369, stockQuantity: 24 }
        ],
        imageUrl: u('photo-1751629663077-67876b0fb818'),
        ageOffsetHours: 31
    },
    {
        id: 'prod-vim',
        name: 'Vim Dishwash',
        brand: 'Vim',
        categoryId: 'cat-cleaning-essentials',
        description: 'Power of 100 lemons concentrated dishwash gel bottle for grease-free utensils.',
        price: 115,
        discountedPrice: 99,
        unit: 'bottle',
        stockQuantity: 54,
        isAvailable: true,
        isFeatured: false,
        isNewArrival: false,
        variants: [
            { size: '500 ml Bottle', price: 115, discountedPrice: 99, stockQuantity: 54 },
            { size: '750 ml Refill', price: 155, discountedPrice: 135, stockQuantity: 32 }
        ],
        imageUrl: u('photo-1759846866217-e627e4478f82'),
        ageOffsetHours: 62
    },
    {
        id: 'prod-harpic',
        name: 'Harpic',
        brand: 'Harpic',
        categoryId: 'cat-cleaning-essentials',
        description: 'Power Plus 10x disinfectant toilet cleaner liquid killing 99.9% bacteria.',
        price: 105,
        discountedPrice: 95,
        unit: 'bottle',
        stockQuantity: 40,
        isAvailable: true,
        isFeatured: false,
        isNewArrival: false,
        variants: [
            { size: '500 ml', price: 105, discountedPrice: 95, stockQuantity: 40 },
            { size: '1 Litre', price: 199, discountedPrice: 179, stockQuantity: 26 }
        ],
        imageUrl: u('photo-1610557892470-55d9e80c0bce'),
        ageOffsetHours: 60
    },
    {
        id: 'prod-lizol',
        name: 'Lizol',
        brand: 'Lizol',
        categoryId: 'cat-cleaning-essentials',
        description: 'Citrus fragrance surface disinfectant floor cleaner safe for all home tiles.',
        price: 215,
        discountedPrice: 189,
        unit: 'bottle',
        stockQuantity: 36,
        isAvailable: true,
        isFeatured: false,
        isNewArrival: false,
        variants: [{ size: '1 Litre Bottle', price: 215, discountedPrice: 189, stockQuantity: 36 }],
        imageUrl: u('photo-1740325952758-eff797651e2d'),
        ageOffsetHours: 52
    },
    {
        id: 'prod-colin',
        name: 'Colin',
        brand: 'Colin',
        categoryId: 'cat-cleaning-essentials',
        description: 'Sparkling glass & shiny surface spray cleaner with shine boosters.',
        price: 105,
        discountedPrice: 94,
        unit: 'bottle',
        stockQuantity: 0,
        isAvailable: false,
        isFeatured: false,
        isNewArrival: false,
        variants: [{ size: '500 ml Trigger Spray', price: 105, discountedPrice: 94, stockQuantity: 0 }],
        imageUrl: u('photo-1759401654832-ab2e73a14336'),
        ageOffsetHours: 75
    },
    
    // 16. Home & Office (5)
    {
        id: 'prod-fevicol',
        name: 'Fevicol',
        brand: 'Pidilite Fevicol',
        categoryId: 'cat-home-office',
        description: 'Strong synthetic white craft & wood resin adhesive squeeze bottle.',
        price: 55,
        discountedPrice: null,
        unit: 'bottle',
        stockQuantity: 45,
        isAvailable: true,
        isFeatured: false,
        isNewArrival: false,
        variants: [{ size: '100 g Easy Flow', price: 55, discountedPrice: null, stockQuantity: 45 }],
        imageUrl: u('photo-1540350394557-8d14678e7f91'),
        ageOffsetHours: 42
    },
    {
        id: 'prod-fevistik',
        name: 'Fevistik',
        brand: 'Pidilite Fevistik',
        categoryId: 'cat-home-office',
        description: 'Clean non-messy washable glue stick for school projects & office paper.',
        price: 40,
        discountedPrice: null,
        unit: 'piece',
        stockQuantity: 62,
        isAvailable: true,
        isFeatured: false,
        isNewArrival: false,
        variants: [{ size: '15 g Glue Stick', price: 40, discountedPrice: null, stockQuantity: 62 }],
        imageUrl: u('photo-1486056997767-09578eee7de1'),
        ageOffsetHours: 44
    },
    {
        id: 'prod-batteries',
        name: 'Batteries',
        brand: 'Duracell',
        categoryId: 'cat-home-office',
        description: 'Long-lasting AA alkaline batteries for TV remotes, clocks, and toys (pack of 4).',
        price: 165,
        discountedPrice: 145,
        unit: 'pack',
        stockQuantity: 48,
        isAvailable: true,
        isFeatured: false,
        isNewArrival: false,
        variants: [
            { size: 'AA Pack of 4', price: 165, discountedPrice: 145, stockQuantity: 48 },
            { size: 'AAA Pack of 4', price: 165, discountedPrice: 145, stockQuantity: 36 }
        ],
        imageUrl: u('photo-1641296834408-b09a187937d5'),
        ageOffsetHours: 36
    },
    {
        id: 'prod-notebooks',
        name: 'Notebooks',
        brand: 'Classmate',
        categoryId: 'cat-home-office',
        description: 'Bright white smooth-paper single-line ruled A4 spiral/softcover notebook.',
        price: 120,
        discountedPrice: 105,
        unit: 'pack',
        stockQuantity: 54,
        isAvailable: true,
        isFeatured: false,
        isNewArrival: true,
        variants: [{ size: 'Pack of 2 (172 Pages)', price: 120, discountedPrice: 105, stockQuantity: 54 }],
        imageUrl: u('photo-1669394377141-490dc8776678'),
        ageOffsetHours: 16
    },
    {
        id: 'prod-pens',
        name: 'Pens',
        brand: 'Reynolds / Parker',
        categoryId: 'cat-home-office',
        description: 'Smooth low-viscosity waterproof blue ballpoint & gel pen value pack.',
        price: 60,
        discountedPrice: 52,
        unit: 'pack',
        stockQuantity: 70,
        isAvailable: true,
        isFeatured: false,
        isNewArrival: false,
        variants: [{ size: 'Pack of 5 Blue Pens', price: 60, discountedPrice: 52, stockQuantity: 70 }],
        imageUrl: u('photo-1761295908789-42feef309297'),
        ageOffsetHours: 29
    },
    
    // 17. Personal Care (5)
    {
        id: 'prod-dove-soap',
        name: 'Dove Soap',
        brand: 'Dove',
        categoryId: 'cat-personal-care',
        description: 'Cream beauty bathing bar with 1/4th moisturising cream for soft smooth skin.',
        price: 68,
        discountedPrice: 59,
        unit: 'piece',
        stockQuantity: 70,
        isAvailable: true,
        isFeatured: false,
        isNewArrival: false,
        variants: [
            { size: '100 g Single', price: 68, discountedPrice: 59, stockQuantity: 70 },
            { size: '3 x 100 g Saver Pack', price: 195, discountedPrice: 169, stockQuantity: 42 }
        ],
        imageUrl: u('photo-1538724521430-54d1488cca27'),
        ageOffsetHours: 64
    },
    {
        id: 'prod-lux-soap',
        name: 'Lux Soap',
        brand: 'Lux',
        categoryId: 'cat-personal-care',
        description: 'Fragrant French rose & vitamin E soft-glow classic bathing bar.',
        price: 42,
        discountedPrice: 36,
        unit: 'piece',
        stockQuantity: 85,
        isAvailable: true,
        isFeatured: false,
        isNewArrival: false,
        variants: [{ size: '100 g Single Bar', price: 42, discountedPrice: 36, stockQuantity: 85 }],
        imageUrl: u('photo-1760184762833-7c6bd9ef1415'),
        ageOffsetHours: 68
    },
    {
        id: 'prod-colgate',
        name: 'Colgate Toothpaste',
        brand: 'Colgate',
        categoryId: 'cat-personal-care',
        description: 'Strong Teeth Calcium + Minerals mint anticavity family toothpaste.',
        price: 125,
        discountedPrice: 109,
        unit: 'pack',
        stockQuantity: 60,
        isAvailable: true,
        isFeatured: false,
        isNewArrival: false,
        variants: [
            { size: '100 g', price: 65, discountedPrice: null, stockQuantity: 75 },
            { size: '200 g Family Saver', price: 125, discountedPrice: 109, stockQuantity: 60 }
        ],
        imageUrl: u('photo-1616622236995-cb00e537365e'),
        ageOffsetHours: 46
    },
    {
        id: 'prod-head-shoulders',
        name: 'Head & Shoulders Shampoo',
        brand: 'Head & Shoulders',
        categoryId: 'cat-personal-care',
        description: 'Cool Menthol anti-dandruff refreshing shampoo cleaning scalp from the first wash.',
        price: 265,
        discountedPrice: 229,
        unit: 'bottle',
        stockQuantity: 34,
        isAvailable: true,
        isFeatured: false,
        isNewArrival: true,
        variants: [
            { size: '180 ml', price: 145, discountedPrice: 125, stockQuantity: 42 },
            { size: '340 ml Pump', price: 265, discountedPrice: 229, stockQuantity: 34 }
        ],
        imageUrl: u('photo-1729534657189-64cade8ef5a6'),
        ageOffsetHours: 18
    },
    {
        id: 'prod-nivea-cream',
        name: 'Nivea Cream',
        brand: 'Nivea',
        categoryId: 'cat-personal-care',
        description: 'All-season intensive moisturising cream in classic blue tin for face, hands & body.',
        price: 215,
        discountedPrice: 189,
        unit: 'pack',
        stockQuantity: 42,
        isAvailable: true,
        isFeatured: false,
        isNewArrival: false,
        variants: [{ size: '200 ml Soft Jar', price: 215, discountedPrice: 189, stockQuantity: 42 }],
        imageUrl: u('photo-1739131285874-8d545cffef95'),
        ageOffsetHours: 39
    },
    
    // 18. Pet Care (5)
    {
        id: 'prod-pedigree-dog-food',
        name: 'Pedigree Dog Food',
        brand: 'Pedigree',
        categoryId: 'cat-pet-care',
        description: 'Complete & balanced chicken and vegetable adult dry dog nutrition kibble.',
        price: 310,
        discountedPrice: 279,
        unit: 'packet',
        stockQuantity: 32,
        isAvailable: true,
        isFeatured: false,
        isNewArrival: false,
        variants: [
            { size: '1.2 kg Pack', price: 310, discountedPrice: 279, stockQuantity: 32 },
            { size: '3 kg Value Pack', price: 720, discountedPrice: 649, stockQuantity: 18 }
        ],
        imageUrl: u('photo-1591946559594-8c6d3b7391eb'),
        ageOffsetHours: 20
    },
    {
        id: 'prod-whiskas-cat-food',
        name: 'Whiskas Cat Food',
        brand: 'Whiskas',
        categoryId: 'cat-pet-care',
        description: 'Ocean fish adult dry cat food pockets filled with creamy protein goodness.',
        price: 245,
        discountedPrice: 219,
        unit: 'packet',
        stockQuantity: 28,
        isAvailable: true,
        isFeatured: false,
        isNewArrival: true,
        variants: [{ size: '480 g Pack', price: 245, discountedPrice: 219, stockQuantity: 28 }],
        imageUrl: u('photo-1571151596869-2663a84c1e41'),
        ageOffsetHours: 14
    },
    {
        id: 'prod-pet-shampoo',
        name: 'Pet Shampoo',
        brand: 'Himalaya Erina-EP',
        categoryId: 'cat-pet-care',
        description: 'Neem & eucalyptus gentle coat-conditioning tick & odour control pet shampoo.',
        price: 280,
        discountedPrice: 249,
        unit: 'bottle',
        stockQuantity: 22,
        isAvailable: true,
        isFeatured: false,
        isNewArrival: false,
        variants: [{ size: '200 ml Bottle', price: 280, discountedPrice: 249, stockQuantity: 22 }],
        imageUrl: u('photo-1760184762833-7c6bd9ef1415'),
        ageOffsetHours: 36
    },
    {
        id: 'prod-pet-treats',
        name: 'Pet Treats',
        brand: 'Pedigree Dentastix',
        categoryId: 'cat-pet-care',
        description: 'Daily oral care chewy X-shaped treats helping reduce tartar build-up in dogs.',
        price: 195,
        discountedPrice: 175,
        unit: 'pack',
        stockQuantity: 9,
        isAvailable: true,
        isFeatured: false,
        isNewArrival: false,
        variants: [{ size: '7 Sticks Pack', price: 195, discountedPrice: 175, stockQuantity: 9 }],
        imageUrl: u('photo-1584402710722-32f7be5bc98e'),
        ageOffsetHours: 30
    },
    {
        id: 'prod-pet-accessories',
        name: 'Pet Accessories',
        brand: 'PetsEmpire',
        categoryId: 'cat-pet-care',
        description: 'Anti-skid stainless steel pet feeding bowl & durable braided nylon leash.',
        price: 260,
        discountedPrice: 229,
        unit: 'piece',
        stockQuantity: 16,
        isAvailable: true,
        isFeatured: false,
        isNewArrival: true,
        variants: [{ size: 'Medium Feeding Bowl', price: 260, discountedPrice: 229, stockQuantity: 16 }],
        imageUrl: u('photo-1761328119419-154a21dcd64d'),
        ageOffsetHours: 19
    }
];

export function generateAllSeedImages() {
    const emptySpecs = [];
    ensureSeedImages(emptySpecs, emptySpecs);
}

export const SEED_PRODUCTS = RAW_PRODUCT_SEEDS.map((p) => ({
    id: p.id,
    name: p.name,
    brand: p.brand,
    categoryId: p.categoryId,
    description: p.description,
    price: p.price,
    discountedPrice: p.discountedPrice,
    unit: p.unit,
    packSize: p.variants?.[0]?.size || `1 ${p.unit}`,
    stockQuantity: p.stockQuantity,
    soldQuantity: 0,
    isAvailable: p.isAvailable,
    isFeatured: p.isFeatured,
    isNewArrival: p.isNewArrival,
    variants: p.variants,
    imageUrl: p.imageUrl,
    createdAt: hoursAgo(p.ageOffsetHours),
    updatedAt: hoursAgo(p.ageOffsetHours)
}));

export const SEED_OFFERS = [
    {
        id: 'offer-staples-fest',
        title: 'Monthly Ration Mega Saver — Up to 10% OFF',
        description: 'Save big on Aashirvaad Atta, India Gate Basmati Rice, Fortune Sunflower Oil & Toor Dal.',
        discountPercentage: 10,
        startDate: todayISO,
        expiryDate: daysFromNow(14),
        productIds: ['prod-aashirvaad-atta', 'prod-basmati-rice', 'prod-fortune-oil', 'prod-toor-dal'],
        isEnabled: true,
        createdAt: daysAgo(2),
        updatedAt: daysAgo(1)
    },
    {
        id: 'offer-dairy-fresh',
        title: 'Morning Dairy, Eggs & Breakfast Deal',
        description: 'Enjoy fresh savings on Amul Butter, Farm Fresh Eggs, Maggi Noodles & Nutella.',
        discountPercentage: 12,
        startDate: todayISO,
        expiryDate: daysFromNow(7),
        productIds: ['prod-amul-butter', 'prod-farm-fresh-eggs', 'prod-maggi-noodles', 'prod-nutella'],
        isEnabled: true,
        createdAt: daysAgo(1),
        updatedAt: daysAgo(1)
    },
    {
        id: 'offer-chai-time',
        title: 'Chai-Time & Munchies Bundle',
        description: 'Pair Tata Tea Gold & Nescafe Coffee with Haldiram Bhujia and Britannia Good Day.',
        discountPercentage: 14,
        startDate: todayISO,
        expiryDate: daysFromNow(10),
        productIds: ['prod-tata-tea-gold', 'prod-nescafe-coffee', 'prod-haldiram-bhujia', 'prod-good-day'],
        isEnabled: true,
        createdAt: daysAgo(3),
        updatedAt: daysAgo(1)
    }
];

export const SEED_HOMEPAGE_SETTINGS = {
    heroBadge: 'India’s Modern Neighbourhood Supermarket · 18 Fresh Aisles',
    heroHeading: 'Fresh Groceries, Everyday Brands & Instant Store Alerts.',
    heroDescription: 'Explore 18 curated Indian supermarket departments—from Amul Dairy, Fresh Produce, Breakfast & Chocolates to Personal Care & Pet Essentials—with real-time store notifications.',
    heroImageUrl: '/uploads/hero-indian-supermarket.jpg',
    announcementEnabled: true,
    announcementText: 'Fresh Produce & Morning Dairy batches delivered daily at 7:00 AM · Free local neighbourhood delivery above ₹499!',
    promoBannerEnabled: true,
    promoBannerTitle: 'Monthly Pantry & Snacks Super Saver — Extra 10–14% OFF',
    promoBannerSubtitle: 'Stock up on Aashirvaad Atta, India Gate Basmati, Maggi, Dairy Milk & Surf Excel.',
    featuredProductIds: [
        'prod-aashirvaad-atta',
        'prod-amul-taaza',
        'prod-dairy-milk',
        'prod-maggi-noodles',
        'prod-nutella',
        'prod-tata-tea-gold',
        'prod-apple',
        'prod-surf-excel'
    ],
    popularCategoryIds: [
        'cat-dairy-bread-eggs',
        'cat-fruits-veg',
        'cat-cold-drinks-juices',
        'cat-snacks-munchies',
        'cat-breakfast-instant',
        'cat-atta-rice-dal'
    ]
};

export const SEED_COMPANY_INFO = {
    storeName: 'Retailmedium',
    tagline: 'Your Friendly Indian Neighbourhood Supermarket',
    aboutHeading: 'Bringing Farm-Fresh Quality & Trusted Indian Brands Closer to Home',
    aboutSummary: 'Retailmedium is a modern neighbourhood supermarket chain serving Indian families across 18 well-organised departments—from morning Dairy, Bread & Eggs and fresh Fruits & Vegetables to Organic Living, Baby Care, Pharma, Home & Office, and Pet Care.',
    aboutMission: 'Transparent INR pricing, accurate pack-size choices, fresh daily restocks across all 18 supermarket categories, and instant Smart Notifications whenever festive deals or new arrivals land.',
    aboutHighlights: [
        {
            title: '18 Curated Indian Departments',
            description: 'Every daily essential organised cleanly from Breakfast, Sweet Tooth, and Sauces to Baby Care and Pet Care.'
        },
        {
            title: 'Real-Time Savings Alerts',
            description: 'Smart Notifications Centre broadcasts flash offers, new arrivals, and restock alerts live without refresh.'
        },
        {
            title: 'Morning-Fresh Produce & Dairy',
            description: 'Farm Fresh Eggs, Amul dairy, breads, and seasonal fruits replenished every single morning.'
        },
        {
            title: 'Transparent Indian MRP & Savings',
            description: 'Clear INR MRP & selling prices across all pack sizes with zero login required for customers.'
        }
    ],
    address: '42 MG Road, Indiranagar Market Square',
    city: 'Bengaluru, Karnataka 560038',
    phone: '+91 80 4123 7890',
    email: 'support@retailmedium.in',
    openingHours: 'Monday – Sunday: 7:00 AM – 10:30 PM',
    branches: [
        {
            name: 'Retailmedium Indiranagar Flagship',
            address: '42 MG Road, Indiranagar, Bengaluru 560038',
            hours: '7:00 AM – 10:30 PM'
        },
        {
            name: 'Retailmedium Koramangala Fresh Mart',
            address: '80 Feet Road, 4th Block Koramangala, Bengaluru 560034',
            hours: '7:30 AM – 10:00 PM'
        },
        {
            name: 'Retailmedium Jayanagar Express',
            address: '11th Main Road, 3rd Block Jayanagar, Bengaluru 560011',
            hours: '6:30 AM – 11:00 PM'
        }
    ],
    socialLinks: {
        instagram: 'https://instagram.com/retailmedium.in',
        facebook: 'https://facebook.com/retailmediumsupermarket',
        whatsapp: '+91 98450 12345'
    }
};

export const SEED_NOTIFICATIONS = [
    {
        id: 'notif-welcome-1',
        title: 'Weekend Savings: Aashirvaad Atta & India Gate Basmati Offer!',
        message: 'Save on daily staples today! Aashirvaad Atta (5 kg) at ₹269 and India Gate Basmati Rice at ₹549 while stocks last.',
        type: 'special_offer',
        targetAudience: 'all_customers',
        priority: 'important',
        imageUrl: '/uploads/products/aashirvaad-atta.jpg',
        createdAt: minsAgo(25),
        createdBy: 'admin-1',
        isRead: false,
        readAt: null,
        channels: { inApp: true, email: false, push: true },
        deliveryStatus: {
            inApp: { status: 'delivered', deliveredCount: 1, reason: 'Broadcast to all connected customers' },
            email: { status: 'skipped', sentCount: 0, failedCount: 0, reason: 'Email channel disabled for this broadcast' },
            push: { status: 'skipped', sentCount: 0, failedCount: 0, reason: 'No subscribed push devices at seed time' }
        }
    },
    {
        id: 'notif-dairy-2',
        title: 'All 18 Fresh Departments Now Live: Dairy, Sweet Tooth, Baby Care & More!',
        message: 'Browse newly expanded aisles including Breakfast & Instant Food, Sauces & Spreads, Organic Living, Pharma & Pet Care.',
        type: 'new_product',
        targetAudience: 'all_customers',
        priority: 'normal',
        createdAt: daysAgo(1),
        createdBy: 'admin-1',
        isRead: false,
        readAt: null,
        channels: { inApp: true, email: false, push: false },
        deliveryStatus: {
            inApp: { status: 'delivered', deliveredCount: 1, reason: 'Stored in customer notifications feed' },
            email: { status: 'skipped', sentCount: 0, failedCount: 0, reason: 'Not selected' },
            push: { status: 'skipped', sentCount: 0, failedCount: 0, reason: 'Not selected' }
        }
    },
    {
        id: 'notif-festival-3',
        title: 'Cleaning Essentials & Snacks Mega Deal in Store',
        message: 'Grab Surf Excel Detergent at ₹129, Vim Dishwash at ₹99, and Haldiram Bhujia at ₹95 across Retailmedium.',
        type: 'festival_offer',
        targetAudience: 'all_customers',
        priority: 'normal',
        createdAt: daysAgo(3),
        createdBy: 'admin-1',
        isRead: false,
        readAt: null,
        channels: { inApp: true, email: false, push: false },
        deliveryStatus: {
            inApp: { status: 'delivered', deliveredCount: 1, reason: 'Stored in customer notifications feed' },
            email: { status: 'skipped', sentCount: 0, failedCount: 0, reason: 'Not selected' },
            push: { status: 'skipped', sentCount: 0, failedCount: 0, reason: 'Not selected' }
        }
    }
];

export const SEED_ACTIVITIES = [
    {
        id: 'act-1',
        action: 'CATEGORY_MIGRATION',
        entityType: 'category',
        summary: `Migrated store catalog to ${SEED_CATEGORIES.length} Blinkit-style departments and ${SEED_PRODUCTS.length} products in INR (₹)`,
        timestamp: hoursAgo(2)
    },
    {
        id: 'act-2',
        action: 'OFFER_ACTIVE',
        entityType: 'offer',
        summary: 'Activated 3 promotional store offers across Staples, Dairy & Chai-Time bundles',
        timestamp: hoursAgo(1)
    },
    {
        id: 'act-3',
        action: 'NOTIFICATION_SENT',
        entityType: 'notification',
        summary: 'Broadcasted "Weekend Savings: Aashirvaad Atta & India Gate Basmati Offer!" to all customers',
        timestamp: minsAgo(25)
    }
];
