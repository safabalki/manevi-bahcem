// Manevi Bahçem — uygulama
(function () {
  'use strict';
  const $ = (s, k) => (k || document).querySelector(s);
  const $$ = (s, k) => Array.from((k || document).querySelectorAll(s));
  const VAKITLER = Bahce.VAKITLER;
  const SEVIYE = [
    { ad: 'Tohum', acik: 'Her bahçe bir tohumla başlar.' },
    { ad: 'Fidan', acik: 'Farzlarda devamlılık arttıkça bahçen filizleniyor.' },
    { ad: 'Bahçe', acik: 'Beş vakitte istikrar bahçeni yeşertiyor.' },
    { ad: 'Bağ', acik: 'Farzlar tam, sünnetler bahçeni süslüyor.' },
    { ad: 'Bostan', acik: 'Farzlar, sünnetler ve Kur\'an bir arada.' },
  ];
  const VARSAYILAN_AYAR = {
    kurulum: false,
    kuranHedef: 2,
    gorunur: ['s_sabah', 's_ogle_once', 's_ogle_sonra', 's_aksam', 's_yatsi', 'vitir', 'tesbihat', 'kuran'],
    cinsiyet: '',
    konum: null,
    bildirim: { acik: false, vakitler: ['sabah', 'ogle', 'ikindi', 'aksam', 'yatsi'], cuma: true, oruc: true, kuran: '21:00' },
  };

  let GOREV = null, HADIS = null;
  const durum = {
    kullanici: null, googleAcik: false, vapid: '',
    ayar: oku('mb_ayar', null) || JSON.parse(JSON.stringify(VARSAYILAN_AYAR)),
    gunler: oku('mb_gunler', {}),
    vakit: oku('mb_vakit', {}),
    secili: null, // seçili tarih
    sekme: 'bahce',
  };

  function oku(a, v) { try { const x = JSON.parse(localStorage.getItem(a)); return x === null ? v : x; } catch (e) { return v; } }
  function yaz(a, v) { try { localStorage.setItem(a, JSON.stringify(v)); } catch (e) { /* dolu */ } }

  // ---------- Tarih ve vakit ----------
  function tarihStr(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function gunEkle(t, n) { const d = new Date(t + 'T12:00:00'); d.setDate(d.getDate() + n); return tarihStr(d); }
  function dakika(hhmm) { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; }
  function simdiDk() { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); }
  const tz = (Intl.DateTimeFormat().resolvedOptions().timeZone) || 'Europe/Istanbul';

  /** İmsaktan önce önceki gün sayılır (yatsı gece yarısından sonra da kılınabilir). */
  function aktifGun() {
    const bugun = tarihStr(new Date());
    const v = durum.vakit[bugun];
    if (v && simdiDk() < dakika(v.sabah)) return gunEkle(bugun, -1);
    return bugun;
  }

  async function vakitGetir(t) {
    const k = durum.ayar.konum;
    if (!k) return null;
    if (durum.vakit[t] && durum.vakit[t]._k === k.enlem + ',' + k.boylam) return durum.vakit[t];
    try {
      const r = await fetch(`/api/vakit.php?enlem=${k.enlem}&boylam=${k.boylam}&tarih=${t}&tz=${encodeURIComponent(tz)}`);
      if (!r.ok) return null;
      const j = await r.json();
      j.vakitler._k = k.enlem + ',' + k.boylam;
      durum.vakit[t] = j.vakitler;
      const tut = {}; Object.keys(durum.vakit).sort().slice(-10).forEach(x => tut[x] = durum.vakit[x]);
      durum.vakit = tut; yaz('mb_vakit', tut);
      return j.vakitler;
    } catch (e) { return null; }
  }

  function vakitDurumu(t, v) {
    const gun = durum.gunler[t] || {};
    if (gun.ozel) return 'muaf';
    if (!gun[v] && durum.ayar.baslangic && t < durum.ayar.baslangic) return 'yok';
    if (gun[v] === 'kildim' || gun[v] === 'kaza') return gun[v];
    const aktif = aktifGun();
    if (t < aktif) return 'kacirildi';
    if (t > aktif) return 'bekliyor';
    const vk = durum.vakit[tarihStr(new Date())];
    if (!vk || t !== tarihStr(new Date())) return 'bekliyor';
    const sonraki = { sabah: vk.gunes, ogle: vk.ikindi, ikindi: vk.aksam, aksam: vk.yatsi, yatsi: null }[v];
    if (sonraki && simdiDk() >= dakika(sonraki)) return 'kacirildi';
    return 'bekliyor';
  }

  function siradakiVakit() {
    const vk = durum.vakit[tarihStr(new Date())];
    if (!vk) return null;
    const n = simdiDk();
    for (const v of VAKITLER) if (dakika(vk[v]) > n) return { v, saat: vk[v] };
    return { v: 'sabah', saat: (durum.vakit[gunEkle(tarihStr(new Date()), 1)] || vk).sabah, yarin: true };
  }

  // ---------- Seviye ----------
  function seviyeHesap() {
    const aktif = aktifGun();
    let farzBorc = 0, farzTam = 0, sunnetTam = 0, sunnetBorc = 0, kuranGun = 0, kayitliGun = 0;
    const sunnetler = GOREV.gorevler.filter(g => g.katman === 'sunnet' && durum.ayar.gorunur.includes(g.id));
    for (let i = 0; i < 7; i++) {
      const t = gunEkle(aktif, -i);
      const gun = durum.gunler[t] || {};
      if (Object.keys(gun).length) kayitliGun++;
      for (const v of VAKITLER) {
        const d = vakitDurumu(t, v);
        if (d === 'bekliyor' || d === 'yok') continue;
        farzBorc++;
        if (d !== 'kacirildi') farzTam++;
      }
      if (!gun.ozel && (i > 0 || Object.keys(gun).length) && !(durum.ayar.baslangic && t < durum.ayar.baslangic && !Object.keys(gun).length)) {
        sunnetBorc += sunnetler.length;
        sunnetler.forEach(g => { if (gun[g.id]) sunnetTam++; });
      }
      if (durum.ayar.kuranHedef > 0 && (gun.kuran || 0) >= durum.ayar.kuranHedef) kuranGun++;
    }
    const farz = farzBorc ? farzTam / farzBorc : 0;
    const sunnet = sunnetBorc ? sunnetTam / sunnetBorc : 0;
    let s = 0;
    if (farz >= 0.4) s = 1;
    if (farz >= 0.7) s = 2;
    if (farz >= 0.9 && (sunnet >= 0.5 || !sunnetler.length)) s = 3;
    if (farz >= 0.95 && (sunnet >= 0.8 || !sunnetler.length) && (kuranGun >= 5 || durum.ayar.kuranHedef === 0)) s = 4;
    const tavan = Math.min(4, Math.ceil(kayitliGun / 2));
    return { seviye: Math.min(s, tavan), farz, sunnet, kuranGun, kayitliGun };
  }

  // ---------- Sunucu ----------
  async function api(yol, govde) {
    const r = await fetch('/api/' + yol, govde === undefined ? { credentials: 'same-origin' } : {
      method: 'POST', credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', 'X-MB': '1' }, body: JSON.stringify(govde),
    });
    let j = {};
    try { j = await r.json(); } catch (e) { /* boş */ }
    if (!r.ok) throw new Error(j.hata || 'Bağlantı sorunu');
    return j;
  }

  const bekleyen = new Set(oku('mb_bekleyen', []));
  let gonderZaman = null;
  function gunKaydet(t) {
    yaz('mb_gunler', durum.gunler);
    if (!durum.kullanici) return;
    bekleyen.add(t); yaz('mb_bekleyen', [...bekleyen]);
    clearTimeout(gonderZaman);
    gonderZaman = setTimeout(bekleyenGonder, 700);
  }
  async function bekleyenGonder() {
    if (!durum.kullanici || !bekleyen.size || !navigator.onLine) return;
    const toplu = {};
    bekleyen.forEach(t => toplu[t] = durum.gunler[t] || {});
    try {
      // toplu birleştirir; tek gün düzenlemede silinen işaretler de kaybolmasın diye tek tek gönder
      for (const t of Object.keys(toplu)) { await api('gunluk.php', { tarih: t, veri: toplu[t] }); bekleyen.delete(t); }
      yaz('mb_bekleyen', [...bekleyen]);
    } catch (e) { /* çevrimdışı: sonra */ }
  }
  window.addEventListener('online', bekleyenGonder);

  let ayarZaman = null;
  function ayarKaydet() {
    yaz('mb_ayar', durum.ayar);
    if (!durum.kullanici) return;
    clearTimeout(ayarZaman);
    ayarZaman = setTimeout(() => api('hesap.php?islem=ayar', { ayar: durum.ayar }).catch(() => {}), 800);
  }

  async function hesapYukle() {
    try {
      const j = await api('hesap.php?islem=ben');
      durum.googleAcik = j.google; durum.vapid = j.vapid;
      const onceki = durum.kullanici;
      durum.kullanici = j.kullanici;
      if (j.kullanici) {
        const sunucuAyar = j.kullanici.ayar || {};
        if (sunucuAyar.kurulum) durum.ayar = Object.assign({}, VARSAYILAN_AYAR, sunucuAyar);
        else if (durum.ayar.kurulum) ayarKaydet();
        yaz('mb_ayar', durum.ayar);
        // misafirken tutulan kayıtları hesaba aktar
        if (oku('mb_misafir', true) && Object.keys(durum.gunler).length) {
          await api('gunluk.php', { toplu: durum.gunler });
        }
        yaz('mb_misafir', false);
        const son = aktifGun(), bas = gunEkle(son, -60);
        const g = await api(`gunluk.php?bas=${bas}&son=${gunEkle(son, 1)}`);
        Object.keys(durum.gunler).forEach(t => { if (t >= bas && !bekleyen.has(t)) delete durum.gunler[t]; });
        Object.assign(durum.gunler, g.gunler);
        yaz('mb_gunler', durum.gunler);
        bekleyenGonder();
      } else if (onceki) {
        yaz('mb_misafir', true);
      }
    } catch (e) { /* çevrimdışı */ }
  }

  // ---------- Hadis penceresi ----------
  function hadisKart(id, acik) {
    const h = HADIS[String(id)];
    if (!h) return null;
    const d = document.createElement('details');
    d.className = 'hadis';
    if (acik) d.open = true;
    const s = document.createElement('summary');
    s.textContent = h.baslik;
    d.appendChild(s);
    const p = document.createElement('p'); p.textContent = h.metin; d.appendChild(p);
    const m = document.createElement('p'); m.className = 'hadis-kaynak';
    m.textContent = h.derece + ' · ' + h.kaynak + ' · ';
    const a = document.createElement('a'); a.href = h.link; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'HadeethEnc #' + h.id;
    m.appendChild(a); d.appendChild(m);
    return d;
  }

  function pencere(baslik, icerikFn) {
    const p = $('#pencere');
    $('#pencere-baslik').textContent = baslik;
    const ic = $('#pencere-icerik');
    ic.innerHTML = '';
    icerikFn(ic);
    p.showModal();
  }

  function hadisGoster(ids, baslik) {
    pencere(baslik || 'Kaynak', ic => {
      ids.forEach((id, i) => { const k = hadisKart(id, i === 0); if (k) ic.appendChild(k); });
      const n = document.createElement('p'); n.className = 'ince';
      n.textContent = 'Metinler HadeethEnc\'den (Türkçe) birebir alınmıştır; derece ve kaynak onlarındır.';
      ic.appendChild(n);
    });
  }

  // ---------- Çizim ----------
  function gunVerisi(t) { return durum.gunler[t] || (durum.gunler[t] = {}); }

  function gunTemizle(t) { if (durum.gunler[t] && !Object.keys(durum.gunler[t]).length) delete durum.gunler[t]; }

  function bahceCiz() {
    const t = durum.secili;
    const gun = durum.gunler[t] || {};
    const durumlar = {};
    VAKITLER.forEach(v => { const d = vakitDurumu(t, v); durumlar[v] = d === 'yok' ? 'bekliyor' : d; });
    const sev = seviyeHesap();
    const hedef = durum.ayar.kuranHedef || 1;
    Bahce.ciz($('#bahce'), { gun, durumlar, seviye: sev.seviye, kuranOran: (gun.kuran || 0) / hedef, saat: new Date().getHours() });
    $('#seviye-ad').textContent = SEVIYE[sev.seviye].ad;
    $('#seviye-acik').textContent = SEVIYE[sev.seviye].acik;
  }

  function tarihBaslik(t) {
    const aktif = aktifGun();
    if (t === aktif) return 'Bugün';
    if (t === gunEkle(aktif, -1)) return 'Dün';
    return new Date(t + 'T12:00:00').toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' });
  }

  function gorevSatiri(g, t) {
    const gun = gunVerisi(t);
    const satir = document.createElement('div');
    satir.className = 'gorev gorev-' + g.tur;
    const ad = document.createElement('div'); ad.className = 'gorev-ad';
    const b = document.createElement('span'); b.textContent = g.ad; ad.appendChild(b);
    if (g.tur === 'vakit' && durum.vakit[t]) {
      const sa = document.createElement('small'); sa.textContent = durum.vakit[t][g.id]; ad.appendChild(sa);
    }
    if (g.tur === 'sayi' && g.id === 'kuran' && durum.ayar.kuranHedef) {
      const sa = document.createElement('small'); sa.textContent = 'hedef ' + durum.ayar.kuranHedef + ' sayfa'; ad.appendChild(sa);
    }
    const bilgi = document.createElement('button');
    bilgi.className = 'bilgi'; bilgi.type = 'button'; bilgi.title = 'Kaynağı gör'; bilgi.setAttribute('aria-label', g.ad + ' kaynağı'); bilgi.textContent = 'i';
    bilgi.onclick = () => hadisGoster(g.hadisler, g.ad);
    ad.appendChild(bilgi);
    satir.appendChild(ad);
    const kontrol = document.createElement('div'); kontrol.className = 'gorev-kontrol';

    const degisti = () => { gunTemizle(t); gunKaydet(t); ekraniYenile(); };
    if (g.tur === 'vakit') {
      if (gun.ozel) {
        const m = document.createElement('span'); m.className = 'muaf'; m.textContent = 'Muaf'; kontrol.appendChild(m);
      } else {
        [['kildim', 'Kıldım'], ['kaza', 'Kaza']].forEach(([deger, yazi]) => {
          const d = document.createElement('button');
          d.type = 'button'; d.textContent = yazi; d.className = 'secim' + (gun[g.id] === deger ? ' secili' : '');
          d.setAttribute('aria-pressed', gun[g.id] === deger);
          d.onclick = () => { if (gun[g.id] === deger) delete gun[g.id]; else gun[g.id] = deger; degisti(); };
          kontrol.appendChild(d);
        });
        const vd = vakitDurumu(t, g.id);
        if (vd === 'kacirildi') satir.classList.add('soluk');
      }
    } else if (g.tur === 'tik') {
      const d = document.createElement('button');
      d.type = 'button'; d.className = 'tik' + (gun[g.id] ? ' secili' : '');
      d.setAttribute('aria-pressed', !!gun[g.id]); d.setAttribute('aria-label', g.ad);
      d.textContent = gun[g.id] ? '✓' : '';
      d.onclick = () => { if (gun[g.id]) delete gun[g.id]; else gun[g.id] = 1; degisti(); };
      kontrol.appendChild(d);
    } else {
      const eksi = document.createElement('button'); eksi.type = 'button'; eksi.className = 'sayac'; eksi.textContent = '−'; eksi.setAttribute('aria-label', 'azalt');
      const sayi = document.createElement('span'); sayi.className = 'sayi'; sayi.textContent = (gun[g.id] || 0) + ' ' + g.birim;
      const arti = document.createElement('button'); arti.type = 'button'; arti.className = 'sayac'; arti.textContent = '+'; arti.setAttribute('aria-label', 'artır');
      eksi.onclick = () => { const n = (gun[g.id] || 0) - 1; if (n > 0) gun[g.id] = n; else delete gun[g.id]; degisti(); };
      arti.onclick = () => { gun[g.id] = Math.min(g.en_cok, (gun[g.id] || 0) + 1); degisti(); };
      kontrol.append(eksi, sayi, arti);
    }
    satir.appendChild(kontrol);
    return satir;
  }

  const KATMAN_AD = { farz: 'Farz namazlar', sunnet: 'Sünnetler', gece: 'Gece ve kuşluk', zikir: 'Zikir ve dua', kuran: "Kur'an", oruc: 'Oruç' };

  function gorevleriCiz() {
    const t = durum.secili;
    const kap = $('#gorevler');
    kap.innerHTML = '';
    $('#tarih').textContent = tarihBaslik(t);
    $('#onceki').disabled = t <= gunEkle(aktifGun(), -6);
    $('#sonraki').disabled = t >= aktifGun();
    const gun = gunVerisi(t);
    const katmanlar = {};
    GOREV.gorevler.forEach(g => {
      if (g.katman !== 'farz' && !durum.ayar.gorunur.includes(g.id)) return;
      (katmanlar[g.katman] = katmanlar[g.katman] || []).push(g);
    });
    Object.keys(KATMAN_AD).forEach(k => {
      if (!katmanlar[k]) return;
      const b = document.createElement('section'); b.className = 'katman';
      const h = document.createElement('h3'); h.textContent = KATMAN_AD[k]; b.appendChild(h);
      if (k === 'farz' && durum.ayar.cinsiyet === 'k') {
        const oz = document.createElement('label'); oz.className = 'ozel';
        const c = document.createElement('input'); c.type = 'checkbox'; c.checked = !!gun.ozel;
        c.onchange = () => { if (c.checked) gun.ozel = 1; else delete gun.ozel; gunTemizle(t); gunKaydet(t); ekraniYenile(); };
        oz.append(c, document.createTextNode(' Özel hâl (namazdan muafım) '));
        const i = document.createElement('button'); i.type = 'button'; i.className = 'bilgi'; i.textContent = 'i';
        i.onclick = (e) => { e.preventDefault(); hadisGoster([3449], 'Özel hâl'); };
        oz.appendChild(i);
        b.appendChild(oz);
      }
      katmanlar[k].forEach(g => b.appendChild(gorevSatiri(g, t)));
      kap.appendChild(b);
    });
    if (VAKITLER.some(v => vakitDurumu(t, v) === 'kacirildi')) {
      const n = document.createElement('p'); n.className = 'ince ortala';
      n.append('Kaçırılan bir namazı kaza edince ağacı yeniden yeşerir. ');
      const a = document.createElement('a'); a.href = '#'; a.textContent = 'Kaynak';
      a.onclick = (e) => { e.preventDefault(); hadisGoster([65088], 'Kaza'); };
      n.appendChild(a); kap.appendChild(n);
    }
  }

  function tesvikCiz() {
    const s = siradakiVakit();
    const kart = $('#tesvik');
    let tur = s ? s.v : 'kuran';
    const bugun = new Date();
    if (bugun.getDay() === 4 && s && s.v === 'yatsi') tur = 'cuma';
    const ids = GOREV.bildirimler[tur].hadisler;
    const h = HADIS[String(ids[bugun.getDate() % ids.length])];
    $('#siradaki').textContent = s ? `Sıradaki: ${Bahce.VAKIT_AD[s.v]} ${s.saat}${s.yarin ? ' (yarın)' : ''}` : (durum.ayar.konum ? '' : 'Vakitler için konum seçin');
    kart.innerHTML = '';
    if (!h) return;
    const q = document.createElement('p'); q.className = 'tesvik-metin'; q.textContent = '“' + h.baslik.replace(/^[\s"'“”«»‘’]+|[\s"'“”«»‘’.]+$/g, '') + '”';
    const k = document.createElement('p'); k.className = 'hadis-kaynak';
    k.textContent = h.derece + ' · ' + h.kaynak + ' ';
    const a = document.createElement('button'); a.type = 'button'; a.className = 'baglanti'; a.textContent = 'Tamamını oku';
    a.onclick = () => hadisGoster([h.id], 'Günün teşviki');
    k.appendChild(a);
    kart.append(q, k);
  }

  function haftaCiz() {
    const kap = $('#hafta-tablo');
    kap.innerHTML = '';
    const aktif = aktifGun();
    const tablo = document.createElement('table');
    const ust = document.createElement('tr');
    ust.appendChild(document.createElement('th'));
    const gunler = [];
    for (let i = 6; i >= 0; i--) gunler.push(gunEkle(aktif, -i));
    gunler.forEach(t => {
      const th = document.createElement('th');
      th.textContent = new Date(t + 'T12:00:00').toLocaleDateString('tr-TR', { weekday: 'short' });
      ust.appendChild(th);
    });
    tablo.appendChild(ust);
    const satir = (ad, fn) => {
      const tr = document.createElement('tr');
      const th = document.createElement('th'); th.textContent = ad; tr.appendChild(th);
      gunler.forEach(t => { const td = document.createElement('td'); fn(t, td); tr.appendChild(td); });
      tablo.appendChild(tr);
    };
    VAKITLER.forEach(v => satir(Bahce.VAKIT_AD[v], (t, td) => {
      const d = vakitDurumu(t, v);
      td.innerHTML = '<span class="nokta nokta-' + d + '"></span>';
      td.title = { kildim: 'Kıldım', kaza: 'Kaza', kacirildi: 'Kılınmadı', bekliyor: 'Bekliyor', muaf: 'Muaf', yok: 'Başlamadan önce' }[d];
    }));
    const sunnetler = GOREV.gorevler.filter(g => g.katman === 'sunnet' && durum.ayar.gorunur.includes(g.id));
    if (sunnetler.length) satir('Sünnet', (t, td) => { const gun = durum.gunler[t] || {}; td.textContent = (durum.ayar.baslangic && t < durum.ayar.baslangic && !Object.keys(gun).length) ? '·' : sunnetler.filter(g => gun[g.id]).length + '/' + sunnetler.length; });
    if (durum.ayar.gorunur.includes('kuran')) satir("Kur'an", (t, td) => { td.textContent = (durum.gunler[t] || {}).kuran || '·'; });
    kap.appendChild(tablo);
    const sev = seviyeHesap();
    $('#hafta-ozet').textContent = `Son 7 gün: farz namazlar %${Math.round(sev.farz * 100)}` +
      (sunnetler.length ? `, sünnetler %${Math.round(sev.sunnet * 100)}` : '') +
      (durum.ayar.kuranHedef ? `, Kur'an hedefi ${sev.kuranGun} gün.` : '.');
  }

  function kaynaklarCiz() {
    const kap = $('#kaynak-liste');
    if (kap.childElementCount) return;
    Object.values(HADIS).forEach(h => kap.appendChild(hadisKart(h.id, false)));
  }

  function ayarlarCiz() {
    const a = durum.ayar;
    // Hesap
    const h = $('#hesap-alan');
    h.innerHTML = '';
    if (durum.kullanici) {
      const p = document.createElement('p');
      p.textContent = `Hoş geldin ${durum.kullanici.ad}. Kayıtların hesabında saklanıyor` + (durum.kullanici.eposta ? ` (${durum.kullanici.eposta}).` : '.');
      const c = document.createElement('button'); c.type = 'button'; c.className = 'ikincil'; c.textContent = 'Çıkış yap';
      c.onclick = async () => { await api('hesap.php?islem=cikis', {}).catch(() => {}); durum.kullanici = null; yaz('mb_misafir', true); ekraniYenile(); };
      h.append(p, c);
    } else {
      h.appendChild($('#hesap-sablon').content.cloneNode(true));
      $('#google-giris', h).hidden = !durum.googleAcik;
      $('#giris-form', h).onsubmit = async (e) => {
        e.preventDefault();
        const f = e.target, islem = e.submitter && e.submitter.value === 'kayit' ? 'kayit' : 'giris';
        const hata = $('.form-hata', f);
        hata.textContent = '';
        try {
          await api('hesap.php?islem=' + islem, { eposta: f.eposta.value, sifre: f.sifre.value, ad: f.ad.value });
          await hesapYukle(); ekraniYenile();
        } catch (er) { hata.textContent = er.message; if (islem === 'kayit' && !f.ad.value) f.ad.parentElement.hidden = false; }
      };
      $('#kayit-ac', h).onclick = (e) => {
        const alan = $('#ad-alan', h);
        if (alan.hidden) { e.preventDefault(); alan.hidden = false; $('input', alan).focus(); }
      };
    }
    // Kur'an hedefi
    $('#kuran-hedef').value = String(a.kuranHedef);
    $('#cinsiyet').value = a.cinsiyet || '';
    // Görünen görevler
    const g = $('#gorunur-liste');
    g.innerHTML = '';
    GOREV.gorevler.filter(x => x.katman !== 'farz').forEach(x => {
      const l = document.createElement('label');
      const c = document.createElement('input'); c.type = 'checkbox'; c.checked = a.gorunur.includes(x.id);
      c.onchange = () => { a.gorunur = c.checked ? [...new Set([...a.gorunur, x.id])] : a.gorunur.filter(y => y !== x.id); ayarKaydet(); };
      l.append(c, document.createTextNode(' ' + x.ad));
      g.appendChild(l);
    });
    $('#konum-ad').textContent = a.konum ? (a.konum.ad || `${a.konum.enlem}, ${a.konum.boylam}`) : 'Seçilmedi';
    // Bildirimler
    const b = a.bildirim;
    $('#bildirim-durum').textContent = !('PushManager' in window) ? 'Bu tarayıcı bildirimleri desteklemiyor. iPhone\'da önce "Ana Ekrana Ekle" ile uygulamayı yükleyin.'
      : b.acik ? 'Bildirimler açık.' : 'Bildirimler kapalı.';
    $('#bildirim-ac').textContent = b.acik ? 'Bildirimleri kapat' : 'Bildirimleri aç';
    $$('#bildirim-vakit input').forEach(c => { c.checked = b.vakitler.includes(c.value); });
    $('#bildirim-cuma').checked = b.cuma; $('#bildirim-oruc').checked = b.oruc;
    $('#bildirim-kuran').value = b.kuran || '';
  }

  function ekraniYenile() {
    if (!durum.secili || durum.secili > aktifGun()) durum.secili = aktifGun();
    bahceCiz(); gorevleriCiz(); tesvikCiz();
    if (durum.sekme === 'hafta') haftaCiz();
    if (durum.sekme === 'kaynaklar') kaynaklarCiz();
    if (durum.sekme === 'ayarlar') ayarlarCiz();
  }

  function sekmeAc(ad) {
    durum.sekme = ad;
    $$('.sekme').forEach(s => s.hidden = s.id !== 'sekme-' + ad);
    $$('nav button').forEach(b => b.setAttribute('aria-current', b.dataset.sekme === ad ? 'page' : 'false'));
    ekraniYenile();
    window.scrollTo(0, 0);
  }

  // ---------- Konum ----------
  function konumAl() {
    return new Promise((coz, red) => {
      if (!navigator.geolocation) return red(new Error('Tarayıcı konumu desteklemiyor'));
      navigator.geolocation.getCurrentPosition(p => coz({
        enlem: Math.round(p.coords.latitude * 1000) / 1000, boylam: Math.round(p.coords.longitude * 1000) / 1000, ad: 'Bulunduğum yer',
      }), () => red(new Error('Konum izni verilmedi')), { timeout: 15000, maximumAge: 3600000 });
    });
  }

  async function sehirAra(ad) {
    const r = await fetch('https://geocoding-api.open-meteo.com/v1/search?count=6&language=tr&name=' + encodeURIComponent(ad));
    const j = await r.json();
    return (j.results || []).map(x => ({ enlem: Math.round(x.latitude * 1000) / 1000, boylam: Math.round(x.longitude * 1000) / 1000, ad: [x.name, x.admin1, x.country].filter(Boolean).join(', ') }));
  }

  async function konumSecildi(k) {
    durum.ayar.konum = k; ayarKaydet();
    await vakitGetir(tarihStr(new Date()));
    vakitGetir(gunEkle(tarihStr(new Date()), 1));
    if (durum.ayar.bildirim.acik) bildirimAbone().catch(() => {});
    ekraniYenile();
  }

  function konumPenceresi() {
    pencere('Konum', ic => {
      const p = document.createElement('p'); p.textContent = 'Namaz vakitleri Diyanet İşleri Başkanlığı hesap yöntemiyle konumuna göre bulunur. Konumun yalnızca vakit hesabı için kullanılır.';
      const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Konumumu kullan';
      const durumP = document.createElement('p'); durumP.className = 'form-hata';
      b.onclick = async () => { try { await konumSecildi(await konumAl()); $('#pencere').close(); } catch (e) { durumP.textContent = e.message; } };
      const f = document.createElement('form'); f.className = 'sehir-ara';
      const i = document.createElement('input'); i.placeholder = 'ya da şehir/ilçe yazın'; i.required = true;
      const s = document.createElement('button'); s.className = 'ikincil'; s.textContent = 'Ara';
      const liste = document.createElement('div'); liste.className = 'sehir-liste';
      f.append(i, s);
      f.onsubmit = async (e) => {
        e.preventDefault(); liste.innerHTML = '';
        try {
          const r = await sehirAra(i.value);
          if (!r.length) durumP.textContent = 'Bulunamadı';
          r.forEach(k => { const x = document.createElement('button'); x.type = 'button'; x.className = 'ikincil'; x.textContent = k.ad; x.onclick = async () => { await konumSecildi(k); $('#pencere').close(); }; liste.appendChild(x); });
        } catch (er) { durumP.textContent = 'Arama yapılamadı'; }
      };
      ic.append(p, b, f, liste, durumP);
    });
  }

  // ---------- Bildirimler ----------
  function b64ToUint8(b64) {
    const p = '='.repeat((4 - b64.length % 4) % 4);
    const r = atob((b64 + p).replace(/-/g, '+').replace(/_/g, '/'));
    return Uint8Array.from(r, c => c.charCodeAt(0));
  }

  async function bildirimAbone() {
    const kayit = await navigator.serviceWorker.ready;
    let sub = await kayit.pushManager.getSubscription();
    if (!sub) sub = await kayit.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToUint8(durum.vapid) });
    const k = durum.ayar.konum || {};
    await api('push.php?islem=abone', { abonelik: sub.toJSON(), enlem: k.enlem, boylam: k.boylam, tz, tercih: durum.ayar.bildirim });
  }

  async function bildirimDegistir() {
    const b = durum.ayar.bildirim;
    const d = $('#bildirim-durum');
    try {
      if (b.acik) {
        const kayit = await navigator.serviceWorker.ready;
        const sub = await kayit.pushManager.getSubscription();
        if (sub) { await api('push.php?islem=sil', { abonelik: sub.toJSON() }).catch(() => {}); await sub.unsubscribe(); }
        b.acik = false;
      } else {
        if (!durum.vapid) throw new Error('Bildirim sunucusu hazır değil');
        const izin = await Notification.requestPermission();
        if (izin !== 'granted') throw new Error('Bildirim izni verilmedi');
        if (!durum.ayar.konum) konumPenceresi();
        b.acik = true;
        await bildirimAbone();
      }
      ayarKaydet(); ayarlarCiz();
    } catch (e) { d.textContent = e.message; }
  }

  let tercihZaman = null;
  function bildirimTercihi() {
    const b = durum.ayar.bildirim;
    b.vakitler = $$('#bildirim-vakit input').filter(c => c.checked).map(c => c.value);
    b.cuma = $('#bildirim-cuma').checked; b.oruc = $('#bildirim-oruc').checked;
    b.kuran = $('#bildirim-kuran').value;
    ayarKaydet();
    if (b.acik) { clearTimeout(tercihZaman); tercihZaman = setTimeout(() => bildirimAbone().catch(() => {}), 600); }
  }

  // ---------- İlk kurulum ----------
  function kurulum() {
    const p = $('#kurulum');
    p.showModal();
    let adim = 0;
    const adimlar = $$('.kurulum-adim', p);
    const goster = () => adimlar.forEach((a, i) => a.hidden = i !== adim);
    goster();
    $$('[data-ileri]', p).forEach(b => b.onclick = () => { adim++; goster(); });
    $$('[name=siklik]', p).forEach(r => r.onchange = () => {
      const tum = ['s_sabah', 's_ogle_once', 's_ogle_sonra', 's_aksam', 's_yatsi', 'vitir', 'tesbihat', 'kuran'];
      durum.ayar.gorunur = r.value === 'her' ? tum : r.value === 'cogu' ? ['s_sabah', 'vitir', 'kuran'] : ['kuran'];
    });
    $('#kurulum-bitir').onclick = async () => {
      durum.ayar.kuranHedef = Number($('#kurulum-kuran').value);
      if (!durum.ayar.kuranHedef) durum.ayar.gorunur = durum.ayar.gorunur.filter(x => x !== 'kuran');
      durum.ayar.cinsiyet = $('#kurulum-cinsiyet').value;
      durum.ayar.kurulum = true;
      durum.ayar.baslangic = aktifGun();
      ayarKaydet();
      p.close();
      ekraniYenile();
      if (!durum.ayar.konum) {
        try { await konumSecildi(await konumAl()); } catch (e) { konumPenceresi(); }
      }
    };
  }

  // ---------- Başlangıç ----------
  async function basla() {
    [GOREV, HADIS] = await Promise.all([
      fetch('/icerik/gorevler.json').then(r => r.json()),
      fetch('/icerik/hadisler.json').then(r => r.json()),
    ]);
    durum.ayar = Object.assign({}, VARSAYILAN_AYAR, durum.ayar);
    durum.ayar.bildirim = Object.assign({}, VARSAYILAN_AYAR.bildirim, durum.ayar.bildirim);
    if (durum.ayar.konum) { await vakitGetir(tarihStr(new Date())); vakitGetir(gunEkle(tarihStr(new Date()), 1)); }
    durum.secili = aktifGun();

    $$('nav button').forEach(b => b.onclick = () => sekmeAc(b.dataset.sekme));
    $('#onceki').onclick = () => { durum.secili = gunEkle(durum.secili, -1); ekraniYenile(); };
    $('#sonraki').onclick = () => { durum.secili = gunEkle(durum.secili, 1); ekraniYenile(); };
    $('#pencere-kapat').onclick = () => $('#pencere').close();
    $('#pencere').addEventListener('click', e => { if (e.target.id === 'pencere') e.target.close(); });
    $('#kuran-hedef').onchange = e => { durum.ayar.kuranHedef = Number(e.target.value); ayarKaydet(); };
    $('#cinsiyet').onchange = e => { durum.ayar.cinsiyet = e.target.value; ayarKaydet(); };
    $('#konum-degistir').onclick = konumPenceresi;
    $('#bildirim-ac').onclick = bildirimDegistir;
    $$('#bildirim-ayar input').forEach(i => i.onchange = bildirimTercihi);
    $('#ilke-oku').onclick = () => hadisGoster([4560, 4555, 6337, 5845], 'Bu bahçe neyi gösterir?');
    $('#seviye-bilgi').onclick = () => sekmeAc('hafta');
    $$('[data-hadis]').forEach(b => b.onclick = () => hadisGoster(b.dataset.hadis.split(','), 'Kaynak'));

    ekraniYenile();
    await hesapYukle();
    ekraniYenile();
    if (!durum.ayar.kurulum) kurulum();

    // Bildirimden ya da girişten dönüş
    const prm = new URLSearchParams(location.search);
    if (prm.get('h') && HADIS[prm.get('h')]) hadisGoster([prm.get('h')], 'Günün teşviki');
    const hs = new URLSearchParams(location.hash.slice(1));
    if (hs.get('hata')) pencere('Giriş', ic => { const p = document.createElement('p'); p.textContent = hs.get('hata'); ic.appendChild(p); });
    if (hs.get('giris')) sekmeAc('ayarlar');
    if (location.search || location.hash) history.replaceState(null, '', '/');

    setInterval(() => { if (durum.secili === aktifGun() || durum.secili > aktifGun()) ekraniYenile(); }, 60000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) { vakitGetir(tarihStr(new Date())).then(ekraniYenile); } });

    // PWA kurulum düğmesi
    let kurIstek = null;
    window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); kurIstek = e; $('#yukle').hidden = false; });
    $('#yukle').onclick = async () => { if (!kurIstek) return; kurIstek.prompt(); await kurIstek.userChoice; kurIstek = null; $('#yukle').hidden = true; };
  }

  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js');
  basla();
})();
