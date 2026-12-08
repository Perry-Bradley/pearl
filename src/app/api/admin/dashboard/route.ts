import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { computeSeoHealth, fetchGa4Dashboard, fetchGscDashboard } from "@/lib/google";
import { getConnections } from "@/lib/store";

export async function GET() {
  const sess = await getAdminSession();
  if (!sess) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const conn = await getConnections();
  const [gsc, ga4, seo] = await Promise.all([
    fetchGscDashboard(conn.service_account_json, conn.gsc_property),
    fetchGa4Dashboard(conn.service_account_json, conn.ga4_property_id),
    computeSeoHealth(),
  ]);
  return NextResponse.json({ gsc, ga4, seo });
}
