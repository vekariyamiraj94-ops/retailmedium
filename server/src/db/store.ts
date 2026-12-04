import { v4 as uuidv4 } from 'uuid';
import bcrypt from 'bcryptjs';
import {
  Category,
  CategoryInput,
  Product,
  ProductInput,
  ProductFilterQuery,
  StockUpdateInput,
  Offer,
  OfferInput,
  HomepageSettings,
  CompanyInfoSettings,
  AdminProfileUpdateInput,
  NotificationItem,
  UpdateNotificationInput,
  NotificationFilterQuery,
  CustomerPreferences,
  PushSubscriptionInput,
  ActivityLog,
  AdminOverviewStats,
  Order,
  OrderItem,
  OrderCartItemInput,
  PlaceOrderInput,
  OrderStatus,
  calculateDeliveryCharge,
  formatINR
} from '@supermarket/shared';
import {
  AdminModel,
  CategoryModel,
  ProductModel,
  OfferModel,
  SiteSettingsModel,
  NotificationModel,
  CustomerPreferenceModel,
  CustomerReadModel,
  PushSubModel,
  ActivityLogModel,
  OrderModel
} from './models';
import {
  SEED_ADMINS,
  SEED_CATEGORIES,
  SEED_PRODUCTS,
  SEED_OFFERS,
  SEED_HOMEPAGE_SETTINGS,
  SEED_COMPANY_INFO,
  SEED_NOTIFICATIONS,
  SEED_ACTIVITIES,
  OLD_TO_NEW_CATEGORY_MAP,
  SeedAdmin,
  generateAllSeedImages
} from './seed';

class RetailmediumDatabaseService {
  private memAdmins = new Map<string, SeedAdmin>();
  private memCategories = new Map<string, Category>();
  private memProducts = new Map<string, Product>();
  private memOffers = new Map<string, Offer>();
  private memHomepageSettings: HomepageSettings = JSON.parse(JSON.stringify(SEED_HOMEPAGE_SETTINGS));
  private memCompanyInfo: CompanyInfoSettings = JSON.parse(JSON.stringify(SEED_COMPANY_INFO));
  private memNotifications = new Map<string, NotificationItem>();
  private memPreferences = new Map<string, CustomerPreferences>();
  private memCustomerReads = new Map<string, Map<string, string>>();
  private memPushSubs = new Map<string, PushSubscriptionInput>();
  private memIdempotencyKeys = new Map<string, { markedIds: string[]; unreadCount: number }>();
  private memActivities: ActivityLog[] = [];
  private memOrders = new Map<string, Order>();
  private stockLock: Promise<void> = Promise.resolve();
  private isMongoReady = false;

  constructor() {
    this.resetMemory();
  }

  private async withStockLock<T>(fn: () => Promise<T>): Promise<T> {
    let release!: () => void;
    const next = new Promise<void>((resolve) => {
      release = resolve;
    });
    const prev = this.stockLock;
    this.stockLock = prev.then(() => next, () => next);
    await prev;
    try {
      return await fn();
    } finally {
      release();
    }
  }

  public resetMemory() {
    generateAllSeedImages();
    this.memAdmins.clear();
    this.memCategories.clear();
    this.memProducts.clear();
    this.memOffers.clear();
    this.memNotifications.clear();
    this.memPreferences.clear();
    this.memCustomerReads.clear();
    this.memPushSubs.clear();
    this.memIdempotencyKeys.clear();
    this.memActivities = [];
    this.memOrders.clear();

    SEED_ADMINS.forEach((a) => this.memAdmins.set(a.id, { ...a }));
    SEED_CATEGORIES.forEach((c) => this.memCategories.set(c.id, { ...c }));
    SEED_PRODUCTS.forEach((p) =>
      this.memProducts.set(p.id, { ...p, variants: p.variants ? [...p.variants] : [] })
    );
    SEED_OFFERS.forEach((o) =>
      this.memOffers.set(o.id, { ...o, productIds: [...o.productIds] })
    );
    this.memHomepageSettings = JSON.parse(JSON.stringify(SEED_HOMEPAGE_SETTINGS));
    this.memCompanyInfo = JSON.parse(JSON.stringify(SEED_COMPANY_INFO));
    SEED_NOTIFICATIONS.forEach((n) => this.memNotifications.set(n.id, JSON.parse(JSON.stringify(n))));
    this.memActivities = [...SEED_ACTIVITIES];
  }

  public setMongoReady(ready: boolean) {
    this.isMongoReady = ready;
    if (ready) {
      this.seedMongoIfEmpty();
    }
  }

  private async seedMongoIfEmpty() {
    try {
      generateAllSeedImages();

      const adminCount = await AdminModel.countDocuments();
      if (adminCount === 0) {
        for (const a of SEED_ADMINS) {
          await AdminModel.create({
            id: a.id,
            username: a.username,
            name: a.name,
            email: a.email,
            avatarUrl: a.avatarUrl || '',
            password: a.passwordHash,
            role: 'admin'
          });
        }
      }

      // 1. Seed all 18 new categories idempotently FIRST so foreign category references always exist
      const newCategoryIdSet = new Set(SEED_CATEGORIES.map((c) => c.id));
      for (const c of SEED_CATEGORIES) {
        const existing = (await CategoryModel.findOne({ id: c.id }).lean()) as any;
        if (!existing) {
          await CategoryModel.create(c);
        } else {
          await CategoryModel.updateOne(
            { id: c.id },
            {
              $set: {
                imageUrl: c.imageUrl,
                displayOrder: c.displayOrder,
                isEnabled: existing.isEnabled ?? true
              }
            }
          );
        }
      }

      // 2. Safely reassign any existing/custom products on legacy categories BEFORE deleting old categories
      for (const [oldCatId, newCatId] of Object.entries(OLD_TO_NEW_CATEGORY_MAP)) {
        if (oldCatId !== newCatId) {
          await ProductModel.updateMany(
            { categoryId: oldCatId },
            { $set: { categoryId: newCatId } }
          );
        }
      }

      // 3. Reclassify migrated seed products cleanly & idempotently insert all 90 initial products
      for (const p of SEED_PRODUCTS) {
        const existing = (await ProductModel.findOne({ id: p.id }).lean()) as any;
        if (!existing) {
          await ProductModel.create(p);
        } else {
          // Ensure previously seeded product matches the new 18-category ID without dropping admin edits
          const validCat = newCategoryIdSet.has(existing.categoryId) ? p.categoryId : p.categoryId;
          await ProductModel.updateOne(
            { id: p.id },
            {
              $set: {
                imageUrl: p.imageUrl,
                categoryId: validCat,
                brand: existing.brand || p.brand,
                packSize: existing.packSize || p.packSize || '',
                isNewArrival: existing.isNewArrival ?? p.isNewArrival,
                variants: existing.variants?.length ? existing.variants : p.variants
              }
            }
          );
        }
      }

      // 4. Delete obsolete/old categories (and disallow Paan Corner / Chicken, Meat & Fish)
      const oldCategoryIds = Array.from(
        new Set(Object.keys(OLD_TO_NEW_CATEGORY_MAP).filter((id) => !newCategoryIdSet.has(id)))
      );
      if (oldCategoryIds.length > 0) {
        await CategoryModel.deleteMany({ id: { $in: oldCategoryIds } });
      }
      await CategoryModel.deleteMany({
        name: { $in: [/paan corner/i, /chicken, meat & fish/i, /dairy & bakery/i] }
      });

      // Seed Offers if empty
      const offerCount = await OfferModel.countDocuments();
      if (offerCount === 0) {
        for (const o of SEED_OFFERS) {
          await OfferModel.create(o);
        }
      }

      // Seed Homepage & Company CMS if empty (or refresh stale category IDs from old schema)
      const hpDoc = (await SiteSettingsModel.findOne({ key: 'homepage' }).lean()) as any;
      if (!hpDoc) {
        await SiteSettingsModel.create({
          key: 'homepage',
          value: SEED_HOMEPAGE_SETTINGS,
          updatedAt: new Date().toISOString()
        });
      } else {
        const curCats: string[] = hpDoc.value?.popularCategoryIds || [];
        const hasObsoleteCat = curCats.some((id: string) => !newCategoryIdSet.has(id));
        if (hasObsoleteCat) {
          await SiteSettingsModel.updateOne(
            { key: 'homepage' },
            {
              $set: {
                'value.popularCategoryIds': SEED_HOMEPAGE_SETTINGS.popularCategoryIds,
                'value.featuredProductIds': SEED_HOMEPAGE_SETTINGS.featuredProductIds
              }
            }
          );
        }
      }

      const compDoc = await SiteSettingsModel.findOne({ key: 'company' }).lean();
      if (!compDoc) {
        await SiteSettingsModel.create({
          key: 'company',
          value: SEED_COMPANY_INFO,
          updatedAt: new Date().toISOString()
        });
      }

      // Seed notifications only if empty
      const notifCount = await NotificationModel.countDocuments();
      if (notifCount === 0) {
        for (const n of SEED_NOTIFICATIONS) {
          const { isRead, readAt, ...doc } = n;
          await NotificationModel.create(doc);
        }
      }

      const actCount = await ActivityLogModel.countDocuments();
      if (actCount === 0) {
        for (const act of SEED_ACTIVITIES) {
          await ActivityLogModel.create(act);
        }
      }

      console.log(`🍃 [MongoDB] Verified / idempotently seeded Retailmedium collections (${SEED_CATEGORIES.length} categories, ${SEED_PRODUCTS.length} products).`);
    } catch (err) {
      console.warn('MongoDB seed warning:', err);
    }
  }

  // ==========================================
  // ADMIN AUTHENTICATION & PROFILE
  // ==========================================
  public async getAdminByIdentifier(identifier: string): Promise<SeedAdmin | undefined> {
    const clean = identifier.trim().toLowerCase();
    if (this.isMongoReady) {
      try {
        const doc = await AdminModel.findOne({
          $or: [{ email: clean }, { username: clean }]
        }).lean();
        if (doc) {
          const d = doc as any;
          return {
            id: d.id,
            username: d.username,
            name: d.name,
            email: d.email,
            avatarUrl: d.avatarUrl || '',
            role: 'admin',
            passwordHash: d.password
          };
        }
      } catch (err) {
        console.warn('Mongo admin read error:', err);
      }
    }

    for (const a of this.memAdmins.values()) {
      if (a.email.toLowerCase() === clean || a.username.toLowerCase() === clean) {
        return a;
      }
    }
    return undefined;
  }

  public async getAdminById(id: string): Promise<Omit<SeedAdmin, 'passwordHash'> | undefined> {
    if (this.isMongoReady) {
      try {
        const doc = await AdminModel.findOne({ id }).lean();
        if (doc) {
          const d = doc as any;
          return {
            id: d.id,
            username: d.username,
            name: d.name,
            email: d.email,
            avatarUrl: d.avatarUrl || '',
            role: 'admin'
          };
        }
      } catch (err) {
        console.warn('Mongo admin read error:', err);
      }
    }

    const mem = this.memAdmins.get(id);
    if (!mem) return undefined;
    const { passwordHash, ...rest } = mem;
    return rest;
  }

  public async updateAdminProfile(
    adminId: string,
    input: AdminProfileUpdateInput
  ): Promise<{ admin?: Omit<SeedAdmin, 'passwordHash'>; error?: string }> {
    let existing = this.memAdmins.get(adminId);
    if (this.isMongoReady) {
      try {
        const doc = (await AdminModel.findOne({ id: adminId }).lean()) as any;
        if (doc) {
          existing = {
            id: doc.id,
            username: doc.username,
            name: doc.name,
            email: doc.email,
            avatarUrl: doc.avatarUrl || '',
            role: 'admin',
            passwordHash: doc.password
          };
        }
      } catch (err) {
        console.warn('Mongo admin profile read warning:', err);
      }
    }
    if (!existing) return { error: 'Admin account not found' };

    let nextPasswordHash = existing.passwordHash;
    if (input.newPassword && input.newPassword.trim() !== '') {
      const validCurrent = await bcrypt.compare(input.currentPassword || '', existing.passwordHash);
      if (!validCurrent) {
        return { error: 'Current password is incorrect' };
      }
      nextPasswordHash = await bcrypt.hash(input.newPassword, 10);
    }

    const updated: SeedAdmin = {
      ...existing,
      name: input.name,
      username: input.username.toLowerCase(),
      email: input.email.toLowerCase(),
      avatarUrl: input.avatarUrl !== undefined ? input.avatarUrl : existing.avatarUrl || '',
      passwordHash: nextPasswordHash
    };

    this.memAdmins.set(adminId, updated);
    if (this.isMongoReady) {
      await AdminModel.findOneAndUpdate(
        { id: adminId },
        {
          $set: {
            name: updated.name,
            username: updated.username,
            email: updated.email,
            avatarUrl: updated.avatarUrl || '',
            password: updated.passwordHash
          }
        }
      );
    }

    await this.logActivity('ADMIN_PROFILE_UPDATED', 'auth', `Updated admin profile for "${updated.username}"`);
    const { passwordHash, ...safe } = updated;
    return { admin: safe };
  }

  // ==========================================
  // ACTIVITY LOGS
  // ==========================================
  public async logActivity(action: string, entityType: ActivityLog['entityType'], summary: string) {
    const entry: ActivityLog = {
      id: `act-${uuidv4().slice(0, 8)}`,
      action,
      entityType,
      summary,
      timestamp: new Date().toISOString()
    };
    this.memActivities.unshift(entry);
    if (this.memActivities.length > 50) {
      this.memActivities.pop();
    }

    if (this.isMongoReady) {
      try {
        await ActivityLogModel.create(entry);
      } catch (err) {
        console.warn('Mongo activity log warning:', err);
      }
    }
  }

  // ==========================================
  // CATEGORIES CRUD
  // ==========================================
  private slugify(text: string): string {
    return text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  public async getCategories(options: { includeDisabled?: boolean } = {}): Promise<Category[]> {
    let categories: Category[] = [];
    let products: Product[] = [];

    if (this.isMongoReady) {
      try {
        const [catDocs, prodDocs] = await Promise.all([
          CategoryModel.find().lean(),
          ProductModel.find({}, { categoryId: 1 }).lean()
        ]);
        categories = (catDocs as any[]).map((c) => ({
          id: c.id,
          name: c.name,
          slug: c.slug,
          description: c.description || '',
          icon: c.icon || '🛒',
          imageUrl: c.imageUrl,
          isEnabled: c.isEnabled !== false,
          displayOrder: typeof c.displayOrder === 'number' ? c.displayOrder : 99,
          createdAt: c.createdAt,
          updatedAt: c.updatedAt
        }));
        products = prodDocs as any[];
      } catch (err) {
        console.warn('Mongo categories read warning:', err);
        categories = Array.from(this.memCategories.values());
        products = Array.from(this.memProducts.values());
      }
    } else {
      categories = Array.from(this.memCategories.values());
      products = Array.from(this.memProducts.values());
    }

    const counts = new Map<string, number>();
    for (const p of products) {
      counts.set(p.categoryId, (counts.get(p.categoryId) || 0) + 1);
    }

    let result = categories.map((c) => ({
      ...c,
      productCount: counts.get(c.id) || 0
    }));

    if (!options.includeDisabled) {
      result = result.filter((c) => c.isEnabled !== false);
    }

    return result.sort(
      (a, b) => (a.displayOrder ?? 99) - (b.displayOrder ?? 99) || a.name.localeCompare(b.name)
    );
  }

  public async getCategoryById(id: string): Promise<Category | undefined> {
    const all = await this.getCategories({ includeDisabled: true });
    return all.find((c) => c.id === id);
  }

  public async createCategory(input: CategoryInput): Promise<Category> {
    const nowIso = new Date().toISOString();
    const existingCount = (await this.getCategories({ includeDisabled: true })).length;
    const category: Category = {
      id: `cat-${uuidv4().slice(0, 8)}`,
      name: input.name,
      slug: `${this.slugify(input.name)}-${uuidv4().slice(0, 4)}`,
      description: input.description || '',
      icon: input.icon || '🛒',
      imageUrl: input.imageUrl,
      isEnabled: input.isEnabled ?? true,
      displayOrder: input.displayOrder ?? existingCount + 1,
      productCount: 0,
      createdAt: nowIso,
      updatedAt: nowIso
    };

    this.memCategories.set(category.id, category);
    if (this.isMongoReady) {
      await CategoryModel.create(category);
    }
    await this.logActivity('CATEGORY_CREATED', 'category', `Created category "${category.name}"`);
    return category;
  }

  public async updateCategory(id: string, input: CategoryInput): Promise<Category | null> {
    const existing = await this.getCategoryById(id);
    if (!existing) return null;

    const updated: Category = {
      ...existing,
      name: input.name,
      description: input.description || '',
      icon: input.icon || existing.icon,
      imageUrl: input.imageUrl,
      isEnabled: input.isEnabled ?? existing.isEnabled,
      displayOrder: input.displayOrder ?? existing.displayOrder ?? 99,
      updatedAt: new Date().toISOString()
    };

    this.memCategories.set(id, updated);
    if (this.isMongoReady) {
      await CategoryModel.findOneAndUpdate({ id }, { $set: updated });
    }
    await this.logActivity('CATEGORY_UPDATED', 'category', `Updated category "${updated.name}"`);
    return updated;
  }

  public async toggleCategoryStatus(id: string): Promise<Category | null> {
    const existing = await this.getCategoryById(id);
    if (!existing) return null;

    const updated: Category = {
      ...existing,
      isEnabled: !existing.isEnabled,
      updatedAt: new Date().toISOString()
    };

    this.memCategories.set(id, updated);
    if (this.isMongoReady) {
      await CategoryModel.findOneAndUpdate(
        { id },
        { $set: { isEnabled: updated.isEnabled, updatedAt: updated.updatedAt } }
      );
    }
    await this.logActivity(
      'CATEGORY_STATUS',
      'category',
      `${updated.isEnabled ? 'Enabled' : 'Disabled'} category "${updated.name}"`
    );
    return updated;
  }

  public async deleteCategory(id: string): Promise<{ deleted: boolean; error?: string }> {
    const existing = await this.getCategoryById(id);
    if (!existing) return { deleted: false, error: 'Category not found' };

    if ((existing.productCount || 0) > 0) {
      return {
        deleted: false,
        error: `Cannot delete "${existing.name}" because it contains ${existing.productCount} product(s). Reassign or delete those products first.`
      };
    }

    this.memCategories.delete(id);
    if (this.isMongoReady) {
      await CategoryModel.deleteOne({ id });
    }
    await this.logActivity('CATEGORY_DELETED', 'category', `Deleted category "${existing.name}"`);
    return { deleted: true };
  }

  // ==========================================
  // PRODUCTS CRUD & INVENTORY
  // ==========================================
  public async getProducts(filters: Partial<ProductFilterQuery> = {}): Promise<Product[]> {
    const categories = await this.getCategories({ includeDisabled: true });
    const catNameMap = new Map(categories.map((c) => [c.id, c.name]));
    const enabledCatSet = new Set(categories.filter((c) => c.isEnabled !== false).map((c) => c.id));

    let products: Product[] = [];
    if (this.isMongoReady) {
      try {
        const docs = await ProductModel.find().lean();
        products = (docs as any[]).map((p) => ({
          id: p.id,
          name: p.name,
          brand: p.brand || 'Retailmedium Fresh',
          categoryId: p.categoryId,
          description: p.description,
          price: p.price,
          discountedPrice: p.discountedPrice ?? null,
          unit: p.unit,
          packSize: p.packSize || p.variants?.[0]?.size || `1 ${p.unit}`,
          stockQuantity: p.stockQuantity,
          soldQuantity: typeof p.soldQuantity === 'number' ? p.soldQuantity : 0,
          isAvailable: p.isAvailable,
          isFeatured: p.isFeatured,
          isNewArrival: !!p.isNewArrival,
          variants: Array.isArray(p.variants) ? p.variants : [],
          imageUrl: p.imageUrl,
          createdAt: p.createdAt,
          updatedAt: p.updatedAt
        }));
      } catch (err) {
        console.warn('Mongo products read warning:', err);
        products = Array.from(this.memProducts.values());
      }
    } else {
      products = Array.from(this.memProducts.values());
    }

    products = products.map((p) => ({
      ...p,
      categoryName: catNameMap.get(p.categoryId) || 'Uncategorized'
    }));

    if (filters.includeUnavailable !== 'true') {
      products = products.filter((p) => p.isAvailable && enabledCatSet.has(p.categoryId));
    }

    if (filters.categoryId && filters.categoryId !== 'all') {
      products = products.filter((p) => p.categoryId === filters.categoryId);
    }

    if (filters.featured === 'true') {
      products = products.filter((p) => p.isFeatured);
    }

    if (filters.newArrivals === 'true') {
      products = products.filter((p) => p.isNewArrival);
    }

    if (filters.offersOnly === 'true') {
      products = products.filter((p) => p.discountedPrice !== null && p.discountedPrice < p.price);
    }

    if (filters.search && filters.search.trim()) {
      const q = filters.search.trim().toLowerCase();
      products = products.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          (p.brand && p.brand.toLowerCase().includes(q)) ||
          p.description.toLowerCase().includes(q) ||
          (p.categoryName && p.categoryName.toLowerCase().includes(q))
      );
    }

    if (filters.minPrice !== undefined && !Number.isNaN(filters.minPrice)) {
      products = products.filter((p) => (p.discountedPrice ?? p.price) >= filters.minPrice!);
    }

    if (filters.maxPrice !== undefined && !Number.isNaN(filters.maxPrice)) {
      products = products.filter((p) => (p.discountedPrice ?? p.price) <= filters.maxPrice!);
    }

    const sort = filters.sort || 'newest';
    if (sort === 'price_asc') {
      products.sort((a, b) => (a.discountedPrice ?? a.price) - (b.discountedPrice ?? b.price));
    } else if (sort === 'price_desc') {
      products.sort((a, b) => (b.discountedPrice ?? b.price) - (a.discountedPrice ?? a.price));
    } else {
      products.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }

    return products;
  }

  public async getProductById(id: string): Promise<Product | undefined> {
    const all = await this.getProducts({ includeUnavailable: 'true' });
    return all.find((p) => p.id === id);
  }

  public async createProduct(input: ProductInput): Promise<Product> {
    const nowIso = new Date().toISOString();
    const category = await this.getCategoryById(input.categoryId);

    const product: Product = {
      id: `prod-${uuidv4().slice(0, 8)}`,
      name: input.name,
      brand: input.brand || 'Retailmedium Fresh',
      categoryId: input.categoryId,
      categoryName: category?.name || 'Uncategorized',
      description: input.description,
      price: input.price,
      discountedPrice: input.discountedPrice ?? null,
      unit: input.unit,
      packSize: input.packSize || input.variants?.[0]?.size || `1 ${input.unit}`,
      stockQuantity: input.stockQuantity,
      soldQuantity: input.soldQuantity ?? 0,
      isAvailable: input.isAvailable,
      isFeatured: input.isFeatured,
      isNewArrival: input.isNewArrival ?? true,
      variants: input.variants || [],
      imageUrl: input.imageUrl,
      createdAt: nowIso,
      updatedAt: nowIso
    };

    this.memProducts.set(product.id, product);
    if (this.isMongoReady) {
      await ProductModel.create(product);
    }
    await this.logActivity(
      'PRODUCT_CREATED',
      'product',
      `Added product "${product.name}" (${formatINR(product.price)})`
    );
    return product;
  }

  public async updateProduct(id: string, input: ProductInput): Promise<Product | null> {
    const existing = await this.getProductById(id);
    if (!existing) return null;

    const category = await this.getCategoryById(input.categoryId);
    const updated: Product = {
      ...existing,
      name: input.name,
      brand: input.brand || existing.brand || 'Retailmedium Fresh',
      categoryId: input.categoryId,
      categoryName: category?.name || existing.categoryName,
      description: input.description,
      price: input.price,
      discountedPrice: input.discountedPrice ?? null,
      unit: input.unit,
      packSize: input.packSize || input.variants?.[0]?.size || `1 ${input.unit}`,
      stockQuantity: input.stockQuantity,
      soldQuantity: existing.soldQuantity ?? 0,
      isAvailable: input.isAvailable,
      isFeatured: input.isFeatured,
      isNewArrival: input.isNewArrival ?? existing.isNewArrival ?? false,
      variants: input.variants ?? existing.variants ?? [],
      imageUrl: input.imageUrl,
      updatedAt: new Date().toISOString()
    };

    this.memProducts.set(id, updated);
    if (this.isMongoReady) {
      await ProductModel.findOneAndUpdate({ id }, { $set: updated });
    }
    await this.logActivity('PRODUCT_UPDATED', 'product', `Updated product "${updated.name}"`);
    return updated;
  }

  public async updateProductStock(id: string, input: StockUpdateInput): Promise<Product | null> {
    const existing = await this.getProductById(id);
    if (!existing) return null;

    const nextVariants = existing.variants ? [...existing.variants] : [];
    let nextStock = input.stockQuantity;

    if (typeof input.variantIndex === 'number' && nextVariants[input.variantIndex]) {
      nextVariants[input.variantIndex] = {
        ...nextVariants[input.variantIndex],
        stockQuantity: input.stockQuantity
      };
      nextStock = nextVariants.reduce((sum, v) => sum + v.stockQuantity, 0);
    }

    const nextAvailable =
      input.isAvailable !== undefined
        ? input.isAvailable
        : nextStock > 0
          ? true
          : existing.isAvailable;

    const updated: Product = {
      ...existing,
      stockQuantity: nextStock,
      variants: nextVariants,
      isAvailable: nextAvailable,
      updatedAt: new Date().toISOString()
    };

    this.memProducts.set(id, updated);
    if (this.isMongoReady) {
      await ProductModel.findOneAndUpdate(
        { id },
        {
          $set: {
            stockQuantity: updated.stockQuantity,
            variants: updated.variants,
            isAvailable: updated.isAvailable,
            updatedAt: updated.updatedAt
          }
        }
      );
    }
    await this.logActivity(
      'INVENTORY_UPDATED',
      'product',
      `Updated stock for "${updated.name}" to ${updated.stockQuantity} unit(s)`
    );
    return updated;
  }

  public async toggleProductAvailability(id: string): Promise<Product | null> {
    const existing = await this.getProductById(id);
    if (!existing) return null;

    const updated: Product = {
      ...existing,
      isAvailable: !existing.isAvailable,
      updatedAt: new Date().toISOString()
    };

    this.memProducts.set(id, updated);
    if (this.isMongoReady) {
      await ProductModel.findOneAndUpdate(
        { id },
        { $set: { isAvailable: updated.isAvailable, updatedAt: updated.updatedAt } }
      );
    }
    await this.logActivity(
      'PRODUCT_AVAILABILITY',
      'product',
      `${updated.isAvailable ? 'Enabled' : 'Disabled'} product "${updated.name}"`
    );
    return updated;
  }

  public async deleteProduct(id: string): Promise<boolean> {
    const existing = await this.getProductById(id);
    if (!existing) return false;

    this.memProducts.delete(id);
    if (this.isMongoReady) {
      await ProductModel.deleteOne({ id });
    }
    await this.logActivity('PRODUCT_DELETED', 'product', `Deleted product "${existing.name}"`);
    return true;
  }

  // ==========================================
  // OFFERS & DISCOUNTS CMS
  // ==========================================
  public async getOffers(options: { includeDisabled?: boolean } = {}): Promise<Offer[]> {
    let list: Offer[] = [];
    if (this.isMongoReady) {
      try {
        const docs = await OfferModel.find().lean();
        list = (docs as any[]).map((o) => ({
          id: o.id,
          title: o.title,
          description: o.description,
          discountPercentage: o.discountPercentage,
          startDate: o.startDate,
          expiryDate: o.expiryDate,
          productIds: o.productIds || [],
          isEnabled: o.isEnabled !== false,
          createdAt: o.createdAt,
          updatedAt: o.updatedAt
        }));
      } catch (err) {
        console.warn('Mongo offers read warning:', err);
        list = Array.from(this.memOffers.values());
      }
    } else {
      list = Array.from(this.memOffers.values());
    }

    if (!options.includeDisabled) {
      list = list.filter((o) => o.isEnabled);
    }

    return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  public async createOffer(input: OfferInput): Promise<Offer> {
    const nowIso = new Date().toISOString();
    const offer: Offer = {
      id: `offer-${uuidv4().slice(0, 8)}`,
      title: input.title,
      description: input.description,
      discountPercentage: input.discountPercentage,
      startDate: input.startDate,
      expiryDate: input.expiryDate,
      productIds: input.productIds,
      isEnabled: input.isEnabled ?? true,
      createdAt: nowIso,
      updatedAt: nowIso
    };
    this.memOffers.set(offer.id, offer);
    if (this.isMongoReady) {
      await OfferModel.create(offer);
    }
    await this.logActivity('OFFER_CREATED', 'offer', `Created offer "${offer.title}" (${offer.discountPercentage}% OFF)`);
    return offer;
  }

  public async updateOffer(id: string, input: OfferInput): Promise<Offer | null> {
    const list = await this.getOffers({ includeDisabled: true });
    const existing = list.find((o) => o.id === id);
    if (!existing) return null;

    const updated: Offer = {
      ...existing,
      title: input.title,
      description: input.description,
      discountPercentage: input.discountPercentage,
      startDate: input.startDate,
      expiryDate: input.expiryDate,
      productIds: input.productIds,
      isEnabled: input.isEnabled ?? existing.isEnabled,
      updatedAt: new Date().toISOString()
    };
    this.memOffers.set(id, updated);
    if (this.isMongoReady) {
      await OfferModel.findOneAndUpdate({ id }, { $set: updated });
    }
    await this.logActivity('OFFER_UPDATED', 'offer', `Updated offer "${updated.title}"`);
    return updated;
  }

  public async toggleOfferStatus(id: string): Promise<Offer | null> {
    const list = await this.getOffers({ includeDisabled: true });
    const existing = list.find((o) => o.id === id);
    if (!existing) return null;

    const updated: Offer = {
      ...existing,
      isEnabled: !existing.isEnabled,
      updatedAt: new Date().toISOString()
    };
    this.memOffers.set(id, updated);
    if (this.isMongoReady) {
      await OfferModel.findOneAndUpdate(
        { id },
        { $set: { isEnabled: updated.isEnabled, updatedAt: updated.updatedAt } }
      );
    }
    await this.logActivity(
      'OFFER_STATUS',
      'offer',
      `${updated.isEnabled ? 'Enabled' : 'Disabled'} offer "${updated.title}"`
    );
    return updated;
  }

  public async deleteOffer(id: string): Promise<boolean> {
    const list = await this.getOffers({ includeDisabled: true });
    const existing = list.find((o) => o.id === id);
    if (!existing) return false;

    this.memOffers.delete(id);
    if (this.isMongoReady) {
      await OfferModel.deleteOne({ id });
    }
    await this.logActivity('OFFER_DELETED', 'offer', `Deleted offer "${existing.title}"`);
    return true;
  }

  // ==========================================
  // SITE SETTINGS (HOMEPAGE, ABOUT, CONTACT CMS)
  // ==========================================
  public async getHomepageSettings(): Promise<HomepageSettings> {
    if (this.isMongoReady) {
      try {
        const doc = (await SiteSettingsModel.findOne({ key: 'homepage' }).lean()) as any;
        if (doc?.value) return doc.value as HomepageSettings;
      } catch (err) {
        console.warn('Mongo homepage settings read warning:', err);
      }
    }
    return this.memHomepageSettings;
  }

  public async updateHomepageSettings(settings: HomepageSettings): Promise<HomepageSettings> {
    this.memHomepageSettings = settings;
    if (this.isMongoReady) {
      await SiteSettingsModel.findOneAndUpdate(
        { key: 'homepage' },
        { $set: { value: settings, updatedAt: new Date().toISOString() } },
        { upsert: true }
      );
    }
    await this.logActivity('HOMEPAGE_UPDATED', 'settings', 'Updated homepage hero, banners & curated shelves');
    return settings;
  }

  public async getCompanyInfo(): Promise<CompanyInfoSettings> {
    if (this.isMongoReady) {
      try {
        const doc = (await SiteSettingsModel.findOne({ key: 'company' }).lean()) as any;
        if (doc?.value) return doc.value as CompanyInfoSettings;
      } catch (err) {
        console.warn('Mongo company info read warning:', err);
      }
    }
    return this.memCompanyInfo;
  }

  public async updateCompanyInfo(info: CompanyInfoSettings): Promise<CompanyInfoSettings> {
    this.memCompanyInfo = info;
    if (this.isMongoReady) {
      await SiteSettingsModel.findOneAndUpdate(
        { key: 'company' },
        { $set: { value: info, updatedAt: new Date().toISOString() } },
        { upsert: true }
      );
    }
    await this.logActivity('COMPANY_INFO_UPDATED', 'settings', 'Updated About Us & Contact Information details');
    return info;
  }

  // ==========================================
  // NOTIFICATIONS & PER-CUSTOMER READ STATE
  // ==========================================
  private async getCustomerReadMap(customerId: string): Promise<Map<string, string>> {
    if (this.isMongoReady) {
      try {
        const docs = await CustomerReadModel.find({ customerId }).lean();
        const map = new Map<string, string>();
        for (const d of docs as any[]) {
          map.set(d.notificationId, d.readAt);
        }
        return map;
      } catch (err) {
        console.warn('Mongo read state fetch warning:', err);
      }
    }
    return this.memCustomerReads.get(customerId) || new Map<string, string>();
  }

  public async addNotification(notif: NotificationItem): Promise<NotificationItem> {
    this.memNotifications.set(notif.id, notif);
    if (this.isMongoReady) {
      try {
        const { isRead, readAt, ...doc } = notif;
        await NotificationModel.create(doc);
      } catch (err) {
        console.warn('Mongo notification save warning:', err);
      }
    }
    await this.logActivity('NOTIFICATION_SENT', 'notification', `Sent notification "${notif.title}"`);
    return notif;
  }

  public async updateNotification(
    id: string,
    input: UpdateNotificationInput
  ): Promise<NotificationItem | null> {
    let existing = this.memNotifications.get(id);
    if (!existing && this.isMongoReady) {
      const doc = await NotificationModel.findOne({ id }).lean();
      if (doc) existing = doc as any;
    }
    if (!existing) return null;

    const updated: NotificationItem = {
      ...existing,
      title: input.title,
      message: input.message,
      type: input.type,
      priority: input.priority,
      imageUrl: input.imageUrl || undefined,
      updatedAt: new Date().toISOString()
    };

    this.memNotifications.set(id, updated);
    if (this.isMongoReady) {
      try {
        await NotificationModel.findOneAndUpdate(
          { id },
          {
            $set: {
              title: updated.title,
              message: updated.message,
              type: updated.type,
              priority: updated.priority,
              imageUrl: updated.imageUrl || '',
              updatedAt: updated.updatedAt
            }
          }
        );
      } catch (err) {
        console.warn('Mongo notification update warning:', err);
      }
    }

    await this.logActivity('NOTIFICATION_UPDATED', 'notification', `Updated notification "${updated.title}"`);
    return updated;
  }

  public async deleteNotification(id: string): Promise<boolean> {
    const deletedIds = await this.bulkDeleteNotifications([id]);
    return deletedIds.length > 0;
  }

  public async bulkDeleteNotifications(ids: string[]): Promise<string[]> {
    const uniqueIds = Array.from(new Set(ids));
    const deletedIds: string[] = [];

    for (const id of uniqueIds) {
      if (this.memNotifications.has(id)) {
        this.memNotifications.delete(id);
        deletedIds.push(id);
      }
      for (const readMap of this.memCustomerReads.values()) {
        readMap.delete(id);
      }
    }

    if (this.isMongoReady) {
      try {
        const existingDocs = await NotificationModel.find({ id: { $in: uniqueIds } }, { id: 1 }).lean();
        for (const doc of existingDocs as any[]) {
          if (!deletedIds.includes(doc.id)) {
            deletedIds.push(doc.id);
          }
        }
        await Promise.all([
          NotificationModel.deleteMany({ id: { $in: uniqueIds } }),
          CustomerReadModel.deleteMany({ notificationId: { $in: uniqueIds } })
        ]);
      } catch (err) {
        console.warn('Mongo notification delete warning:', err);
      }
    }

    if (deletedIds.length > 0) {
      await this.logActivity(
        'NOTIFICATIONS_DELETED',
        'notification',
        `Deleted ${deletedIds.length} notification(s)`
      );
    }

    return deletedIds;
  }

  public async getNotifications(params: Partial<NotificationFilterQuery> = {}): Promise<{
    items: NotificationItem[];
    total: number;
    unreadCount: number;
  }> {
    const { customerId, status = 'all', type, since, limit = 100 } = params;

    let rawList: NotificationItem[] = [];
    if (this.isMongoReady) {
      try {
        const docs = await NotificationModel.find().lean();
        rawList = (docs as any[]).map((d) => ({
          id: d.id,
          title: d.title,
          message: d.message,
          type: d.type,
          targetAudience: d.targetAudience || 'all_customers',
          priority: d.priority,
          imageUrl: d.imageUrl || undefined,
          createdAt: d.createdAt,
          createdBy: d.createdBy,
          isRead: false,
          readAt: null,
          channels: d.channels,
          deliveryStatus: d.deliveryStatus
        }));
      } catch (err) {
        console.warn('Mongo notifications fetch warning:', err);
        rawList = Array.from(this.memNotifications.values());
      }
    } else {
      rawList = Array.from(this.memNotifications.values());
    }

    const readMap = customerId ? await this.getCustomerReadMap(customerId) : new Map<string, string>();

    let items = rawList.map((n) => {
      const readAt = readMap.get(n.id) || null;
      return {
        ...n,
        isRead: !!readAt,
        readAt
      };
    });

    const unreadCount = items.filter((i) => !i.isRead).length;

    if (status === 'unread') {
      items = items.filter((i) => !i.isRead);
    } else if (status === 'read') {
      items = items.filter((i) => i.isRead);
    }

    if (type && type !== 'all') {
      items = items.filter((i) => i.type === type);
    }

    if (since) {
      const sinceMs = new Date(since).getTime();
      items = items.filter((i) => new Date(i.createdAt).getTime() > sinceMs);
    }

    items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    return {
      items: items.slice(0, limit),
      total: items.length,
      unreadCount
    };
  }

  public async markNotificationsRead(
    customerId: string,
    options: {
      notificationIds?: string[];
      markAll?: boolean;
      readBeforeTimestamp: string;
      idempotencyKey?: string;
    }
  ): Promise<{ markedIds: string[]; unreadCount: number }> {
    const { notificationIds, markAll, readBeforeTimestamp, idempotencyKey } = options;

    if (idempotencyKey) {
      const cacheKey = `${customerId}:${idempotencyKey}`;
      const cached = this.memIdempotencyKeys.get(cacheKey);
      if (cached) {
        return cached;
      }
    }

    const boundaryMs = new Date(readBeforeTimestamp).getTime();
    const nowIso = new Date().toISOString();

    const { items } = await this.getNotifications({ customerId, status: 'all', limit: 200 });
    const markedIds: string[] = [];

    if (!this.memCustomerReads.has(customerId)) {
      this.memCustomerReads.set(customerId, new Map());
    }
    const customerMap = this.memCustomerReads.get(customerId)!;

    for (const notif of items) {
      if (notif.isRead) continue;

      const createdMs = new Date(notif.createdAt).getTime();
      if (createdMs > boundaryMs) continue;

      const matchesId = notificationIds && notificationIds.includes(notif.id);
      if (markAll || matchesId) {
        customerMap.set(notif.id, nowIso);
        markedIds.push(notif.id);
      }
    }

    if (this.isMongoReady && markedIds.length > 0) {
      try {
        const ops = markedIds.map((nid) => ({
          updateOne: {
            filter: { customerId, notificationId: nid },
            update: { $setOnInsert: { customerId, notificationId: nid, readAt: nowIso } },
            upsert: true
          }
        }));
        await CustomerReadModel.bulkWrite(ops);
      } catch (err) {
        console.warn('Mongo bulkWrite mark read warning:', err);
      }
    }

    const { unreadCount } = await this.getNotifications({ customerId, status: 'all', limit: 200 });
    const result = { markedIds, unreadCount };

    if (idempotencyKey) {
      this.memIdempotencyKeys.set(`${customerId}:${idempotencyKey}`, result);
    }

    return result;
  }

  // ==========================================
  // CUSTOMER PREFERENCES & PUSH SUBSCRIPTIONS
  // ==========================================
  public async getCustomerPreferences(customerId: string): Promise<CustomerPreferences> {
    if (this.isMongoReady) {
      try {
        const doc = await CustomerPreferenceModel.findOne({ customerId }).lean();
        if (doc) {
          const d = doc as any;
          return {
            customerId: d.customerId,
            inApp: d.inApp ?? true,
            email: d.email ?? false,
            emailAddress: d.emailAddress || '',
            push: d.push ?? false
          };
        }
      } catch (err) {
        console.warn('Mongo customer preference read warning:', err);
      }
    }

    const mem = this.memPreferences.get(customerId);
    if (mem) return mem;

    const defaults: CustomerPreferences = {
      customerId,
      inApp: true,
      email: false,
      emailAddress: '',
      push: false
    };
    this.memPreferences.set(customerId, defaults);
    return defaults;
  }

  public async saveCustomerPreferences(prefs: CustomerPreferences): Promise<CustomerPreferences> {
    this.memPreferences.set(prefs.customerId, prefs);

    if (this.isMongoReady) {
      try {
        await CustomerPreferenceModel.findOneAndUpdate(
          { customerId: prefs.customerId },
          {
            $set: {
              inApp: prefs.inApp,
              email: prefs.email,
              emailAddress: prefs.emailAddress || '',
              push: prefs.push,
              updatedAt: new Date()
            }
          },
          { upsert: true, new: true }
        );
      } catch (err) {
        console.warn('Mongo customer preference save warning:', err);
      }
    }
    return prefs;
  }

  public async getAllEmailSubscribers(): Promise<CustomerPreferences[]> {
    if (this.isMongoReady) {
      try {
        const docs = await CustomerPreferenceModel.find({
          email: true,
          emailAddress: { $nin: ['', null] }
        }).lean();
        return (docs as any[]).map((d) => ({
          customerId: d.customerId,
          inApp: d.inApp,
          email: d.email,
          emailAddress: d.emailAddress,
          push: d.push
        }));
      } catch (err) {
        console.warn('Mongo email subscribers read warning:', err);
      }
    }

    return Array.from(this.memPreferences.values()).filter(
      (p) => p.email && p.emailAddress && p.emailAddress.trim() !== ''
    );
  }

  public async savePushSub(sub: PushSubscriptionInput): Promise<void> {
    this.memPushSubs.set(sub.customerId, sub);
    if (this.isMongoReady) {
      try {
        await PushSubModel.findOneAndUpdate(
          { customerId: sub.customerId },
          {
            $set: {
              endpoint: sub.endpoint,
              keys: sub.keys,
              permission: sub.permission,
              updatedAt: new Date()
            }
          },
          { upsert: true }
        );
      } catch (err) {
        console.warn('Mongo push sub save warning:', err);
      }
    }
  }

  public async getPushSub(customerId: string): Promise<PushSubscriptionInput | undefined> {
    if (this.isMongoReady) {
      try {
        const doc = await PushSubModel.findOne({ customerId }).lean();
        if (doc) {
          const d = doc as any;
          return {
            customerId: d.customerId,
            endpoint: d.endpoint,
            keys: d.keys,
            permission: d.permission
          };
        }
      } catch (err) {
        console.warn('Mongo push sub read warning:', err);
      }
    }
    return this.memPushSubs.get(customerId);
  }

  public async getAllGrantedPushSubs(): Promise<PushSubscriptionInput[]> {
    if (this.isMongoReady) {
      try {
        const docs = await PushSubModel.find({ permission: 'granted' }).lean();
        return (docs as any[]).map((d) => ({
          customerId: d.customerId,
          endpoint: d.endpoint,
          keys: d.keys,
          permission: d.permission
        }));
      } catch (err) {
        console.warn('Mongo granted push subs warning:', err);
      }
    }
    return Array.from(this.memPushSubs.values()).filter((s) => s.permission === 'granted');
  }

  // ==========================================
  // CART STOCK VALIDATION & ATOMIC COD ORDERS
  // ==========================================
  private generateOrderId(): string {
    const d = new Date();
    const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
    const suffix = uuidv4().replace(/-/g, '').slice(0, 6).toUpperCase();
    return `RM-${ymd}-${suffix}`;
  }

  private normalizeCartRequests(rawItems: OrderCartItemInput[]): OrderCartItemInput[] {
    const merged = new Map<string, OrderCartItemInput>();
    for (const item of rawItems) {
      const key = `${item.productId}::${item.variantIndex ?? 'base'}`;
      const existing = merged.get(key);
      if (existing) {
        existing.quantity += item.quantity;
      } else {
        merged.set(key, {
          productId: item.productId,
          quantity: item.quantity,
          variantIndex: item.variantIndex
        });
      }
    }
    return Array.from(merged.values());
  }

  public async validateCartItems(rawItems: OrderCartItemInput[]): Promise<{
    valid: boolean;
    errors: { productId: string; variantIndex?: number; name?: string; availableStock: number; message: string }[];
    items: OrderItem[];
    totalQuantity: number;
    mrpTotal: number;
    discountTotal: number;
    subtotal: number;
    deliveryCharge: number;
    totalAmount: number;
  }> {
    const requested = this.normalizeCartRequests(rawItems);
    const categories = await this.getCategories({ includeDisabled: true });
    const catNameMap = new Map(categories.map((c) => [c.id, c.name]));

    const errors: {
      productId: string;
      variantIndex?: number;
      name?: string;
      availableStock: number;
      message: string;
    }[] = [];
    const verifiedItems: OrderItem[] = [];

    for (const req of requested) {
      let prod: Product | undefined;
      if (this.isMongoReady) {
        const doc = (await ProductModel.findOne({ id: req.productId }).lean()) as any;
        if (doc) {
          prod = {
            id: doc.id,
            name: doc.name,
            brand: doc.brand || 'Retailmedium Fresh',
            categoryId: doc.categoryId,
            categoryName: catNameMap.get(doc.categoryId) || 'Uncategorized',
            description: doc.description,
            price: doc.price,
            discountedPrice: doc.discountedPrice ?? null,
            unit: doc.unit,
            packSize: doc.packSize || doc.variants?.[0]?.size || `1 ${doc.unit}`,
            stockQuantity: doc.stockQuantity,
            soldQuantity: typeof doc.soldQuantity === 'number' ? doc.soldQuantity : 0,
            isAvailable: doc.isAvailable,
            isFeatured: doc.isFeatured,
            isNewArrival: !!doc.isNewArrival,
            variants: Array.isArray(doc.variants) ? doc.variants : [],
            imageUrl: doc.imageUrl,
            createdAt: doc.createdAt,
            updatedAt: doc.updatedAt
          };
        }
      } else {
        const mem = this.memProducts.get(req.productId);
        if (mem) {
          prod = { ...mem, categoryName: catNameMap.get(mem.categoryId) || 'Uncategorized' };
        }
      }

      if (!prod) {
        errors.push({
          productId: req.productId,
          variantIndex: req.variantIndex,
          availableStock: 0,
          message: 'Product is no longer available in our catalog.'
        });
        continue;
      }

      const availableStock = Math.max(0, prod.stockQuantity);
      if (!prod.isAvailable || availableStock <= 0) {
        errors.push({
          productId: prod.id,
          variantIndex: req.variantIndex,
          name: prod.name,
          availableStock: 0,
          message: `"${prod.name}" is currently Out of Stock.`
        });
        continue;
      }

      if (req.quantity > availableStock) {
        errors.push({
          productId: prod.id,
          variantIndex: req.variantIndex,
          name: prod.name,
          availableStock,
          message: `Only ${availableStock} unit${availableStock === 1 ? '' : 's'} available in stock for "${prod.name}".`
        });
        continue;
      }

      const activeVariant =
        typeof req.variantIndex === 'number' && prod.variants && prod.variants[req.variantIndex]
          ? prod.variants[req.variantIndex]
          : null;

      const mrp = activeVariant ? activeVariant.price : prod.price;
      const sellingRaw = activeVariant ? activeVariant.discountedPrice : prod.discountedPrice;
      const sellingPrice =
        sellingRaw !== null && sellingRaw !== undefined && sellingRaw < mrp ? sellingRaw : mrp;
      const discount = Math.max(0, mrp - sellingPrice);
      const packSize = activeVariant ? activeVariant.size : prod.packSize || `1 ${prod.unit}`;

      verifiedItems.push({
        productId: prod.id,
        name: prod.name,
        brand: prod.brand || 'Retailmedium Fresh',
        categoryId: prod.categoryId,
        categoryName: prod.categoryName || 'Supermarket',
        imageUrl: prod.imageUrl,
        packSize,
        mrp,
        sellingPrice,
        discount,
        quantity: req.quantity,
        lineTotal: sellingPrice * req.quantity,
        variantIndex: activeVariant ? req.variantIndex : undefined
      });
    }

    const totalQuantity = verifiedItems.reduce((s, i) => s + i.quantity, 0);
    const mrpTotal = verifiedItems.reduce((s, i) => s + i.mrp * i.quantity, 0);
    const subtotal = verifiedItems.reduce((s, i) => s + i.lineTotal, 0);
    const discountTotal = Math.max(0, mrpTotal - subtotal);
    const deliveryCharge = calculateDeliveryCharge(subtotal);
    const totalAmount = subtotal + deliveryCharge;

    return {
      valid: errors.length === 0 && verifiedItems.length > 0,
      errors,
      items: verifiedItems,
      totalQuantity,
      mrpTotal,
      discountTotal,
      subtotal,
      deliveryCharge,
      totalAmount
    };
  }

  public async placeOrder(input: PlaceOrderInput): Promise<{
    order?: Order;
    error?: string;
    status?: number;
    stockErrors?: { productId: string; variantIndex?: number; name?: string; availableStock: number; message: string }[];
  }> {
    return this.withStockLock(async () => {
      const check = await this.validateCartItems(input.items);
      if (!check.valid) {
        return {
          error: check.errors[0]?.message || 'Insufficient stock for one or more items in your cart.',
          status: 409,
          stockErrors: check.errors
        };
      }

      const nowIso = new Date().toISOString();
      const orderId = this.generateOrderId();

      // Aggregate total quantity per productId in case multiple variants of the same product are ordered
      const qtyByProduct = new Map<string, { qty: number; name: string }>();
      for (const item of check.items) {
        const cur = qtyByProduct.get(item.productId);
        if (cur) {
          cur.qty += item.quantity;
        } else {
          qtyByProduct.set(item.productId, { qty: item.quantity, name: item.name });
        }
      }

      const decremented: { productId: string; qty: number }[] = [];

      if (this.isMongoReady) {
        try {
          for (const [productId, reqInfo] of qtyByProduct.entries()) {
            const updatedDoc = (await ProductModel.findOneAndUpdate(
              {
                id: productId,
                isAvailable: true,
                stockQuantity: { $gte: reqInfo.qty }
              },
              {
                $inc: {
                  stockQuantity: -reqInfo.qty,
                  soldQuantity: reqInfo.qty
                },
                $set: { updatedAt: nowIso }
              },
              { new: true }
            ).lean()) as any;

            if (!updatedDoc) {
              // Compensating rollback for any previously deducted items in this order
              for (const d of decremented) {
                await ProductModel.updateOne(
                  { id: d.productId },
                  { $inc: { stockQuantity: d.qty, soldQuantity: -d.qty } }
                );
              }
              const latest = (await ProductModel.findOne({ id: productId }).lean()) as any;
              const avail = latest ? Math.max(0, latest.stockQuantity) : 0;
              const msg =
                avail === 0
                  ? `"${reqInfo.name}" just went Out of Stock.`
                  : `Only ${avail} unit${avail === 1 ? '' : 's'} available in stock for "${reqInfo.name}".`;
              return {
                error: msg,
                status: 409,
                stockErrors: [{ productId, name: reqInfo.name, availableStock: avail, message: msg }]
              };
            }
            decremented.push({ productId, qty: reqInfo.qty });
          }

          const order: Order = {
            orderId,
            customerId: input.customerId || '',
            customerDetails: input.customerDetails,
            items: check.items,
            totalQuantity: check.totalQuantity,
            mrpTotal: check.mrpTotal,
            discountTotal: check.discountTotal,
            subtotal: check.subtotal,
            deliveryCharge: check.deliveryCharge,
            totalAmount: check.totalAmount,
            paymentMethod: 'COD',
            paymentStatus: 'Pending',
            orderStatus: 'Order Placed',
            stockDeducted: true,
            stockRestored: false,
            createdAt: nowIso,
            updatedAt: nowIso
          };

          await OrderModel.create(order);

          // Sync memory cache as well
          for (const d of decremented) {
            const mem = this.memProducts.get(d.productId);
            if (mem) {
              mem.stockQuantity = Math.max(0, mem.stockQuantity - d.qty);
              mem.soldQuantity = (mem.soldQuantity || 0) + d.qty;
              mem.updatedAt = nowIso;
            }
          }
          this.memOrders.set(order.orderId, order);

          await this.logActivity(
            'ORDER_PLACED',
            'order',
            `New COD order ${order.orderId} by ${order.customerDetails.fullName} (${formatINR(order.totalAmount)})`
          );

          return { order };
        } catch (err: any) {
          for (const d of decremented) {
            await ProductModel.updateOne(
              { id: d.productId },
              { $inc: { stockQuantity: d.qty, soldQuantity: -d.qty } }
            ).catch(() => {});
          }
          return { error: err.message || 'Failed to place order', status: 500 };
        }
      }

      // Atomic memory mode fallback (protected by withStockLock)
      for (const [productId, reqInfo] of qtyByProduct.entries()) {
        const prod = this.memProducts.get(productId);
        if (!prod || !prod.isAvailable || prod.stockQuantity < reqInfo.qty) {
          const avail = prod ? Math.max(0, prod.stockQuantity) : 0;
          const msg =
            avail === 0
              ? `"${reqInfo.name}" is Out of Stock.`
              : `Only ${avail} unit${avail === 1 ? '' : 's'} available in stock for "${reqInfo.name}".`;
          return {
            error: msg,
            status: 409,
            stockErrors: [{ productId, name: reqInfo.name, availableStock: avail, message: msg }]
          };
        }
      }

      for (const [productId, reqInfo] of qtyByProduct.entries()) {
        const prod = this.memProducts.get(productId)!;
        prod.stockQuantity = Math.max(0, prod.stockQuantity - reqInfo.qty);
        prod.soldQuantity = (prod.soldQuantity || 0) + reqInfo.qty;
        prod.updatedAt = nowIso;
      }

      const order: Order = {
        orderId,
        customerId: input.customerId || '',
        customerDetails: input.customerDetails,
        items: check.items,
        totalQuantity: check.totalQuantity,
        mrpTotal: check.mrpTotal,
        discountTotal: check.discountTotal,
        subtotal: check.subtotal,
        deliveryCharge: check.deliveryCharge,
        totalAmount: check.totalAmount,
        paymentMethod: 'COD',
        paymentStatus: 'Pending',
        orderStatus: 'Order Placed',
        stockDeducted: true,
        stockRestored: false,
        createdAt: nowIso,
        updatedAt: nowIso
      };

      this.memOrders.set(order.orderId, order);
      await this.logActivity(
        'ORDER_PLACED',
        'order',
        `New COD order ${order.orderId} by ${order.customerDetails.fullName} (${formatINR(order.totalAmount)})`
      );
      return { order };
    });
  }

  public async getOrders(filters: { status?: string; search?: string } = {}): Promise<Order[]> {
    let orders: Order[] = [];
    if (this.isMongoReady) {
      try {
        const docs = await OrderModel.find().sort({ createdAt: -1 }).lean();
        orders = (docs as any[]).map((o) => ({
          orderId: o.orderId,
          customerId: o.customerId || '',
          customerDetails: o.customerDetails,
          items: o.items || [],
          totalQuantity: o.totalQuantity,
          mrpTotal: o.mrpTotal,
          discountTotal: o.discountTotal,
          subtotal: o.subtotal,
          deliveryCharge: o.deliveryCharge,
          totalAmount: o.totalAmount,
          paymentMethod: o.paymentMethod || 'COD',
          paymentStatus: o.paymentStatus || 'Pending',
          orderStatus: o.orderStatus,
          stockDeducted: o.stockDeducted !== false,
          stockRestored: !!o.stockRestored,
          createdAt: o.createdAt,
          updatedAt: o.updatedAt
        }));
      } catch (err) {
        console.warn('Mongo orders read warning:', err);
        orders = Array.from(this.memOrders.values());
      }
    } else {
      orders = Array.from(this.memOrders.values());
    }

    orders.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    if (filters.status && filters.status !== 'all') {
      orders = orders.filter((o) => o.orderStatus === filters.status);
    }

    if (filters.search && filters.search.trim()) {
      const q = filters.search.trim().toLowerCase();
      orders = orders.filter(
        (o) =>
          o.orderId.toLowerCase().includes(q) ||
          o.customerDetails.fullName.toLowerCase().includes(q) ||
          o.customerDetails.mobileNumber.includes(q) ||
          o.customerDetails.city.toLowerCase().includes(q) ||
          o.items.some((it) => it.name.toLowerCase().includes(q))
      );
    }

    return orders;
  }

  public async getOrderById(orderId: string): Promise<Order | undefined> {
    if (this.isMongoReady) {
      try {
        const doc = (await OrderModel.findOne({ orderId }).lean()) as any;
        if (doc) {
          return {
            orderId: doc.orderId,
            customerId: doc.customerId || '',
            customerDetails: doc.customerDetails,
            items: doc.items || [],
            totalQuantity: doc.totalQuantity,
            mrpTotal: doc.mrpTotal,
            discountTotal: doc.discountTotal,
            subtotal: doc.subtotal,
            deliveryCharge: doc.deliveryCharge,
            totalAmount: doc.totalAmount,
            paymentMethod: doc.paymentMethod || 'COD',
            paymentStatus: doc.paymentStatus || 'Pending',
            orderStatus: doc.orderStatus,
            stockDeducted: doc.stockDeducted !== false,
            stockRestored: !!doc.stockRestored,
            createdAt: doc.createdAt,
            updatedAt: doc.updatedAt
          };
        }
      } catch (err) {
        console.warn('Mongo single order read warning:', err);
      }
    }
    return this.memOrders.get(orderId);
  }

  public async updateOrderStatus(orderId: string, nextStatus: OrderStatus): Promise<Order | null> {
    return this.withStockLock(async () => {
      const nowIso = new Date().toISOString();

      if (nextStatus === 'Cancelled') {
        if (this.isMongoReady) {
          // Atomic conditional flip prevents duplicate stock restoration if cancelled twice
          const cancelledDoc = (await OrderModel.findOneAndUpdate(
            {
              orderId,
              orderStatus: { $ne: 'Cancelled' },
              stockDeducted: true,
              stockRestored: false
            },
            {
              $set: {
                orderStatus: 'Cancelled',
                stockRestored: true,
                updatedAt: nowIso
              }
            },
            { new: true }
          ).lean()) as any;

          if (cancelledDoc) {
            for (const item of cancelledDoc.items || []) {
              await ProductModel.updateOne(
                { id: item.productId },
                [
                  {
                    $set: {
                      stockQuantity: { $add: ['$stockQuantity', item.quantity] },
                      soldQuantity: {
                        $max: [0, { $subtract: [{ $ifNull: ['$soldQuantity', 0] }, item.quantity] }]
                      },
                      updatedAt: nowIso
                    }
                  }
                ]
              );
              const memProd = this.memProducts.get(item.productId);
              if (memProd) {
                memProd.stockQuantity += item.quantity;
                memProd.soldQuantity = Math.max(0, (memProd.soldQuantity || 0) - item.quantity);
                memProd.updatedAt = nowIso;
              }
            }
            const restoredOrder = await this.getOrderById(orderId);
            if (restoredOrder) {
              this.memOrders.set(orderId, restoredOrder);
              await this.logActivity(
                'ORDER_CANCELLED',
                'order',
                `Cancelled order ${orderId} and restored inventory`
              );
            }
            return restoredOrder || null;
          }

          // Already cancelled or not found
          return (await this.getOrderById(orderId)) || null;
        }

        const existing = this.memOrders.get(orderId);
        if (!existing) return null;
        if (existing.orderStatus === 'Cancelled') {
          return existing;
        }

        if (existing.stockDeducted && !existing.stockRestored) {
          for (const item of existing.items) {
            const prod = this.memProducts.get(item.productId);
            if (prod) {
              prod.stockQuantity += item.quantity;
              prod.soldQuantity = Math.max(0, (prod.soldQuantity || 0) - item.quantity);
              prod.updatedAt = nowIso;
            }
          }
        }

        const updated: Order = {
          ...existing,
          orderStatus: 'Cancelled',
          stockRestored: existing.stockDeducted ? true : existing.stockRestored,
          updatedAt: nowIso
        };
        this.memOrders.set(orderId, updated);
        await this.logActivity(
          'ORDER_CANCELLED',
          'order',
          `Cancelled order ${orderId} and restored inventory`
        );
        return updated;
      }

      // Non-cancel status update
      const nextPaymentStatus = nextStatus === 'Delivered' ? 'Paid' : undefined;
      if (this.isMongoReady) {
        const updateSet: Record<string, any> = {
          orderStatus: nextStatus,
          updatedAt: nowIso
        };
        if (nextPaymentStatus) updateSet.paymentStatus = nextPaymentStatus;

        const doc = (await OrderModel.findOneAndUpdate(
          { orderId },
          { $set: updateSet },
          { new: true }
        ).lean()) as any;
        if (!doc) return null;
        const mapped = await this.getOrderById(orderId);
        if (mapped) {
          this.memOrders.set(orderId, mapped);
          await this.logActivity(
            'ORDER_STATUS_UPDATED',
            'order',
            `Order ${orderId} marked as ${nextStatus}`
          );
        }
        return mapped || null;
      }

      const existing = this.memOrders.get(orderId);
      if (!existing) return null;
      const updated: Order = {
        ...existing,
        orderStatus: nextStatus,
        paymentStatus: nextPaymentStatus || existing.paymentStatus,
        updatedAt: nowIso
      };
      this.memOrders.set(orderId, updated);
      await this.logActivity(
        'ORDER_STATUS_UPDATED',
        'order',
        `Order ${orderId} marked as ${nextStatus}`
      );
      return updated;
    });
  }

  // ==========================================
  // ADMIN OVERVIEW STATS & CHARTS (MongoDB Aggregation)
  // ==========================================
  public async getAdminStats(): Promise<AdminOverviewStats> {
    const [categories, offers, notifications] = await Promise.all([
      this.getCategories({ includeDisabled: true }),
      this.getOffers({ includeDisabled: false }),
      this.getNotifications({ limit: 200 })
    ]);

    let recentActivities = this.memActivities;
    if (this.isMongoReady) {
      try {
        const docs = await ActivityLogModel.find().sort({ timestamp: -1 }).limit(15).lean();
        if (docs.length > 0) {
          recentActivities = (docs as any[]).map((d) => ({
            id: d.id,
            action: d.action,
            entityType: d.entityType,
            summary: d.summary,
            timestamp: d.timestamp
          }));
        }
      } catch (err) {
        console.warn('Mongo activity log fetch warning:', err);
      }
    }

    if (this.isMongoReady) {
      try {
        const [prodAgg, orderAgg] = await Promise.all([
          ProductModel.aggregate([
            {
              $facet: {
                summary: [
                  {
                    $group: {
                      _id: null,
                      totalProducts: { $sum: 1 },
                      totalStockUnits: { $sum: '$stockQuantity' },
                      inStockProducts: {
                        $sum: {
                          $cond: [
                            { $and: [{ $eq: ['$isAvailable', true] }, { $gt: ['$stockQuantity', 0] }] },
                            1,
                            0
                          ]
                        }
                      },
                      lowStockProducts: {
                        $sum: {
                          $cond: [
                            {
                              $and: [
                                { $eq: ['$isAvailable', true] },
                                { $gt: ['$stockQuantity', 0] },
                                { $lte: ['$stockQuantity', 10] }
                              ]
                            },
                            1,
                            0
                          ]
                        }
                      },
                      outOfStockProducts: {
                        $sum: {
                          $cond: [
                            { $or: [{ $eq: ['$stockQuantity', 0] }, { $eq: ['$isAvailable', false] }] },
                            1,
                            0
                          ]
                        }
                      },
                      totalInventoryValue: {
                        $sum: {
                          $multiply: [
                            { $ifNull: ['$discountedPrice', '$price'] },
                            '$stockQuantity'
                          ]
                        }
                      }
                    }
                  }
                ],
                byCategory: [
                  {
                    $group: {
                      _id: '$categoryId',
                      count: { $sum: 1 },
                      stock: { $sum: '$stockQuantity' }
                    }
                  }
                ]
              }
            }
          ]),
          OrderModel.aggregate([
            {
              $facet: {
                summary: [
                  {
                    $group: {
                      _id: null,
                      totalOrders: { $sum: 1 },
                      pendingOrders: {
                        $sum: {
                          $cond: [
                            {
                              $in: [
                                '$orderStatus',
                                ['Order Placed', 'Confirmed', 'Processing', 'Out for Delivery']
                              ]
                            },
                            1,
                            0
                          ]
                        }
                      },
                      completedOrders: {
                        $sum: { $cond: [{ $eq: ['$orderStatus', 'Delivered'] }, 1, 0] }
                      },
                      totalSales: {
                        $sum: {
                          $cond: [{ $ne: ['$orderStatus', 'Cancelled'] }, '$totalAmount', 0]
                        }
                      }
                    }
                  }
                ],
                dailyOrders: [
                  { $match: { orderStatus: { $ne: 'Cancelled' } } },
                  {
                    $group: {
                      _id: { $substrBytes: ['$createdAt', 0, 10] },
                      orders: { $sum: 1 },
                      sales: { $sum: '$totalAmount' }
                    }
                  },
                  { $sort: { _id: 1 } },
                  { $limit: 14 },
                  { $project: { _id: 0, date: '$_id', orders: 1, sales: 1 } }
                ],
                monthlySales: [
                  { $match: { orderStatus: { $ne: 'Cancelled' } } },
                  {
                    $group: {
                      _id: { $substrBytes: ['$createdAt', 0, 7] },
                      orders: { $sum: 1 },
                      sales: { $sum: '$totalAmount' }
                    }
                  },
                  { $sort: { _id: 1 } },
                  { $limit: 12 },
                  { $project: { _id: 0, month: '$_id', orders: 1, sales: 1 } }
                ],
                bestSellingProducts: [
                  { $match: { orderStatus: { $ne: 'Cancelled' } } },
                  { $unwind: '$items' },
                  {
                    $group: {
                      _id: '$items.productId',
                      name: { $first: '$items.name' },
                      soldQuantity: { $sum: '$items.quantity' },
                      revenue: { $sum: '$items.lineTotal' }
                    }
                  },
                  { $sort: { soldQuantity: -1 } },
                  { $limit: 8 },
                  { $project: { _id: 0, productId: '$_id', name: 1, soldQuantity: 1, revenue: 1 } }
                ],
                categorySales: [
                  { $match: { orderStatus: { $ne: 'Cancelled' } } },
                  { $unwind: '$items' },
                  {
                    $group: {
                      _id: '$items.categoryId',
                      name: { $first: '$items.categoryName' },
                      unitsSold: { $sum: '$items.quantity' },
                      revenue: { $sum: '$items.lineTotal' }
                    }
                  },
                  { $sort: { revenue: -1 } },
                  { $project: { _id: 0, categoryId: '$_id', name: 1, unitsSold: 1, revenue: 1 } }
                ]
              }
            }
          ])
        ]);

        const pSummary = prodAgg?.[0]?.summary?.[0] || {};
        const pCatMap = new Map<string, { count: number; stock: number }>();
        for (const row of prodAgg?.[0]?.byCategory || []) {
          pCatMap.set(row._id, { count: row.count, stock: row.stock });
        }

        const oSummary = orderAgg?.[0]?.summary?.[0] || {};
        const categoryBreakdown = categories.map((c) => {
          const hit = pCatMap.get(c.id) || { count: 0, stock: 0 };
          return { name: c.name, count: hit.count, stock: hit.stock };
        });

        return {
          totalProducts: pSummary.totalProducts || 0,
          totalCategories: categories.length,
          totalStockUnits: pSummary.totalStockUnits || 0,
          inStockProducts: pSummary.inStockProducts || 0,
          lowStockProducts: pSummary.lowStockProducts || 0,
          outOfStockProducts: pSummary.outOfStockProducts || 0,
          activeOffersCount: offers.length,
          totalInventoryValue: Math.round((pSummary.totalInventoryValue || 0) * 100) / 100,
          totalNotificationsSent: notifications.total,
          totalOrders: oSummary.totalOrders || 0,
          pendingOrders: oSummary.pendingOrders || 0,
          completedOrders: oSummary.completedOrders || 0,
          totalSales: Math.round((oSummary.totalSales || 0) * 100) / 100,
          dailyOrders: orderAgg?.[0]?.dailyOrders || [],
          monthlySales: orderAgg?.[0]?.monthlySales || [],
          bestSellingProducts: orderAgg?.[0]?.bestSellingProducts || [],
          categorySales: orderAgg?.[0]?.categorySales || [],
          categoryBreakdown,
          recentActivities: recentActivities.slice(0, 15)
        };
      } catch (err) {
        console.warn('Mongo aggregation stats fallback:', err);
      }
    }

    // Memory mode fallback (mirrors MongoDB aggregation outputs)
    const products = await this.getProducts({ includeUnavailable: 'true' });
    const orders = Array.from(this.memOrders.values());
    const activeOrders = orders.filter((o) => o.orderStatus !== 'Cancelled');

    const totalStockUnits = products.reduce((sum, p) => sum + p.stockQuantity, 0);
    const inStockProducts = products.filter((p) => p.stockQuantity > 0 && p.isAvailable).length;
    const lowStockProducts = products.filter(
      (p) => p.isAvailable && p.stockQuantity > 0 && p.stockQuantity <= 10
    ).length;
    const outOfStockProducts = products.filter((p) => p.stockQuantity === 0 || !p.isAvailable).length;
    const totalInventoryValue = products.reduce(
      (sum, p) => sum + (p.discountedPrice ?? p.price) * p.stockQuantity,
      0
    );

    const pendingOrders = orders.filter((o) =>
      ['Order Placed', 'Confirmed', 'Processing', 'Out for Delivery'].includes(o.orderStatus)
    ).length;
    const completedOrders = orders.filter((o) => o.orderStatus === 'Delivered').length;
    const totalSales = activeOrders.reduce((s, o) => s + o.totalAmount, 0);

    const dailyMap = new Map<string, { orders: number; sales: number }>();
    const monthMap = new Map<string, { orders: number; sales: number }>();
    const bestMap = new Map<string, { productId: string; name: string; soldQuantity: number; revenue: number }>();
    const catSalesMap = new Map<string, { categoryId: string; name: string; unitsSold: number; revenue: number }>();

    for (const o of activeOrders) {
      const day = o.createdAt.slice(0, 10);
      const dCur = dailyMap.get(day) || { orders: 0, sales: 0 };
      dCur.orders += 1;
      dCur.sales += o.totalAmount;
      dailyMap.set(day, dCur);

      const mon = o.createdAt.slice(0, 7);
      const mCur = monthMap.get(mon) || { orders: 0, sales: 0 };
      mCur.orders += 1;
      mCur.sales += o.totalAmount;
      monthMap.set(mon, mCur);

      for (const it of o.items) {
        const bCur = bestMap.get(it.productId) || {
          productId: it.productId,
          name: it.name,
          soldQuantity: 0,
          revenue: 0
        };
        bCur.soldQuantity += it.quantity;
        bCur.revenue += it.lineTotal;
        bestMap.set(it.productId, bCur);

        const cCur = catSalesMap.get(it.categoryId) || {
          categoryId: it.categoryId,
          name: it.categoryName,
          unitsSold: 0,
          revenue: 0
        };
        cCur.unitsSold += it.quantity;
        cCur.revenue += it.lineTotal;
        catSalesMap.set(it.categoryId, cCur);
      }
    }

    const categoryBreakdown = categories.map((c) => {
      const catProducts = products.filter((p) => p.categoryId === c.id);
      return {
        name: c.name,
        count: catProducts.length,
        stock: catProducts.reduce((s, p) => s + p.stockQuantity, 0)
      };
    });

    return {
      totalProducts: products.length,
      totalCategories: categories.length,
      totalStockUnits,
      inStockProducts,
      lowStockProducts,
      outOfStockProducts,
      activeOffersCount: offers.length,
      totalInventoryValue: Math.round(totalInventoryValue * 100) / 100,
      totalNotificationsSent: notifications.total,
      totalOrders: orders.length,
      pendingOrders,
      completedOrders,
      totalSales: Math.round(totalSales * 100) / 100,
      dailyOrders: Array.from(dailyMap.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([date, v]) => ({ date, ...v })),
      monthlySales: Array.from(monthMap.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([month, v]) => ({ month, ...v })),
      bestSellingProducts: Array.from(bestMap.values())
        .sort((a, b) => b.soldQuantity - a.soldQuantity)
        .slice(0, 8),
      categorySales: Array.from(catSalesMap.values()).sort((a, b) => b.revenue - a.revenue),
      categoryBreakdown,
      recentActivities: recentActivities.slice(0, 15)
    };
  }
}

export const db = new RetailmediumDatabaseService();
