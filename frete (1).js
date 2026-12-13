// GET /api/frete  -> tabela de frete por estado, pro checkout mostrar o valor antes do pagamento
const { FRETE_PADRAO, FRETE_POR_UF } = require('./_velani');

module.exports = (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.status(200).json({ padrao: FRETE_PADRAO, porUf: FRETE_POR_UF });
};
