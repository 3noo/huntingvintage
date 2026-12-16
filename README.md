# Hunting Vintage (`@huntingvintagealb`)

Curated **1-of-1 vintage clothing e-commerce platform** for Albania, built with **Next.js 15 (App Router, TypeScript, Tailwind CSS)** and **Supabase (Postgres, Auth, Storage)**.

## Key Features

- **No Shopper Accounts Required**: Visitors browse unique 1-of-1 vintage pieces, add them to a local bag, and place **Cash on Delivery (Pagesë në Dorëzim)** orders with their Full Name, WhatsApp Phone Number, City, Address, and optional Notes.
- **Strict 1-of-1 Inventory Lifecycle**:
  - Every vintage piece has `quantity = 1` and status `'available' | 'reserved' | 'sold'`.
  - **Order Placed (COD)**: Validates all requested pieces are `'available'`, creates an order (`'pending'`) + `order_items`, and atomically marks those pieces `'reserved'`.
  - **Order Confirmed**: Owner confirms via WhatsApp -> order `'confirmed'`, pieces `'sold'`.
  - **Order Delivered**: Order `'delivered'`, pieces remain `'sold'`.
  - **Order Cancelled**: Order `'cancelled'`, pieces automatically return to `'available'`.
- **Owner Admin Dashboard (`/admin`)**: Full product CRUD, image uploads, order management, and 1-click **Albanian WhatsApp confirmation message builder** (`wa.me/<phone>?text=...`) with clickable product links.
- **Zero-Config Local Demo Mode**: Runs immediately out of the box using a persistent local JSON store (`.local-data/db.json`) seeded with 10 curated pieces until Supabase credentials are configured.

---

## Quick Start (Local Demo Mode)

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) for the storefront and [http://localhost:3000/admin](http://localhost:3000/admin) for the Owner Dashboard.

Default local demo admin credentials (configurable via `.env.local`):
- **Email**: `admin@huntingvintage.al`
- **Password**: `vintage2026`

---

## Production Setup with Supabase

1. **Create a Supabase Project** at [supabase.com](https://supabase.com).
2. **Run the Database & Storage Schema**:
   - Open the **SQL Editor** in your Supabase dashboard.
   - Paste and run the full contents of [`supabase/schema.sql`](./supabase/schema.sql).
   - This creates the `products`, `orders`, and `order_items` tables, indexes, Row Level Security (RLS) policies, the atomic `create_cod_order` RPC function, the public `product-images` Storage bucket, and 10 curated seed items.
3. **Create Your Admin Owner Account**:
   - In Supabase Dashboard -> **Authentication -> Users -> Add User**, create the shop owner's email & password.
4. **Configure Environment Variables**:
   - Copy `.env.example` to `.env.local` and fill in your Supabase keys:

```bash
cp .env.example .env.local
```

```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
NEXT_PUBLIC_SITE_URL=https://huntingvintage.al
# Optional: restrict admin login to a specific Supabase Auth email
ADMIN_EMAIL=your-owner-email@huntingvintage.al
```

5. **Restart the App**:
   - As soon as `NEXT_PUBLIC_SUPABASE_URL` and keys are set, the app automatically switches from local JSON demo mode to live Supabase Postgres, Auth, and Storage.

---

## API Overview

| Endpoint | Method | Auth | Purpose |
| --- | --- | --- | --- |
| `/api/products` | `GET` | Public | List/filter products (`category`, `size`, `status`, `featured`, `search`, `sort`) |
| `/api/products` | `POST` | Admin | Create a 1-of-1 product |
| `/api/products/[id]` | `GET` | Public | Fetch single product by `id` or `slug` |
| `/api/products/[id]` | `PATCH` | Admin | Update product fields or status |
| `/api/products/[id]` | `DELETE` | Admin | Delete product (blocked if linked to an order) |
| `/api/orders` | `POST` | Public | Place COD order & atomically reserve pieces |
| `/api/orders` | `GET` | Admin | List orders (`status`, `search`) with items |
| `/api/orders/[id]` | `GET` | Admin | Get single order with items |
| `/api/orders/[id]` | `PATCH` | Admin | Update order status & sync linked piece statuses |
| `/api/upload` | `POST` | Admin | Upload image (`multipart/form-data`, field `file`) |
| `/api/admin/login` | `POST` | Public | Admin sign-in |
| `/api/admin/logout` | `POST` | Public | Admin sign-out |
| `/api/admin/session` | `GET` | Public | Current admin session + `demoMode` flag |

## Brand Contacts

- Instagram: [@huntingvintagealb](https://instagram.com/huntingvintagealb)
- TikTok: `@huntingvintagealb`
- Email: `huntingvintageal1@gmail.com`
