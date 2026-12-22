import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { Resend } from 'resend';
import { captureException, captureMessage } from '@sentry/nextjs';
import { EmailTemplate } from '@/components/ui/EmailTemplate';
import { isRateLimited } from '@/lib/rateLimit';

const resend = new Resend(process.env.RESEND_API_KEY);

// Resend's free/testing sender works without owning a custom domain.
// Once a domain is verified, RESEND_EMAIL_FROM can override this value.
const RESEND_EMAIL_FROM = process.env.RESEND_EMAIL_FROM || 'Portfolio Contact <onboarding@resend.dev>';

const MAX_NAME_LENGTH = 100;
const MAX_EMAIL_LENGTH = 254;
const MAX_COMPANY_LENGTH = 100;
const MAX_MESSAGE_LENGTH = 5000;

// One "@", a dotted domain, and none of the characters that could alter a
// mailto: link or break out of an HTML attribute.
const EMAIL_PATTERN = /^[^\s@?&"<>]+@[^\s@.?&"<>]+(\.[^\s@.?&"<>]+)+$/;

function validateFields(fields: Record<string, unknown>): string | null {
  const { name, email, company, message } = fields;
  if (!name || typeof name !== 'string' || name.trim().length === 0) return 'Name is required';
  if (name.length > MAX_NAME_LENGTH) return 'Name too long';
  // The name is used in the email subject, so it must stay on one line.
  if (/[\r\n]/.test(name)) return 'Name must be a single line';
  if (!email || typeof email !== 'string' || email.length > MAX_EMAIL_LENGTH || !EMAIL_PATTERN.test(email.trim())) return 'Valid email is required';
  if (company !== undefined && company !== null && company !== '') {
    if (typeof company !== 'string') return 'Company must be text';
    if (company.length > MAX_COMPANY_LENGTH) return 'Company name too long';
  }
  if (!message || typeof message !== 'string' || message.trim().length === 0) return 'Message is required';
  if (message.length > MAX_MESSAGE_LENGTH) return 'Message too long';
  return null;
}

export async function POST(req: NextRequest) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown';
  if (isRateLimited(ip)) {
    return NextResponse.json({ error: 'Too many requests. Please try again later.' }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }

  const { name, email, company, message, website } = body as Record<string, unknown>;

  // Honeypot: the form hides this field from people, so only automated
  // submissions fill it. Answer as if it worked, send nothing, and leave a
  // trace in case a real visitor's browser autofilled it.
  if (typeof website === 'string' && website.trim().length > 0) {
    captureMessage('Contact form honeypot triggered; message discarded');
    return NextResponse.json({ success: true });
  }

  const validationError = validateFields({ name, email, company, message });
  if (validationError) {
    return NextResponse.json({ error: validationError }, { status: 400 });
  }

  const safeName = String(name).trim();
  const safeEmail = String(email).trim();
  const safeCompany = company ? String(company).trim() : undefined;
  const safeMessage = String(message).trim();

  const contactEmail = process.env.CONTACT_EMAIL;
  if (!contactEmail) {
    console.error('CONTACT_EMAIL is not configured');
    captureException(new Error('Contact form recipient is not configured'));
    return NextResponse.json({ error: 'Contact form is not configured' }, { status: 500 });
  }

  const { error } = await resend.emails.send({
    from: RESEND_EMAIL_FROM,
    to: [contactEmail],
    replyTo: safeEmail,
    subject: `New message from ${safeName}`,
    html: EmailTemplate({ name: safeName, email: safeEmail, company: safeCompany, message: safeMessage }),
  });

  if (error) {
    console.error('Resend error:', error);
    // The visitor's message was not delivered. Report a fixed message with the
    // provider's error code only; the error itself may carry request details.
    captureException(new Error('Contact form email could not be sent'), {
      tags: { resend_error: typeof error.name === 'string' ? error.name : 'unknown' },
    });
    return NextResponse.json({ error: 'Failed to send email' }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
