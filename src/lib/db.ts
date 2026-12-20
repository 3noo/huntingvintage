import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import type {
  BundleItem,
  CreateOrderInput,
  CreateProductInput,
  Order,
  OrderItem,
  OrderStatus,
  OrderWithItems,
  Product,
  ProductStatus,
  UpdateProductInput,
} from "@/types";
import {
  calculateShippingAll,
  generateOrderCode,
  getDiscountPercent,
  isOnSale,
  slugify,
} from "./format";
import { createSeedDatabase, type LocalDatabaseSchema } from "./seed";
import {
  createSupabaseServiceClient,
  isSupabaseConfigured,
} from "./supabase/server";

export class DbError extends Error {
  statusCode: number;
  code: string;

  constructor(message: string, statusCode = 400, code = "DB_ERROR") {
    super(message);
    this.name = "DbError";
    this.statusCode = statusCode;
    this.code = code;
  }
}

export interface ProductListFilters {
  category?: string;
  size?: string;
  status?: ProductStatus | "all";
  featured?: boolean;
  onSale?: boolean;
  bundle?: boolean;
  search?: string;
  sort?: "newest" | "price_asc" | "price_desc" | "discount";
}

export interface OrderListFilters {
  status?: OrderStatus | "all";
  search?: string;
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// ---------------------------------------------------------------------------
// Local JSON Store Helpers (Persistent Demo Mode when Supabase is not set)
// ---------------------------------------------------------------------------

const LOCAL_DATA_DIR = path.join(process.cwd(), ".local-data");
const LOCAL_DB_PATH = path.join(LOCAL_DATA_DIR, "db.json");

let localWriteQueue: Promise<unknown> = Promise.resolve();

function withLocalLock<T>(fn: () => Promise<T>): Promise<T> {
  const result = localWriteQueue.then(fn, fn);
  localWriteQueue = result.then(
    () => undefined,
    () => undefined
  );
  return result;
}

async function readLocalDb(): Promise<LocalDatabaseSchema> {
  try {
    const raw = await fs.readFile(LOCAL_DB_PATH, "utf8");
    const parsed = JSON.parse(raw) as LocalDatabaseSchema;
    if (
      Array.isArray(parsed.products) &&
      Array.isArray(parsed.orders) &&
      Array.isArray(parsed.order_items)
    ) {
      return {
        products: parsed.products.map((p) =>
          normalizeProductRow(p as unknown as Record<string, unknown>)
        ),
        orders: parsed.orders.map((o) =>
          normalizeOrderRow(o as unknown as Record<string, unknown>)
        ),
        order_items: parsed.order_items,
      };
    }
  } catch {
    // File does not exist yet or is invalid — initialize with curated seed data
  }

  const seed = createSeedDatabase();
  await writeLocalDb(seed);
  return seed;
}

async function writeLocalDb(data: LocalDatabaseSchema): Promise<void> {
  await fs.mkdir(LOCAL_DATA_DIR, { recursive: true });
  const tempPath = `${LOCAL_DB_PATH}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(tempPath, JSON.stringify(data, null, 2), "utf8");
  await fs.rename(tempPath, LOCAL_DB_PATH);
}

function normalizeBundleItems(raw: unknown): BundleItem[] | null {
  if (!Array.isArray(raw) || raw.length === 0) return null;
  const cleaned: BundleItem[] = [];
  for (const item of raw.slice(0, 2)) {
    if (item && typeof item === "object") {
      const rec = item as Record<string, unknown>;
      const title = typeof rec.title === "string" ? rec.title.trim() : "";
      const size = typeof rec.size === "string" ? rec.size.trim() : "";
      const note =
        typeof rec.note === "string" && rec.note.trim().length > 0
          ? rec.note.trim()
          : undefined;
      if (title && size) {
        cleaned.push({
          title,
          size: size as BundleItem["size"],
          ...(note ? { note } : {}),
        });
      }
    }
  }
  return cleaned.length > 0 ? cleaned : null;
}

function normalizeProductRow(row: Record<string, unknown>): Product {
  const priceAll = Math.round(Number(row.price_all) || 0);
  const rawCompare =
    row.compare_at_price_all === null || row.compare_at_price_all === undefined
      ? null
      : Math.round(Number(row.compare_at_price_all));
  const compareAtPriceAll =
    rawCompare !== null && Number.isFinite(rawCompare) && rawCompare > priceAll
      ? rawCompare
      : null;

  const isBundle = Boolean(row.is_bundle);
  const rawBadge =
    typeof row.bundle_badge === "string" && row.bundle_badge.trim().length > 0
      ? row.bundle_badge.trim()
      : null;

  return {
    id: String(row.id),
    title: String(row.title),
    slug: String(row.slug),
    description: String(row.description ?? ""),
    category: row.category as Product["category"],
    size: String(row.size),
    era: String(row.era ?? "1990s"),
    brand: String(row.brand ?? "Archive Vintage"),
    condition: String(row.condition ?? "Excellent"),
    measurements: String(row.measurements ?? ""),
    price_all: priceAll,
    compare_at_price_all: compareAtPriceAll,
    is_bundle: isBundle,
    bundle_badge: isBundle ? rawBadge || "1 + 1 Free" : null,
    bundle_items: isBundle ? normalizeBundleItems(row.bundle_items) : null,
    images: Array.isArray(row.images) ? row.images.map(String) : [],
    status: row.status as ProductStatus,
    featured: Boolean(row.featured),
    quantity: 1,
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  };
}

function makeUniqueSlug(baseSlug: string, existingSlugs: Set<string>): string {
  const cleanBase = slugify(baseSlug) || `piece-${Date.now()}`;
  if (!existingSlugs.has(cleanBase)) return cleanBase;
  let counter = 2;
  while (existingSlugs.has(`${cleanBase}-${counter}`)) {
    counter += 1;
  }
  return `${cleanBase}-${counter}`;
}

function validatePricingAndBundle(params: {
  price_all: number;
  compare_at_price_all: number | null;
  is_bundle: boolean;
  bundle_items: BundleItem[] | null;
}) {
  if (
    params.compare_at_price_all !== null &&
    params.compare_at_price_all <= params.price_all
  ) {
    throw new DbError(
      "Original (compare-at) price must be higher than the sale price.",
      400,
      "INVALID_COMPARE_PRICE"
    );
  }
  if (params.is_bundle) {
    if (
      !params.bundle_items ||
      params.bundle_items.length < 1 ||
      params.bundle_items.length > 2
    ) {
      throw new DbError(
        "Bundle listings must include 1 or 2 pieces.",
        400,
        "INVALID_BUNDLE_ITEMS"
      );
    }
  }
}

function sortProducts(
  items: Product[],
  sort?: ProductListFilters["sort"]
): Product[] {
  const sorted = [...items];
  switch (sort) {
    case "price_asc":
      sorted.sort((a, b) => a.price_all - b.price_all);
      break;
    case "price_desc":
      sorted.sort((a, b) => b.price_all - a.price_all);
      break;
    case "discount":
      sorted.sort((a, b) => {
        const discA = getDiscountPercent(a.price_all, a.compare_at_price_all) ?? 0;
        const discB = getDiscountPercent(b.price_all, b.compare_at_price_all) ?? 0;
        if (discB !== discA) return discB - discA;
        return (
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        );
      });
      break;
    default:
      sorted.sort(
        (a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
      break;
  }
  return sorted;
}

// ---------------------------------------------------------------------------
// PRODUCTS REPOSITORY
// ---------------------------------------------------------------------------

export async function listProducts(
  filters: ProductListFilters = {}
): Promise<Product[]> {
  if (isSupabaseConfigured()) {
    const supabase = createSupabaseServiceClient();
    let query = supabase.from("products").select("*");

    if (filters.category && filters.category !== "all") {
      query = query.eq("category", filters.category);
    }
    if (filters.size && filters.size !== "all") {
      query = query.eq("size", filters.size);
    }
    if (filters.status && filters.status !== "all") {
      query = query.eq("status", filters.status);
    }
    if (typeof filters.featured === "boolean") {
      query = query.eq("featured", filters.featured);
    }
    if (filters.bundle === true) {
      query = query.eq("is_bundle", true);
    } else if (filters.bundle === false) {
      query = query.eq("is_bundle", false);
    }
    if (filters.onSale === true) {
      query = query.not("compare_at_price_all", "is", null);
    }
    if (filters.search && filters.search.trim()) {
      const term = filters.search.trim().replace(/[%_]/g, "");
      query = query.or(
        `title.ilike.%${term}%,brand.ilike.%${term}%,description.ilike.%${term}%,era.ilike.%${term}%,bundle_badge.ilike.%${term}%`
      );
    }

    switch (filters.sort) {
      case "price_asc":
        query = query.order("price_all", { ascending: true });
        break;
      case "price_desc":
        query = query.order("price_all", { ascending: false });
        break;
      default:
        query = query.order("created_at", { ascending: false });
        break;
    }

    const { data, error } = await query;
    if (error) {
      throw new DbError(`Failed to load products: ${error.message}`, 500);
    }

    let items = (data ?? []).map((row) =>
      normalizeProductRow(row as Record<string, unknown>)
    );

    if (filters.onSale === true) {
      items = items.filter((p) => isOnSale(p));
    }
    if (filters.sort === "discount") {
      items = sortProducts(items, "discount");
    }

    return items;
  }

  // Local JSON fallback
  const db = await readLocalDb();
  let items = [...db.products];

  if (filters.category && filters.category !== "all") {
    items = items.filter(
      (p) => p.category.toLowerCase() === filters.category!.toLowerCase()
    );
  }
  if (filters.size && filters.size !== "all") {
    items = items.filter(
      (p) => p.size.toLowerCase() === filters.size!.toLowerCase()
    );
  }
  if (filters.status && filters.status !== "all") {
    items = items.filter((p) => p.status === filters.status);
  }
  if (typeof filters.featured === "boolean") {
    items = items.filter((p) => p.featured === filters.featured);
  }
  if (filters.onSale === true) {
    items = items.filter((p) => isOnSale(p));
  }
  if (filters.bundle === true) {
    items = items.filter((p) => p.is_bundle === true);
  } else if (filters.bundle === false) {
    items = items.filter((p) => p.is_bundle === false);
  }
  if (filters.search && filters.search.trim()) {
    const q = filters.search.trim().toLowerCase();
    items = items.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.era.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        (p.bundle_badge ? p.bundle_badge.toLowerCase().includes(q) : false)
    );
  }

  return sortProducts(items, filters.sort);
}

export async function getProductByIdOrSlug(
  idOrSlug: string
): Promise<Product | null> {
  const key = idOrSlug.trim();
  if (!key) return null;

  if (isSupabaseConfigured()) {
    const supabase = createSupabaseServiceClient();
    const column = UUID_REGEX.test(key) ? "id" : "slug";
    const { data, error } = await supabase
      .from("products")
      .select("*")
      .eq(column, key)
      .maybeSingle();

    if (error) {
      throw new DbError(`Failed to fetch product: ${error.message}`, 500);
    }
    return data ? normalizeProductRow(data as Record<string, unknown>) : null;
  }

  const db = await readLocalDb();
  return db.products.find((p) => p.id === key || p.slug === key) ?? null;
}

export async function createProduct(
  input: CreateProductInput
): Promise<Product> {
  const priceAll = Math.round(input.price_all);
  const compareAtPriceAll =
    input.compare_at_price_all && input.compare_at_price_all > 0
      ? Math.round(input.compare_at_price_all)
      : null;
  const isBundle = Boolean(input.is_bundle);
  const bundleBadge = isBundle
    ? input.bundle_badge?.trim() || "1 + 1 Free"
    : null;
  const bundleItems = isBundle
    ? normalizeBundleItems(input.bundle_items)
    : null;

  validatePricingAndBundle({
    price_all: priceAll,
    compare_at_price_all: compareAtPriceAll,
    is_bundle: isBundle,
    bundle_items: bundleItems,
  });

  if (isSupabaseConfigured()) {
    const supabase = createSupabaseServiceClient();
    const baseSlug = slugify(input.slug || input.title) || `piece-${Date.now()}`;

    const { data: existing } = await supabase
      .from("products")
      .select("slug")
      .ilike("slug", `${baseSlug}%`);
    const existingSet = new Set(
      (existing ?? []).map((r: { slug: string }) => r.slug)
    );
    const uniqueSlug = makeUniqueSlug(baseSlug, existingSet);

    const { data, error } = await supabase
      .from("products")
      .insert({
        title: input.title,
        slug: uniqueSlug,
        description: input.description ?? "",
        category: input.category,
        size: input.size,
        era: input.era || "1990s",
        brand: input.brand || "Archive Vintage",
        condition: input.condition || "Excellent",
        measurements: input.measurements ?? "",
        price_all: priceAll,
        compare_at_price_all: compareAtPriceAll,
        is_bundle: isBundle,
        bundle_badge: bundleBadge,
        bundle_items: bundleItems,
        images: input.images,
        status: input.status ?? "available",
        featured: Boolean(input.featured),
        quantity: 1,
      })
      .select("*")
      .single();

    if (error) {
      throw new DbError(`Failed to create product: ${error.message}`, 500);
    }
    return normalizeProductRow(data as Record<string, unknown>);
  }

  return withLocalLock(async () => {
    const db = await readLocalDb();
    const existingSlugs = new Set(db.products.map((p) => p.slug));
    const uniqueSlug = makeUniqueSlug(input.slug || input.title, existingSlugs);
    const now = new Date().toISOString();

    const product: Product = {
      id: crypto.randomUUID(),
      title: input.title,
      slug: uniqueSlug,
      description: input.description ?? "",
      category: input.category,
      size: input.size,
      era: input.era || "1990s",
      brand: input.brand || "Archive Vintage",
      condition: input.condition || "Excellent",
      measurements: input.measurements ?? "",
      price_all: priceAll,
      compare_at_price_all: compareAtPriceAll,
      is_bundle: isBundle,
      bundle_badge: bundleBadge,
      bundle_items: bundleItems,
      images: input.images,
      status: input.status ?? "available",
      featured: Boolean(input.featured),
      quantity: 1,
      created_at: now,
      updated_at: now,
    };

    db.products.unshift(product);
    await writeLocalDb(db);
    return product;
  });
}

export async function updateProduct(
  id: string,
  input: UpdateProductInput
): Promise<Product | null> {
  if (isSupabaseConfigured()) {
    const supabase = createSupabaseServiceClient();
    const existing = await getProductByIdOrSlug(id);
    if (!existing) return null;

    const nextPriceAll =
      input.price_all !== undefined
        ? Math.round(input.price_all)
        : existing.price_all;
    const nextCompareAtPriceAll =
      input.compare_at_price_all !== undefined
        ? input.compare_at_price_all && input.compare_at_price_all > 0
          ? Math.round(input.compare_at_price_all)
          : null
        : existing.compare_at_price_all;
    const nextIsBundle =
      input.is_bundle !== undefined ? input.is_bundle : existing.is_bundle;
    const nextBundleItems = nextIsBundle
      ? input.bundle_items !== undefined
        ? normalizeBundleItems(input.bundle_items)
        : existing.bundle_items
      : null;
    const nextBundleBadge = nextIsBundle
      ? (input.bundle_badge !== undefined
          ? input.bundle_badge?.trim() || null
          : existing.bundle_badge) || "1 + 1 Free"
      : null;

    validatePricingAndBundle({
      price_all: nextPriceAll,
      compare_at_price_all: nextCompareAtPriceAll,
      is_bundle: nextIsBundle,
      bundle_items: nextBundleItems,
    });

    const updates: Record<string, unknown> = {
      price_all: nextPriceAll,
      compare_at_price_all: nextCompareAtPriceAll,
      is_bundle: nextIsBundle,
      bundle_badge: nextBundleBadge,
      bundle_items: nextBundleItems,
    };

    if (input.title !== undefined) updates.title = input.title;
    if (input.description !== undefined) updates.description = input.description;
    if (input.category !== undefined) updates.category = input.category;
    if (input.size !== undefined) updates.size = input.size;
    if (input.era !== undefined) updates.era = input.era;
    if (input.brand !== undefined) updates.brand = input.brand;
    if (input.condition !== undefined) updates.condition = input.condition;
    if (input.measurements !== undefined) updates.measurements = input.measurements;
    if (input.images !== undefined) updates.images = input.images;
    if (input.status !== undefined) updates.status = input.status;
    if (input.featured !== undefined) updates.featured = input.featured;

    if (input.slug !== undefined) {
      const clean = slugify(input.slug);
      const { data: clash } = await supabase
        .from("products")
        .select("id")
        .eq("slug", clean)
        .neq("id", existing.id)
        .maybeSingle();
      if (clash) {
        throw new DbError("Slug is already used by another product", 409, "SLUG_CONFLICT");
      }
      updates.slug = clean;
    }

    const { data, error } = await supabase
      .from("products")
      .update(updates)
      .eq("id", existing.id)
      .select("*")
      .maybeSingle();

    if (error) {
      throw new DbError(`Failed to update product: ${error.message}`, 500);
    }
    return data ? normalizeProductRow(data as Record<string, unknown>) : null;
  }

  return withLocalLock(async () => {
    const db = await readLocalDb();
    const idx = db.products.findIndex((p) => p.id === id);
    if (idx === -1) return null;

    const current = db.products[idx];
    let nextSlug = current.slug;
    if (input.slug !== undefined) {
      const clean = slugify(input.slug);
      const clash = db.products.find((p) => p.slug === clean && p.id !== id);
      if (clash) {
        throw new DbError("Slug is already used by another product", 409, "SLUG_CONFLICT");
      }
      nextSlug = clean;
    }

    const nextPriceAll =
      input.price_all !== undefined
        ? Math.round(input.price_all)
        : current.price_all;
    const nextCompareAtPriceAll =
      input.compare_at_price_all !== undefined
        ? input.compare_at_price_all && input.compare_at_price_all > 0
          ? Math.round(input.compare_at_price_all)
          : null
        : current.compare_at_price_all;
    const nextIsBundle =
      input.is_bundle !== undefined ? input.is_bundle : current.is_bundle;
    const nextBundleItems = nextIsBundle
      ? input.bundle_items !== undefined
        ? normalizeBundleItems(input.bundle_items)
        : current.bundle_items
      : null;
    const nextBundleBadge = nextIsBundle
      ? (input.bundle_badge !== undefined
          ? input.bundle_badge?.trim() || null
          : current.bundle_badge) || "1 + 1 Free"
      : null;

    validatePricingAndBundle({
      price_all: nextPriceAll,
      compare_at_price_all: nextCompareAtPriceAll,
      is_bundle: nextIsBundle,
      bundle_items: nextBundleItems,
    });

    const updated: Product = {
      ...current,
      title: input.title ?? current.title,
      slug: nextSlug,
      description: input.description ?? current.description,
      category: input.category ?? current.category,
      size: input.size ?? current.size,
      era: input.era ?? current.era,
      brand: input.brand ?? current.brand,
      condition: input.condition ?? current.condition,
      measurements: input.measurements ?? current.measurements,
      price_all: nextPriceAll,
      compare_at_price_all: nextCompareAtPriceAll,
      is_bundle: nextIsBundle,
      bundle_badge: nextBundleBadge,
      bundle_items: nextBundleItems,
      images: input.images ?? current.images,
      status: input.status ?? current.status,
      featured: input.featured ?? current.featured,
      quantity: 1,
      updated_at: new Date().toISOString(),
    };

    db.products[idx] = updated;
    await writeLocalDb(db);
    return updated;
  });
}

export async function deleteProduct(
  id: string
): Promise<{ deleted: boolean }> {
  if (isSupabaseConfigured()) {
    const supabase = createSupabaseServiceClient();
    const { data: linked } = await supabase
      .from("order_items")
      .select("id")
      .eq("product_id", id)
      .limit(1);

    if (linked && linked.length > 0) {
      throw new DbError(
        "This piece is attached to an existing order and cannot be deleted. Mark it as Sold instead.",
        409,
        "PRODUCT_IN_ORDER"
      );
    }

    const { error, count } = await supabase
      .from("products")
      .delete({ count: "exact" })
      .eq("id", id);

    if (error) {
      throw new DbError(`Failed to delete product: ${error.message}`, 500);
    }
    return { deleted: (count ?? 0) > 0 };
  }

  return withLocalLock(async () => {
    const db = await readLocalDb();
    const idx = db.products.findIndex((p) => p.id === id);
    if (idx === -1) return { deleted: false };

    const referenced = db.order_items.some((item) => item.product_id === id);
    if (referenced) {
      throw new DbError(
        "This piece is attached to an existing order and cannot be deleted. Mark it as Sold instead.",
        409,
        "PRODUCT_IN_ORDER"
      );
    }

    db.products.splice(idx, 1);
    await writeLocalDb(db);
    return { deleted: true };
  });
}

// ---------------------------------------------------------------------------
// ORDERS REPOSITORY
// ---------------------------------------------------------------------------

function normalizeOrderRow(row: Record<string, unknown>): Order {
  const totalAll = Math.round(Number(row.total_all) || 0);
  const shippingAll =
    row.shipping_all !== null && row.shipping_all !== undefined
      ? Math.round(Number(row.shipping_all) || 0)
      : 0;
  const subtotalAll =
    row.subtotal_all !== null && row.subtotal_all !== undefined
      ? Math.round(Number(row.subtotal_all) || 0)
      : Math.max(0, totalAll - shippingAll);

  return {
    id: String(row.id),
    order_code: String(row.order_code),
    customer_name: String(row.customer_name),
    customer_phone: String(row.customer_phone),
    city: String(row.city),
    address: String(row.address),
    notes:
      row.notes !== null && row.notes !== undefined && String(row.notes).trim()
        ? String(row.notes)
        : null,
    payment_method: "cod",
    status: row.status as OrderStatus,
    subtotal_all: subtotalAll,
    shipping_all: shippingAll,
    total_all: totalAll,
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  };
}

function assembleOrdersWithItems(
  orders: Order[],
  items: OrderItem[]
): OrderWithItems[] {
  const byOrder = new Map<string, OrderItem[]>();
  for (const item of items) {
    const list = byOrder.get(item.order_id) ?? [];
    list.push(item);
    byOrder.set(item.order_id, list);
  }
  return orders.map((order) => ({
    ...order,
    items: byOrder.get(order.id) ?? [],
  }));
}

export async function listOrders(
  filters: OrderListFilters = {}
): Promise<OrderWithItems[]> {
  if (isSupabaseConfigured()) {
    const supabase = createSupabaseServiceClient();
    let query = supabase
      .from("orders")
      .select("*, order_items(*)")
      .order("created_at", { ascending: false });

    if (filters.status && filters.status !== "all") {
      query = query.eq("status", filters.status);
    }
    if (filters.search && filters.search.trim()) {
      const term = filters.search.trim().replace(/[%_]/g, "");
      query = query.or(
        `order_code.ilike.%${term}%,customer_name.ilike.%${term}%,customer_phone.ilike.%${term}%,city.ilike.%${term}%`
      );
    }

    const { data, error } = await query;
    if (error) {
      throw new DbError(`Failed to load orders: ${error.message}`, 500);
    }

    return (data ?? []).map((row) => {
      const { order_items, ...orderFields } = row as Record<string, unknown> & {
        order_items?: OrderItem[];
      };
      return {
        ...normalizeOrderRow(orderFields),
        items: order_items ?? [],
      };
    });
  }

  const db = await readLocalDb();
  let orders = [...db.orders];

  if (filters.status && filters.status !== "all") {
    orders = orders.filter((o) => o.status === filters.status);
  }
  if (filters.search && filters.search.trim()) {
    const q = filters.search.trim().toLowerCase();
    orders = orders.filter(
      (o) =>
        o.order_code.toLowerCase().includes(q) ||
        o.customer_name.toLowerCase().includes(q) ||
        o.customer_phone.toLowerCase().includes(q) ||
        o.city.toLowerCase().includes(q)
    );
  }

  orders.sort(
    (a, b) =>
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );

  return assembleOrdersWithItems(orders, db.order_items);
}

export async function getOrderById(id: string): Promise<OrderWithItems | null> {
  if (isSupabaseConfigured()) {
    const supabase = createSupabaseServiceClient();
    const { data, error } = await supabase
      .from("orders")
      .select("*, order_items(*)")
      .eq("id", id)
      .maybeSingle();

    if (error) {
      throw new DbError(`Failed to load order: ${error.message}`, 500);
    }
    if (!data) return null;
    const { order_items, ...orderFields } = data as Record<string, unknown> & {
      order_items?: OrderItem[];
    };
    return { ...normalizeOrderRow(orderFields), items: order_items ?? [] };
  }

  const db = await readLocalDb();
  const order = db.orders.find((o) => o.id === id);
  if (!order) return null;
  const items = db.order_items.filter((i) => i.order_id === order.id);
  return { ...order, items };
}

export async function createOrder(
  input: CreateOrderInput
): Promise<OrderWithItems> {
  const uniqueProductIds = Array.from(new Set(input.product_ids));
  if (uniqueProductIds.length === 0) {
    throw new DbError("Your bag is empty.", 400, "EMPTY_CART");
  }

  if (isSupabaseConfigured()) {
    const supabase = createSupabaseServiceClient();
    const orderCode = generateOrderCode();

    const { data: orderId, error } = await supabase.rpc("create_cod_order", {
      p_order_code: orderCode,
      p_customer_name: input.customer_name.trim(),
      p_customer_phone: input.customer_phone.trim(),
      p_city: input.city.trim(),
      p_address: input.address.trim(),
      p_notes: input.notes?.trim() || null,
      p_product_ids: uniqueProductIds,
    });

    if (error) {
      const msg = error.message || "Failed to place order";
      if (msg.includes("PRODUCT_UNAVAILABLE")) {
        throw new DbError(
          msg.replace(/^.*PRODUCT_UNAVAILABLE:\s*/, ""),
          409,
          "PRODUCT_UNAVAILABLE"
        );
      }
      if (msg.includes("PRODUCT_NOT_FOUND")) {
        throw new DbError(
          msg.replace(/^.*PRODUCT_NOT_FOUND:\s*/, ""),
          404,
          "PRODUCT_NOT_FOUND"
        );
      }
      throw new DbError(msg, 500);
    }

    const created = await getOrderById(String(orderId));
    if (!created) {
      throw new DbError("Order created but could not be retrieved.", 500);
    }
    return created;
  }

  // Local JSON atomic COD order creation (1-of-1 lock)
  return withLocalLock(async () => {
    const db = await readLocalDb();

    const selectedProducts: Product[] = [];
    const missingIds: string[] = [];
    const unavailableTitles: string[] = [];

    for (const productId of uniqueProductIds) {
      const found = db.products.find((p) => p.id === productId);
      if (!found) {
        missingIds.push(productId);
      } else if (found.status !== "available") {
        unavailableTitles.push(found.title);
      } else {
        selectedProducts.push(found);
      }
    }

    if (missingIds.length > 0) {
      throw new DbError(
        "One or more pieces in your bag are no longer listed.",
        404,
        "PRODUCT_NOT_FOUND"
      );
    }

    if (unavailableTitles.length > 0) {
      throw new DbError(
        `Already reserved or sold: ${unavailableTitles.join(", ")}`,
        409,
        "PRODUCT_UNAVAILABLE"
      );
    }

    const now = new Date().toISOString();
    const existingCodes = new Set(db.orders.map((o) => o.order_code));
    let orderCode = generateOrderCode();
    while (existingCodes.has(orderCode)) {
      orderCode = generateOrderCode();
    }

    const subtotalAll = selectedProducts.reduce((sum, p) => sum + p.price_all, 0);
    const shippingAll = calculateShippingAll(input.city);
    const totalAll = subtotalAll + shippingAll;
    const orderId = crypto.randomUUID();

    const order: Order = {
      id: orderId,
      order_code: orderCode,
      customer_name: input.customer_name.trim(),
      customer_phone: input.customer_phone.trim(),
      city: input.city.trim(),
      address: input.address.trim(),
      notes: input.notes?.trim() ? input.notes.trim() : null,
      payment_method: "cod",
      status: "pending",
      subtotal_all: subtotalAll,
      shipping_all: shippingAll,
      total_all: totalAll,
      created_at: now,
      updated_at: now,
    };

    const items: OrderItem[] = selectedProducts.map((product) => ({
      id: crypto.randomUUID(),
      order_id: orderId,
      product_id: product.id,
      product_title: product.title,
      product_slug: product.slug,
      product_size: product.size,
      product_image: product.images[0] ?? null,
      price_all: product.price_all,
      compare_at_price_all: product.compare_at_price_all,
      is_bundle: product.is_bundle,
      bundle_badge: product.bundle_badge,
      created_at: now,
    }));

    // Atomically mark all ordered 1-of-1 products as reserved
    const selectedSet = new Set(uniqueProductIds);
    for (const product of db.products) {
      if (selectedSet.has(product.id)) {
        product.status = "reserved";
        product.updated_at = now;
      }
    }

    db.orders.unshift(order);
    db.order_items.push(...items);
    await writeLocalDb(db);

    return { ...order, items };
  });
}

function targetProductStatusForOrderStatus(
  orderStatus: OrderStatus
): ProductStatus {
  switch (orderStatus) {
    case "pending":
      return "reserved";
    case "confirmed":
    case "delivered":
      return "sold";
    case "cancelled":
      return "available";
  }
}

export async function updateOrderStatus(
  id: string,
  nextStatus: OrderStatus
): Promise<OrderWithItems | null> {
  const nextProductStatus = targetProductStatusForOrderStatus(nextStatus);

  if (isSupabaseConfigured()) {
    const supabase = createSupabaseServiceClient();
    const existing = await getOrderById(id);
    if (!existing) return null;

    const productIds = existing.items.map((item) => item.product_id);

    const { error: orderErr } = await supabase
      .from("orders")
      .update({ status: nextStatus })
      .eq("id", id);

    if (orderErr) {
      throw new DbError(`Failed to update order: ${orderErr.message}`, 500);
    }

    if (productIds.length > 0) {
      const { error: prodErr } = await supabase
        .from("products")
        .update({ status: nextProductStatus })
        .in("id", productIds);

      if (prodErr) {
        throw new DbError(
          `Order updated, but failed to sync product statuses: ${prodErr.message}`,
          500
        );
      }
    }

    return getOrderById(id);
  }

  return withLocalLock(async () => {
    const db = await readLocalDb();
    const order = db.orders.find((o) => o.id === id);
    if (!order) return null;

    const now = new Date().toISOString();
    order.status = nextStatus;
    order.updated_at = now;

    const items = db.order_items.filter((i) => i.order_id === order.id);
    const productIds = new Set(items.map((i) => i.product_id));

    for (const product of db.products) {
      if (productIds.has(product.id)) {
        product.status = nextProductStatus;
        product.updated_at = now;
      }
    }

    await writeLocalDb(db);
    return { ...order, items };
  });
}
