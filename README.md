# DGE Consulting & Trading website

Static website for DGE Consulting & Trading GmbH (dgetrade.com): pharmaceutical consulting, sourcing and trading, plus residential real estate in Vienna.

## Structure

| Path | Content |
|---|---|
| `index.html` | Home |
| `pharma.html` | Pharma services, portfolio, partners |
| `real-estate.html` | Real estate |
| `about.html` | About |
| `contact.html` | Inquiry form |
| `impressum.html`, `privacy.html`, `disclaimer.html`, `404.html` | Legal and error pages |
| `api/send.mjs` | Vercel Function: checks the inquiry for spam and emails it via [Resend](https://resend.com) |
| `assets/` | CSS, JS, logo and photos |

## Deploy

Hosted on Vercel; every push to `main` deploys. The form posts to `/api/send` only when the site runs on `dgetrade.com`; elsewhere it runs in demo mode (no email sent).

Inquiry email setup (Vercel → Project → Settings → Environment Variables, then redeploy):
- `RESEND_API_KEY`: API key from Resend; `dgetrade.com` must be a verified domain there.
- `MAIL_TO`: inbox that receives inquiries.
- `MAIL_FROM` (optional): sender, default `website@dgetrade.com`.

Before launch:
- Self-host the Google Fonts (Manrope, Inter) for GDPR compliance.
- Keep the domain's existing MX records so company email keeps working.
