import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "../../../lib/supabase/admin";

// The existing admin panel login in page.tsx is client-side only (a demo
// convenience, not real auth) — nowhere near enough to protect real
// financial data. This route requires a separate shared secret header
// instead. Set ADMIN_API_KEY in .env.local; the admin dashboard sends it
// from a value the operator enters once (see page.tsx dashboard section).
export async function GET(req: NextRequest) {
  const key = req.headers.get("x-admin-key");
  const expected = process.env.ADMIN_API_KEY;

  if (!expected || key !== expected) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data, error } = await supabaseAdmin
    .from("user_cost_summary")
    .select("*")
    .order("total_cost_usd", { ascending: false });

  if (error) {
    console.error("admin/costs error:", error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const totals = (data || []).reduce(
    (acc, row) => {
      acc.cost += Number(row.total_cost_usd) || 0;
      acc.revenue += Number(row.total_revenue_usd) || 0;
      acc.designs += Number(row.designs_generated) || 0;
      return acc;
    },
    { cost: 0, revenue: 0, designs: 0 }
  );

  return NextResponse.json({ rows: data || [], totals });
}
