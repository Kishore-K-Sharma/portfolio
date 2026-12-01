'use server'

import { z } from 'zod'
import nodemailer from 'nodemailer'
import { encode as escapeHtml } from 'html-entities'
import { headers } from 'next/headers';
import { isRateLimited } from '@/lib/rate-limit';
import { verifyTurnstile } from '@/lib/turnstile';
import { stripHeaderNewlines } from '@/lib/mail-headers';
import { failure, settleAfter, type ContactFormState } from '@/lib/contact-response';
import { siteConfig } from '@/config/site';

const contactFormSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100),
  email: z.string().email('Invalid email address').max(254),
  message: z.string().min(10, 'Message must be at least 10 characters').max(5000),
});

export type { ContactFormState };

async function getClientIp(): Promise<string> {
  const h = await headers();
  // Vercel sets this from the real connection and clients cannot override it.
  // Prefer it over x-forwarded-for, whose first entry a client can spoof on
  // hosts that append rather than overwrite, getting a fresh rate-limit
  // bucket per request.
  const vercel = h.get('x-vercel-forwarded-for');
  if (vercel) return vercel.split(',')[0].trim();
  const forwarded = h.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim();
  return h.get('x-real-ip') ?? 'unknown';
}

export async function submitContactForm(
  _prevState: ContactFormState,
  formData: FormData,
): Promise<ContactFormState> {
  // Every exit path below is padded to the same floor before returning — see
  // settleAfter() for why identical text alone is not enough.
  const startedAt = Date.now();
  const ip = await getClientIp();

  if (await isRateLimited(ip)) {
    await settleAfter(startedAt);
    return failure('rate_limited');
  }

  const turnstileToken = formData.get('cf-turnstile-response');
  const turnstile = await verifyTurnstile(
    typeof turnstileToken === 'string' ? turnstileToken : null,
    ip,
  );
  if (!turnstile.ok) {
    await settleAfter(startedAt);
    return failure(turnstile.reason);
  }

  const validatedFields = contactFormSchema.safeParse({
    name: formData.get('name'),
    email: formData.get('email'),
    message: formData.get('message'),
  });

  if (!validatedFields.success) {
    // Field-level errors stay specific: they describe the caller's own input
    // and reveal nothing about the backend. Still padded so the shape of a
    // rejection never reads differently on the clock.
    await settleAfter(startedAt);
    return {
      errors: validatedFields.error.flatten().fieldErrors,
      message: 'Please correct the errors and try again.',
      success: false,
    };
  }

  const { name, email, message } = validatedFields.data;

  // ── Nodemailer via Gmail SMTP ──────────────────────────────────────────────
  const gmailUser = process.env.GMAIL_USER;
  const gmailAppPassword = process.env.GMAIL_APP_PASSWORD;

  if (!gmailUser || !gmailAppPassword) {
    if (process.env.NODE_ENV === 'production') {
      // Never report success we cannot deliver on: a misconfigured deployment
      // would silently drop every inquiry while the sender believes it sent.
      // The caller gets the same generic failure as every other branch — a
      // distinct "temporarily unavailable" would advertise, to anyone probing,
      // exactly when mail delivery is broken. The submission body is PII and
      // never reaches the log.
      await settleAfter(startedAt);
      return failure('mail_not_configured');
    }
    // Dev fallback — no credentials configured locally. Log metadata only.
    console.log('📬 [DEV] Contact form submission (Gmail not configured):', {
      name,
      email,
      messageLength: message.length,
    });
    return {
      message: "Thank you for reaching out! I'll get back to you soon.",
      success: true,
      errors: undefined,
    };
  }

  const headerSafeName = stripHeaderNewlines(name);
  const safeName = escapeHtml(headerSafeName);
  const safeEmail = escapeHtml(email);
  const safeMessage = escapeHtml(message);

  try {
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: gmailUser,
        pass: gmailAppPassword,
      },
      // Bound every stage of the SMTP conversation. An unbounded attempt lets
      // a stalled upstream turn a delivery failure into a visibly slow
      // response, which re-opens by the clock the branch distinction that the
      // shared failure message closes.
      connectionTimeout: 5_000,
      greetingTimeout: 5_000,
      socketTimeout: 10_000,
      // The message is built entirely from validated fields; no file or URL
      // references are ever resolved on our behalf.
      disableFileAccess: true,
      disableUrlAccess: true,
    });

    const siteUrl = siteConfig.baseUrl;
    const displayUrl = siteUrl.replace(/^https?:\/\//, '').replace(/\/$/, '');
    const submittedAt = new Date().toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      dateStyle: 'medium',
      timeStyle: 'short',
    });

    const labelStyle = "font-family: 'JetBrains Mono', ui-monospace, Menlo, monospace; font-size: 11px; letter-spacing: 0.08em; text-transform: uppercase; color: #6b7280;";
    const valueStyle = "font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif; font-size: 14px; color: #111827;";

    await transporter.sendMail({
      from: `"Portfolio · /contact" <${gmailUser}>`,
      to: gmailUser,
      // Safe to pass `email` raw: Zod's .email() regex rejects CR/LF, so the
      // value can't contain header-injection characters by the time it reaches
      // Nodemailer. `name` doesn't have that property — see headerSafeName.
      replyTo: email,
      subject: `New inquiry · ${headerSafeName}`,
      html: `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif; max-width: 580px; margin: 0 auto; padding: 32px 28px; background: #ffffff; color: #111827;">
          <p style="${labelStyle} margin: 0 0 6px;">/contact · new inquiry</p>
          <h1 style="font-family: Georgia, 'Times New Roman', serif; font-weight: 500; font-size: 26px; line-height: 1.2; margin: 0 0 24px; color: #0a0a0b;">
            <span style="font-style: italic; color: #6028d9;">${safeName}</span> wants to talk.
          </h1>

          <div style="border-top: 1px solid #e5e7eb; padding-top: 20px;">
            <table style="width: 100%; border-collapse: collapse;">
              <tr>
                <td style="${labelStyle} padding: 10px 0; width: 110px; vertical-align: top;">Name</td>
                <td style="${valueStyle} padding: 10px 0;">${safeName}</td>
              </tr>
              <tr>
                <td style="${labelStyle} padding: 10px 0; vertical-align: top;">Email</td>
                <td style="${valueStyle} padding: 10px 0;">
                  <a href="mailto:${safeEmail}" style="color: #6028d9; text-decoration: none;">${safeEmail}</a>
                </td>
              </tr>
              <tr>
                <td style="${labelStyle} padding: 10px 0; vertical-align: top;">Submitted</td>
                <td style="${valueStyle} padding: 10px 0; color: #6b7280;">${submittedAt} IST</td>
              </tr>
            </table>
          </div>

          <div style="border-top: 1px solid #e5e7eb; margin-top: 8px; padding: 20px 0;">
            <p style="${labelStyle} margin: 0 0 12px;">Message</p>
            <p style="${valueStyle} line-height: 1.65; white-space: pre-wrap; margin: 0;">${safeMessage}</p>
          </div>

          <div style="border-top: 1px solid #e5e7eb; padding-top: 16px; ${labelStyle}">
            Reply to this email to respond directly · <a href="${siteUrl}" style="color: #6b7280; text-decoration: none;">${displayUrl}</a>
          </div>
        </div>
      `,
    });
  } catch (err) {
    await settleAfter(startedAt);
    return failure('mail_send_failed', err);
  }

  await settleAfter(startedAt);
  return {
    message: "Message sent! I'll get back to you soon.",
    success: true,
    errors: undefined,
  };
}
