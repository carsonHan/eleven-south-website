import { marketingEvent } from './marketing.js';

export function enquiryMarkup() {
  return `<section id="enquire" class="enquire"><p class="eyebrow">ELEVEN SOUTH</p><h2>Let's find your new home.</h2><div class="viewing-intro"><p>The developer is ready to meet the market. Find out what's possible, with no obligation.</p></div>
  <form id="viewing-form" class="viewing-form" novalidate>
    <fieldset><legend>Which home are you interested in?</legend><div class="enquiry-choices residences-choice">
      <label><input type="radio" name="residence" value="6"><span>Residence 6 <small>2 bedrooms</small></span></label>
      <label><input type="radio" name="residence" value="5"><span>Residence 5 <small>2 bedrooms + study</small></span></label>
      <label><input type="radio" name="residence" value="4"><span>Residence 4 <small>3 bedrooms</small></span></label>
      <label><input type="radio" name="residence" value="undecided" checked><span>Not sure yet <small>Help me explore my options</small></span></label>
    </div></fieldset>
    <fieldset><legend>How can we help?</legend><div class="enquiry-choices intention-choice">
      <label><input type="radio" name="enquiry_type" value="price_guidance" checked><span>I'd like an indication of pricing</span></label>
      <label><input type="radio" name="enquiry_type" value="private_viewing"><span>I'd like to arrange a private viewing</span></label>
      <label><input type="radio" name="enquiry_type" value="more_information"><span>I'd like more information</span></label>
    </div></fieldset>
    <div id="viewing-preferences" class="viewing-preferences" hidden><h3>When would you like to visit?</h3><label>Preferred viewing date<input name="viewing_date" type="date"></label><label>Preferred viewing time<input name="viewing_time" type="text" maxlength="100" placeholder="e.g. after 5 pm or Saturday morning"></label><label class="flexible-choice"><input name="flexible" type="checkbox"> I'm flexible — please contact me.</label><p>Your preferred time is subject to confirmation by our sales team.</p></div>
    <fieldset><legend>How would you prefer to hear from us?</legend><div class="enquiry-choices contact-choice"><label><input type="radio" name="contact_method" value="text" checked><span>Text</span></label><label><input type="radio" name="contact_method" value="email"><span>Email</span></label><label><input type="radio" name="contact_method" value="call"><span>Call</span></label></div></fieldset>
    <label>First name<input name="name" autocomplete="given-name" required maxlength="100"></label><label id="phone-field">Phone number<input name="phone" type="tel" autocomplete="tel" inputmode="tel" maxlength="40"></label><label id="email-field" hidden>Email address<input name="email" type="email" autocomplete="email" inputmode="email" maxlength="254"></label>
    <div id="viewing-captcha"></div><button class="button light" type="submit" disabled>Request Price Guidance →</button><p class="enquiry-reassurance">No obligation. Your details will only be used to respond to your enquiry.</p><p id="viewing-status" role="status" aria-live="polite"></p>
  </form><div id="enquiry-success" hidden tabindex="-1"><h3>Thank you for your interest.</h3><p></p><a class="button light" href="#residences">Return to available homes →</a></div></section>`;
}

function nzToday() { return new Intl.DateTimeFormat('en-CA', { timeZone:'Pacific/Auckland', year:'numeric', month:'2-digit', day:'2-digit' }).format(new Date()); }
function normalizedPhone(value) { if (!/^(?:\+64|0)[\d\s().-]*$/.test(value.trim())) return ''; const digits=value.trim().replace(/[\s().-]/g,'').replace(/^\+64/,'0'); return /^0\d{8,10}$/.test(digits) ? digits : ''; }
function normalizeEmail(value) { const text=value.trim(); const at=text.lastIndexOf('@'); if(at<1) return text; try { const domain=text.slice(at+1); if(/[\s/:?#\[\]]/.test(domain)) return text; return text.slice(0,at+1)+new URL('https://'+domain).hostname; } catch { return text; } }
function validEmail(value) { return value.length <= 254 && /^[^\s@<>(),;:\\"\[\].]+(?:\.[^\s@<>(),;:\\"\[\].]+)*@(?:[a-z\d](?:[a-z\d-]*[a-z\d])?\.)+[a-z\d](?:[a-z\d-]*[a-z\d])?$/i.test(value); }
export function setupEnquiry() {
 const section=document.querySelector('#enquire'); if(!section) return;
 const form=section.querySelector('form'), status=section.querySelector('#viewing-status'), submit=form.querySelector('[type=submit]'), success=section.querySelector('#enquiry-success'), bar=document.querySelector('.home-actions');
 let widget, ready=false, sending=false, started=false, viewed=false, entry='direct';
 const fields=form.elements, panel=form.querySelector('#viewing-preferences');
 const labels={price_guidance:'Request Price Guidance →',private_viewing:'Request Private Viewing →',more_information:'Request More Information →'};
 const source={}; const params=new URLSearchParams(location.search); for(const key of ['utm_source','utm_medium','utm_campaign','utm_term','utm_content']) if(params.has(key)) source[key]=params.get(key).slice(0,300); source.landing_page=location.origin+location.pathname; if(document.referrer) { try { source.referrer=new URL(document.referrer).origin; } catch {} }
 function update() { const viewing=fields.enquiry_type.value==='private_viewing', email=fields.contact_method.value==='email'; panel.hidden=!viewing; form.querySelector('#phone-field').hidden=email; form.querySelector('#email-field').hidden=!email; fields.phone.disabled=email; fields.email.disabled=!email; fields.phone.required=!email; fields.email.required=email; fields.viewing_date.disabled=!viewing||fields.flexible.checked; fields.viewing_time.disabled=!viewing||fields.flexible.checked; fields.viewing_date.required=viewing&&!fields.flexible.checked; fields.viewing_time.required=viewing&&!fields.flexible.checked; fields.viewing_date.min=nzToday(); submit.textContent=labels[fields.enquiry_type.value]; submit.disabled=!ready||sending; }
 function details() { return { enquiry_type:fields.enquiry_type.value, residence_id:fields.residence.value, cta_source:entry }; }
 form.addEventListener('change',update); form.addEventListener('input',()=>{ if(!started){ started=true; marketingEvent('EnquiryFormStart'); } });
 form.addEventListener('change',()=>{ if(!started){ started=true; marketingEvent('EnquiryFormStart'); } });
 document.addEventListener('click',e=>{ const cta=e.target.closest('[data-enquiry-cta]'); if(!cta) return; const selected=form.querySelector(`input[name="enquiry_type"][value="${cta.dataset.enquiryCta}"]`); if(selected) selected.checked=true; if(cta.dataset.residenceChoice){ const residence=form.querySelector(`input[name="residence"][value="${cta.dataset.residenceChoice}"]`); if(residence) residence.checked=true; } entry=cta.dataset.ctaSource || 'existing_navigation'; update(); marketingEvent('EnquiryCTA_Click',false,details()); });
 if('IntersectionObserver' in window) { const observer=new IntersectionObserver(entries=>{ for(const item of entries){ if(item.isIntersecting&&!viewed){ viewed=true; marketingEvent('EnquiryFormView'); } if(bar) bar.classList.toggle('enquiry-visible',item.isIntersecting); } },{threshold:0,rootMargin:'0px 0px -20% 0px'}); observer.observe(section); }
 fetch('/api/viewing-config').then(r=>{if(!r.ok)throw Error();return r.json()}).then(config=>{if(!config.siteKey||!window.turnstile)throw Error();widget=window.turnstile.render('#viewing-captcha',{sitekey:config.siteKey});ready=true;update()}).catch(()=>{status.textContent='The enquiry form is temporarily unavailable. Please try again later.'});
 form.addEventListener('submit',async e=>{
  e.preventDefault(); if(sending)return; marketingEvent('EnquirySubmitAttempt',false,details());
  fields.name.setCustomValidity(fields.name.value.trim() ? '' : 'Please enter your first name.');
  const email=fields.contact_method.value==='email'; fields.phone.setCustomValidity(!email&&!normalizedPhone(fields.phone.value)?'Please enter a valid New Zealand phone number.':''); fields.email.value=normalizeEmail(fields.email.value); fields.email.setCustomValidity(email&&!validEmail(fields.email.value)?'Please enter a valid email address.':'');
  fields.viewing_date.setCustomValidity(fields.viewing_date.required&&fields.viewing_date.value&&fields.viewing_date.value<nzToday()?'Please choose today or a future date.':''); fields.viewing_time.setCustomValidity(fields.viewing_time.required&&!fields.viewing_time.value.trim()?'Please enter your preferred viewing time.':'');
  if(!form.reportValidity())return;
  const data=new FormData(form), token=data.get('cf-turnstile-response'); if(!token){status.textContent='Please complete the verification before sending.';return;}
  const body={schema_version:2,name:fields.name.value.trim(),residence:fields.residence.value,enquiry_type:fields.enquiry_type.value,contact_method:fields.contact_method.value,cta_source:entry,source,'cf-turnstile-response':token}; if(email)body.email=fields.email.value;else body.phone=normalizedPhone(fields.phone.value); if(body.enquiry_type==='private_viewing'){body.flexible=fields.flexible.checked;if(!body.flexible){body.viewing_date=fields.viewing_date.value;body.viewing_time=fields.viewing_time.value.trim();}}
  sending=true;update();submit.textContent='Sending…';status.textContent='Sending your request…';
  try { const response=await fetch('/api/viewing',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});if(!response.ok)throw Error();marketingEvent('Lead',true,{content_name:'Eleven South Enquiry',residence_id:body.residence,enquiry_type:body.enquiry_type,contact_method:body.contact_method,cta_source:entry});form.hidden=true;success.hidden=false;success.querySelector('p').textContent=({price_guidance:'Our sales team will be in touch with pricing guidance using your preferred contact method.',private_viewing:"We've received your viewing request. Our sales team will be in touch to confirm a suitable time.",more_information:'Our sales team will be in touch using your preferred contact method.'})[body.enquiry_type];success.focus(); }
  catch {status.textContent='Your request was not sent. Please try again.';} finally {if(widget!==undefined)window.turnstile.reset(widget);sending=false;update();}
 }); update();
}
