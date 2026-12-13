// GET /api/status?id=...  -> devolve só o status do pagamento
const { velani } = require('./_velani');
const { sendPurchase } = require('./_meta');

module.exports = async (req, res) => {
  const id = String((req.query && req.query.id) || '');
  if (!/^[A-Za-z0-9_-]{1,100}$/.test(id)) return res.status(400).json({ error: 'id inválido' });
  try {
    const r = await velani('/v1/transactions/' + encodeURIComponent(id));
    if (!r.ok || !r.json.data) return res.status(502).json({ error: 'Falha ao consultar' });
    const d = r.json.data;
    // Compra confirmada: avisa o Meta pelo servidor (mesmo event_id do pixel do navegador)
    if (d.status === 'paid') {
      await sendPurchase(req, { eventId: d.id, cents: d.amount, customer: d.customer, url: req.headers && req.headers.referer });
    }
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json({ status: d.status, amount: d.amount });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'Erro interno' });
  }
};
