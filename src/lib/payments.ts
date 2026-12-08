/**
 * Payment methods offered at checkout. No payment is taken on the website: the customer picks a method
 * and receives the payment details by email. Methods are editable in Admin → Payments (stored in
 * settings.payment_methods); DEFAULT_PAYMENT_METHODS is used until the admin saves a list.
 */
export type PaymentKind = "bank" | "card" | "wallet" | "online" | "other";

export interface PaymentMethod {
  id: string;
  label: string;
  /** One-line description shown at checkout. */
  hint: string;
  kind: PaymentKind;
  enabled: boolean;
  /** Optional payment details (e.g. bank account, PayPal address) emailed to the client after ordering. Never shown on the site. */
  instructions?: string;
}

/** Public-safe subset sent to the browser. */
export type PublicPaymentMethod = Pick<PaymentMethod, "id" | "label" | "hint" | "kind">;

export const PAYMENT_KINDS: { value: PaymentKind; label: string }[] = [
  { value: "bank", label: "Bank transfer" },
  { value: "card", label: "Card" },
  { value: "wallet", label: "Mobile wallet" },
  { value: "online", label: "Online payment service" },
  { value: "other", label: "Other" },
];

export const DEFAULT_PAYMENT_METHODS: PaymentMethod[] = [
  { id: "bank_transfer", label: "Bank wire transfer", hint: "International or domestic wire. Recommended for high-value orders.", kind: "bank", enabled: true },
  { id: "ach", label: "ACH / local bank transfer", hint: "Low-cost domestic transfer for US clients. Local transfer details for other countries on request.", kind: "bank", enabled: true },
  { id: "card_link", label: "Credit or debit card", hint: "Visa, Mastercard or American Express through a one-time encrypted payment link.", kind: "card", enabled: true },
  { id: "wallet_link", label: "Apple Pay / Google Pay", hint: "Pay from your phone through the same secure payment link.", kind: "wallet", enabled: true },
  { id: "paypal", label: "PayPal", hint: "We send a PayPal invoice to your email address.", kind: "online", enabled: true },
  { id: "zelle", label: "Zelle", hint: "US bank accounts only. Our Zelle details are sent with your invoice.", kind: "online", enabled: true },
  { id: "wise", label: "Wise international transfer", hint: "Low-fee multi-currency transfer, ideal outside the US.", kind: "online", enabled: true },
  { id: "specialist", label: "Discuss with a specialist", hint: "Not sure yet? We will contact you to arrange the payment that suits you best.", kind: "other", enabled: true },
];

export function resolvePaymentMethods(settings?: { payment_methods?: PaymentMethod[] } | null): PaymentMethod[] {
  const list = settings?.payment_methods;
  return Array.isArray(list) && list.length > 0 ? list : DEFAULT_PAYMENT_METHODS;
}

export function enabledPaymentMethods(settings?: { payment_methods?: PaymentMethod[] } | null): PaymentMethod[] {
  return resolvePaymentMethods(settings).filter((m) => m.enabled);
}

export function toPublicMethods(list: PaymentMethod[]): PublicPaymentMethod[] {
  return list.map(({ id, label, hint, kind }) => ({ id, label, hint, kind }));
}

/** Human-readable "Bank wire, PayPal or Zelle" style list. */
export function joinMethodLabels(list: { label: string }[]): string {
  const labels = list.map((m) => m.label);
  if (labels.length <= 1) return labels.join("");
  return `${labels.slice(0, -1).join(", ")} or ${labels[labels.length - 1]}`;
}

function slugId(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 40);
}

/** Validates an admin-submitted list. Returns the cleaned list or an error message. */
export function sanitizePaymentMethods(input: unknown): PaymentMethod[] | string {
  if (!Array.isArray(input)) return "Payment methods must be a list.";
  if (input.length > 30) return "Too many payment methods (max 30).";
  const kinds = PAYMENT_KINDS.map((k) => k.value);
  const seen = new Set<string>();
  const out: PaymentMethod[] = [];
  for (const raw of input as Record<string, unknown>[]) {
    const label = String(raw?.label ?? "").trim().slice(0, 60);
    if (!label) return "Every payment method needs a name.";
    let id = slugId(String(raw?.id ?? "") || label);
    if (!id) id = `method_${out.length + 1}`;
    while (seen.has(id)) id = `${id}_2`;
    seen.add(id);
    const kind = kinds.includes(raw?.kind as PaymentKind) ? (raw.kind as PaymentKind) : "other";
    out.push({
      id,
      label,
      hint: String(raw?.hint ?? "").trim().slice(0, 180),
      kind,
      enabled: raw?.enabled !== false,
      instructions: String(raw?.instructions ?? "").trim().slice(0, 1500) || undefined,
    });
  }
  if (!out.some((m) => m.enabled)) return "At least one payment method must be enabled.";
  return out;
}
