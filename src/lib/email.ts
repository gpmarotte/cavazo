import "server-only";

import { getTranslations } from "next-intl/server";

import { formatPrice } from "./format";

/**
 * Transactional email delivery.
 *
 * Vercel functions cannot send email themselves, so this uses **Resend**'s
 * HTTPS API (`https://api.resend.com/emails`). Resend is a good fit for
 * Vercel: no SMTP connection to keep open, a single API key, a free tier of
 * 3,000 emails/month, and a Vercel Marketplace integration that injects
 * `RESEND_API_KEY` automatically.
 *
 * Delivery is deliberately behind this module so the provider can be swapped
 * (Postmark, Brevo, Amazon SES, …) without touching the signup flow.
 *
 * Without `RESEND_API_KEY` the function logs the message to the server console
 * in development (so the flow is testable locally) and reports failure in
 * production, where silently skipping a verification email would lock users
 * out.
 */

const RESEND_ENDPOINT = "https://api.resend.com/emails";

type SendEmailInput = {
  to: string;
  subject: string;
  html: string;
  text: string;
};

type SendEmailResult = {
  ok: boolean;
  reason?: "notConfigured" | "providerError";
};

function getFromAddress(): string {
  // Resend requires the sender's domain to be verified in their dashboard.
  // `onboarding@resend.dev` works out of the box but only delivers to the
  // Resend account owner, so it must not be used in production.
  return process.env.EMAIL_FROM ?? "Cavazo <onboarding@resend.dev>";
}

/**
 * Absolute base URL used to build links inside emails.
 *
 * Priority:
 * 1. `APP_URL` — set this to your custom domain.
 * 2. `VERCEL_URL` — the current deployment (preview or production).
 * 3. `VERCEL_PROJECT_PRODUCTION_URL` — stable production domain.
 * 4. localhost fallback for local development.
 */
export function getAppBaseUrl(): string {
  const explicit = process.env.APP_URL;
  if (explicit) {
    return explicit.replace(/\/$/, "");
  }

  if (process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL}`;
  }

  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  }

  return "http://localhost:3000";
}

async function sendEmail({
  to,
  subject,
  html,
  text,
}: SendEmailInput): Promise<SendEmailResult> {
  const apiKey = process.env.RESEND_API_KEY;

  if (!apiKey) {
    if (process.env.NODE_ENV !== "production") {
      console.info(
        `[email] RESEND_API_KEY is not set; would have sent "${subject}" to ${to}:\n${text}`
      );
      return { ok: true };
    }
    console.error("[email] RESEND_API_KEY is not set; cannot send email.");
    return { ok: false, reason: "notConfigured" };
  }

  try {
    const response = await fetch(RESEND_ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ from: getFromAddress(), to, subject, html, text }),
    });

    if (!response.ok) {
      console.error(
        `[email] Resend responded with ${response.status}: ${await response.text()}`
      );
      return { ok: false, reason: "providerError" };
    }

    return { ok: true };
  } catch (error) {
    console.error("[email] Failed to reach Resend:", error);
    return { ok: false, reason: "providerError" };
  }
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

type VerificationEmailInput = {
  to: string;
  name: string;
  url: string;
  locale: string;
};

/**
 * Sends the "confirm your email" message with a single-use link. The caller
 * has already stored the token; this function only renders and delivers.
 */
export async function sendVerificationEmail({
  to,
  name,
  url,
  locale,
}: VerificationEmailInput): Promise<SendEmailResult> {
  const safeName = escapeHtml(name);
  const isSpanish = locale === "es";

  const subject = isSpanish
    ? "Confirma tu correo — Cavazo"
    : "Confirm your email — Cavazo";

  const intro = isSpanish
    ? `Hola ${safeName}, gracias por registrarte en Cavazo. Confirma tu correo para elegir tu contraseña y activar tu cuenta.`
    : `Hi ${safeName}, thanks for signing up for Cavazo. Confirm your email to choose your password and activate your account.`;

  const cta = isSpanish ? "Confirmar correo" : "Confirm email";

  const footer = isSpanish
    ? "El enlace vence en 24 horas. Si no creaste una cuenta, puedes ignorar este correo."
    : "This link expires in 24 hours. If you did not create an account, you can ignore this email.";

  const html = `<!doctype html>
<html lang="${isSpanish ? "es" : "en"}">
  <body style="margin:0;padding:24px;background:#f6f4f5;font-family:system-ui,-apple-system,Segoe UI,sans-serif;color:#2b2b2b;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;margin:0 auto;background:#ffffff;border-radius:12px;padding:32px;">
      <tr><td>
        <h1 style="margin:0 0 16px;font-size:22px;">Cavazo</h1>
        <p style="margin:0 0 24px;line-height:1.55;">${intro}</p>
        <p style="margin:0 0 24px;">
          <a href="${escapeHtml(url)}" style="display:inline-block;background:#7b1e3a;color:#ffffff;text-decoration:none;padding:12px 20px;border-radius:8px;font-weight:600;">${cta}</a>
        </p>
        <p style="margin:0 0 24px;font-size:13px;color:#666;line-height:1.5;">${footer}</p>
        <p style="margin:0;font-size:12px;color:#999;word-break:break-all;">${escapeHtml(url)}</p>
      </td></tr>
    </table>
  </body>
</html>`;

  const text = `${intro}\n\n${url}\n\n${footer}`;

  return sendEmail({ to, subject, html, text });
}

type ExistingAccountEmailInput = {
  to: string;
  locale: string;
};

/**
 * Sent when someone tries to sign up with an email that already has an
 * account. Keeps the signup response identical (no account enumeration) while
 * still telling the real owner what happened.
 */
export async function sendExistingAccountEmail({
  to,
  locale,
}: ExistingAccountEmailInput): Promise<SendEmailResult> {
  const isSpanish = locale === "es";
  const subject = isSpanish
    ? "Ya tienes una cuenta — Cavazo"
    : "You already have an account — Cavazo";
  const text = isSpanish
    ? "Alguien intentó registrarse en Cavazo con este correo, pero ya existe una cuenta. Si fuiste tú, inicia sesión con tu contraseña."
    : "Someone tried to sign up for Cavazo with this email, but an account already exists. If that was you, sign in with your password.";

  return sendEmail({
    to,
    subject,
    text,
    html: `<p style="font-family:system-ui,sans-serif;line-height:1.55;">${text}</p>`,
  });
}

type OrderEmailBase = {
  to: string;
  name: string;
  locale: string;
  brandName: string;
  orderNumber: string;
  orderUrl: string;
  currency: string;
};

type OrderItemLine = {
  name: string;
  qty: number;
};

function renderOrderEmail({
  locale,
  brandName,
  title,
  intro,
  itemsHtml,
  orderUrl,
  footer,
  ctaLabel,
}: {
  locale: string;
  brandName: string;
  title: string;
  intro: string;
  itemsHtml: string;
  orderUrl: string;
  footer: string;
  ctaLabel: string;
}): string {
  return `<!doctype html>
<html lang="${escapeHtml(locale)}">
  <body style="margin:0;padding:24px;background:#f6f4f5;font-family:system-ui,-apple-system,Segoe UI,sans-serif;color:#2b2b2b;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;margin:0 auto;background:#ffffff;border-radius:12px;padding:32px;">
      <tr><td>
        <h1 style="margin:0 0 8px;font-size:22px;">${escapeHtml(brandName)}</h1>
        <h2 style="margin:0 0 16px;font-size:18px;">${escapeHtml(title)}</h2>
        <p style="margin:0 0 24px;line-height:1.55;">${intro}</p>
        ${itemsHtml}
        <p style="margin:0 0 24px;">
          <a href="${escapeHtml(orderUrl)}" style="display:inline-block;background:#7b1e3a;color:#ffffff;text-decoration:none;padding:12px 20px;border-radius:8px;font-weight:600;">${escapeHtml(ctaLabel)}</a>
        </p>
        <p style="margin:0 0 24px;font-size:13px;color:#666;line-height:1.5;">${footer}</p>
        <p style="margin:0;font-size:12px;color:#999;word-break:break-all;">${escapeHtml(orderUrl)}</p>
      </td></tr>
    </table>
  </body>
</html>`;
}

/** Sent to the customer right after an order is placed. */
export async function sendOrderConfirmationEmail({
  to,
  name,
  locale,
  brandName,
  orderNumber,
  orderUrl,
  currency,
  items,
  total,
}: OrderEmailBase & {
  items: OrderItemLine[];
  total: string;
}): Promise<SendEmailResult> {
  const t = await getTranslations({ locale, namespace: "OrderEmail" });
  const subject = t("confirmationSubject", { number: orderNumber, brand: brandName });
  const intro = t("confirmationIntro", { name, number: orderNumber });
  const footer = t("footer", { brand: brandName });
  const cta = t("cta");

  const itemLines = items.map((item) =>
    t("item", { qty: item.qty, name: item.name })
  );
  const itemsHtml = `<p style="margin:0 0 8px;font-weight:600;">${escapeHtml(t("itemsHeading"))}</p>
        <ul style="margin:0 0 16px;padding-left:20px;line-height:1.6;">${itemLines
          .map((line) => `<li>${escapeHtml(line)}</li>`)
          .join("")}</ul>
        <p style="margin:0 0 24px;font-weight:600;">${escapeHtml(t("total"))}: ${escapeHtml(formatPrice(total, locale, currency))}</p>`;

  const html = renderOrderEmail({
    locale,
    brandName,
    title: t("confirmationTitle"),
    intro: escapeHtml(intro),
    itemsHtml,
    ctaLabel: cta,
    orderUrl,
    footer: escapeHtml(footer),
  });

  const text = [
    intro,
    "",
    t("itemsHeading"),
    ...itemLines,
    "",
    `${t("total")}: ${formatPrice(total, locale, currency)}`,
    "",
    `${cta}: ${orderUrl}`,
    "",
    footer,
  ].join("\n");

  return sendEmail({ to, subject, html, text });
}

/** Sent to the customer when an admin changes the order's status. */
export async function sendOrderStatusEmail({
  to,
  name,
  locale,
  brandName,
  orderNumber,
  orderUrl,
  status,
}: OrderEmailBase & {
  status: string;
}): Promise<SendEmailResult> {
  const t = await getTranslations({ locale, namespace: "OrderEmail" });
  const tStatus = await getTranslations({ locale, namespace: "OrderStatus" });
  const statusLabel = tStatus(status as "PENDING");

  const subject = t("statusSubject", {
    number: orderNumber,
    status: statusLabel,
    brand: brandName,
  });
  const intro = t("statusIntro", {
    name,
    number: orderNumber,
    status: statusLabel,
  });
  const footer = t("footer", { brand: brandName });
  const cta = t("cta");

  const html = renderOrderEmail({
    locale,
    brandName,
    title: t("statusTitle"),
    intro: escapeHtml(intro),
    itemsHtml: "",
    ctaLabel: cta,
    orderUrl,
    footer: escapeHtml(footer),
  });

  const text = [intro, "", `${cta}: ${orderUrl}`, "", footer].join("\n");

  return sendEmail({ to, subject, html, text });
}
