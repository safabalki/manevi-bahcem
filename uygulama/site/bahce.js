// Manevi Bahçem — SVG bahçe çizimi. Bahçe sevap ölçmez; yalnızca devamlılığı gösterir.
(function () {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const VAKITLER = ['sabah', 'ogle', 'ikindi', 'aksam', 'yatsi'];
  const VAKIT_AD = { sabah: 'Sabah', ogle: 'Öğle', ikindi: 'İkindi', aksam: 'Akşam', yatsi: 'Yatsı' };
  const SUNNET = { sabah: ['s_sabah'], ogle: ['s_ogle_once', 's_ogle_sonra'], ikindi: [], aksam: ['s_aksam'], yatsi: ['s_yatsi'] };

  function el(ad, ozellik, ust) {
    const e = document.createElementNS(NS, ad);
    for (const k in ozellik) e.setAttribute(k, ozellik[k]);
    if (ust) ust.appendChild(e);
    return e;
  }

  function gokRenk(saat) {
    if (saat < 5 || saat >= 20) return ['#1d2b4f', '#3b4d7a', true];
    if (saat < 8) return ['#f6c8a0', '#cfe6f2', false];
    if (saat < 16) return ['#8fd0ee', '#e3f4fb', false];
    if (saat < 18) return ['#f3b27a', '#f9e2c0', false];
    return ['#6c5a8e', '#e79a7b', false];
  }

  function agac(g, x, y, durum, olcek, meyve) {
    const a = el('g', { class: 'agac agac-' + durum, transform: `translate(${x} ${y}) scale(${olcek})` }, g);
    if (durum === 'bekliyor') {
      el('ellipse', { cx: 0, cy: 2, rx: 16, ry: 4, fill: '#7a5b3a', opacity: 0.35 }, a);
      el('path', { d: 'M0 0 C0 -10 1 -18 0 -26', stroke: '#6b8f3a', 'stroke-width': 3, fill: 'none', 'stroke-linecap': 'round' }, a);
      el('ellipse', { cx: -7, cy: -22, rx: 7, ry: 3.5, fill: '#8cc152', transform: 'rotate(-30 -7 -22)' }, a);
      el('ellipse', { cx: 7, cy: -27, rx: 7, ry: 3.5, fill: '#8cc152', transform: 'rotate(30 7 -27)' }, a);
      return a;
    }
    const soluk = durum === 'kacirildi';
    const renk = soluk ? ['#c9c08a', '#b5ad77', '#d8d0a0'] : durum === 'muaf' ? ['#9fd09a', '#86c182', '#b7ddb2'] : ['#5fae4f', '#4a9a42', '#7cc366'];
    el('ellipse', { cx: 0, cy: 2, rx: 24, ry: 5, fill: '#4b3a26', opacity: 0.25 }, a);
    el('path', { d: 'M-4 0 L-3 -38 L3 -38 L4 0 Z', fill: soluk ? '#9b8565' : '#7a5a3a' }, a);
    el('path', { d: 'M0 -30 L-10 -42 M0 -34 L9 -46', stroke: soluk ? '#9b8565' : '#7a5a3a', 'stroke-width': 2.5, 'stroke-linecap': 'round' }, a);
    const tepe = el('g', { class: 'tepe', opacity: soluk ? 0.7 : 1 }, a);
    el('circle', { cx: -14, cy: -50, r: 17, fill: renk[1] }, tepe);
    el('circle', { cx: 14, cy: -52, r: 17, fill: renk[1] }, tepe);
    el('circle', { cx: 0, cy: -66, r: 21, fill: renk[0] }, tepe);
    el('circle', { cx: -6, cy: -72, r: 8, fill: renk[2], opacity: 0.7 }, tepe);
    if (meyve && !soluk) {
      [[-14, -48], [12, -56], [2, -74], [-4, -58], [18, -44]].forEach(([mx, my]) =>
        el('circle', { cx: mx, cy: my, r: 3.2, fill: '#e8553e', stroke: '#c43c28', 'stroke-width': 0.6 }, tepe));
    }
    if (durum === 'kaza') {
      el('path', { d: 'M22 -30 q-5 7 0 10 q5 -3 0 -10 Z', fill: '#4aa3df' }, a);
    }
    return a;
  }

  function cicek(g, x, y, renk) {
    const c = el('g', { class: 'cicek', transform: `translate(${x} ${y})` }, g);
    el('path', { d: 'M0 0 L0 -9', stroke: '#4f8f3a', 'stroke-width': 1.5 }, c);
    for (let i = 0; i < 5; i++) {
      const aci = (i / 5) * Math.PI * 2;
      el('circle', { cx: Math.cos(aci) * 3.2, cy: -10 + Math.sin(aci) * 3.2, r: 2.6, fill: renk }, c);
    }
    el('circle', { cx: 0, cy: -10, r: 2, fill: '#ffd34d' }, c);
  }

  function kus(g, x, y, i) {
    const k = el('g', { class: 'kus', style: `animation-delay:${-i * 1.3}s`, transform: `translate(${x} ${y})` }, g);
    el('path', { d: 'M-6 0 Q-3 -4 0 0 Q3 -4 6 0', stroke: '#2f3b4a', 'stroke-width': 1.6, fill: 'none', 'stroke-linecap': 'round' }, k);
  }

  function kelebek(g, x, y, i) {
    const k = el('g', { class: 'kelebek', style: `animation-delay:${-i * 0.9}s`, transform: `translate(${x} ${y})` }, g);
    el('ellipse', { cx: -3, cy: 0, rx: 3.5, ry: 2.5, fill: '#f29fc5' }, k);
    el('ellipse', { cx: 3, cy: 0, rx: 3.5, ry: 2.5, fill: '#f29fc5' }, k);
    el('rect', { x: -0.5, y: -2.5, width: 1, height: 5, fill: '#5b4a60' }, k);
  }

  /**
   * ciz(svg, { gun: {...}, durumlar: {sabah:'kildim'|'kaza'|'bekliyor'|'kacirildi'|'muaf'}, seviye: 0-4,
   *            kuranOran: 0..1, saat: 0-23 })
   */
  function ciz(svg, s) {
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    svg.setAttribute('viewBox', '0 0 400 300');
    const gun = s.gun || {};
    const [ust, alt, gece] = gokRenk(s.saat);
    const defs = el('defs', {}, svg);
    const lg = el('linearGradient', { id: 'gok', x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
    el('stop', { offset: '0', 'stop-color': ust }, lg);
    el('stop', { offset: '1', 'stop-color': alt }, lg);
    const su = el('linearGradient', { id: 'su', x1: 0, y1: 0, x2: 1, y2: 0 }, defs);
    el('stop', { offset: '0', 'stop-color': '#5ab6e6' }, su);
    el('stop', { offset: '0.5', 'stop-color': '#8fd3f4' }, su);
    el('stop', { offset: '1', 'stop-color': '#5ab6e6' }, su);
    el('rect', { x: 0, y: 0, width: 400, height: 300, fill: 'url(#gok)' }, svg);

    // Gök: güneş / ay / yıldızlar
    const gok = el('g', {}, svg);
    if (gun.vitir || gun.gece || gece) {
      el('circle', { cx: 340, cy: 48, r: 16, fill: '#fdf3c4' }, gok);
      el('circle', { cx: 347, cy: 43, r: 14, fill: gece ? ust : '#cfe6f2' }, gok);
      const yildiz = (gun.vitir ? 4 : 0) + (gun.gece ? 5 : 0) + (gece ? 3 : 0);
      for (let i = 0; i < yildiz; i++) {
        el('circle', { class: 'yildiz', style: `animation-delay:${-i * 0.7}s`, cx: 30 + ((i * 73) % 280), cy: 18 + ((i * 37) % 60), r: 1.4, fill: '#fff8d6' }, gok);
      }
    }
    if (!gece) {
      const gx = 60, gy = 52;
      if (gun.kusluk) {
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * Math.PI * 2;
          el('line', { x1: gx + Math.cos(a) * 22, y1: gy + Math.sin(a) * 22, x2: gx + Math.cos(a) * 30, y2: gy + Math.sin(a) * 30, stroke: '#ffd34d', 'stroke-width': 2.5, 'stroke-linecap': 'round' }, gok);
        }
      }
      el('circle', { cx: gx, cy: gy, r: 17, fill: gun.kusluk ? '#ffd34d' : '#ffe9a3' }, gok);
    }

    // Tepeler (seviye arttıkça daha yeşil)
    const yesil = ['#b9cf8f', '#a5c97a', '#8fc06a', '#79b65c', '#63ab50'][s.seviye] || '#b9cf8f';
    el('path', { d: 'M0 175 C70 130 140 150 200 160 C270 140 330 125 400 150 L400 300 L0 300 Z', fill: yesil, opacity: 0.55 }, svg);
    el('path', { d: 'M0 195 C90 170 170 185 230 190 C300 180 350 172 400 182 L400 300 L0 300 Z', fill: yesil }, svg);
    el('rect', { x: 0, y: 228, width: 400, height: 72, fill: '#c9a46c' }, svg);
    el('path', { d: 'M0 228 C100 222 300 234 400 226 L400 236 L0 236 Z', fill: yesil }, svg);

    // Dere: Kur'an
    const oran = Math.max(0, Math.min(1, s.kuranOran || 0));
    if (oran > 0) {
      const k = 6 + oran * 14;
      el('path', { class: 'dere', d: `M-10 ${268 - k / 2} C80 ${256 - k / 2} 160 ${282 - k / 2} 240 ${266 - k / 2} C300 ${256 - k / 2} 350 ${270 - k / 2} 410 ${262 - k / 2}`, stroke: 'url(#su)', 'stroke-width': k, fill: 'none', opacity: 0.55 + oran * 0.45, 'stroke-linecap': 'round' }, svg);
    } else {
      for (let i = 0; i < 14; i++) el('circle', { cx: 10 + i * 29, cy: 266 + ((i * 7) % 6), r: 2.4, fill: '#a98a5c' }, svg);
    }

    // Çeşme: Seyyidü'l-istiğfar
    if (gun.istigfar) {
      const c = el('g', { transform: 'translate(22 236)' }, svg);
      el('rect', { x: -10, y: -24, width: 20, height: 24, rx: 3, fill: '#e9e2d0', stroke: '#b9ad8f' }, c);
      el('path', { d: 'M-10 -24 Q0 -34 10 -24', fill: '#d8ceb4', stroke: '#b9ad8f' }, c);
      el('path', { class: 'damla', d: 'M0 -14 q-3 4 0 6 q3 -2 0 -6 Z', fill: '#4aa3df' }, c);
    }

    // Ağaçlar ve çiçekler
    const olcek = 1.0 + (s.seviye || 0) * 0.09;
    const cicekRenk = ['#f6a5c0', '#c8a6f3', '#ffb36b', '#ff8a8a', '#9ad0ff'];
    VAKITLER.forEach((v, i) => {
      const x = 52 + i * 74, y = 228;
      const durum = (s.durumlar && s.durumlar[v]) || 'bekliyor';
      const ag = agac(svg, x, y, durum, olcek, !!gun.oruc);
      ag.style.animationDelay = (-i * 0.8) + 's';
      SUNNET[v].forEach((sid, j) => {
        if (gun[sid]) cicek(svg, x + (j === 0 ? -20 : 20), y + 4, cicekRenk[(i + j) % 5]);
      });
      el('text', { x, y: y + 22, 'text-anchor': 'middle', class: 'agac-ad' }, svg).textContent = VAKIT_AD[v];
    });

    // Kuşlar: tesbihat, kelebekler: Âyetelkürsî
    for (let i = 0; i < (gun.tesbihat || 0); i++) kus(svg, 120 + i * 34, 40 + (i % 2) * 14, i);
    for (let i = 0; i < (gun.kursi || 0); i++) kelebek(svg, 80 + i * 66, 120 + (i % 2) * 18, i);
  }

  window.Bahce = { ciz, VAKITLER, VAKIT_AD };
})();
