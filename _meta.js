// API de Conversões do Meta (lado do servidor).
// O token fica SÓ na variável de ambiente META_CAPI_TOKEN. Nunca no código nem no HTML.
const crypto = require('crypto');

const sha = (v) => crypto.createHash('sha256').update(String(v)).digest('hex');
const norm = (v) => String(v || '').trim().toLowerCase();

function cookie(req, name) {
  const c = (req.headers && req.headers.cookie) || '';
  const m = c.match(new RegExp('(?:^|;\\s*)' + name + '=([^;]+)'));
  return m ? decodeURIComponent(m[1]) : undefined;
}

// Envia um evento Purchase. eventId é o ID da transação: o pixel do navegador usa o mesmo, e o Meta deduplica.
async function sendPurchase(req, { eventId, cents, customer, url }) {
  const token = process.env.META_CAPI_TOKEN;
  const pixel = process.env.META_PIXEL_ID;
  if (!token || !pixel) return;

  const user = {};
  const email = norm(customer && customer.email);
  if (email) user.em = [sha(email)];
  let phone = String((customer && customer.phone) || '').replace(/\D/g, '');
  if (phone) { if (!phone.startsWith('55')) phone = '55' + phone; user.ph = [sha(phone)]; }
  const parts = norm(customer && (customer.name || customer.customerName)).split(/\s+/).filter(Boolean);
  if (parts.length) user.fn = [sha(parts[0])];
  if (parts.length > 1) user.ln = [sha(parts[parts.length - 1])];
  user.country = [sha('br')];
  const ip = String((req.headers && (req.headers['x-forwarded-for'] || '')) || '').split(',')[0].trim();
  if (ip) user.client_ip_address = ip;
  if (req.headers && req.headers['user-agent']) user.client_user_agent = req.headers['user-agent'];
  const fbp = cookie(req, '_fbp'), fbc = cookie(req, '_fbc');
  if (fbp) user.fbp = fbp;
  if (fbc) user.fbc = fbc;

  const body = {
    data: [{
      event_name: 'Purchase',
      event_time: Math.floor(Date.now() / 1000),
      event_id: String(eventId),
      action_source: 'website',
      event_source_url: url || undefined,
      user_data: user,
      custom_data: { currency: 'BRL', value: Number((cents / 100).toFixed(2)) },
    }],
  };
  try {
    const r = await fetch(`https://graph.facebook.com/v21.0/${encodeURIComponent(pixel)}/events?access_token=${encodeURIComponent(token)}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    });
    if (!r.ok) console.error('Meta CAPI erro', r.status, await r.text().catch(() => ''));
  } catch (e) {
    console.error('Meta CAPI falhou', e);
  }
}

module.exports = { sendPurchase };
