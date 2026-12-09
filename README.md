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
| `send.php` | Sends inquiries by email (needs PHP `mail()` on the host) |
| `assets/` | CSS, JS, logo and photos |

## Deploy

Upload all files to the web root of a PHP host. The form posts to `send.php` only when the site runs on `dgetrade.com`; elsewhere it runs in demo mode (no email sent).

Before launch:
- Check `$TO` and `$FROM` in `send.php`.
- Self-host the Google Fonts (Manrope, Inter) for GDPR compliance.
- Keep the domain's existing MX records so company email keeps working.
