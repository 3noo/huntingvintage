import { z } from "zod";

export const productCategorySchema = z.enum([
  "Jackets",
  "Jerseys",
  "Tops",
  "Shirts",
  "Bottoms",
  "Accessories",
]);

export const productSizeSchema = z.enum([
  "XS",
  "S",
  "M",
  "L",
  "XL",
  "XXL",
  "One Size",
]);

export const productStatusSchema = z.enum(["available", "reserved", "sold"]);

export const orderStatusSchema = z.enum([
  "pending",
  "confirmed",
  "delivered",
  "cancelled",
]);

export const bundleItemSchema = z.object({
  title: z.string().trim().min(1, "Bundle piece title is required").max(160),
  size: productSizeSchema,
  note: z
    .string()
    .trim()
    .max(200)
    .optional()
    .transform((v) => (v && v.length > 0 ? v : undefined)),
});

const optionalCompareAtPriceSchema = z.preprocess((val) => {
  if (val === "" || val === null || val === undefined || val === 0 || val === "0") {
    return null;
  }
  const num = Number(val);
  return Number.isNaN(num) ? val : num;
}, z.number().int("Original price must be a whole number in Lekë").min(100).max(5000000).nullable());

const optionalBundleBadgeSchema = z.preprocess((val) => {
  if (val === null || val === undefined) return null;
  if (typeof val === "string") {
    const trimmed = val.trim();
    return trimmed.length > 0 ? trimmed : null;
  }
  return val;
}, z.string().max(60, "Bundle badge must be 60 characters or fewer").nullable());

export const createProductSchema = z
  .object({
    title: z.string().trim().min(2, "Title must be at least 2 characters").max(160),
    slug: z.string().trim().max(120).optional(),
    description: z.string().trim().max(4000).default(""),
    category: productCategorySchema,
    size: z.string().trim().min(1, "Size is required").max(40),
    era: z.string().trim().min(1, "Era is required").max(40).default("1990s"),
    brand: z.string().trim().max(80).optional().default("Archive Vintage"),
    condition: z.string().trim().min(1, "Condition is required").max(80).default("Excellent"),
    measurements: z.string().trim().max(500).optional().default(""),
    price_all: z.coerce
      .number()
      .int("Price must be a whole number in Lekë")
      .min(100, "Price must be at least 100 Lekë")
      .max(5000000),
    compare_at_price_all: optionalCompareAtPriceSchema.optional().default(null),
    is_bundle: z.boolean().optional().default(false),
    bundle_badge: optionalBundleBadgeSchema.optional().default(null),
    bundle_items: z
      .array(bundleItemSchema)
      .max(2, "Bundles can include at most 2 pieces")
      .nullable()
      .optional()
      .default(null),
    images: z
      .array(z.string().trim().min(1))
      .min(1, "At least one product photo is required")
      .max(12),
    status: productStatusSchema.optional().default("available"),
    featured: z.boolean().optional().default(false),
  })
  .superRefine((data, ctx) => {
    if (
      data.compare_at_price_all !== null &&
      data.compare_at_price_all <= data.price_all
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["compare_at_price_all"],
        message: "Original (compare-at) price must be higher than the sale price",
      });
    }

    if (data.is_bundle) {
      if (!data.bundle_items || data.bundle_items.length < 1) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["bundle_items"],
          message: "Bundle listings must include 1 or 2 pieces",
        });
      }
    }
  });

export const updateProductSchema = z
  .object({
    title: z.string().trim().min(2).max(160).optional(),
    slug: z.string().trim().min(2).max(120).optional(),
    description: z.string().trim().max(4000).optional(),
    category: productCategorySchema.optional(),
    size: z.string().trim().min(1).max(40).optional(),
    era: z.string().trim().min(1).max(40).optional(),
    brand: z.string().trim().max(80).optional(),
    condition: z.string().trim().min(1).max(80).optional(),
    measurements: z.string().trim().max(500).optional(),
    price_all: z.coerce.number().int().min(100).max(5000000).optional(),
    compare_at_price_all: optionalCompareAtPriceSchema.optional(),
    is_bundle: z.boolean().optional(),
    bundle_badge: optionalBundleBadgeSchema.optional(),
    bundle_items: z
      .array(bundleItemSchema)
      .max(2, "Bundles can include at most 2 pieces")
      .nullable()
      .optional(),
    images: z.array(z.string().trim().min(1)).min(1).max(12).optional(),
    status: productStatusSchema.optional(),
    featured: z.boolean().optional(),
  })
  .superRefine((data, ctx) => {
    if (Object.keys(data).length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "At least one field must be provided to update",
      });
    }
    if (
      data.price_all !== undefined &&
      data.compare_at_price_all !== undefined &&
      data.compare_at_price_all !== null &&
      data.compare_at_price_all <= data.price_all
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["compare_at_price_all"],
        message: "Original (compare-at) price must be higher than the sale price",
      });
    }
    if (
      data.is_bundle === true &&
      data.bundle_items !== undefined &&
      (!data.bundle_items || data.bundle_items.length < 1)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["bundle_items"],
        message: "Bundle listings must include 1 or 2 pieces",
      });
    }
  });

export const createOrderSchema = z.object({
  customer_name: z
    .string()
    .trim()
    .min(2, "Full name is required (Emri i plotë)")
    .max(120),
  customer_phone: z
    .string()
    .trim()
    .min(7, "Valid WhatsApp phone number is required")
    .max(30)
    .regex(/^[+\d\s\-()]{7,30}$/, "Enter a valid phone number (e.g. +355 69 XXX XXXX)"),
  city: z.string().trim().min(2, "City is required (Qyteti)").max(80),
  address: z
    .string()
    .trim()
    .min(4, "Delivery address is required (Adresa)")
    .max(400),
  notes: z.string().trim().max(600).optional().default(""),
  product_ids: z
    .array(z.string().trim().min(1))
    .min(1, "Your bag is empty")
    .max(20)
    .transform((ids) => Array.from(new Set(ids))),
});

export const updateOrderStatusSchema = z.object({
  status: orderStatusSchema,
});

export const adminLoginSchema = z.object({
  email: z.string().trim().email("Valid email is required"),
  password: z.string().min(1, "Password is required"),
});
