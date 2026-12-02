const PIXEL_ID = '2352498588872112';
const CONSENT_KEY = 'eleven_south_advertising_consent';
const production = location.hostname === 'elevensouth.co.nz' || location.hostname === 'www.elevensouth.co.nz';
let initialized = false;
let consent;
try { consent = localStorage.getItem(CONSENT_KEY); } catch { consent = null; }

function startPixel() {
  if (!production || consent === 'declined' || initialized) return;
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

export function marketingEvent(name, standard = false, parameters) {
  if (!production || consent === 'declined' || !initialized) return;
  try { if (typeof window.fbq === 'function') { if (parameters === undefined) window.fbq(standard ? 'track' : 'trackCustom', name); else window.fbq(standard ? 'track' : 'trackCustom', name, parameters); } } catch { /* Ad blockers must not affect navigation. */ }
}

export function setupMarketing() {
  const privacy = document.createElement('dialog'); privacy.className = 'marketing-privacy';
  privacy.innerHTML = '<div><button type="button" class="close" aria-label="Close privacy information">×</button><h2>Privacy information</h2><p>Eleven South uses Meta Pixel to measure website visits, property listing clicks and viewing enquiries, and to help improve advertising on Facebook and Instagram. Meta may receive information such as your browser, device and the pages you visit, and may use cookies or similar technology under its own policies. We do not intentionally send the contents of your enquiry form through our custom Pixel events. Visitors who previously declined advertising tracking on this browser will continue to have that choice respected.</p><p>When you send a viewing enquiry, your details are used to respond to your request and may be shared with the sales team. The form uses Cloudflare Turnstile for spam protection and Resend to deliver enquiries.</p><p>To ask about your enquiry or privacy, contact <a href="mailto:atrea1991@gmail.com">atrea1991@gmail.com</a>. See <a href="https://www.facebook.com/privacy/policy/" target="_blank" rel="noopener noreferrer">Meta’s privacy policy ↗</a>.</p></div>';
  document.body.append(privacy);
  const footer = document.querySelector('footer');
  const controls = document.createElement('p'); controls.innerHTML = '<a href="#" data-privacy>Privacy</a>'; (footer || document.body).appendChild(controls); if (!footer) controls.className = 'standalone-privacy-controls';
  document.addEventListener('click', event => { if (event.target.closest('[data-privacy]')) { event.preventDefault(); privacy.showModal(); } });
  privacy.querySelector('button').addEventListener('click', () => privacy.close());
  startPixel();
}
