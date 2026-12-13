// POST /api/pix  -> cria a cobrança PIX na Velani e devolve o QR Code
const { notify, brl } = require('./_notify');
const { velani, KITS, BUMP, EXTRA_BUMPS, SIZES, SIDES, freteDe } = require('./_velani');

const digits = (v) => String(v || '').replace(/\D/g, '');
const clean = (v, max) => String(v || '').trim().slice(0, max);

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Método não permitido' });

  const b = req.body || {};
  const kit = KITS[b.kit];
  if (!kit) return res.status(400).json({ error: 'Kit inválido' });
  const units = Array.isArray(b.units) ? b.units : [];
  if (units.length !== kit.units) return res.status(400).json({ error: 'Quantidade de joelheiras inválida' });
  for (const u of units) {
    if (!u || !SIZES.includes(u.size)) return res.status(400).json({ error: 'Escolha o tamanho de cada joelheira' });
    if (!SIDES[u.side]) return res.status(400).json({ error: 'Lado da joelheira inválido' });
  }
  const unitsTxt = units.map((u, i) => `J${i + 1}: ${u.size} ${SIDES[u.side]}`).join(', ');

  const name = clean(b.name, 80);
  const email = clean(b.email, 120);
  const phone = digits(b.phone);
  const cpf = digits(b.cpf);
  const a = b.address || {};
  const address = {
    cep: digits(a.cep), street: clean(a.street, 120), number: clean(a.number, 20),
    complement: clean(a.complement, 60), district: clean(a.district, 60),
    city: clean(a.city, 60), state: clean(a.state, 2).toUpperCase(),
  };

  if (name.split(' ').filter(Boolean).length < 2) return res.status(400).json({ error: 'Informe nome e sobrenome' });
  if (!/^\S+@\S+\.\S+$/.test(email)) return res.status(400).json({ error: 'E-mail inválido' });
  if (phone.length < 10 || phone.length > 11) return res.status(400).json({ error: 'Telefone inválido' });
  if (cpf.length !== 11) return res.status(400).json({ error: 'CPF inválido' });
  if (address.cep.length !== 8 || !address.street || !address.number || !address.city || address.state.length !== 2) {
    return res.status(400).json({ error: 'Endereço incompleto' });
  }

  const externalId = 'front-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8);
  const addr = `${address.street}, ${address.number}${address.complement ? ' ' + address.complement : ''} - ${address.district} - ${address.city}/${address.state} - CEP ${address.cep}`;
  // No painel da Velani aparece só FRONT / FRONT BUMP1-3. Os detalhes vão pra ti por mensagem (api/_notify.js).
  const items = [{ title: 'FRONT', unitPrice: kit.cents, quantity: 1 }];
  const tags = [];
  if (b.bump === true) {
    items.push({ title: 'FRONT BUMP1', unitPrice: BUMP.cents, quantity: 1 });
    tags.push('BUMP1');
  }
  const extras = Array.isArray(b.extraBumps) ? [...new Set(b.extraBumps)] : [];
  for (const key of ['faixa', 'protecao']) {
    if (!extras.includes(key)) continue;
    const eb = EXTRA_BUMPS[key];
    const tag = key === 'faixa' ? 'BUMP2' : 'BUMP3';
    items.push({ title: 'FRONT ' + tag, unitPrice: eb.cents, quantity: 1 });
    tags.push(tag);
  }
  const frete = freteDe(address.state);
  if (frete === null) return res.status(400).json({ error: 'Estado (UF) inválido' });
  if (frete > 0) items.push({ title: 'FRONT FRETE', unitPrice: frete, quantity: 1 });
  const summary = `FRONT | ${unitsTxt}${tags.length ? ' | ' + tags.join(', ') : ''}`;
  const amount = items.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
  // Na Velani vai um item só, "FRONT", com o valor total (joelheiras + bumps + frete).
  // O que foi escolhido chega na notificação.
  const velaniItems = [{ title: 'FRONT', unitPrice: amount, quantity: 1 }];

  const body = {
    paymentMethod: 'pix',
    amount,
    customer: { name, email, phone, document: { type: 'cpf', number: cpf } },
    items: velaniItems,
    externalId,
    description: 'FRONT',
  };
  if (process.env.WEBHOOK_URL) body.postbackUrl = process.env.WEBHOOK_URL;
  if (b.tracking && typeof b.tracking === 'object') {
    const t = {};
    for (const k of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term']) {
      if (b.tracking[k]) t[k] = clean(b.tracking[k], 120);
    }
    if (Object.keys(t).length) body.tracking = t;
  }

  try {
    const r = await velani('/v1/transactions', {
      method: 'POST',
      headers: { 'x-idempotency-key': externalId },
      body: JSON.stringify(body),
    });
    if (!r.ok || !r.json.data) {
      console.error('Velani erro', r.status, JSON.stringify(r.json));
      return res.status(502).json({ error: 'Não foi possível gerar o PIX. Tente de novo.' });
    }
    const d = r.json.data;
    await notify([
      `🟡 NOVO PEDIDO (aguardando PIX) — ${brl(amount)}`,
      `ID: ${d.id}`,
      `${summary.replace('FRONT | ', '')}`,
      `Cliente: ${name} | CPF ${cpf} | ${phone} | ${email}`,
      `Entrega: ${addr}`,
    ].join('\n'));
    return res.status(200).json({
      id: d.id, amount: d.amount, pixQrCode: d.pixQrCode,
      pixQrCodeImage: d.pixQrCodeImage, expiresAt: d.expiresAt,
    });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'Erro interno ao gerar o PIX' });
  }
};
