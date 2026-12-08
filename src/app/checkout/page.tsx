import type { Metadata } from "next";
import { CheckoutClient } from "@/components/CheckoutClient";
import { publicValue } from "@/lib/format";
import { enabledPaymentMethods, toPublicMethods } from "@/lib/payments";
import { getSettings } from "@/lib/store";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { absolute: "Secure Checkout | Pearl Reserves" },
  robots: { index: false, follow: false },
};

export default async function CheckoutPage() {
  const settings = await getSettings();
  return (
    <CheckoutClient
      methods={toPublicMethods(enabledPaymentMethods(settings))}
      concierge={{
        email: publicValue(settings.business_email),
        phone: publicValue(settings.business_phone),
      }}
    />
  );
}
