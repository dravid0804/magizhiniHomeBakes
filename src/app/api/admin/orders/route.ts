import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-auth";
import { getAdminOrders, updateOrderAdmin } from "@/lib/db";
import type { OrderStatus } from "@/types";

export async function GET() {
  const session = await getAdminSession();
  if (!session.authenticated) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const orders = await getAdminOrders();
    return NextResponse.json({ orders });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load orders." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  const session = await getAdminSession();
  if (!session.authenticated) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const { id, status, admin_notes } = (await request.json()) as {
      id?: string;
      status?: OrderStatus;
      admin_notes?: string;
    };
    if (!id) {
      return NextResponse.json({ error: "Order id is required." }, { status: 400 });
    }
    const updated = await updateOrderAdmin(id, {
      ...(status ? { status } : {}),
      ...(typeof admin_notes === "string" ? { admin_notes } : {}),
    });
    return NextResponse.json({ order: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update order." },
      { status: 500 }
    );
  }
}
