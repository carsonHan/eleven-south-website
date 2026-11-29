const PIXEL_ID = '2352498588872112';
const CONSENT_KEY = 'eleven_south_advertising_consent';
const production = location.hostname === 'elevensouth.co.nz' || location.hostname === 'www.elevensouth.co.nz';
let initialized = false;
let consent;
try { consent = localStorage.getItem(CONSENT_KEY); } catch { consent = null; }

function startPixel() {
  if (!production || consent !== 'accepted' || initialized) return;
  initialized = true;
  try {
    if (!window.fbq) {
      const pixel = window.fbq = function () { pixel.callMethod ? pixel.callMethod.apply(pixel, arguments) : pixel.queue.push(arguments); };
      if (!window._fbq) window._fbq = pixel;
      pixel.push = pixel; pixel.loaded = true; pixel.version = '2.0'; pixel.queue = [];
      const script = document.createElement('script'); script.async = true; script.src = 'https://connect.facebook.net/en_US/fbevents.js';
      document.head.appendChild(script);
    }
    window.fbq('set', 'autoConfig', false, PIXEL_ID);
    window.fbq('init', PIXEL_ID);
    window.fbq('track', 'PageView');
    if (/^\/unit-(2|4|5|6)\/?$/.test(location.pathname)) window.fbq('track', 'ViewContent');
  } catch { /* Tracking must never prevent site use. */ }
}

export function marketingEvent(name, standard = false) {
  if (!production || consent !== 'accepted' || !initialized) return;
  try { if (typeof window.fbq === 'function') window.fbq(standard ? 'track' : 'trackCustom', name); } catch { /* Ad blockers must not affect navigation. */ }
}

export function setupMarketing() {
  const panel = document.createElement('section');
  panel.className = 'marketing-consent'; panel.setAttribute('aria-label', 'Advertising privacy preferences');
  panel.innerHTML = '<div><strong>Advertising preferences</strong><p>With your permission, we use Meta Pixel to measure and improve our advertising. You can decline or change your choice at any time. <a href="#" data-privacy>Privacy information</a></p></div><div class="marketing-actions"><button type="button" data-decline>Decline</button><button type="button" data-accept>Accept</button></div>';
  const privacy = document.createElement('dialog'); privacy.className = 'marketing-privacy';
  privacy.innerHTML = '<div><button type="button" class="close" aria-label="Close privacy information">×</button><h2>Privacy information</h2><p>If you consent, Eleven South uses Meta Pixel to measure website visits, property listing clicks and viewing enquiries, and to help improve advertising on Facebook and Instagram. Meta may receive information such as your browser, device and the pages you visit, and may use cookies or similar technology under its own policies. We do not intentionally send the contents of your enquiry form through our custom Pixel events.</p><p>You may accept or decline advertising tracking, and change your choice using Advertising preferences in the footer. Declining does not prevent you from using this website. Your choice is stored in your browser.</p><p>When you send a viewing enquiry, your details are used to respond to your request and may be shared with the sales team. The form uses Cloudflare Turnstile for spam protection and Resend to deliver enquiries.</p><p>To ask about your enquiry or privacy, contact <a href="mailto:atrea1991@gmail.com">atrea1991@gmail.com</a>. See <a href="https://www.facebook.com/privacy/policy/" target="_blank" rel="noopener noreferrer">Meta’s privacy policy ↗</a>.</p></div>';
  document.body.append(panel, privacy);
  const footer = document.querySelector('footer');
  const controls = document.createElement('p'); controls.innerHTML = '<button type="button" class="privacy-control">Advertising preferences</button> · <a href="#" data-privacy>Privacy</a>'; (footer || document.body).appendChild(controls); if (!footer) controls.className = 'standalone-privacy-controls'; controls.querySelector('button').addEventListener('click', () => { panel.hidden = false; panel.querySelector('[data-decline]').focus(); });
  panel.hidden = consent === 'accepted' || consent === 'declined';
  document.addEventListener('click', event => { if (event.target.closest('[data-privacy]')) { event.preventDefault(); privacy.showModal(); } });
  privacy.querySelector('button').addEventListener('click', () => privacy.close());
  function choose(value) {
    const wasAccepted = consent === 'accepted'; consent = value;
    try { localStorage.setItem(CONSENT_KEY, value); } catch { /* Stay opted out after reload if storage is unavailable. */ }
    panel.hidden = true;
    if (wasAccepted && value === 'declined') { try { window.fbq?.('consent', 'revoke'); } catch {} location.reload(); return; }
    if (value === 'accepted') startPixel();
  }
  panel.querySelector('[data-accept]').addEventListener('click', () => choose('accepted'));
  panel.querySelector('[data-decline]').addEventListener('click', () => choose('declined'));
  startPixel();
}
