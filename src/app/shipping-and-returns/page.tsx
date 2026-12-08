import Link from "next/link";
import { PackageCheck, RotateCcw, ShieldCheck, Truck } from "lucide-react";
import { JsonLd } from "@/components/JsonLd";
import { PageHeader } from "@/components/PageHeader";
import { RETURN_DAYS } from "@/lib/policies";
import { buildMetadata, breadcrumbJsonLd, faqJsonLd, orgAndWebsiteJsonLd } from "@/lib/seo";
import { getSettings } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const settings = await getSettings();
  return buildMetadata({
    settings,
    title: "Free Shipping & 30-Day Returns | Pearl Reserves",
    description:
      "Every Pearl Reserves order ships free and fully insured worldwide, with tracking. Return any piece within 30 days of delivery. Here is how it works.",
    path: "/shipping-and-returns/",
  });
}

const POINTS = [
  { icon: Truck, title: "Free worldwide shipping", body: "Every order ships free, with tracking, to your door." },
  { icon: ShieldCheck, title: "Fully insured", body: "Your pearls are insured for their full value until you sign for them." },
  { icon: PackageCheck, title: "Inspected before dispatch", body: "Each piece is checked against its listed size, grade and metal before it leaves us." },
  { icon: RotateCcw, title: `${RETURN_DAYS}-day returns`, body: `Not right? Return it within ${RETURN_DAYS} days of delivery.` },
];

const FAQS = [
  {
    q: "How much does shipping cost?",
    a: "Nothing. Shipping is free and fully insured on every order, to every country we deliver to, with tracking.",
  },
  {
    q: "When will my order ship?",
    a: "Your pearls are inspected, packaged and dispatched once payment clears. We email your tracking number the same day it ships.",
  },
  {
    q: "Will I pay import duties?",
    a: "Some countries charge import duties or taxes on jewelry. Where they apply, we confirm them on your invoice before you pay, so there are no surprises on delivery. Our international delivery and CITES guide explains the rules for each pearl species.",
  },
  {
    q: `How do I return a piece within ${RETURN_DAYS} days?`,
    a: `Email us within ${RETURN_DAYS} days of delivery, quoting your order reference. We reply with return instructions. The piece must be unworn, unaltered and in its original packaging.`,
  },
  {
    q: "When is my refund issued?",
    a: "Once the returned piece arrives and passes inspection, we refund it to your original payment method and email you to confirm.",
  },
  {
    q: "Can bespoke pieces be returned?",
    a: "Pieces made or restrung to your own specification, such as a custom strand length or a matched set of loose pearls, are made for you alone and cannot be returned unless they arrive damaged or do not match the agreed specification.",
  },
];

export default async function ShippingReturnsPage() {
  const settings = await getSettings();
  const domain = settings.domain.replace(/\/$/, "");
  return (
    <>
      <JsonLd
        data={[
          ...orgAndWebsiteJsonLd(settings),
          faqJsonLd(FAQS),
          breadcrumbJsonLd(domain, [
            { name: "Home", path: "/" },
            { name: "Shipping & Returns", path: "/shipping-and-returns/" },
          ]),
        ]}
      />
      <PageHeader
        crumb="Shipping & Returns"
        eyebrow="Client Care"
        title="Free insured shipping & 30-day returns"
        intro="Every piece travels free and fully insured, and you have 30 days from delivery to be sure it is the one."
      />
      <div className="container-lux py-16 lg:py-24">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px bg-[#e4ddd0] border border-[#e4ddd0]">
          {POINTS.map(({ icon: Icon, title, body }) => (
            <div key={title} className="bg-[#fbf9f5] p-8">
              <Icon className="w-6 h-6 text-[#8c6e3b]" strokeWidth={1.3} />
              <h2 className="font-serif text-2xl text-[#0e1014] mt-5">{title}</h2>
              <p className="text-sm text-[#5d5c57] mt-2 leading-relaxed">{body}</p>
            </div>
          ))}
        </div>

        <div className="max-w-3xl mx-auto mt-20">
          <h2 className="font-serif text-4xl text-[#0e1014] mb-8 text-center">Questions about delivery &amp; returns</h2>
          <div className="border-t border-[#e4ddd0]">
            {FAQS.map((f) => (
              <details key={f.q} className="accordion-item">
                <summary className="!text-lg">{f.q}</summary>
                <div className="accordion-body !text-sm">{f.a}</div>
              </details>
            ))}
          </div>
          <p className="text-sm text-[#5d5c57] mt-10 text-center">
            Shipping internationally? Read our{" "}
            <Link href="/guides/pearl-import-permits-cites-and-customs/" className="underline underline-offset-2">
              international delivery &amp; CITES guide
            </Link>
            , or{" "}
            <Link href="/contact/" className="underline underline-offset-2">
              contact a specialist
            </Link>
            .
          </p>
        </div>
      </div>
    </>
  );
}
