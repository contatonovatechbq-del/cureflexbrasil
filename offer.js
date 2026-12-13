// Seletor de ofertas da CureFlex, usado na página de venda e no checkout.
// Os preços aqui são só para mostrar; o valor cobrado de verdade é o do servidor (api/_velani.js).
(function () {
  var OFFERS = [
    { id: 'um', units: 1, name: '1 Joelheira', badge: 'Economize 70%', cents: 2990, old: 'R$ 99,99',
      sub: 'Comece por um joelho e sinta o conforto no dia a dia.' },
    { id: 'dois', units: 2, name: '2 Joelheiras', badge: 'Economize R$ 150', cents: 4990, old: 'R$ 199,98',
      sub: 'Cubra os dois joelhos. Apenas R$ 24,95 cada.', tag: 'MAIS POPULAR', tagBg: '#102F46' },
    { id: 'quatro', units: 4, name: 'Compre 2, leve 2 grátis', badge: 'Economize R$ 330', cents: 6990, old: 'R$ 399,96',
      sub: 'Use um par, lave o outro. Apenas R$ 17,48 cada.', tag: 'MELHOR CUSTO-BENEFÍCIO', tagBg: '#B84E0B', free: '+2 GRÁTIS' }
  ];
  var SIZES = [['P', 'P · 45–65 kg'], ['M', 'M · 65–85 kg'], ['G', 'G · 85–105 kg'], ['GG', 'GG · 105–125 kg']];
  var SIDES = [['esq', 'Esquerdo'], ['dir', 'Direito']];
  var IMG = 'images/catalogo-1.webp';

  function brl(c) { return 'R$ ' + (c / 100).toFixed(2).replace('.', ','); }
  function offer(id) { for (var i = 0; i < OFFERS.length; i++) if (OFFERS[i].id === id) return OFFERS[i]; return OFFERS[1]; }
  function defaultSide(i) { return i % 2 === 0 ? 'esq' : 'dir'; }

  // Ajusta a lista de unidades ao número da oferta, mantendo o que já foi escolhido
  function fit(state) {
    var n = offer(state.offer).units;
    var u = (state.units || []).slice(0, n);
    while (u.length < n) u.push({ size: u.length ? u[0].size : '', side: defaultSide(u.length) });
    state.units = u;
    return state;
  }

  // Lê "?kit=dois&u=M.esq,G.dir" da URL
  function fromQuery(q) {
    var st = { offer: offer(q.get('kit')).id, units: [] };
    (q.get('u') || '').split(',').forEach(function (part) {
      var p = part.split('.');
      var okSize = SIZES.some(function (s) { return s[0] === p[0]; });
      var okSide = SIDES.some(function (s) { return s[0] === p[1]; });
      if (okSize || okSide) st.units.push({ size: okSize ? p[0] : '', side: okSide ? p[1] : 'esq' });
    });
    return fit(st);
  }
  function toQuery(state) {
    return 'kit=' + state.offer + '&u=' + state.units.map(function (u) { return (u.size || '') + '.' + u.side; }).join(',');
  }
  // Índice da primeira joelheira sem tamanho, ou -1 se está tudo certo
  function missing(state) {
    for (var i = 0; i < state.units.length; i++) if (!state.units[i].size) return i;
    return -1;
  }

  var CSS = '' +
    '.cfo{display:flex;flex-direction:column;gap:14px;font-family:Inter,system-ui,sans-serif;color:#13202B}' +
    '.cfo-card{position:relative;display:block;width:100%;text-align:left;background:#fff;border:2px solid #D5DEE5;border-radius:14px;padding:12px 14px;cursor:pointer;font:inherit;color:inherit}' +
    '.cfo-card.on{border-color:#102F46;background:#F5F9FC;box-shadow:0 0 0 3px #D6E6F0}' +
    '.cfo-tag{position:absolute;top:-11px;right:12px;color:#fff;font-size:10px;font-weight:800;letter-spacing:.05em;padding:3px 9px;border-radius:999px}' +
    '.cfo-top{display:flex;align-items:center;gap:12px}' +
    '.cfo-img{position:relative;flex:0 0 auto;width:48px;height:48px}' +
    '.cfo-img img{width:48px;height:48px;object-fit:cover;border-radius:8px;display:block}' +
    '.cfo-free{position:absolute;left:-4px;bottom:-6px;background:#1A7F4B;color:#fff;font-size:9px;font-weight:800;padding:2px 5px;border-radius:5px;white-space:nowrap}' +
    '.cfo-mid{flex:1 1 auto;min-width:0}' +
    '.cfo-name{display:flex;flex-wrap:wrap;align-items:center;gap:6px;font-size:16px;font-weight:800}' +
    '.cfo-badge{background:#E3F4EA;color:#156B3F;font-size:11px;font-weight:700;padding:2px 8px;border-radius:999px}' +
    '.cfo-sub{font-size:13px;color:#4A5A66;margin-top:2px}' +
    '.cfo-price{flex:0 0 auto;text-align:right}' +
    '.cfo-now{font-size:19px;font-weight:800;color:#102F46;white-space:nowrap}' +
    '.cfo-old{font-size:12px;color:#5B6B78;text-decoration:line-through;white-space:nowrap}' +
    '.cfo-units{display:flex;flex-direction:column;gap:8px;margin-top:12px;cursor:default}' +
    '.cfo-row{display:grid;grid-template-columns:68px minmax(0,1fr) minmax(0,1fr);gap:8px;align-items:center}' +
    '.cfo-row span{font-size:13px;color:#4A5A66;font-weight:600}' +
    '.cfo-row select{font:inherit;font-size:14px;padding:10px 8px;border:1.5px solid #C9D4DC;border-radius:10px;background:#fff;color:#13202B;width:100%;min-width:0}' +
    '.cfo-row select.bad{border-color:#C0392B;box-shadow:0 0 0 3px #F8D7D3}' +
    '.cfo-switch{align-self:center;background:none;border:0;color:#102F46;font:700 14px Inter,sans-serif;text-decoration:underline;cursor:pointer;padding:6px 10px}' +
    '@media (max-width:420px){.cfo-row{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.cfo-row span{grid-column:span 2}}';

  function injectCss() {
    if (document.getElementById('cfo-css')) return;
    var s = document.createElement('style'); s.id = 'cfo-css'; s.textContent = CSS; document.head.appendChild(s);
  }

  // Desenha o seletor dentro de "box". onChange é chamado a cada mudança.
  function mount(box, state, onChange, opts) {
    injectCss();
    opts = opts || {};
    var flagged = -1;
    var expanded = false; // modo compacto: mostra só a oferta escolhida
    function draw() {
      box.innerHTML = '';
      var wrap = document.createElement('div'); wrap.className = 'cfo';
      OFFERS.forEach(function (o) {
        var on = state.offer === o.id;
        if (opts.compact && !expanded && !on) return;
        var card = document.createElement('div');
        card.className = 'cfo-card' + (on ? ' on' : '');
        card.setAttribute('role', 'radio'); card.setAttribute('aria-checked', String(on)); card.tabIndex = opts.locked ? -1 : 0;
        card.innerHTML =
          (o.tag ? '<span class="cfo-tag" style="background:' + o.tagBg + '">' + o.tag + '</span>' : '') +
          '<div class="cfo-top">' +
            '<div class="cfo-img"><img src="' + IMG + '" alt="">' + (o.free ? '<span class="cfo-free">' + o.free + '</span>' : '') + '</div>' +
            '<div class="cfo-mid"><div class="cfo-name">' + o.name + ' <span class="cfo-badge">' + o.badge + '</span></div><div class="cfo-sub">' + o.sub + '</div></div>' +
            '<div class="cfo-price"><div class="cfo-now">' + brl(o.cents) + '</div><div class="cfo-old">' + o.old + '</div></div>' +
          '</div>';
        function pick() { if (opts.locked || state.offer === o.id) return; state.offer = o.id; fit(state); flagged = -1; expanded = false; draw(); onChange(state); }
        card.addEventListener('click', function (e) { if (!e.target.closest('select')) pick(); });
        card.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });

        if (on) {
          var units = document.createElement('div'); units.className = 'cfo-units';
          state.units.forEach(function (u, i) {
            var row = document.createElement('div'); row.className = 'cfo-row';
            var lab = document.createElement('span'); lab.textContent = 'Joelheira ' + (i + 1); row.appendChild(lab);
            var s1 = document.createElement('select'); s1.setAttribute('aria-label', 'Tamanho da joelheira ' + (i + 1));
            s1.innerHTML = '<option value="">Tamanho</option>' + SIZES.map(function (s) { return '<option value="' + s[0] + '"' + (u.size === s[0] ? ' selected' : '') + '>' + s[1] + '</option>'; }).join('');
            if (flagged === i && !u.size) s1.className = 'bad';
            s1.disabled = !!opts.locked;
            s1.onchange = function () { u.size = s1.value; s1.className = ''; onChange(state); };
            var s2 = document.createElement('select'); s2.setAttribute('aria-label', 'Lado da joelheira ' + (i + 1));
            s2.innerHTML = SIDES.map(function (s) { return '<option value="' + s[0] + '"' + (u.side === s[0] ? ' selected' : '') + '>' + s[1] + '</option>'; }).join('');
            s2.disabled = !!opts.locked;
            s2.onchange = function () { u.side = s2.value; onChange(state); };
            row.appendChild(s1); row.appendChild(s2); units.appendChild(row);
          });
          card.appendChild(units);
        }
        wrap.appendChild(card);
      });
      if (opts.compact && !opts.locked) {
        var t = document.createElement('button');
        t.type = 'button'; t.className = 'cfo-switch';
        t.textContent = expanded ? 'Manter a oferta escolhida' : 'Trocar oferta';
        t.onclick = function () { expanded = !expanded; draw(); };
        wrap.appendChild(t);
      }
      box.appendChild(wrap);
    }
    draw();
    return {
      redraw: draw,
      lock: function () { opts.locked = true; draw(); },
      // Marca o primeiro tamanho faltando e devolve false se algo falta
      check: function () {
        var i = missing(state);
        if (i < 0) return true;
        flagged = i; draw();
        var bad = box.querySelector('select.bad');
        if (bad) { bad.scrollIntoView({ behavior: 'smooth', block: 'center' }); bad.focus(); }
        return false;
      }
    };
  }

  window.CFOffer = { OFFERS: OFFERS, offer: offer, fit: fit, fromQuery: fromQuery, toQuery: toQuery, missing: missing, mount: mount, brl: brl, SIDES: SIDES };
})();
