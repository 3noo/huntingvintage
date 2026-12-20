export type ProductStatus = "available" | "reserved" | "sold";

export type OrderStatus = "pending" | "confirmed" | "delivered" | "cancelled";

export type ProductCategory =
  | "Jackets"
  | "Jerseys"
  | "Tops"
  | "Shirts"
  | "Bottoms"
  | "Accessories";

export type ProductSize =
  | "XS"
  | "S"
  | "M"
  | "L"
  | "XL"
  | "XXL"
  | "One Size";

export type ProductCondition =
  | "Deadstock"
  | "Excellent"
  | "Very Good"
  | "Good";

export interface BundleItem {
  title: string;
  size: ProductSize;
  note?: string;
}

export interface Product {
  id: string;
  title: string;
  slug: string;
  description: string;
  category: ProductCategory;
  size: ProductSize | string;
  era: string;
  brand: string;
  condition: ProductCondition | string;
  measurements: string;
  /** Price in Albanian Lek (ALL), integer */
  price_all: number;
  /** Original price before discount (ALL), valid when > price_all */
  compare_at_price_all: number | null;
  /** True when this listing is a 2-piece bundle / 1+1 Free drop */
  is_bundle: boolean;
  /** Short badge text, e.g. "1 + 1 Free", "2-Piece Set", "Duo Deal" */
  bundle_badge: string | null;
  /** Up to 2 included pieces when is_bundle is true */
  bundle_items: BundleItem[] | null;
  images: string[];
  status: ProductStatus;
  featured: boolean;
  /** Always 1 for 1-of-1 vintage pieces */
  quantity: 1;
  created_at: string;
  updated_at: string;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string;
  product_title: string;
  product_slug: string;
  product_size: string;
  product_image: string | null;
  price_all: number;
  compare_at_price_all?: number | null;
  is_bundle?: boolean;
  bundle_badge?: string | null;
  created_at: string;
}

export interface Order {
  id: string;
  /** Human-friendly order reference, e.g. HV-2026-0042 */
  order_code: string;
  customer_name: string;
  customer_phone: string;
  city: string;
  address: string;
  notes: string | null;
  payment_method: "cod";
  status: OrderStatus;
  subtotal_all: number;
  shipping_all: number;
  total_all: number;
  created_at: string;
  updated_at: string;
}

export interface OrderWithItems extends Order {
  items: OrderItem[];
}

export interface CreateOrderInput {
  customer_name: string;
  customer_phone: string;
  city: string;
  address: string;
  notes?: string;
  product_ids: string[];
}

export interface CreateProductInput {
  title: string;
  slug?: string;
  description: string;
  category: ProductCategory;
  size: ProductSize | string;
  era: string;
  brand?: string;
  condition: ProductCondition | string;
  measurements?: string;
  price_all: number;
  compare_at_price_all?: number | null;
  is_bundle?: boolean;
  bundle_badge?: string | null;
  bundle_items?: BundleItem[] | null;
  images: string[];
  status?: ProductStatus;
  featured?: boolean;
}

export interface UpdateProductInput {
  title?: string;
  slug?: string;
  description?: string;
  category?: ProductCategory;
  size?: ProductSize | string;
  era?: string;
  brand?: string;
  condition?: ProductCondition | string;
  measurements?: string;
  price_all?: number;
  compare_at_price_all?: number | null;
  is_bundle?: boolean;
  bundle_badge?: string | null;
  bundle_items?: BundleItem[] | null;
  images?: string[];
  status?: ProductStatus;
  featured?: boolean;
}

export interface AdminSession {
  authenticated: boolean;
  email: string | null;
  demoMode: boolean;
}

export const PRODUCT_CATEGORIES: {
  value: ProductCategory;
  label: string;
  labelSq: string;
}[] = [
  { value: "Jackets", label: "Jackets", labelSq: "Xhaketa" },
  { value: "Jerseys", label: "Jerseys", labelSq: "Fanella" },
  { value: "Tops", label: "Tops", labelSq: "Bluza" },
  { value: "Shirts", label: "Shirts", labelSq: "Këmisha" },
  { value: "Bottoms", label: "Bottoms", labelSq: "Pantallona" },
  { value: "Accessories", label: "Accessories", labelSq: "Aksesorë" },
];

export const PRODUCT_SIZES: ProductSize[] = [
  "XS",
  "S",
  "M",
  "L",
  "XL",
  "XXL",
  "One Size",
];

export const PRODUCT_CONDITIONS: ProductCondition[] = [
  "Deadstock",
  "Excellent",
  "Very Good",
  "Good",
];

export const PRODUCT_STATUSES: ProductStatus[] = [
  "available",
  "reserved",
  "sold",
];

export const ORDER_STATUSES: OrderStatus[] = [
  "pending",
  "confirmed",
  "delivered",
  "cancelled",
];
