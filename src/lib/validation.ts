import { z } from "zod";
import { getTodayIsoDate } from "@/lib/utils";

export const indianPhoneSchema = z
  .string()
  .trim()
  .transform((v) => v.replace(/[\s\-+]/g, "").replace(/^91(?=\d{10}$)/, ""))
  .refine((v) => /^[6-9]\d{9}$/.test(v), {
    message: "Please enter a valid 10-digit Indian mobile number (starting with 6–9).",
  });

export const pinCodeSchema = z
  .string()
  .trim()
  .refine((v) => /^\d{6}$/.test(v), {
    message: "Please enter a valid 6-digit PIN code.",
  });

export const orderItemSchema = z.object({
  productId: z.string().min(1),
  slug: z.string().min(1),
  name: z.string().min(1),
  variantLabel: z.string().min(1),
  unitPrice: z.number().positive(),
  quantity: z.number().int().min(1).max(50),
  lineTotal: z.number().positive(),
  pricingType: z.enum(["fixed", "per_kg"]).optional(),
  weightKg: z.number().min(0.1).max(50).optional(),
  pricePerKg: z.number().positive().optional(),
  notes: z.string().max(300).optional(),
  image: z.string().optional(),
});

export const orderCheckoutSchema = z.object({
  customer_name: z.string().trim().min(2, "Please enter your full name.").max(100),
  phone: indianPhoneSchema,
  email: z.string().trim().email("Please enter a valid email address."),
  delivery_type: z.enum(["delivery", "pickup"]),
  address: z.object({
    line1: z.string().trim().min(4, "Address line 1 is required.").max(160),
    line2: z.string().trim().max(160).optional(),
    city: z.string().trim().min(2, "City is required.").max(80),
    state: z.string().trim().min(2, "State is required.").max(80),
    pinCode: pinCodeSchema,
  }),
  preferred_date: z
    .string()
    .min(1, "Please select a preferred date.")
    .refine((val) => val >= getTodayIsoDate(), {
      message: "Preferred date cannot be in the past.",
    }),
  preferred_slot: z.enum([
    "Morning (9:00 AM – 12:00 PM)",
    "Afternoon (12:00 PM – 4:00 PM)",
    "Evening (4:00 PM – 7:30 PM)",
  ]),
  notes: z.string().trim().max(600).optional(),
  consent: z.literal(true, {
    message: "Please confirm that the owner will contact you to confirm the order.",
  }),
  items: z.array(orderItemSchema).min(1, "Your basket is empty."),
  website: z.string().max(0).optional(),
});

export type OrderCheckoutInput = z.infer<typeof orderCheckoutSchema>;

export const reviewSubmitSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name.").max(80),
  rating: z.number().int().min(1).max(5),
  comment: z
    .string()
    .trim()
    .min(10, "Please share at least a sentence (10+ characters).")
    .max(600),
  product_id: z.string().nullable().optional(),
  website: z.string().max(0).optional(),
});

export const contactSubmitSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name.").max(100),
  phone: indianPhoneSchema,
  email: z.string().trim().email("Please enter a valid email address."),
  subject: z.string().trim().min(3, "Please enter a brief subject.").max(120),
  message: z.string().trim().min(10, "Please enter your message (10+ characters).").max(1200),
  website: z.string().max(0).optional(),
});

export const productUpsertSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(2, "Name is required").max(120),
  slug: z.string().trim().min(2, "Slug is required").max(140),
  short_description: z.string().trim().min(5, "Short description is required").max(220),
  description: z.string().trim().min(10, "Full description is required").max(3000),
  price: z.number().positive("Price must be greater than 0"),
  pricing_type: z.enum(["fixed", "per_kg"]).default("fixed"),
  price_per_kg: z.number().nonnegative().max(100000).nullable().optional(),
  variants: z
    .array(
      z.object({
        label: z.string().min(1),
        price: z.number().positive(),
        weight: z.string().optional(),
      })
    )
    .default([]),
  category_id: z.string().min(1, "Select at least one category"),
  category_ids: z.array(z.string().min(1)).default([]),
  tags: z.array(z.string()).default([]),
  ingredients: z.string().trim().min(2, "Ingredients are required").max(1200),
  allergens: z.string().trim().min(2, "Allergens info is required").max(600),
  shelf_life: z.string().trim().min(2, "Shelf life is required").max(350),
  serving_size: z.string().trim().min(2, "Serving size is required").max(250),
  how_its_made: z.string().trim().max(1200).optional(),
  customisation_notes: z.string().trim().max(600).optional(),
  is_featured: z.boolean().default(false),
  is_available: z.boolean().default(true),
  is_published: z.boolean().default(true),
  is_archived: z.boolean().default(false),
  sort_order: z.number().int().default(0),
  seo_title: z.string().trim().max(160).optional(),
  seo_description: z.string().trim().max(320).optional(),
  images: z
    .array(
      z.object({
        id: z.string().optional(),
        url: z.string().min(1),
        alt: z.string().default("Magizhini Home Bakes product"),
        sort_order: z.number().int().default(0),
      })
    )
    .default([]),
}).superRefine((val, ctx) => {
  if (val.pricing_type === "per_kg" && (!val.price_per_kg || val.price_per_kg <= 0)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["price_per_kg"],
      message: "Price per kg must be greater than ₹0 when sold by weight.",
    });
  }
});

export const categoryUpsertSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(2, "Category name is required").max(80),
  slug: z.string().trim().min(2, "Slug is required").max(90),
  sort_order: z.number().int().default(0),
  description: z.string().trim().max(300).default(""),
  icon: z.string().trim().max(40).default(""),
  color: z.string().trim().max(30).default(""),
  is_visible: z.boolean().default(true),
});

export const tagUpsertSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(2, "Tag name is required").max(50),
  slug: z.string().trim().min(2, "Slug is required").max(60),
  color: z.string().trim().max(30).default(""),
  is_visible: z.boolean().default(true),
  sort_order: z.number().int().default(0),
});
