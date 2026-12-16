<?php
// DGE inquiry form handler for standard PHP hosting.
// Set the two addresses below, upload with the site, and the form on contact.html posts here.
$TO   = 'office@dgetrading.com';      // where inquiries are delivered (confirm with the owners)
$FROM = 'website@dgetrade.com';     // a sender address on the dgetrade.com domain

header('Content-Type: application/json; charset=utf-8');
if ($_SERVER['REQUEST_METHOD'] !== 'POST') { http_response_code(405); echo '{"ok":false}'; exit; }
// Spam checks. Bots get a fake success so they do not learn what tripped them.
// 1. Honeypot: a hidden field humans never see or fill.
if (!empty($_POST['website_url'])) { echo '{"ok":true}'; exit; }
// 2. Timing: the page script records how long the form was open. Missing (direct POST
//    without the page) or under 3 seconds means a bot.
$elapsed = (int)($_POST['elapsed'] ?? 0);
if ($elapsed < 3000) { echo '{"ok":true}'; exit; }
// 3. Same-site check: browsers send Origin on POST; reject posts made from other sites.
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($origin !== '' && parse_url($origin, PHP_URL_HOST) !== preg_replace('/:\d+$/', '', $_SERVER['HTTP_HOST'] ?? '')) { http_response_code(403); echo '{"ok":false}'; exit; }
// 4. Link flood: more than 3 links in the message is almost always spam.
if (preg_match_all('~https?://~i', (string)($_POST['message'] ?? '')) > 3) { echo '{"ok":true}'; exit; }

function f($k) { return trim(str_replace(["\r", "\n"], ' ', (string)($_POST[$k] ?? ''))); }
$email = filter_var(f('email'), FILTER_VALIDATE_EMAIL);
if (!$email || f('company') === '' || f('name') === '' || trim((string)($_POST['message'] ?? '')) === '' || empty($_POST['consent'])) {
  http_response_code(422); echo '{"ok":false,"error":"missing fields"}'; exit;
}

$labels = ['reference'=>'Reference','type'=>'Inquiry type','product'=>'Product / INN','area'=>'Therapeutic area',
  'dosage'=>'Dosage form & strength','quantity'=>'Quantity','destination'=>'Destination country','delivery'=>'Delivery terms',
  'quality'=>'Quality requirements','registration'=>'Registration status','company'=>'Company','company_type'=>'Company type',
  'name'=>'Contact name','role'=>'Role','email'=>'Email','phone'=>'Phone','country'=>'Country','company_website'=>'Website'];
$body = "New inquiry from dgetrade.com\n\n";
foreach ($labels as $k => $l) { if (f($k) !== '') $body .= str_pad($l . ':', 24) . f($k) . "\n"; }
$body .= "\nMessage:\n" . trim((string)$_POST['message']) . "\n";

$ref = preg_replace('/[^A-Z0-9-]/', '', f('reference'));
$subject = 'Website inquiry ' . $ref . ' - ' . f('company');
$boundary = md5(uniqid('', true));
$headers = "From: DGE Website <$FROM>\r\nReply-To: $email\r\nMIME-Version: 1.0\r\n";

if (!empty($_FILES['attachment']['tmp_name']) && $_FILES['attachment']['error'] === UPLOAD_ERR_OK
    && $_FILES['attachment']['size'] <= 10 * 1024 * 1024
    && preg_match('/\.(pdf|docx?|xlsx?)$/i', $_FILES['attachment']['name'])) {
  $fname = preg_replace('/[^A-Za-z0-9._-]/', '_', $_FILES['attachment']['name']);
  $data = chunk_split(base64_encode(file_get_contents($_FILES['attachment']['tmp_name'])));
  $headers .= "Content-Type: multipart/mixed; boundary=\"$boundary\"";
  $msg = "--$boundary\r\nContent-Type: text/plain; charset=utf-8\r\n\r\n$body\r\n--$boundary\r\n"
       . "Content-Type: application/octet-stream; name=\"$fname\"\r\nContent-Transfer-Encoding: base64\r\n"
       . "Content-Disposition: attachment; filename=\"$fname\"\r\n\r\n$data\r\n--$boundary--";
} else {
  $headers .= "Content-Type: text/plain; charset=utf-8";
  $msg = $body;
}
$ok = mail($TO, '=?UTF-8?B?' . base64_encode($subject) . '?=', $msg, $headers);

// Confirmation to the sender
if ($ok) {
  $conf = "Thank you for your inquiry to DGE Consulting & Trading GmbH.\n\nYour reference: $ref\nWe will reply within 2 business days.\n\nDGE Consulting & Trading GmbH\nCobenzlgasse 130/2, 1190 Vienna, Austria\n";
  mail($email, '=?UTF-8?B?' . base64_encode("Your inquiry $ref") . '?=', $conf,
       "From: DGE Consulting & Trading <$FROM>\r\nContent-Type: text/plain; charset=utf-8");
}
http_response_code($ok ? 200 : 500);
echo json_encode(['ok' => $ok]);
