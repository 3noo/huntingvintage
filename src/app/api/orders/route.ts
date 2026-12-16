import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { createOrder, DbError, listOrders } from "@/lib/db";
import { createOrderSchema } from "@/lib/validators";
import type { OrderStatus } from "@/types";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const session = await requireAdmin();
    if (!session) {
      return NextResponse.json(
        { error: "Unauthorized. Admin login required." },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const statusParam = searchParams.get("status");
    const search = searchParams.get("search") ?? undefined;

    const status =
      statusParam === "pending" ||
      statusParam === "confirmed" ||
      statusParam === "delivered" ||
      statusParam === "cancelled" ||
      statusParam === "all"
        ? (statusParam as OrderStatus | "all")
        : undefined;

    const orders = await listOrders({ status, search });
    return NextResponse.json({ orders });
  } catch (error) {
    if (error instanceof DbError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.statusCode }
      );
    }
    return NextResponse.json(
      { error: "Failed to load orders" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = createOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Please check your order details",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const order = await createOrder(parsed.data);
    return NextResponse.json({ order }, { status: 201 });
  } catch (error) {
    if (error instanceof DbError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.statusCode }
      );
    }
    return NextResponse.json(
      { error: "Failed to place order" },
      { status: 500 }
    );
  }
}
