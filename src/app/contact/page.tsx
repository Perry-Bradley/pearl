import { Clock, Mail, MapPin, Phone } from "lucide-react";
import { ContactForm } from "@/components/ContactForm";
import { JsonLd } from "@/components/JsonLd";
import { PageHeader } from "@/components/PageHeader";
import { publicValue } from "@/lib/format";
import { buildMetadata, breadcrumbJsonLd, orgAndWebsiteJsonLd } from "@/lib/seo";
import { getSettings } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const settings = await getSettings();
  return buildMetadata({
    settings,
    title: "Contact Pearl Reserves | Pearl Specialists & Bespoke Orders",
    description:
      "Contact a Pearl Reserves pearl specialist for bespoke strand lengths, loose-pearl matching, order questions and international delivery support.",
    path: "/contact/",
  });
}

export default async function ContactPage() {
  const settings = await getSettings();
  const domain = settings.domain.replace(/\/$/, "");
  const email = publicValue(settings.business_email);
  const phone = publicValue(settings.business_phone);
  const address = publicValue(settings.business_address);
  const hours = publicValue(settings.business_hours);

  const details = [
    email && { icon: Mail, label: "Email", value: email, href: `mailto:${email}` },
    phone && { icon: Phone, label: "Telephone", value: phone, href: `tel:${phone}` },
    address && { icon: MapPin, label: "Address", value: address },
    hours && { icon: Clock, label: "Concierge hours", value: hours },
  ].filter(Boolean) as { icon: typeof Mail; label: string; value: string; href?: string }[];

  return (
    <>
      <JsonLd
        data={[
          ...orgAndWebsiteJsonLd(settings),
          { "@context": "https://schema.org", "@type": "ContactPage", name: "Contact Pearl Reserves", url: `${domain}/contact/` },
          breadcrumbJsonLd(domain, [
            { name: "Home", path: "/" },
            { name: "Contact", path: "/contact/" },
          ]),
        ]}
      />
      <PageHeader
        crumb="Contact"
        eyebrow="Client Concierge"
        title="Speak with a pearl specialist"
        intro="Whether you are choosing a first strand, matching loose pearls for a commission or arranging an international delivery, our team will reply personally within one business day."
      />
      <div className="container-lux py-16 lg:py-24 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16">
        <div className="lg:col-span-4 space-y-10">
          {details.map(({ icon: Icon, label, value, href }) => (
            <div key={label} className="flex gap-4">
              <Icon className="w-5 h-5 text-[#8c6e3b] shrink-0 mt-1" strokeWidth={1.4} />
              <div>
                <p className="eyebrow mb-1">{label}</p>
                {href ? (
                  <a href={href} className="font-serif text-xl text-[#0e1014] hover:text-[#8c6e3b] break-all">{value}</a>
                ) : (
                  <p className="font-serif text-xl text-[#0e1014]">{value}</p>
                )}
              </div>
            </div>
          ))}
          <div className="border-t border-[#e4ddd0] pt-8">
            <p className="eyebrow mb-3">We can help with</p>
            <ul className="space-y-2 text-sm text-[#45484f]">
              <li>Custom necklace lengths and clasp upgrades</li>
              <li>Loose-pearl matching for rings, pendants and earrings</li>
              <li>Gift selection and presentation</li>
              <li>International delivery, customs and CITES questions</li>
              <li>Invoices, payment and order updates</li>
            </ul>
          </div>
        </div>
        <div className="lg:col-span-8">
          <ContactForm />
        </div>
      </div>
    </>
  );
}
