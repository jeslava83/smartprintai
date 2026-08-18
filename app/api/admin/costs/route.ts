import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "../../../lib/supabase/admin";
import { isAuthorizedAdmin } from "../../../lib/admin/auth";

// Real spend and revenue figures, gated on a real admin session — see
// lib/admin/auth.ts for why the old shared-secret header is gone.
export async function GET(req: NextRequest) {
  if (!(await isAuthorizedAdmin(req))) {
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
