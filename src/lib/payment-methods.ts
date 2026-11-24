/**
 * Readable labels for an order's `paymentMethod`. kelas-api stores DOKU's notification `channel.id`
 * (falling back to `service.id`), plus "FREE" for 100%-coupon orders. Values listed by the backend agent
 * for kelas-api PR #18; anything unknown still gets a tidy generic label.
 */

import { api } from "./api.js";
import type { PaymentMethod, PaymentMethodGroup } from "./types.js";

const EXACT: Record<string, string> = {
  FREE: "Gratis (kupon)",
  QRIS: "QRIS",
  QRIS_DOKU: "QRIS",
  VIRTUAL_ACCOUNT: "Virtual Account",
  CREDIT_CARD: "Kartu kredit/debit",
  KARTU_KREDIT_INDONESIA: "Kartu Kredit Indonesia",
  GOOGLE_PAY: "Google Pay",
  JENIUS_PAY: "Jenius Pay",
  OCTO_CLICKS: "OCTO Clicks",
  PERMATA_NET: "PermataNet",
  EPAY_BRI: "e-Pay BRI",
  KLIKPAY_BCA: "BCA KlikPay",
  DANAMON_ONLINE_BANKING: "Danamon Online Banking",
  ONLINE_TO_OFFLINE_ALFA: "Alfamart",
  ONLINE_TO_OFFLINE_INDOMARET: "Indomaret",
};

const BANKS: Record<string, string> = {
  BCA: "BCA",
  BANK_MANDIRI: "Mandiri",
  MANDIRI: "Mandiri",
  BANK_SYARIAH_MANDIRI: "BSI",
  BRI: "BRI",
  BNI: "BNI",
  DOKU: "DOKU",
  BANK_PERMATA: "Permata",
  BANK_CIMB: "CIMB Niaga",
  CIMB: "CIMB Niaga",
  BANK_DANAMON: "Danamon",
  BTN: "BTN",
  BNC: "Bank Neo Commerce",
  BSS: "Bank Sahabat Sampoerna",
  BJB: "bjb",
  BANK_BJB: "bjb",
  SINARMAS: "Sinarmas",
  MAYBANK: "Maybank",
  BPD_BALI: "BPD Bali",
  BANK_OCBC: "OCBC",
  ALLO: "Allo Bank",
};

const WALLETS: Record<string, string> = {
  OVO: "OVO",
  SHOPEE_PAY: "ShopeePay",
  SHOPEEPAY: "ShopeePay",
  DANA: "DANA",
  LINKAJA: "LinkAja",
  DOKU: "DOKU Wallet",
  ISAKU: "i.saku",
};

const titleCase = (s: string) =>
  s
    .toLowerCase()
    .split("_")
    .filter(Boolean)
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join(" ");

export function paymentMethodLabel(
  code: string | null | undefined,
): string | null {
  if (!code) return null;
  const c = code.trim().toUpperCase();
  if (EXACT[c]) return EXACT[c];
  if (c.startsWith("VIRTUAL_ACCOUNT_")) {
    const bank = c.slice("VIRTUAL_ACCOUNT_".length);
    return `Virtual Account ${BANKS[bank] ?? titleCase(bank)}`;
  }
  if (c.startsWith("EMONEY_")) {
    const wallet = c.slice("EMONEY_".length);
    return WALLETS[wallet] ?? titleCase(wallet);
  }
  if (c.startsWith("DIRECT_DEBIT_")) {
    const bank = c.slice("DIRECT_DEBIT_".length);
    return `Direct Debit ${BANKS[bank] ?? titleCase(bank)}`;
  }
  if (c.startsWith("ONLINE_TO_OFFLINE_"))
    return titleCase(c.slice("ONLINE_TO_OFFLINE_".length));
  return titleCase(c);
}

// ── methods offered at checkout (GET /payment-methods) ──

export const PAYMENT_GROUPS: Record<PaymentMethodGroup, string> = {
  VA: "Virtual Account",
  QRIS: "QRIS",
  EWALLET: "E-wallet",
  RETAIL: "Gerai retail",
  CARD: "Kartu kredit/debit",
};

let methods: Promise<PaymentMethod[]> | null = null;

/** Cached for the page's lifetime (the API caches it 60 s too); a failed load is retried next call. */
export function loadPaymentMethods(): Promise<PaymentMethod[]> {
  methods ??= api<PaymentMethod[]>("/payment-methods", { auth: false }).catch(
    (err) => {
      methods = null;
      throw err;
    },
  );
  return methods;
}

/** Keeps the API's order, both of groups and within them. */
export function groupPaymentMethods(list: PaymentMethod[]) {
  const groups = new Map<PaymentMethodGroup, PaymentMethod[]>();
  for (const m of list)
    groups.set(m.group, [...(groups.get(m.group) ?? []), m]);
  return [...groups].map(([group, items]) => ({
    group,
    label: PAYMENT_GROUPS[group] ?? group,
    items,
  }));
}
