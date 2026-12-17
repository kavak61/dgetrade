/* DGE Consulting & Trading — site script: mobile menu + inquiry form */
(function () {
  'use strict';

  // ---- Where the form is sent: the Vercel Function in api/send.mjs (emails via Resend).
  // To use a form service instead (e.g. Formspree), put its URL here.
  var FORM_ENDPOINT = '/api/send';

  // ---- Mobile menu
  var btn = document.querySelector('.menu-btn');
  var nav = document.getElementById('nav');
  if (btn && nav) {
    btn.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    });
  }

  // ---- Email addresses: assembled at runtime so the plain address never sits in the HTML
  // for scrapers. Markup: <span class="js-email" data-u="office" data-d="example" data-t="com">
  function siteEmail(el) { return el.getAttribute('data-u') + '@' + el.getAttribute('data-d') + '.' + el.getAttribute('data-t'); }
  var emailEls = document.querySelectorAll('.js-email');
  emailEls.forEach(function (el) {
    var addr = siteEmail(el);
    var a = document.createElement('a');
    a.href = 'mailto:' + addr; a.textContent = addr;
    el.textContent = ''; el.appendChild(a);
  });
  var CONTACT_EMAIL = ['office', 'dgetrade.com'].join('@');

  var form = document.getElementById('inquiry-form');
  if (!form) return;
  var loadedAt = Date.now();

  // ---- Country lists
  var COUNTRIES = ['Afghanistan','Albania','Algeria','Andorra','Angola','Antigua and Barbuda','Argentina','Armenia','Australia','Austria','Azerbaijan','Bahamas','Bahrain','Bangladesh','Barbados','Belarus','Belgium','Belize','Benin','Bhutan','Bolivia','Bosnia and Herzegovina','Botswana','Brazil','Brunei','Bulgaria','Burkina Faso','Burundi','Cabo Verde','Cambodia','Cameroon','Canada','Central African Republic','Chad','Chile','China','Colombia','Comoros','Congo','Congo (Democratic Republic)','Costa Rica','Côte d’Ivoire','Croatia','Cuba','Cyprus','Czech Republic','Denmark','Djibouti','Dominica','Dominican Republic','Ecuador','Egypt','El Salvador','Equatorial Guinea','Eritrea','Estonia','Eswatini','Ethiopia','Fiji','Finland','France','Gabon','Gambia','Georgia','Germany','Ghana','Greece','Grenada','Guatemala','Guinea','Guinea-Bissau','Guyana','Haiti','Honduras','Hong Kong','Hungary','Iceland','India','Indonesia','Iran','Iraq','Ireland','Israel','Italy','Jamaica','Japan','Jordan','Kazakhstan','Kenya','Kiribati','Kosovo','Kuwait','Kyrgyzstan','Laos','Latvia','Lebanon','Lesotho','Liberia','Libya','Liechtenstein','Lithuania','Luxembourg','Madagascar','Malawi','Malaysia','Maldives','Mali','Malta','Marshall Islands','Mauritania','Mauritius','Mexico','Micronesia','Moldova','Monaco','Mongolia','Montenegro','Morocco','Mozambique','Myanmar','Namibia','Nauru','Nepal','Netherlands','New Zealand','Nicaragua','Niger','Nigeria','North Korea','North Macedonia','Norway','Oman','Pakistan','Palau','Palestine','Panama','Papua New Guinea','Paraguay','Peru','Philippines','Poland','Portugal','Qatar','Romania','Russia','Rwanda','Saint Kitts and Nevis','Saint Lucia','Saint Vincent and the Grenadines','Samoa','San Marino','São Tomé and Príncipe','Saudi Arabia','Senegal','Serbia','Seychelles','Sierra Leone','Singapore','Slovakia','Slovenia','Solomon Islands','Somalia','South Africa','South Korea','South Sudan','Spain','Sri Lanka','Sudan','Suriname','Sweden','Switzerland','Syria','Taiwan','Tajikistan','Tanzania','Thailand','Timor-Leste','Togo','Tonga','Trinidad and Tobago','Tunisia','Turkey','Turkmenistan','Tuvalu','Uganda','Ukraine','United Arab Emirates','United Kingdom','United States','Uruguay','Uzbekistan','Vanuatu','Vatican City','Venezuela','Vietnam','Yemen','Zambia','Zimbabwe'];
  document.querySelectorAll('[data-countries]').forEach(function (sel) {
    COUNTRIES.forEach(function (c) { var o = document.createElement('option'); o.textContent = c; sel.appendChild(o); });
  });

  // ---- Product suggestions for the product field
  var PRODUCTS = ['Imatinib','Capecitabine','Letrozole','Anastrozole','Abiraterone','Temozolomide','Tacrolimus','Mycophenolate','Erlotinib','Gefitinib','Tenofovir','Entecavir','Valacyclovir','Acyclovir','Abacavir','Cefixime','Doxycycline','Voriconazole','Enoxaparin','Heparin','Clopidogrel','Ramipril','Amlodipine','Glimepiride + Metformin','Pantoprazole','Esomeprazole','Levetiracetam','Duloxetine','Methylprednisolone','Serapeptase','Provendios','Provendios Plus'];
  var dl = document.getElementById('products');
  if (dl) PRODUCTS.forEach(function (p) { var o = document.createElement('option'); o.value = p; dl.appendChild(o); });

  // ---- Inquiry type switching
  var params = new URLSearchParams(location.search);
  var pre = params.get('type');
  if (pre) { var r = form.querySelector('input[name="type"][value="' + pre + '"]'); if (r) r.checked = true; }

  function currentType() { var r = form.querySelector('input[name="type"]:checked'); return r ? r.value : 'general'; }

  function applyType() {
    var t = currentType();
    form.querySelectorAll('[data-show]').forEach(function (fs) {
      var show = fs.getAttribute('data-show').split(' ').indexOf(t) !== -1;
      fs.hidden = !show;
    });
    var reqLabel = form.querySelector('[data-req-label]');
    if (reqLabel) reqLabel.hidden = t !== 'product';
    var n = form.querySelector('[data-show]').hidden ? 2 : 3;
    form.querySelectorAll('legend[data-num]').forEach(function (lg, i) {
      lg.textContent = lg.textContent.replace(/^\d+\./, (n + i) + '.');
    });
    var msg = document.getElementById('msg');
    if (msg) msg.placeholder = t === 'list' ? 'Which therapeutic areas are you interested in?' :
      t === 'realestate' ? 'Which property or service are you interested in?' : 'Anything that helps us understand your need';
  }
  form.querySelectorAll('input[name="type"]').forEach(function (r) { r.addEventListener('change', applyType); });
  applyType();

  // ---- Validation
  function isRequired(el) {
    var req = el.getAttribute('data-required-for');
    if (!req) return false;
    if (req === 'all') return true;
    return req.split(' ').indexOf(currentType()) !== -1;
  }
  function validField(el) {
    if (!isRequired(el)) return true;
    if (el.type === 'checkbox') return el.checked;
    var v = (el.value || '').trim();
    if (!v) return false;
    if (el.type === 'email') return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
    return true;
  }
  function mark(el, ok) {
    var f = el.closest('.field');
    if (f) f.classList.toggle('invalid', !ok);
    el.setAttribute('aria-invalid', ok ? 'false' : 'true');
  }
  form.querySelectorAll('[data-required-for]').forEach(function (el) {
    el.addEventListener(el.type === 'checkbox' || el.tagName === 'SELECT' ? 'change' : 'blur', function () {
      if (el.closest('.field').classList.contains('invalid') || el.value) mark(el, validField(el));
    });
  });

  var file = document.getElementById('file');
  function fileOk() { return !file || !file.files.length || file.files[0].size <= 4 * 1024 * 1024; }

  var success = document.getElementById('success');
  var submitBtn = form.querySelector('button[type="submit"]');

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var firstBad = null;
    form.querySelectorAll('[data-required-for]').forEach(function (el) {
      if (el.closest('fieldset[hidden]')) { mark(el, true); return; }
      var ok = validField(el); mark(el, ok); if (!ok && !firstBad) firstBad = el;
    });
    if (!fileOk()) { alertInline('The attachment is larger than 4 MB.'); return; }
    if (firstBad) { firstBad.focus(); return; }

    var ref = 'DGE-' + new Date().toISOString().slice(0, 10).replace(/-/g, '') + '-' + Math.random().toString(36).slice(2, 6).toUpperCase();
    form.elements.elapsed.value = String(Date.now() - loadedAt);
    var data = new FormData(form);
    data.append('reference', ref);
    form.querySelectorAll('fieldset[hidden] [name]').forEach(function (el) { data.delete(el.name); });

    submitBtn.disabled = true; submitBtn.textContent = 'Sending…';
    var demo = !/dgetrade\.com$/.test(location.hostname);
    var req = demo ? Promise.resolve({ ok: true }) : fetch(FORM_ENDPOINT, { method: 'POST', body: data, headers: { 'Accept': 'application/json' } });
    req.then(function (res) {
      if (!res.ok) throw new Error('send failed');
      document.getElementById('ref').textContent = ref;
      form.hidden = true; success.hidden = false; success.focus();
    }).catch(function () {
      alertInline('Your inquiry could not be sent. Please try again, or email us at ' + CONTACT_EMAIL + '.');
    }).finally(function () { submitBtn.disabled = false; submitBtn.textContent = 'Submit Inquiry'; });
  });

  function alertInline(text) {
    var box = document.getElementById('form-error');
    if (!box) {
      box = document.createElement('p'); box.id = 'form-error'; box.setAttribute('role', 'alert');
      box.style.cssText = 'color:#B42318;font-weight:600';
      submitBtn.parentNode.after(box);
    }
    box.textContent = text;
  }

  document.getElementById('again').addEventListener('click', function () {
    form.reset(); applyType(); loadedAt = Date.now(); success.hidden = true; form.hidden = false;
    form.querySelectorAll('.invalid').forEach(function (f) { f.classList.remove('invalid'); });
    window.scrollTo({ top: form.getBoundingClientRect().top + window.scrollY - 120 });
  });
})();
