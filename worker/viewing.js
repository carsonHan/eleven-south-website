// Deploy separately as a Cloudflare Worker on the site's /api/* route.
const json = (data, status = 200) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } });

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/viewing-config' && request.method === 'GET') {
      if (!env.TURNSTILE_SITE_KEY || !env.TURNSTILE_SECRET_KEY || !env.RESEND_API_KEY || !env.MAIL_FROM || !env.SITE_HOSTNAME) return json({ error: 'Unavailable' }, 503);
      return json({ siteKey: env.TURNSTILE_SITE_KEY, enquirySchemaVersion: 2 });
    }
    if (url.pathname !== '/api/viewing' || request.method !== 'POST') return json({ error: 'Not found' }, 404);
    if (!env.TURNSTILE_SECRET_KEY || !env.RESEND_API_KEY || !env.MAIL_FROM || !env.SITE_HOSTNAME) return json({ error: 'Unavailable' }, 503);
    if (request.headers.get('Origin') !== `https://${env.SITE_HOSTNAME}`) return json({ error: 'Invalid origin' }, 403);
    if (Number(request.headers.get('Content-Length') || 0) > 8192) return json({ error: 'Too large' }, 413);
    let body;
    try { const raw = await request.text(); if (raw.length > 8192) return json({ error: 'Too large' }, 413); body = JSON.parse(raw); } catch { return json({ error: 'Invalid request' }, 400); }
    if (!body || typeof body !== 'object' || Array.isArray(body)) return json({ error: 'Invalid request' }, 400);
    const field = (key, max) => typeof body[key] === 'string' && body[key].trim().length > 0 && body[key].trim().length <= max;
    const guided = body.schema_version === 2;
    const normalizeEmail = value => {
      if (typeof value !== 'string') return '';
      const text = value.trim(), at = text.lastIndexOf('@');
      if (at < 1) return text;
      try { const domain=text.slice(at+1); if (/[\s/:?#\[\]]/.test(domain)) return text; return text.slice(0,at+1)+new URL('https://'+domain).hostname; } catch { return text; }
    };
    const validEmail = value => typeof value === 'string' && value.length <= 254 && /^[^\s@<>(),;:\\"\[\].]+(?:\.[^\s@<>(),;:\\"\[\].]+)*@(?:[a-z\d](?:[a-z\d-]*[a-z\d])?\.)+[a-z\d](?:[a-z\d-]*[a-z\d])?$/i.test(value);
    if (typeof body.email === 'string') body.email = normalizeEmail(body.email);
    const normalizePhone = value => {
      if (typeof value !== 'string' || !/^(?:\+64|0)[\d\s().-]*$/.test(value.trim())) return null;
      let number = value.trim().replace(/[\s().-]/g, '');
      if (number.startsWith('+64')) number = '0' + number.slice(3);
      return /^0\d{8,10}$/.test(number) ? number : null;
    };
    let phone = null;
    if (!field('cf-turnstile-response', 2048)) return json({ error: 'Invalid fields' }, 400);
    if (guided) {
      if (!field('name', 100) || !['4','5','6','undecided'].includes(body.residence) || !['price_guidance','private_viewing','more_information'].includes(body.enquiry_type) || !['text','email','call'].includes(body.contact_method)) return json({ error: 'Invalid fields' }, 400);
      if (body.contact_method === 'email' ? !validEmail(body.email) : !(phone = normalizePhone(body.phone))) return json({ error: 'Invalid fields' }, 400);
      if (body.enquiry_type === 'private_viewing' && body.flexible !== true) {
        const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Pacific/Auckland', year:'numeric', month:'2-digit', day:'2-digit' }).format(new Date());
        if (!/^\d{4}-\d{2}-\d{2}$/.test(body.viewing_date || '') || Number.isNaN(Date.parse(body.viewing_date)) || new Date(body.viewing_date).toISOString().slice(0,10) !== body.viewing_date || body.viewing_date < today || !field('viewing_time', 100)) return json({ error: 'Invalid viewing preference' }, 400);
      }
    } else if (!field('name', 100) || !field('phone', 40) || !field('email', 254) || !field('message', 2000) || !validEmail(body.email)) return json({ error: 'Invalid fields' }, 400);
    try {
      const verification = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ secret: env.TURNSTILE_SECRET_KEY, response: body['cf-turnstile-response'], remoteip: request.headers.get('CF-Connecting-IP') }) });
      const result = await verification.json();
      if (!verification.ok || !result.success || result.hostname !== env.SITE_HOSTNAME) return json({ error: 'Verification failed' }, 400);
      const clean = (value, max = 300) => typeof value === 'string' ? value.replace(/[\r\n]/g, ' ').slice(0, max).trim() : '';
      const labels = { price_guidance: 'Price Guidance', private_viewing: 'Private Viewing', more_information: 'More Information' };
      const residence = body.residence === 'undecided' ? 'Undecided' : `Residence ${body.residence}`;
      const source = guided && body.source && typeof body.source === 'object' ? Object.entries(body.source).filter(([key, value]) => /^(utm_source|utm_medium|utm_campaign|utm_term|utm_content|landing_page|referrer)$/.test(key) && typeof value === 'string').map(([key,value]) => `${key}: ${clean(value)}`).join('\n') : '';
      const detail = guided ? `New Eleven South enquiry\n\nResidence: ${residence}\nEnquiry: ${labels[body.enquiry_type]}\nPreferred contact: ${body.contact_method}\nFirst name: ${clean(body.name, 100)}\n${body.contact_method === 'email' ? 'Email: ' + body.email.trim() : 'Phone: ' + phone}\n${body.enquiry_type === 'private_viewing' ? (body.flexible ? 'Viewing: Flexible\n' : `Preferred viewing: ${body.viewing_date}, ${clean(body.viewing_time, 100)}\n`) : ''}CTA source: ${clean(body.cta_source, 100)}\n${source}\nReceived: ${new Intl.DateTimeFormat('en-NZ', { timeZone: 'Pacific/Auckland', dateStyle: 'medium', timeStyle: 'short' }).format(new Date())}` : `Name: ${body.name.trim()}\nPhone: ${body.phone.trim()}\nEmail: ${body.email.trim()}\n\nPreferred viewing time:\n${body.message.trim()}`;
      const email = { from: env.MAIL_FROM, to: ['atrea1991@gmail.com'], subject: guided ? `Eleven South | ${residence} | ${labels[body.enquiry_type]} Request` : 'Eleven South private viewing request', text: detail };
      if (!guided || body.contact_method === 'email') email.reply_to = body.email.trim();
      const mail = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' }, body: JSON.stringify(email) });
      if (!mail.ok) return json({ error: 'Delivery failed' }, 502);
      return json({ ok: true });
    } catch { return json({ error: 'Service unavailable' }, 502); }
  }
};
