// POST /api/upsell  -> cria o PIX de uma oferta pós-compra, ligada ao pedido principal
const { velani, UPSELLS } = require('./_velani');

const digits = (v) => String(v || '').replace(/\D/g, '');
const clean = (v, max) => String(v || '').trim().slice(0, max);

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Método não permitido' });
  const b = req.body || {};

  const offer = UPSELLS[b.offer];
  if (!offer) return res.status(400).json({ error: 'Oferta inválida' });
  const parentId = String(b.parentId || '');
  if (!/^[A-Za-z0-9_-]{1,100}$/.test(parentId)) return res.status(400).json({ error: 'Pedido inválido' });

  const name = clean(b.name, 80);
  const email = clean(b.email, 120);
  const phone = digits(b.phone);
  const cpf = digits(b.cpf);
  if (name.split(' ').filter(Boolean).length < 2 || !/^\S+@\S+\.\S+$/.test(email) || phone.length < 10 || cpf.length !== 11) {
    return res.status(400).json({ error: 'Dados do cliente inválidos' });
  }

  try {
    // Só oferece o up se o pedido principal estiver mesmo pago
    const parent = await velani('/v1/transactions/' + encodeURIComponent(parentId));
    if (!parent.ok || !parent.json.data || parent.json.data.status !== 'paid') {
      return res.status(409).json({ error: 'Pedido principal ainda não foi pago' });
    }

    const tag = 'UP' + offer.n;
    const externalId = tag.toLowerCase() + '-' + b.offer + '-' + parentId;
    const body = {
      paymentMethod: 'pix',
      amount: offer.cents,
      customer: { name, email, phone, document: { type: 'cpf', number: cpf } },
      items: [{ title: tag, unitPrice: offer.cents, quantity: 1 }],
      externalId,
      description: tag,
    };
    if (process.env.WEBHOOK_URL) body.postbackUrl = process.env.WEBHOOK_URL;

    const r = await velani('/v1/transactions', {
      method: 'POST',
      headers: { 'x-idempotency-key': externalId },
      body: JSON.stringify(body),
    });
    if (!r.ok || !r.json.data) {
      console.error('Velani erro (upsell)', r.status, JSON.stringify(r.json));
      return res.status(502).json({ error: 'Não foi possível gerar o PIX.' });
    }
    const d = r.json.data;
    console.log('UPSELL CRIADO', JSON.stringify({ id: d.id, offer: b.offer, parentId }));
    return res.status(200).json({ id: d.id, amount: d.amount, pixQrCode: d.pixQrCode, pixQrCodeImage: d.pixQrCodeImage });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'Erro interno' });
  }
};
