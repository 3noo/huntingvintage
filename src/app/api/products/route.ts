import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { createProduct, DbError, listProducts } from "@/lib/db";
import { createProductSchema } from "@/lib/validators";
import type { ProductStatus } from "@/types";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get("category") ?? undefined;
    const size = searchParams.get("size") ?? undefined;
    const statusParam = searchParams.get("status");
    const featuredParam = searchParams.get("featured");
    const onSaleParam =
      searchParams.get("onSale") ?? searchParams.get("on_sale");
    const bundleParam = searchParams.get("bundle");
    const search = searchParams.get("search") ?? undefined;
    const sortParam = searchParams.get("sort");

    const status =
      statusParam === "available" ||
      statusParam === "reserved" ||
      statusParam === "sold" ||
      statusParam === "all"
        ? (statusParam as ProductStatus | "all")
        : undefined;

    const featured =
      featuredParam === "true"
        ? true
        : featuredParam === "false"
        ? false
        : undefined;

    const onSale = onSaleParam === "true" ? true : undefined;

    const bundle =
      bundleParam === "true"
        ? true
        : bundleParam === "false"
        ? false
        : undefined;

    const sort =
      sortParam === "price_asc" ||
      sortParam === "price_desc" ||
      sortParam === "discount" ||
      sortParam === "newest"
        ? sortParam
        : "newest";

    const products = await listProducts({
      category,
      size,
      status,
      featured,
      onSale,
      bundle,
      search,
      sort,
    });

    return NextResponse.json({ products });
  } catch (error) {
    if (error instanceof DbError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.statusCode }
      );
    }
    return NextResponse.json(
      { error: "Failed to fetch products" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await requireAdmin();
    if (!session) {
      return NextResponse.json(
        { error: "Unauthorized. Admin login required." },
        { status: 401 }
      );
    }

    const body = await request.json();
    const parsed = createProductSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Validation failed",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const product = await createProduct(parsed.data);
    return NextResponse.json({ product }, { status: 201 });
  } catch (error) {
    if (error instanceof DbError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.statusCode }
      );
    }
    return NextResponse.json(
      { error: "Failed to create product" },
      { status: 500 }
    );
  }
}
