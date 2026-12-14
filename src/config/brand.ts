export interface BrandPhone {
  raw: string;
  display: string;
  telHref: string;
  whatsappNumber: string;
}

function makePhone(raw10: string): BrandPhone {
  const digits = raw10.replace(/\D/g, "").slice(-10);
  return {
    raw: digits,
    display: `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`,
    telHref: `tel:+91${digits}`,
    whatsappNumber: `91${digits}`,
  };
}

export const BRAND = {
  name: "Magizhini Home Bakes",
  shortName: "Magizhini",
  tagline: "The place where real healthy snacks are made",
  logoPath: "/brand/logo.png",
  phones: [makePhone("9952236728"), makePhone("8270559986")] as const,
  primaryPhone: makePhone("9952236728"),
  secondaryPhone: makePhone("8270559986"),
  instagram: {
    handle: "magizhini_home_bakes",
    url: "https://instagram.com/magizhini_home_bakes",
  },
  fssai: {
    number: "22426505000495",
    badgeText: "FSSAI Licensed • 22426505000495",
  },
  // Read from environment variable on server, safe placeholder fallback
  ownerEmail: process.env.OWNER_EMAIL || "owner@example.com",
  location: {
    addressLine1: "Home Kitchen Studio, Garden Enclave",
    city: "Coimbatore",
    state: "Tamil Nadu",
    pinCode: "641001",
    fullAddress: "Home Kitchen Studio, Garden Enclave, Coimbatore, Tamil Nadu (Exact pickup pin shared on confirmation)",
    openingHours: "Mon – Sat: 9:00 AM – 7:30 PM | Sun: Pre-orders only",
    mapEmbedQuery: "Coimbatore,Tamil+Nadu",
  },
  defaultWhatsappMessage:
    "Hi Magizhini Home Bakes, I'd like to know more about your healthy bakes and place an order.",
  footerPromise: "Made with love. No preservatives.",
} as const;

export function buildWhatsAppUrl(message: string = BRAND.defaultWhatsappMessage, phoneIndex: 0 | 1 = 0): string {
  const target = BRAND.phones[phoneIndex];
  return `https://wa.me/${target.whatsappNumber}?text=${encodeURIComponent(message)}`;
}

export function buildCustomerWhatsAppUrl(phone10OrIntl: string, message: string): string {
  const digits = phone10OrIntl.replace(/\D/g, "");
  const normalized = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}
