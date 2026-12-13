// Funções compartilhadas com a API da Velani.
// A chave secreta fica SÓ na variável de ambiente VELANI_SECRET_KEY (nunca no código nem no HTML).
const BASE = 'https://api.velanipagamentos.com.br/api/v1/api-gateway';

async function velani(path, options = {}) {
  const key = process.env.VELANI_SECRET_KEY;
  if (!key) throw new Error('VELANI_SECRET_KEY não configurada');
  const res = await fetch(BASE + path, {
    ...options,
    headers: { 'Content-Type': 'application/json', 'x-api-key': key, ...(options.headers || {}) },
  });
  const json = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, json };
}

// Preços definidos no servidor: o navegador só diz QUAL kit, nunca o valor.
const KITS = {
  um: { cents: 2990, units: 1, title: '1 Joelheira CureFlex' },
  dois: { cents: 4990, units: 2, title: '2 Joelheiras CureFlex' },
  quatro: { cents: 6990, units: 4, title: 'Compre 2, leve 2 grátis (4 Joelheiras CureFlex)' },
};
// Order bump principal: kit de faixas elásticas
const BUMP = { cents: 1990, title: 'Order bump: Kit 3 faixas elásticas de exercício' };
// Order bumps extras (caixinhas antes do PIX)
const EXTRA_BUMPS = {
  faixa: { cents: 1990, title: 'Order bump: Faixa infrapatelar (tira para tendão patelar)' },
  protecao: { cents: 790, title: 'Order bump: Proteção de entrega (reenvio em caso de extravio)' },
};
// Ofertas depois do pagamento (cada uma vira um PIX separado)
// n = posição do up no funil (aparece como UP1, UP2... no painel da Velani). Mesma ordem do checkout.
const UPSELLS = {
  prioritario: { n: 1, cents: 2490, title: 'Envio prioritário + garantia estendida 12 meses' },
  bolsa: { n: 2, cents: 1990, title: 'Bolsa de transporte e lavagem para a joelheira' },
  compressa: { n: 3, cents: 2990, title: 'Compressa de gel quente/frio para joelho' },
  massageador: { n: 4, cents: 4990, title: 'Massageador elétrico de joelho' },
  palmilha: { n: 5, cents: 2490, title: 'Palmilha de gel com amortecimento' },
  meia: { n: 6, cents: 2990, title: 'Par de meias de compressão' },
  tornozeleira: { n: 7, cents: 3490, title: 'Tornozeleira de compressão ajustável' },
  kinesio: { n: 8, cents: 1990, title: 'Bandagem elástica (kinesio) 5 m' },
};
// Frete por estado (UF), em centavos. Mude os valores como quiser.
// Pra deixar um estado grátis, coloque 0. Estado que não estiver na lista usa FRETE_PADRAO.
const FRETE_PADRAO = 0; // 0 = frete grátis
const FRETE_POR_UF = {
  // exemplos: SP: 1590, SC: 0,
};
const UFS = ['AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO'];
function freteDe(uf) {
  if (!UFS.includes(uf)) return null;
  return Object.prototype.hasOwnProperty.call(FRETE_POR_UF, uf) ? FRETE_POR_UF[uf] : FRETE_PADRAO;
}
const SIZES = ['P', 'M', 'G', 'GG'];
const SIDES = { esq: 'esquerdo', dir: 'direito' };

module.exports = { velani, KITS, BUMP, EXTRA_BUMPS, UPSELLS, SIZES, SIDES, freteDe, FRETE_PADRAO, FRETE_POR_UF };
