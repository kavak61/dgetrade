// DGE inquiry form handler (Vercel Function). Emails the inquiry via Resend.
//
// Vercel project → Settings → Environment Variables:
//   RESEND_API_KEY  API key from resend.com (required)
//   MAIL_TO         inbox that receives inquiries, e.g. office@dgetrade.com (required)
//   MAIL_FROM       sender on a Resend-verified domain (optional, default website@dgetrade.com)
// The inbox address lives only in these settings, never in the public site files.

const MAX_FILE = 4 * 1024 * 1024; // Vercel limits a request to 4.5 MB
const FILE_TYPES = /\.(pdf|docx?|xlsx?)$/i;

const LABELS = {
  reference: 'Reference', type: 'Inquiry type', product: 'Product / INN', area: 'Therapeutic area',
  dosage: 'Dosage form & strength', quantity: 'Quantity', destination: 'Destination country', delivery: 'Delivery terms',
  quality: 'Quality requirements', registration: 'Registration status', company: 'Company', company_type: 'Company type',
  name: 'Contact name', role: 'Role', email: 'Email', phone: 'Phone', country: 'Country', company_website: 'Website',
};

const json = (body, status = 200) => Response.json(body, { status });
// Bots get a fake success so they do not learn what tripped them.
const dropSilently = () => json({ ok: true });

async function sendMail(payload) {
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) console.error('Resend error', res.status, await res.text());
  return res.ok;
}

export async function POST(request) {
  const TO = process.env.MAIL_TO;
  const FROM = process.env.MAIL_FROM || 'website@dgetrade.com';
  if (!process.env.RESEND_API_KEY || !TO) {
    console.error('RESEND_API_KEY or MAIL_TO is not set');
    return json({ ok: false, error: 'not configured' }, 500);
  }

  let form;
  try { form = await request.formData(); } catch { return json({ ok: false }, 400); }
  const f = (k) => String(form.get(k) ?? '').replace(/[\r\n]+/g, ' ').trim();
  const message = String(form.get('message') ?? '').trim();

  // Spam checks
  // 1. Honeypot: a hidden field humans never see or fill.
  if (f('website_url')) return dropSilently();
  // 2. Timing: the page records how long the form was open. Missing (direct POST) or under 3 s = bot.
  if (!(Number(f('elapsed')) >= 3000)) return dropSilently();
  // 3. Same-site: browsers send Origin on POST; reject posts made from other sites.
  const origin = request.headers.get('origin');
  if (origin) {
    let host = '';
    try { host = new URL(origin).host; } catch {}
    if (host !== request.headers.get('host')) return json({ ok: false }, 403);
  }
  // 4. Link flood: more than 3 links in the message is almost always spam.
  if ((message.match(/https?:\/\//gi) || []).length > 3) return dropSilently();

  const email = f('email');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !f('company') || !f('name') || !message || !form.get('consent')) {
    return json({ ok: false, error: 'missing fields' }, 422);
  }

  let body = 'New inquiry from dgetrade.com\n\n';
  for (const [k, label] of Object.entries(LABELS)) if (f(k)) body += `${(label + ':').padEnd(24)}${f(k)}\n`;
  body += `\nMessage:\n${message}\n`;

  const ref = f('reference').replace(/[^A-Z0-9-]/g, '');
  const attachments = [];
  const file = form.get('attachment');
  if (file && typeof file === 'object' && file.size > 0 && file.size <= MAX_FILE && FILE_TYPES.test(file.name)) {
    attachments.push({
      filename: file.name.replace(/[^A-Za-z0-9._-]/g, '_'),
      content: Buffer.from(await file.arrayBuffer()).toString('base64'),
    });
  }

  const ok = await sendMail({
    from: `DGE Website <${FROM}>`, to: [TO], reply_to: email,
    subject: `Website inquiry ${ref} - ${f('company')}`, text: body,
    ...(attachments.length ? { attachments } : {}),
  });

  // Confirmation to the sender
  if (ok) {
    await sendMail({
      from: `DGE Consulting & Trading <${FROM}>`, to: [email],
      subject: `Your inquiry ${ref}`,
      text: `Thank you for your inquiry to DGE Consulting & Trading GmbH.\n\nYour reference: ${ref}\nWe will reply within 2 business days.\n\nDGE Consulting & Trading GmbH\nCobenzlgasse 130/2, 1190 Vienna, Austria\n`,
    });
  }
  return json({ ok }, ok ? 200 : 500);
}

export function GET() { return json({ ok: false }, 405); }
