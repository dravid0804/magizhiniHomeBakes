import fs from "node:fs/promises";
import path from "node:path";
import { Resend } from "resend";
import { BRAND, buildCustomerWhatsAppUrl } from "@/config/brand";
import type { Order } from "@/types";
import { formatINR } from "@/lib/utils";

function isResendConfigured(): boolean {
  const key = process.env.RESEND_API_KEY;
  return Boolean(key && key.startsWith("re_") && !key.includes("your_resend"));
}

function escapeHtml(str: string): string {
  return str
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function buildOwnerOrderHtml(order: Order): string {
  const waConfirmMsg = `Hi ${order.customer_name}, thank you for your order request ${order.order_code} with ${BRAND.name}! We received your request and are calling/messaging to confirm availability and delivery details.`;
  const waUrl = buildCustomerWhatsAppUrl(order.phone, waConfirmMsg);
  const telUrl = `tel:+91${order.phone.replace(/\D/g, "").slice(-10)}`;
  const mailtoUrl = `mailto:${encodeURIComponent(order.email)}?subject=${encodeURIComponent(
    `Re: Your ${BRAND.name} Order ${order.order_code}`
  )}`;

  const itemRows = order.items
    .map(
      (item) => `
      <tr>
        <td style="padding:10px 12px;border-bottom:1px solid #e6d5b8;color:#211103;">
          <strong>${escapeHtml(item.name)}</strong><br/>
          <span style="font-size:12px;color:#6b4226;">${escapeHtml(item.variantLabel)}</span>
          ${item.notes ? `<br/><em style="font-size:12px;color:#9b4d3e;">Note: ${escapeHtml(item.notes)}</em>` : ""}
        </td>
        <td style="padding:10px 12px;border-bottom:1px solid #e6d5b8;text-align:center;color:#211103;">${item.quantity}</td>
        <td style="padding:10px 12px;border-bottom:1px solid #e6d5b8;text-align:right;color:#211103;">${formatINR(item.unitPrice)}</td>
        <td style="padding:10px 12px;border-bottom:1px solid #e6d5b8;text-align:right;font-weight:700;color:#211103;">${formatINR(item.lineTotal)}</td>
      </tr>`
    )
    .join("");

  return `
  <div style="background:#3A2110;padding:28px 16px;font-family:Georgia,serif;">
    <div style="max-width:640px;margin:0 auto;background:#F8F0D9;border-radius:18px;border:2px dashed #C98D3C;overflow:hidden;">
      <div style="background:#241308;padding:22px 24px;text-align:center;color:#F8F0D9;">
        <p style="margin:0;font-size:12px;letter-spacing:2px;text-transform:uppercase;color:#E3AA52;">New Order Request</p>
        <h1 style="margin:6px 0 4px;font-size:24px;color:#F8F0D9;">${escapeHtml(BRAND.name)}</h1>
        <p style="margin:0;font-size:14px;color:#E2CFA8;">Order Code: <strong style="color:#E3AA52;">${escapeHtml(order.order_code)}</strong></p>
      </div>
      <div style="padding:24px;font-family:Arial,sans-serif;color:#211103;line-height:1.55;">
        <h2 style="margin:0 0 10px;font-size:17px;color:#3A2110;border-bottom:1px solid #d7c099;padding-bottom:6px;">Customer Details</h2>
        <p style="margin:4px 0;"><strong>Name:</strong> ${escapeHtml(order.customer_name)}</p>
        <p style="margin:4px 0;"><strong>Phone:</strong> +91 ${escapeHtml(order.phone)}</p>
        <p style="margin:4px 0;"><strong>Email:</strong> ${escapeHtml(order.email)}</p>
        <p style="margin:4px 0;"><strong>Fulfillment:</strong> ${order.delivery_type === "delivery" ? "Home Delivery" : "Kitchen Pickup"}</p>
        <p style="margin:4px 0;"><strong>Preferred Slot:</strong> ${escapeHtml(order.preferred_date)} • ${escapeHtml(order.preferred_slot)}</p>
        <p style="margin:4px 0;"><strong>Address:</strong> ${escapeHtml(order.address.line1)}${
    order.address.line2 ? ", " + escapeHtml(order.address.line2) : ""
  }, ${escapeHtml(order.address.city)}, ${escapeHtml(order.address.state)} – ${escapeHtml(order.address.pinCode)}</p>
        ${
          order.notes
            ? `<p style="margin:10px 0;padding:10px 12px;background:#efe2c4;border-left:4px solid #D07D67;border-radius:6px;"><strong>Customer Notes:</strong> ${escapeHtml(order.notes)}</p>`
            : ""
        }

        <div style="margin:18px 0;text-align:center;">
          <a href="${telUrl}" style="display:inline-block;margin:4px 6px;padding:10px 18px;background:#3A2110;color:#F8F0D9;text-decoration:none;border-radius:999px;font-weight:bold;font-size:13px;">Call Customer</a>
          <a href="${waUrl}" style="display:inline-block;margin:4px 6px;padding:10px 18px;background:#4F6D3F;color:#F8F0D9;text-decoration:none;border-radius:999px;font-weight:bold;font-size:13px;">WhatsApp Customer</a>
          <a href="${mailtoUrl}" style="display:inline-block;margin:4px 6px;padding:10px 18px;background:#C98D3C;color:#211103;text-decoration:none;border-radius:999px;font-weight:bold;font-size:13px;">Reply via Email</a>
        </div>

        <h2 style="margin:18px 0 8px;font-size:17px;color:#3A2110;">Order Summary</h2>
        <table style="width:100%;border-collapse:collapse;background:#fffaf0;border-radius:10px;overflow:hidden;">
          <thead>
            <tr style="background:#3A2110;color:#F8F0D9;font-size:13px;">
              <th style="padding:10px 12px;text-align:left;">Item</th>
              <th style="padding:10px 12px;text-align:center;">Qty</th>
              <th style="padding:10px 12px;text-align:right;">Price</th>
              <th style="padding:10px 12px;text-align:right;">Total</th>
            </tr>
          </thead>
          <tbody>
            ${itemRows}
          </tbody>
          <tfoot>
            <tr>
              <td colspan="3" style="padding:12px;text-align:right;font-weight:bold;font-size:16px;color:#3A2110;">Estimated Subtotal</td>
              <td style="padding:12px;text-align:right;font-weight:bold;font-size:16px;color:#3A2110;">${formatINR(order.total)}</td>
            </tr>
          </tfoot>
        </table>
      </div>
      <div style="background:#241308;padding:14px 20px;text-align:center;color:#E2CFA8;font-size:12px;">
        ${escapeHtml(BRAND.fssai.badgeText)} • ${escapeHtml(BRAND.footerPromise)}
      </div>
    </div>
  </div>`;
}

function buildCustomerConfirmationHtml(order: Order): string {
  const itemLines = order.items
    .map(
      (i) =>
        `<li style="margin:4px 0;">${escapeHtml(i.name)} (${escapeHtml(i.variantLabel)}) × ${i.quantity} — <strong>${formatINR(i.lineTotal)}</strong></li>`
    )
    .join("");

  return `
  <div style="background:#3A2110;padding:28px 16px;font-family:Arial,sans-serif;">
    <div style="max-width:580px;margin:0 auto;background:#F8F0D9;border-radius:18px;border:2px dashed #C98D3C;overflow:hidden;">
      <div style="background:#241308;padding:20px 24px;text-align:center;color:#F8F0D9;">
        <h1 style="margin:0;font-size:22px;font-family:Georgia,serif;">${escapeHtml(BRAND.name)}</h1>
        <p style="margin:4px 0 0;font-size:13px;color:#E3AA52;">${escapeHtml(BRAND.tagline)}</p>
      </div>
      <div style="padding:24px;color:#211103;line-height:1.6;">
        <p style="font-size:16px;">Hi <strong>${escapeHtml(order.customer_name)}</strong>,</p>
        <p>Thank you for your order request! We received your request and will call or WhatsApp you shortly to confirm batch availability, exact delivery charges, and your slot.</p>
        <div style="background:#efe2c4;padding:14px 16px;border-radius:12px;margin:16px 0;">
          <p style="margin:0 0 6px;"><strong>Order Code:</strong> ${escapeHtml(order.order_code)}</p>
          <p style="margin:0 0 6px;"><strong>Preferred Date & Slot:</strong> ${escapeHtml(order.preferred_date)} (${escapeHtml(order.preferred_slot)})</p>
          <p style="margin:0;"><strong>Estimated Subtotal:</strong> ${formatINR(order.total)}</p>
        </div>
        <h3 style="margin:14px 0 6px;color:#3A2110;">Items Requested</h3>
        <ul style="padding-left:18px;margin:0 0 16px;">${itemLines}</ul>
        <p style="font-size:13px;color:#5C3820;">Need to update anything? Call or WhatsApp us on ${BRAND.phones.map((p) => p.display).join(" / ")}.</p>
      </div>
      <div style="background:#241308;padding:12px 20px;text-align:center;color:#E2CFA8;font-size:12px;">
        ${escapeHtml(BRAND.fssai.badgeText)} • ${escapeHtml(BRAND.footerPromise)}
      </div>
    </div>
  </div>`;
}

async function saveLocalEmailPreview(payload: {
  type: "order" | "contact";
  subject: string;
  to: string;
  html: string;
}) {
  try {
    const previewPath = path.join(process.cwd(), "data", "last-emails.json");
    await fs.mkdir(path.dirname(previewPath), { recursive: true });
    let list: unknown[] = [];
    try {
      list = JSON.parse(await fs.readFile(previewPath, "utf-8")) as unknown[];
    } catch {
      list = [];
    }
    list.unshift({ ...payload, sentAt: new Date().toISOString() });
    await fs.writeFile(
      previewPath,
      JSON.stringify(list.slice(0, 20), null, 2),
      "utf-8"
    );
  } catch {
    // Non-fatal in read-only environments
  }
}

export async function sendOrderEmails(
  order: Order
): Promise<{ mode: "resend" | "preview"; ownerEmailId?: string }> {
  const ownerEmail = process.env.OWNER_EMAIL || BRAND.ownerEmail;
  const fromEmail =
    process.env.RESEND_FROM_EMAIL || `${BRAND.name} <onboarding@resend.dev>`;

  const ownerHtml = buildOwnerOrderHtml(order);
  const customerHtml = buildCustomerConfirmationHtml(order);

  if (!isResendConfigured()) {
    await saveLocalEmailPreview({
      type: "order",
      subject: `New Order Request ${order.order_code} — ${order.customer_name}`,
      to: ownerEmail,
      html: ownerHtml,
    });
    return { mode: "preview" };
  }

  const resend = new Resend(process.env.RESEND_API_KEY);

  const [ownerResult] = await Promise.all([
    resend.emails.send({
      from: fromEmail,
      to: [ownerEmail],
      replyTo: order.email,
      subject: `New Order Request ${order.order_code} — ${order.customer_name} (${formatINR(order.total)})`,
      html: ownerHtml,
    }),
    resend.emails.send({
      from: fromEmail,
      to: [order.email],
      subject: `We received your order request (${order.order_code}) — ${BRAND.name}`,
      html: customerHtml,
    }),
  ]);

  if (ownerResult.error) {
    throw new Error(ownerResult.error.message);
  }

  return { mode: "resend", ownerEmailId: ownerResult.data?.id };
}

export async function sendContactEmail(input: {
  name: string;
  phone: string;
  email: string;
  subject: string;
  message: string;
}): Promise<{ mode: "resend" | "preview" }> {
  const ownerEmail = process.env.OWNER_EMAIL || BRAND.ownerEmail;
  const fromEmail =
    process.env.RESEND_FROM_EMAIL || `${BRAND.name} <onboarding@resend.dev>`;

  const html = `
    <div style="background:#3A2110;padding:24px;font-family:Arial,sans-serif;">
      <div style="max-width:580px;margin:0 auto;background:#F8F0D9;border-radius:16px;padding:24px;color:#211103;border:2px dashed #C98D3C;">
        <h2 style="margin-top:0;color:#3A2110;">New Contact Inquiry — ${escapeHtml(BRAND.name)}</h2>
        <p><strong>Name:</strong> ${escapeHtml(input.name)}</p>
        <p><strong>Phone:</strong> +91 ${escapeHtml(input.phone)}</p>
        <p><strong>Email:</strong> ${escapeHtml(input.email)}</p>
        <p><strong>Subject:</strong> ${escapeHtml(input.subject)}</p>
        <div style="background:#efe2c4;padding:14px;border-radius:10px;margin-top:12px;">
          ${escapeHtml(input.message).replace(/\n/g, "<br/>")}
        </div>
      </div>
    </div>
  `;

  if (!isResendConfigured()) {
    await saveLocalEmailPreview({
      type: "contact",
      subject: `Contact: ${input.subject}`,
      to: ownerEmail,
      html,
    });
    return { mode: "preview" };
  }

  const resend = new Resend(process.env.RESEND_API_KEY);
  const res = await resend.emails.send({
    from: fromEmail,
    to: [ownerEmail],
    replyTo: input.email,
    subject: `[Contact] ${input.subject} — ${input.name}`,
    html,
  });

  if (res.error) throw new Error(res.error.message);
  return { mode: "resend" };
}

/*
 * ============================================================================
 * EMAILJS FALLBACK (for use if no custom domain is verified in Resend yet)
 * ============================================================================
 * If you want to trigger emails via EmailJS REST API from the server without
 * a verified Resend sending domain:
 *
 * 1. Create a free EmailJS account at https://www.emailjs.com/
 * 2. Add EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, EMAILJS_PUBLIC_KEY, and
 *    EMAILJS_PRIVATE_KEY to .env.local
 * 3. Call https://api.emailjs.com/api/v1.0/email/send with:
 *    {
 *      service_id: process.env.EMAILJS_SERVICE_ID,
 *      template_id: process.env.EMAILJS_TEMPLATE_ID,
 *      user_id: process.env.EMAILJS_PUBLIC_KEY,
 *      accessToken: process.env.EMAILJS_PRIVATE_KEY,
 *      template_params: {
 *        order_code: order.order_code,
 *        customer_name: order.customer_name,
 *        customer_phone: order.phone,
 *        customer_email: order.email,
 *        reply_to: order.email,
 *        order_html: buildOwnerOrderHtml(order)
 *      }
 *    }
 */
