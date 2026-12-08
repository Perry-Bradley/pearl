import { redirect } from "next/navigation";
import { AdminDashboardClient } from "@/components/AdminDashboardClient";
import { getAdminSession } from "@/lib/auth";
import { computeSeoHealth } from "@/lib/google";
import { getCategories, getConnections, getProducts, getSettings } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const sess = await getAdminSession();
  if (!sess) {
    redirect("/admin/login/");
  }

  const [settings, products, cats, conn, seoHealth] = await Promise.all([
    getSettings(),
    getProducts(),
    getCategories(),
    getConnections(),
    computeSeoHealth(),
  ]);

  let saStatus = "Not configured";
  if (conn.service_account_json) {
    try {
      const parsed = JSON.parse(conn.service_account_json) as { client_email?: string };
      saStatus = `Configured (${parsed.client_email || "JSON saved"})`;
    } catch {
      saStatus = "Configured (JSON saved)";
    }
  }

  const { admin_password_hash: _pw, cookie_secret: _sec, ...safeSettings } = settings;

  return (
    <AdminDashboardClient
      csrf={sess.csrf}
      initialSettings={safeSettings}
      initialProducts={products}
      pearlCategories={cats.pearl_categories}
      seoHealth={seoHealth}
      connectionsMasked={{
        gsc_property: conn.gsc_property,
        ga4_property_id: conn.ga4_property_id,
        sa_status: saStatus,
      }}
    />
  );
}
