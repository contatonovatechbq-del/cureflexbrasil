// POST /api/webhook  -> a Velani avisa aqui quando o PIX é pago.
// O webhook da postbackUrl não tem assinatura, então NÃO confiamos no corpo:
// consultamos a transação na API antes de considerar o pedido pago.
const { velani } = require('./_velani');
const { notify, brl } = require('./_notify');
const { sendPurchase } = require('./_meta');

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).end();
  const id = req.body && req.body.data && req.body.data.id;
  if (!id || !/^[A-Za-z0-9_-]{1,100}$/.test(String(id))) return res.status(200).json({ ok: true });

  try {
    const r = await velani('/v1/transactions/' + encodeURIComponent(id));
    const d = r.json && r.json.data;
    if (d && d.status === 'paid') {
      // externalId: "front-..." no pedido principal, "up3-compressa-<idDoFront>" nos ups
      // Garante a venda no Meta mesmo se o cliente fechou a página (o Meta deduplica pelo event_id)
      await sendPurchase(req, { eventId: d.id, cents: d.amount, customer: d.customer || { name: d.customerName } });
      const ext = String(d.externalId || '');
      const m = ext.match(/^(up\d+)-[a-z]+-(.+)$/);
      if (m) await notify(`✅ ${m[1].toUpperCase()} PAGO — ${brl(d.amount)}\nDo pedido FRONT: ${m[2]}`);
      else await notify(`✅ FRONT PAGO — ${brl(d.amount)}\nID: ${d.id}`);
    }
  } catch (e) {
    console.error('Erro ao confirmar webhook', e);
  }
  return res.status(200).json({ ok: true });
};
