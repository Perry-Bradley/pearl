import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { PageHeader } from "@/components/PageHeader";
import { buildMetadata, breadcrumbJsonLd, faqJsonLd } from "@/lib/seo";
import { enabledPaymentMethods, joinMethodLabels } from "@/lib/payments";
import { getSettings } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const settings = await getSettings();
  return buildMetadata({
    settings,
    title: "Pearl Buying & Shipping FAQ | Pearl Reserves",
    description:
      "Answers to common questions about buying cultured pearls online, millimeter sizing, grading, CITES shipping rules, and pearl care.",
    path: "/faq/",
  });
}

const buildFaqs = (methods: string) => [
  {
    q: "How does ordering and payment work?",
    a: "Add pieces to your bag, choose your preferred payment method at checkout and submit your order. No payment is taken online. Within one business day we email you a formal invoice with the payment details for your chosen method. Your pieces stay reserved while you complete payment, and they are dispatched once payment clears.",
  },
  {
    q: "Which payment methods do you accept?",
    a: `You can pay by ${methods}. Choose your method at checkout. The payment details are then sent to your email with your invoice. They are never requested or displayed on this website.`,
  },
  {
    q: "Why is payment arranged by email instead of online?",
    a: "Fine pearl orders are often of significant value. Arranging payment directly with our team lets us confirm availability and any import duties before you pay, and means no card details are entered or stored on this website. We will never ask for card numbers by email.",
  },
  {
    q: "Is shipping free?",
    a: "Yes. Every order ships free and fully insured, worldwide, with tracking. Any import duties or taxes charged by your country are confirmed on your invoice before you pay.",
  },
  {
    q: "What is your return policy?",
    a: "You can return any piece within 30 days of delivery, unworn and in its original packaging. Contact us with your order reference to arrange the return; your refund is issued to your original payment method once the piece is received and inspected.",
  },
  {
    q: "Can I change or cancel an order request?",
    a: "Yes. Nothing is charged when you submit an order request. Reply to your confirmation email, quoting your order reference, to change or cancel it before payment.",
  },
  {
    q: "What pearl categories does Pearl Reserves offer?",
    a: "Our catalog spans 9 dedicated categories: Japanese Akoya, Freshwater, Tahitian, White South Sea, Golden South Sea, Edison, Baroque & Keshi, Mabe & Specialty, and Loose Pearls.",
  },
  {
    q: "Are pearl sizes and clasp metals listed on every product?",
    a: "Yes. Every product page displays pearl variety, millimeter range, color/overtone, quality grade, setting metal, SKU, and stock status.",
  },
  {
    q: "Do cultured pearls require CITES permits for international shipping?",
    a: "Standard cultured Akoya, Freshwater, Tahitian, and South Sea pearls (Pinctada and Hyriopsis species) are not CITES-listed. Wild Queen Conch (Aliger gigas) pearls are regulated under CITES Appendix II.",
  },
  {
    q: "How do I clean and store pearl jewelry safely?",
    a: "Apply perfume and hairspray before putting pearls on, wipe with a soft damp microfiber cloth after wearing, store strands flat in a breathable fabric pouch, and never use ultrasonic cleaners.",
  },
];

export default async function FaqPage() {
  const settings = await getSettings();
  const FAQS = buildFaqs(joinMethodLabels(enabledPaymentMethods(settings).filter((m) => m.kind !== "other")));
  const domain = settings.domain.replace(/\/$/, "");

  return (
    <>
      <JsonLd
        data={[
          faqJsonLd(FAQS),
          breadcrumbJsonLd(domain, [
            { name: "Home", path: "/" },
            { name: "FAQ", path: "/faq/" },
          ]),
        ]}
      />
      <PageHeader
        crumb="FAQ"
        eyebrow="Client Care"
        title="Frequently asked questions"
        intro="Clear answers on ordering and payment, pearl types, millimetre sizing, grading, international delivery and care."
      />
      <div className="container-lux py-16 lg:py-24 grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-8 border-t border-[#e4ddd0]">
          {FAQS.map((f, i) => (
            <details key={f.q} className="accordion-item" open={i === 0}>
              <summary>
                <h2 className="font-normal">{f.q}</h2>
              </summary>
              <div className="accordion-body">{f.a}</div>
            </details>
          ))}
        </div>
        <aside className="lg:col-span-4">
          <div className="bg-[#f3eee5] border border-[#e4ddd0] text-[#0e1014] p-8">
            <p className="eyebrow mb-3">Still have a question?</p>
            <p className="font-serif text-2xl mb-6">Our pearl specialists reply personally within one business day.</p>
            <Link href="/contact/" className="btn btn-dark w-full">Contact Concierge</Link>
          </div>
          <Link href="/guides/" className="mt-6 inline-block link-underline">Read all buying guides</Link>
        </aside>
      </div>
    </>
  );
}
