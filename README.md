# Retailmedium — Supermarket Customer Website & Smart Notifications Centre

A modern, responsive MERN-stack **Supermarket Customer Website** paired with a protected **Admin Dashboard** and a real-time **Smart Notifications Centre** powered by **Socket.IO**, **MongoDB**, **Shared Zod Validation**, **Nodemailer**, and **Web Push**.

---

## 1. Project Overview

Retailmedium is a responsive **3D Indian Neighbourhood Supermarket Website** powered by **Three.js / React Three Fiber**, **Framer Motion**, **MERN Stack**, **Socket.IO**, **Shared Zod Validation**, **Nodemailer**, and **Web Push**. Shoppers browse **90+ Indian supermarket products across 18 Blinkit-style departments**, inspect pack sizes and INR (`₹`) savings, experience interactive 3D hero & hover-tilt product packaging cards (with automatic WebGL fallback), and receive instant real-time store alerts without registering.

---

## 2. Features

### Public 3D Customer Website (No Login Required)
- **Interactive 3D Supermarket Hero & Fallbacks**: Built with `@react-three/fiber`, `@react-three/drei`, and `three` featuring a floating 3D grocery basket & produce/packaging showcase with smooth camera parallax and automatic lightweight fallback if WebGL is unavailable.
- **3D Tilt Product & Category Cards**: Blinkit-inspired crisp white packaging cards using `object-fit: contain`, interactive cursor 3D perspective tilt, zoom-on-hover, `% OFF` badges, and clean INR MRP & selling pricing (`Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' })`).
- **18 Blinkit-Style Categories (Excluding Paan Corner & Meat/Fish)**: Dairy Bread & Eggs, Fruits & Vegetables, Cold Drinks & Juices, Snacks & Munchies, Breakfast & Instant Food, Sweet Tooth, Bakery & Biscuits, Tea Coffee & Milk Drinks, Atta Rice & Dal, Masala Oil & More, Sauces & Spreads, Organic & Healthy Living, Baby Care, Pharma & Wellness, Cleaning Essentials, Home & Office, Personal Care, and Pet Care.
- **Dynamic Catalog & Real-Time Notifications**: Search, category filter, INR price filter, sorting, New Arrivals & Offers filters, pack-size selector on product details, plus real-time Socket.IO notifications grouped by **Today**, **Yesterday**, and **Older**.

### Protected Admin Dashboard CMS (Fixed Sidebar + 12 Modules)
- **Fixed Non-Scrolling Left Sidebar**: Sticky full-height navigation on desktop (`Logout` anchored cleanly at bottom) with an independent scrollable workspace and mobile collapsible drawer.
- **Unclipped Homepage Management Lists**: Full vertical checkbox lists for all 18 Popular Categories and all 90 Featured Products with zero internal scrollbars.
- **Full 12-Module Control Centre**: Dashboard Overview + Charts, Product Management (with multi-size variants & INR pricing), Category Management (with `displayOrder` & visibility toggles), Inventory Management, Offers & Discounts, Homepage Management CMS, Notification Management, About Us CMS, Contact Info CMS, Notification Settings, Admin Profile, and Logout.

---

## 3. Technology Stack

- **Frontend**: React 18, JavaScript (ES Modules / JSX), Vite, Tailwind CSS, Framer Motion, React Hook Form, Zod (`@hookform/resolvers`), Socket.IO Client, Lucide Icons
- **Backend**: Node.js, Express.js, JavaScript (ES Modules), Socket.IO, Mongoose, Multer, JWT (`jsonwebtoken`), `bcryptjs`, Nodemailer, `web-push`
- **Shared Validation**: `@supermarket/shared` workspace package (Zod schemas + INR & delivery calculation helpers)
- **Database**: MongoDB via Mongoose (with seamless automatic in-memory fallback if local `mongod` is offline)
- **Testing**: Vitest (Unit + Shared Schema + Concurrency + Full HTTP/Socket.IO Integration tests)

---

## 4. System Architecture

```mermaid
flowchart TD
    subgraph CustomerBrowser ["Customer Browser (Public - No Login)"]
        StoreUI["Supermarket Storefront<br/>(Home, Products, Categories, About, Contact)"]
        NotifUI["Customer Notifications & Preferences"]
        SW["Service Worker (/sw.js)<br/>Web Push Handler"]
        SockClient["Socket.IO Client<br/>(Auto-Reconnect + Sync Catch-Up)"]
    end

    subgraph AdminBrowser ["Admin Browser (JWT Protected)"]
        AdminLogin["Admin Login Page"]
        AdminDash["Admin Dashboard<br/>(Overview, Products, Categories, Notifications)"]
    end

    subgraph Shared ["Shared Package (@supermarket/shared)"]
        ZodSchemas["Identical Zod Schemas<br/>• AdminLoginSchema<br/>• ProductInputSchema<br/>• CategoryInputSchema<br/>• CreateNotificationSchema<br/>• CustomerPreferencesSchema<br/>• ImageFileMetaSchema"]
    end

    subgraph Server ["Node.js + Express + Socket.IO Server"]
        AuthMW["JWT Admin Guard (requireAdminAuth)"]
        ValMW["Zod Validation Middleware"]
        REST["REST APIs<br/>(/api/auth, /api/products, /api/categories,<br/>/api/notifications, /api/preferences, /api/upload)"]
        FanOut["Notification Fan-Out Engine<br/>(In-App + Nodemailer + Web Push)"]
        SockHub["Socket.IO Hub<br/>(all_customers + customer:id rooms)"]
        StoreDB["Database Service<br/>(MongoDB + Concurrency Fencing)"]
    end

    StoreUI --> REST
    NotifUI --> REST
    AdminLogin --> REST
    AdminDash --> REST
    REST --> ValMW
    ValMW --> AuthMW
    ValMW --> StoreDB
    AdminDash -->|Send Notification| FanOut
    FanOut --> StoreDB
    FanOut -->|socket.emit| SockHub
    SockHub -->|new_notification / sync_catchup| SockClient
    FanOut -->|web-push| SW
    ZodSchemas -.-> StoreUI
    ZodSchemas -.-> AdminDash
    ZodSchemas -.-> ValMW
```

---

## 5. Folder Structure

```
├── package.json                       # Monorepo workspace scripts
├── vercel.json                        # Full-stack Vercel routing & build config
├── api/index.mjs                      # Vercel serverless Express entry point
├── README.md                          # Architecture & setup documentation
├── shared/                            # @supermarket/shared package
│   └── src/
│       ├── schemas.js                 # Shared Zod schemas for all forms & queries
│       └── index.js                   # Exports, INR formatter & Zod error formatter
├── server/                            # @supermarket/server package
│   ├── uploads/                       # Uploaded product/category/promo images
│   ├── src/
│   │   ├── db/
│   │   │   ├── connect.js             # MongoDB connection with fallback handling
│   │   │   ├── models.js              # Mongoose schemas (Admin, Category, Product, Order, Notification, etc.)
│   │   │   ├── seed.js                # Initial Admin, 18 Categories, 89+ Products & Seed Alerts
│   │   │   └── store.js               # Data layer + atomic stock, timestamp fencing & idempotency
│   │   ├── engine/
│   │   │   └── fanout.js              # Multi-channel dispatcher (In-App, Nodemailer, Web Push)
│   │   ├── middleware/
│   │   │   ├── auth.js                # JWT verification & Admin role guard
│   │   │   └── validate.js            # Shared Zod body/query validator
│   │   ├── realtime/
│   │   │   └── socketio.js            # Socket.IO hub, customer rooms & reconnect catch-up
│   │   ├── routes/
│   │   │   ├── auth.js                # Admin login, profile & session check
│   │   │   ├── categories.js          # Public read & Admin category CRUD
│   │   │   ├── notifications.js       # Customer feed, mark-read, Admin stats & broadcast
│   │   │   ├── offers.js              # Public offers & Admin offer CRUD
│   │   │   ├── orders.js              # Cart validation, COD checkout & Admin order management
│   │   │   ├── preferences.js         # Customer preference management
│   │   │   ├── products.js            # Public catalog/filters & Admin product CRUD
│   │   │   ├── push.js                # VAPID public key & push subscription storage
│   │   │   ├── settings.js            # Homepage & Company CMS settings
│   │   │   └── upload.js              # Multer image upload with shared validation
│   │   └── index.js                   # Express + Socket.IO server entry point
│   └── test/                          # Vitest test suites
│       ├── validation.test.js
│       ├── fanout.test.js
│       ├── concurrency.test.js
│       └── integration.test.js
└── client/                            # @supermarket/client package
    ├── public/
    │   ├── sw.js                      # Service Worker for Web Push notifications
    │   └── uploads/                   # Bundled storefront hero, category & product images
    └── src/
        ├── api/client.js              # REST API client
        ├── context/CartContext.jsx    # Persistent shopping cart & live stock sync
        ├── hooks/useSocket.js         # Socket.IO reconnection, latency & catch-up hook
        ├── utils/customerIdentity.js  # Anonymous customerId generator
        ├── components/
        │   ├── CustomerHeader.jsx
        │   ├── ImageUploadField.jsx
        │   └── ProductCard.jsx
        ├── pages/
        │   ├── HomePage.jsx
        │   ├── ProductsPage.jsx
        │   ├── ProductDetailPage.jsx
        │   ├── CategoriesPage.jsx
        │   ├── CartPage.jsx
        │   ├── CheckoutPage.jsx
        │   ├── OrderConfirmationPage.jsx
        │   ├── CustomerNotificationsPage.jsx
        │   ├── AboutPage.jsx
        │   ├── ContactPage.jsx
        │   ├── AdminLoginPage.jsx
        │   └── AdminDashboardPage.jsx
        └── App.jsx
```

---

## 6. Database Models

| Model | Collection | Key Fields |
|---|---|---|
| `AdminModel` | `admins` | `id`, `username`, `name`, `email`, `password` (bcrypt hash), `role: 'admin'` |
| `CategoryModel` | `categories` | `id`, `name`, `slug`, `description`, `icon`, `imageUrl`, `createdAt`, `updatedAt` |
| `ProductModel` | `products` | `id`, `name`, `categoryId`, `description`, `price`, `discountedPrice`, `unit`, `stockQuantity`, `isAvailable`, `isFeatured`, `imageUrl` |
| `NotificationModel` | `notifications` | `id`, `title`, `message`, `type`, `targetAudience`, `priority`, `imageUrl`, `createdAt`, `createdBy`, `channels`, `deliveryStatus` |
| `CustomerPreferenceModel` | `customerpreferences` | `customerId`, `inApp`, `email`, `emailAddress`, `push`, `updatedAt` |
| `CustomerReadModel` | `customerreads` | `customerId`, `notificationId`, `readAt` (compound unique index) |
| `PushSubModel` | `pushsubs` | `customerId`, `endpoint`, `keys` (`p256dh`, `auth`), `permission` |
| `ActivityLogModel` | `activitylogs` | `id`, `action`, `entityType`, `summary`, `timestamp` |

---

## 7. API Endpoints

### Public Customer Endpoints
- `GET /api/categories` — List all categories with dynamic `productCount`.
- `GET /api/products` — Query products (`search`, `categoryId`, `minPrice`, `maxPrice`, `sort`, `offersOnly`).
- `GET /api/products/:id` — Get full details for a product.
- `GET /api/notifications` — List notifications with per-`customerId` `isRead` status, `unreadCount`, and `since` catch-up filter.
- `POST /api/notifications/mark-read` — Mark specific or all notifications as read (timestamp-fenced & idempotent).
- `GET /api/preferences/:customerId` & `PUT /api/preferences/:customerId` — Read/save anonymous customer channel preferences.
- `GET /api/push/vapid-public-key`, `POST /api/push/subscribe`, `GET /api/push/status/:customerId` — Web Push subscription management.

### Protected Admin Endpoints (`Authorization: Bearer <token>`)
- `POST /api/auth/login` — Authenticate Admin via username or email + password.
- `GET /api/auth/me` — Verify active Admin JWT session.
- `GET /api/notifications/admin-stats` — Dashboard overview stats & recent activities.
- `POST /api/notifications/send` — Broadcast notification to all customers via Fan-Out Engine.
- `POST /api/products`, `PUT /api/products/:id`, `PATCH /api/products/:id/availability`, `DELETE /api/products/:id` — Product CRUD.
- `POST /api/categories`, `PUT /api/categories/:id`, `DELETE /api/categories/:id` — Category CRUD (blocks deletion if products exist).
- `POST /api/upload` — Admin multipart image upload (JPEG/PNG/WebP/GIF, max 2 MB).

---

## 8. Socket.IO Real-Time Notification Flow

1. When a customer opens Retailmedium, `useSocket` connects to Socket.IO and emits `register_customer` with `{ customerId, lastSyncTimestamp }`.
2. The server joins the socket to the broadcast room `all_customers` and personal room `customer:${customerId}`.
3. When Admin submits a notification in the Admin Dashboard (`POST /api/notifications/send`), the `FanOutEngine` saves the notification to the database and broadcasts `new_notification` to `all_customers`.
4. All open customer browsers immediately receive `new_notification`, increment the unread badge, show a live toast, and prepend the notification to the Notifications page without refreshing.

---

## 9. Reconnection & Duplicate Prevention Strategy

- **Exponential Backoff**: `socket.io-client` reconnects automatically with randomized backoff (`1s` → `10s`).
- **Missed Event Recovery**: On every reconnect, the client sends its `lastSyncTimestamp` in `register_customer`. The server queries notifications with `createdAt > lastSyncTimestamp` and emits `sync_catchup`.
- **Duplicate Prevention**: The frontend deduplicates incoming alerts against existing notification IDs (`prev.some((n) => n.id === incoming.id)`) so reconnect catch-ups never duplicate items.
- **Race Condition Fencing**: `POST /api/notifications/mark-read` requires `readBeforeTimestamp` and `idempotencyKey`. Notifications created after `readBeforeTimestamp` remain unread even if mark-all-read is in-flight simultaneously.

---

## 10. Admin Authentication & Security

- Passwords hashed with `bcryptjs` (10 salt rounds).
- Protected endpoints verify JWT signature and strictly require `role === 'admin'` (`requireAdminAuth`).
- No default auto-login or bypass routes; Admin credentials must be explicitly entered on the Admin Login page.

---

## 11. Shared Validation Schema Implementation

All forms validate identically on client (`react-hook-form` + `zodResolver`) and server (`validateBody` middleware) using `@supermarket/shared`:
- `AdminLoginSchema`
- `ProductInputSchema`
- `CategoryInputSchema`
- `CreateNotificationSchema`
- `CustomerPreferencesSchema`
- `ImageFileMetaSchema`

---

## 12. Environment Variables

Create a `.env` file in `server/` (optional for local defaults):

```env
PORT=3001
MONGODB_URI=mongodb://localhost:27017/retailmedium
JWT_SECRET=your_secure_jwt_secret
ADMIN_PASSWORD=admin123

# Optional SMTP configuration for Email Notifications
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your_smtp_user
SMTP_PASS=your_smtp_password
SMTP_FROM="Retailmedium Supermarket" <notifications@retailmedium.com>

# Optional VAPID keys for Browser Push
VAPID_PUBLIC_KEY=your_vapid_public_key
VAPID_PRIVATE_KEY=your_vapid_private_key
```

---

## 13. Installation Instructions

```bash
npm install
npm run build
```

---

## 14. Local Development Instructions

Start both backend (`localhost:3001`) and frontend (`localhost:5173`) concurrently:
```bash
npm run dev
```

Open **`http://localhost:5173`** in your browser.
- **Customer Website**: Opens immediately without login.
- **Admin Login**: Click **Admin Login** in the top-right corner (`username`: `admin` or `admin@retailmedium.com`, `password`: `admin123` unless overridden via `ADMIN_PASSWORD`).

Run automated tests:
```bash
npm run test:server
```

---

## 15. Deployment Instructions

1. Build all workspace packages:
   ```bash
   npm run build
   ```
2. Provision MongoDB and set `MONGODB_URI`, `JWT_SECRET`, `ADMIN_PASSWORD`, and optional `SMTP_*` / `VAPID_*` environment variables.
3. Start the production server (`npm start --workspace=@supermarket/server`) behind a reverse proxy (e.g., Nginx) routing `/api`, `/uploads`, and `/socket.io` to the Node.js backend while serving `client/dist`.
