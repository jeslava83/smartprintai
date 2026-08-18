import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "../../../lib/supabase/admin";
import { isAuthorizedAdmin } from "../../../lib/admin/auth";
import { presentOrderForAdmin } from "../../../lib/orders/redact";

// Every order with the customer's name, address and phone — gated on a real
// admin session (see lib/admin/auth.ts). This is the most sensitive read in
// the app; nothing here is reachable without being signed in as an address
// on the ADMIN_EMAILS allowlist.
export async function GET(req: NextRequest) {
  if (!(await isAuthorizedAdmin(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data, error } = await supabaseAdmin
    .from("orders")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("admin/orders error:", error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // The bucket is private, so the panel's download links have to be
  // signed or they 400 on click.
  const orders = await Promise.all((data || []).map((o) => presentOrderForAdmin(o)));
  return NextResponse.json({ orders });
}
