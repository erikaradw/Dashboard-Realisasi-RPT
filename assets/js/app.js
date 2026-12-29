/* Admin Dashboard Realisasi RPT 2026 & 2027 — Itjen KESDM (v3.0 UI Redesign).
   Arsitektur Grouped Menu modern, pencarian cepat (Ctrl+K), Komparasi YoY,
   Audit Kualitas Data, notifikasi otomatis, serta dukungan penuh Template RPT
   (PPT/Canva) & impor/ekspor Excel round-trip (lihat excel.js). */
(() => {
  const YEARS = [2026, 2027];
  const IR = ['IRAT I', 'IRAT II', 'IRAT III', 'IRAT IV', 'IRAT V'];
  const COL = ['#0d9488', '#ea580c', '#7c3aed', '#2563eb', '#059669'];
  const MN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const MF = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  const JN = ['Audit', 'Reviu', 'Evaluasi', 'Pemantauan', 'Pengawasan Lainnya'];
  const RK = ['Sangat Tinggi', 'Tinggi', 'Sedang', 'Rendah'];
  const RC = { ok: '#059669', rest: '#e7e2da', risk: '#fca5a5', non: '#7c3aed', pri: '#ea580c', dark: '#18181b', teal: '#0d9488' };
  const PAL = ['#ea580c', '#0d9488', '#18181b', '#f59e0b', '#7c3aed', '#2563eb', '#ec4899', '#84cc16', '#94a3b8'];

  const lum = c => {
    const s = String(c || '#888888');
    if (!s.startsWith('#') || s.length < 7) return 0.5;
    const n = parseInt(s.slice(1, 7), 16);
    return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  };

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
  const f0 = n => Math.round(n || 0).toLocaleString('id-ID');
  const rp = n => 'Rp' + f0(n);
  const rc = n => {
    const a = Math.abs(n || 0);
    return a >= 1e9
      ? 'Rp' + (n / 1e9).toFixed(2).replace('.', ',') + ' M'
      : a >= 1e6
        ? 'Rp' + (n / 1e6).toFixed(1).replace('.', ',') + ' jt'
        : rp(n);
  };
  const pc = (a, b) => (b ? Math.floor((a / b) * 100) : 0);
  const sum = (a, f) => a.reduce((s, x) => s + (f(x) || 0), 0);

  const ld = (k, d) => {
    try {
      const raw = localStorage.getItem(k);
      return raw != null ? JSON.parse(raw) : d;
    } catch (e) {
      return d;
    }
  };
  const sv = (k, v) => {
    try { localStorage.setItem(k, JSON.stringify(v)); return true; }
    catch (e) { return false; }
  };

  /* ---------- Normalisasi Baris RPT (2026 & 2027) ---------- */
  const normJenis = v => {
    const t = String(v || '').toLowerCase().trim();
    if (!t) return 'Reviu';
    const exact = JN.find(j => j.toLowerCase() === t);
    if (exact) return exact;
    if (t.startsWith('audit')) return 'Audit';
    if (t.startsWith('reviu') || t.startsWith('review')) return 'Reviu';
    if (t.startsWith('eval')) return 'Evaluasi';
    if (t.startsWith('mon') || t.startsWith('pemantauan')) return 'Pemantauan';
    return 'Pengawasan Lainnya';
  };

  const normProses = v => {
    const t = String(v || '').trim();
    if (!t) return 'Compliance';
    if (/governance.*risk.*compliance/i.test(t) || /^grc$/i.test(t)) return 'GRC';
    if (/^governance$/i.test(t)) return 'Governance';
    if (/^risk/i.test(t)) return 'Risk Management';
    if (/^compliance$/i.test(t)) return 'Compliance';
    return t;
  };

  const normRisikoFromLevel = (level, fallback) => {
    if (fallback && RK.includes(fallback)) return fallback;
    const t = String(level || '').toLowerCase();
    if (t.includes('high impact') && t.includes('high risk')) return 'Sangat Tinggi';
    if (t.includes('low impact') && t.includes('high risk')) return 'Tinggi';
    if (t.includes('high impact') && t.includes('low risk')) return 'Sedang';
    if (t.includes('low impact') && t.includes('low risk')) return 'Rendah';
    if (t.includes('sangat')) return 'Sangat Tinggi';
    if (t.includes('tinggi')) return 'Tinggi';
    if (t.includes('rendah')) return 'Rendah';
    return 'Sedang';
  };

  function normRow(r, yr, idx) {
    const bs = Math.max(1, Math.min(12, Number(r.bs) || 1));
    const be = Math.max(bs, Math.min(12, Number(r.be) || bs));
    const isCont = Boolean(r.isContinuation);
    const hasSplit = r.pnbp != null || r.rm != null;
    const pnbp = isCont ? 0 : (hasSplit ? (+r.pnbp || 0) : (r.sumber === 'PNBP' ? (+r.anggaran || 0) : 0));
    const rm = isCont ? 0 : (hasSplit ? (+r.rm || 0) : (r.sumber === 'PNBP' ? 0 : (+r.anggaran || 0)));
    const total = isCont ? 0 : (pnbp + rm || +r.anggaran || 0);
    const sumber = pnbp > 0 && rm > 0 ? 'RM + PNBP' : (pnbp > 0 ? 'PNBP' : 'RM');
    const personel = r.personel || (Array.isArray(r.tim) ? r.tim.join(', ') : '');
    const tim = Array.isArray(r.tim) && r.tim.length
      ? r.tim
      : (personel ? String(personel).split(/[,;]/).map(s => s.trim()).filter(Boolean) : []);
    const levelRisiko = r.levelRisiko || r.risiko || '';
    const risiko = normRisikoFromLevel(levelRisiko, r.risiko);
    return {
      id: r.id || (yr + '~ROW-' + (idx || 0)),
      kode: String(r.kode || '').trim(),
      irat: IR.includes(r.irat) ? r.irat : (r.irat || 'IRAT I'),
      bulanLabel: r.bulanLabel || MF[bs - 1],
      kegiatan: String(r.kegiatan || '').trim(),
      sekuen: String(r.sekuen || '').trim(),
      sasaran: String(r.sasaran || r.sasaranAsli || '-').trim(),
      sasaranAsli: String(r.sasaranAsli || r.sasaran || '-').trim(),
      tujuan: String(r.tujuan || '').trim(),
      konsideran: String(r.konsideran || '').trim(),
      klien: String(r.klien || '').trim(),
      lokus: String(r.lokus || r.klien || '').trim(),
      pnbp,
      rm,
      anggaran: total,
      sumber,
      timeline: String(r.timeline || '').trim(),
      bs,
      be,
      personel,
      tim,
      jenis: normJenis(r.jenis || r.jenisAsli),
      jenisAsli: String(r.jenisAsli || r.jenis || 'Reviu').trim(),
      prosesAsli: String(r.proses || 'Compliance').trim(),
      proses: normProses(r.proses),
      levelRisiko,
      risiko,
      indikator: String(r.indikator || '').trim(),
      tagging: r.tagging || '',
      cluster: r.cluster || '',
      rek: isCont ? 0 : (Number(r.rek) || 0),
      lap: isCont ? 0 : (r.lap != null ? Number(r.lap) : 1),
      isContinuation: isCont,
      parentKode: r.parentKode || ''
    };
  }

  function dedupRows(arr) {
    const seen = new Set();
    return arr.filter(r => {
      const k = JSON.stringify({ ...r, id: 0 });
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  }

  /* Snapshot base data dari file JS statis */
  const raw2026 = (typeof RPT_2026_DATA !== 'undefined' && Array.isArray(RPT_2026_DATA)) ? RPT_2026_DATA : [];
  const raw2027 = (typeof RPT_DATA !== 'undefined' && Array.isArray(RPT_DATA)) ? RPT_DATA : [];
  const BASE_DATA = {
    2026: dedupRows(raw2026.map((r, i) => normRow(r, 2026, i))),
    2027: dedupRows(raw2027.map((r, i) => normRow(r, 2027, i)))
  };

  /* Kunci penyimpanan per tahun (kompatibel penuh dengan v2.x) */
  const KEYS = {
    2026: { sp: 'rpt26.sp.v2', nr: 'rpt26.nonrpt.v2', db: 'rpt26.db.v2' },
    2027: { sp: 'rpt27.sp.v3', nr: 'rpt27.nonrpt.v1', db: 'rpt27.db.v1' }
  };
  const UIK = 'rpt.ui.v4';

  const DATA = { 2026: [], 2027: [] };
  const DBX = {
    2026: ld(KEYS[2026].db, { add: [], edit: {}, del: [], replace: null }),
    2027: ld(KEYS[2027].db, { add: [], edit: {}, del: [], replace: null })
  };
  const SP_MAP = {
    2026: ld(KEYS[2026].sp, typeof RPT_2026_SP !== 'undefined' ? { ...RPT_2026_SP } : {}),
    2027: ld(KEYS[2027].sp, {})
  };
  const NR_MAP = {
    2026: ld(KEYS[2026].nr, typeof RPT_2026_NR !== 'undefined' ? { ...RPT_2026_NR } : {}),
    2027: ld(KEYS[2027].nr, {})
  };

  /* Migrasi SP lama v1 untuk 2027 bila ada */
  (() => {
    try {
      const o = JSON.parse(localStorage.getItem('rpt27.real.v1') || '{}');
      Object.entries(o).forEach(([id, x]) => {
        if (x.sp && !SP_MAP[2027][id]) SP_MAP[2027][id] = { n: x.sp, m: x.sm || null };
      });
    } catch (e) {}
  })();

  const demoCache = { sp: {}, nr: {} };
  function clearDemoCache(yr) {
    if (yr) { delete demoCache.sp[yr]; delete demoCache.nr[yr]; }
    else { demoCache.sp = {}; demoCache.nr = {}; }
  }

  function rebuildYearData(yr) {
    clearDemoCache(yr);
    const dx = DBX[yr] || { add: [], edit: {}, del: [], replace: null };
    if (Array.isArray(dx.replace) && dx.replace.length) {
      DATA[yr] = dx.replace.map((r, i) => normRow(r, yr, i));
    } else {
      const base = BASE_DATA[yr].map(r => ({ ...r, tim: [...(r.tim || [])] }));
      const delSet = new Set(dx.del || []);
      const keep = base.filter(r => !delSet.has(r.id));
      keep.forEach(r => {
        if (dx.edit && dx.edit[r.id]) Object.assign(r, normRow({ ...r, ...dx.edit[r.id], id: r.id }, yr));
      });
      const added = (dx.add || []).map((r, i) => normRow(r, yr, i + 1000));
      DATA[yr] = [...keep, ...added];
    }
  }
  YEARS.forEach(rebuildYearData);

  const CFG = window.RPT_CONFIG || {};
  const AUTH_KEY = 'rpt.auth.v1';
  const AUTH_ON = CFG.auth === true && (CFG.allowAnyNip === true || (Array.isArray(CFG.accounts) && CFG.accounts.length > 0));
  const loadSession = () => {
    try {
      const raw = sessionStorage.getItem(AUTH_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  };
  const saveSession = u => {
    try {
      if (u) sessionStorage.setItem(AUTH_KEY, JSON.stringify(u));
      else sessionStorage.removeItem(AUTH_KEY);
    } catch (e) {}
  };
  let CUR_USER = AUTH_ON ? loadSession() : null;
  let isAdmin = AUTH_ON ? Boolean(CUR_USER && CUR_USER.role === 'admin') : (CFG.admin !== false);
  const applyRoleClass = () => {
    document.body.classList.toggle('pegawai', !isAdmin);
    const lb = $('#logoutBtn');
    if (lb) lb.hidden = !AUTH_ON;
  };
  applyRoleClass();

  /* State UI */
  const oldUI = ld('rpt27.ui.v3', {});
  const UI = ld(UIK, {});
  const now = new Date();
  const defCut = yr => (now.getFullYear() < yr ? 1 : now.getFullYear() > yr ? 12 : now.getMonth() + 1);
  const initYr = YEARS.includes(+UI.year) ? +UI.year : YEARS.includes(CFG.tahun) ? CFG.tahun : 2026;
  const initCutByYear = Object.assign({ 2026: 12, 2027: oldUI.cut || defCut(2027) }, UI.cutByYear || {});

  const S = {
    year: initYr,
    view: (location.hash || '#rpt').slice(1),
    irat: new Set(UI.irat || oldUI.irat || IR),
    cutByYear: initCutByYear,
    sbClosed: Boolean(UI.sbClosed != null ? UI.sbClosed : oldUI.sbClosed),
    page: 1,
    q: '',
    navQ: '',
    fj: '',
    fs: '',
    dim: 'jenis',
    bm: '',
    dbt: 'rpt',
    realTab: UI.realTab || 'grafik',
    tplM: '',
    tplQ: '',
    tplCont: true
  };

  const curYear = () => S.year;
  const curCut = () => S.cutByYear[S.year] || defCut(S.year);
  const setCut = v => { S.cutByYear[S.year] = +v; };
  const allRows = (yr = S.year) => DATA[yr] || [];
  const calcRows = (yr = S.year) => allRows(yr).filter(r => !r.isContinuation);

  let DEMO = false;
  let CH = {};

  /* ---------- Simpan State & Toast ---------- */
  const saveSPNR = (yr = S.year) => {
    const ok = sv(KEYS[yr].sp, SP_MAP[yr]) && sv(KEYS[yr].nr, NR_MAP[yr]);
    if (!ok) toast('Gagal menyimpan: penyimpanan browser penuh atau diblokir', 'exclamation-triangle');
    return ok;
  };
  const saveDB = (yr = S.year) => {
    const ok = sv(KEYS[yr].db, DBX[yr]);
    if (!ok) toast('Gagal menyimpan: penyimpanan browser penuh atau diblokir', 'exclamation-triangle');
    return ok;
  };
  const saveUI = () => {
    sv(UIK, {
      year: S.year,
      irat: [...S.irat],
      cutByYear: S.cutByYear,
      sbClosed: S.sbClosed,
      realTab: S.realTab
    });
  };
  function toast(m, ic = 'check-circle-fill') {
    const stack = $('#toastStack');
    if (!stack) return;
    const t = document.createElement('div');
    t.className = 'toast-msg';
    t.innerHTML = `<i class="bi bi-${ic}"></i><span>${esc(m)}</span>`;
    stack.appendChild(t);
    setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 220); }, 2500);
  }

  /* ---------- Sidebar Compact Icon-Rail & Mobile Drawer (Zero-Lag) ---------- */
  const isMobile = () => window.innerWidth <= 960;
  let resizeRaf = 0;
  function refreshChartsAfterTransition() {
    if (resizeRaf) cancelAnimationFrame(resizeRaf);
    resizeRaf = requestAnimationFrame(() => {
      Object.values(CH).forEach(c => { try { c.resize(); } catch (e) {} });
      resizeRaf = 0;
    });
  }
  function syncSidebar() {
    const mobile = isMobile();
    document.body.classList.toggle('sb-closed', !mobile && S.sbClosed);
    if (!mobile) document.body.classList.remove('nav');
    const navOpen = mobile ? document.body.classList.contains('nav') : !S.sbClosed;
    const tg = $('#tg'), sb = $('#sb'), sbClose = $('#sbClose');
    if (tg) {
      tg.setAttribute('aria-expanded', String(navOpen));
      tg.title = mobile ? (navOpen ? 'Tutup menu' : 'Buka menu') : 'Perluas sidebar';
      tg.innerHTML = `<i class="bi ${mobile ? (navOpen ? 'bi-x-lg' : 'bi-list') : 'bi-list'}"></i>`;
    }
    if (sb) sb.setAttribute('aria-hidden', String(mobile && !navOpen));
    if (sbClose) {
      sbClose.innerHTML = `<i class="bi ${mobile ? 'bi-x-lg' : (S.sbClosed ? 'bi-chevron-right' : 'bi-chevron-left')}"></i>`;
      sbClose.title = mobile ? 'Tutup menu' : (S.sbClosed ? 'Perluas sidebar' : 'Mode ringkas sidebar');
    }
  }
  function toggleSidebar() {
    if (isMobile()) document.body.classList.toggle('nav');
    else { S.sbClosed = !S.sbClosed; saveUI(); }
    syncSidebar();
    refreshChartsAfterTransition();
  }
  function closeSidebar() {
    if (isMobile()) document.body.classList.remove('nav');
    else { S.sbClosed = true; saveUI(); }
    syncSidebar();
    refreshChartsAfterTransition();
  }

  /* ---------- Mode Contoh (DEMO — Memoized O(N)) ---------- */
  function getDemoSPMap(yr) {
    if (demoCache.sp[yr]) return demoCache.sp[yr];
    const dm = {};
    calcRows(yr).forEach(r => {
      let h = 0;
      for (const c of r.id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
      if (r.bs <= 5 && h % 10 < 7) {
        dm[r.id] = { n: 'DEMO/' + (r.kode || r.id.slice(-6)), m: Math.min(12, r.bs + (h % 7 === 0 ? 1 : 0)) };
      }
    });
    demoCache.sp[yr] = dm;
    return dm;
  }
  const getSP = (id, yr = S.year) => {
    if (SP_MAP[yr][id]) return SP_MAP[yr][id];
    if (DEMO) return getDemoSPMap(yr)[id] || null;
    return null;
  };
  function getDemoNRMap(yr) {
    if (demoCache.nr[yr]) return demoCache.nr[yr];
    const out = {};
    [
      ['IRAT I', 'Reviu Usulan Revisi Anggaran atas Permintaan Sekretaris Jenderal', 'Reviu', 2],
      ['IRAT I', 'Pemantauan atas Tindak Lanjut Hasil Pemeriksaan BPK', 'Pemantauan', 3],
      ['IRAT II', 'Evaluasi atas Permintaan Pimpinan', 'Evaluasi', 2],
      ['IRAT III', 'Pengawasan Lainnya atas Permintaan Pimpinan', 'Pengawasan Lainnya', 4]
    ].forEach((x, i) => {
      out['DN' + yr + i] = { id: 'DN' + yr + i, irat: x[0], keg: x[1], jenis: x[2], n: 'DEMO/NR-' + yr + '-' + (i + 1), m: x[3] };
    });
    demoCache.nr[yr] = out;
    return out;
  }
  const nrAll = (yr = S.year) => Object.values(DEMO ? Object.assign({}, getDemoNRMap(yr), NR_MAP[yr]) : NR_MAP[yr]);
  const rowsNR = (cut, yr = S.year) => nrAll(yr).filter(x => S.irat.has(x.irat) && (x.m || 1) <= cut);

  /* ---------- Kalkulasi Inti & Audit Kualitas Data ---------- */
  function enrich(cut, yr = S.year, includeCont = false) {
    const src = includeCont ? allRows(yr) : calcRows(yr);
    return src.map(r => {
      const s = r.isContinuation ? null : getSP(r.id, yr);
      const sp = !!s;
      const sm = sp ? (s.m || Math.min(r.bs, cut)) : null;
      const st = r.isContinuation
        ? 'Lanjutan'
        : sp
          ? 'Terealisasi'
          : r.bs < cut
            ? 'Terlambat'
            : r.bs === cut
              ? 'Mulai bulan ini'
              : 'Terjadwal';
      return {
        ...r,
        sp,
        no: sp ? s.n : '',
        sm,
        st,
        cls: r.isContinuation ? 'cont' : (sp ? 'ok' : r.bs < cut ? 'late' : r.bs === cut ? 'soon' : ''),
        due: !r.isContinuation && r.bs <= cut,
        pagu: r.isContinuation ? 0 : (r.anggaran || (r.pnbp + r.rm) || 0)
      };
    });
  }

  function agg(a) {
    const base = a.filter(r => !r.isContinuation);
    const d = base.filter(r => r.due);
    const o = base.filter(r => r.sp);
    return {
      n: base.length,
      ok: o.length,
      due: d.length,
      okDue: d.filter(r => r.sp).length,
      late: base.filter(r => r.cls === 'late').length,
      soon: base.filter(r => r.cls === 'soon').length,
      pagu: sum(base, r => r.pagu),
      rm: sum(base, r => r.rm || 0),
      pnbp: sum(base, r => r.pnbp || 0),
      rmSp: sum(o, r => r.rm || 0),
      pnbpSp: sum(o, r => r.pnbp || 0),
      tAng: sum(d, r => r.pagu),
      rAng: sum(o, r => r.pagu)
    };
  }

  const series = (a, cut) => {
    const b = a.filter(r => !r.isContinuation);
    return {
      t: MN.map((_, i) => b.filter(r => r.bs <= i + 1).length),
      r: MN.map((_, i) => (i < cut ? b.filter(r => r.sp && r.sm <= i + 1).length : null))
    };
  };
  const rowsF = (cut, yr = S.year, includeCont = false) => enrich(cut, yr, includeCont).filter(r => S.irat.has(r.irat));

  /* Audit kualitas dataset per tahun */
  function auditQuality(yr) {
    const rows = calcRows(yr);
    const n = rows.length || 1;
    const fields = [
      ['kode', 'Kode Kegiatan', r => !!r.kode],
      ['tujuan', 'Tujuan Pengawasan', r => !!r.tujuan],
      ['konsideran', 'Konsideran / Dasar', r => !!r.konsideran],
      ['indikator', 'Indikator Pengawasan', r => !!r.indikator],
      ['sekuen', 'Sekuen Proses Bisnis', r => !!r.sekuen],
      ['klien', 'Klien / Objek', r => !!r.klien],
      ['personel', 'Personel / Tim', r => !!(r.personel || (r.tim && r.tim.length))],
      ['timeline', 'Timeline Jadwal', r => !!r.timeline],
      ['anggaran', 'Pagu > Rp 0', r => (r.rm || 0) + (r.pnbp || 0) > 0],
      ['rek', 'Target Rekomendasi > 0', r => (r.rek || 0) > 0]
    ];
    const stats = fields.map(([key, label, fn]) => {
      const filled = rows.filter(fn).length;
      return { key, label, filled, missing: rows.length - filled, pct: Math.round((filled / n) * 100) };
    });
    const codeMap = {};
    rows.forEach(r => { if (r.kode) (codeMap[r.kode] = codeMap[r.kode] || []).push(r); });
    const dupCodes = Object.entries(codeMap).filter(([, arr]) => arr.length > 1);
    const caseIssueTim = rows.filter(r => /TIM\s+\d/.test(r.personel || ''));
    const grcLong = rows.filter(r => /governance.*risk.*compliance/i.test(r.prosesAsli || ''));
    const score = Math.round(stats.reduce((s, x) => s + x.pct, 0) / stats.length);
    const issueCount = dupCodes.length + stats.filter(s => s.missing > 0 && ['kode', 'tujuan', 'konsideran', 'indikator', 'klien', 'personel', 'timeline'].includes(s.key)).length;
    const delayed = rows.filter(r => {
      const sp = getSP(r.id, yr);
      return sp && sp.m && sp.m > r.bs;
    });
    return { rows: rows.length, stats, dupCodes, caseIssueTim, grcLong, score, issueCount, delayed };
  }

  /* Notifikasi pintar topbar */
  function getAlerts() {
    const yr = curYear();
    const cut = curCut();
    const R = enrich(cut, yr, false);
    const A = agg(R);
    const Q = auditQuality(yr);
    const alerts = [];
    if (A.late > 0) {
      alerts.push({
        cls: 'c-red', ic: 'clock-history', view: 'data',
        title: `${A.late} kegiatan belum ber-SP melewati jadwal`,
        desc: `Tercatat pada RPT ${yr} posisi s.d. ${MF[cut - 1]}. Klik untuk mengisi Nomor SP.`
      });
    }
    if (Q.delayed.length > 0) {
      alerts.push({
        cls: 'c-amber', ic: 'hourglass-split', view: 'kualitas',
        title: `${Q.delayed.length} SP terbit lebih lambat dari rencana`,
        desc: `Rata-rata pergeseran bulan mulai vs terbit SP di RPT ${yr}.`
      });
    }
    if (Q.dupCodes.length > 0) {
      alerts.push({
        cls: 'c-orange', ic: 'copy', view: 'kualitas',
        title: `${Q.dupCodes.length} kode kegiatan duplikat terdeteksi`,
        desc: `Berpotensi mengganggu impor round-trip Excel jika kolom ID kosong.`
      });
    }
    const coreMissing = Q.stats.filter(s => ['tujuan', 'konsideran', 'indikator'].includes(s.key) && s.missing > 0);
    if (coreMissing.length) {
      alerts.push({
        cls: 'c-blue', ic: 'clipboard-x', view: 'kualitas',
        title: `Atribut Template RPT ${yr} belum lengkap`,
        desc: coreMissing.map(s => `${s.label} (${s.missing})`).join(' · ')
      });
    }
    if (yr === 2027 && sum(calcRows(2027), r => r.pnbp || 0) === 0) {
      alerts.push({
        cls: 'c-violet', ic: 'cash-coin', view: 'komparasi',
        title: 'Pagu PNBP 2027 masih Rp 0',
        desc: 'Sebagai pembanding, RPT 2026 mencatat PNBP Rp 22,76 M (63,9% total pagu).'
      });
    }
    if (!alerts.length) {
      alerts.push({
        cls: 'c-green', ic: 'check2-circle', view: 'ringkasan',
        title: `Semua indikator RPT ${yr} bersih`,
        desc: 'Tidak ada keterlambatan maupun anomali data utama saat ini.'
      });
    }
    return alerts;
  }

  /* ---------- Komponen UI ---------- */
  const bar = (p, c) => `<div class="pbar"><i style="width:${Math.min(100, p)}%;background:${c || 'var(--ok)'}"></i></div>`;
  const bdg = r => `<span class="badge ${r.cls}">${r.st}</span>`;
  const kpi = (l, v, s, ic, cl, valCls = '') => `
    <div class="card kpi">
      <div class="kpi-top">
        <label>${l}</label>
        <span class="ic ${cl}"><i class="bi bi-${ic}"></i></span>
      </div>
      <b class="${valCls}">${v}</b>
      <small>${s || ''}</small>
    </div>`;
  const jd = r => r.timeline ? r.timeline : (r.bs === r.be ? MN[r.bs - 1] : MN[r.bs - 1] + '–' + MN[r.be - 1]);

  if (window.Chart) Chart.register({
    id: 'vl',
    afterDatasetsDraw(ch) {
      const t = ch.config.type, x = ch.ctx;
      if (!['bar', 'pie', 'doughnut'].includes(t)) return;
      const hz = ch.options.indexAxis === 'y', st = ch.options.scales && ch.options.scales.x && ch.options.scales.x.stacked;
      x.save(); x.font = '700 10.5px "Plus Jakarta Sans", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
      ch.data.datasets.forEach((ds, i) => {
        const m = ch.getDatasetMeta(i); if (m.hidden) return;
        const tot = t === 'bar' ? 0 : ds.data.reduce((s, v) => s + (v || 0), 0);
        m.data.forEach((el, j) => {
          const v = ds.data[j]; if (!v || (tot && v / tot < .045)) return;
          const p = st ? el.getCenterPoint() : el.tooltipPosition();
          const big = Math.abs(hz ? el.width : el.height) > 22;
          const txt = tot ? Math.round(v / tot * 1000) / 10 + '%' : (v >= 1e6 ? rc(v) : String(v));
          const bg = Array.isArray(ds.backgroundColor) ? ds.backgroundColor[j] : ds.backgroundColor;
          x.fillStyle = (tot || st || big) && lum(bg) < .66 ? '#fff' : '#27272a';
          let px = p.x, py = p.y;
          if (!tot && !st && !big) { if (hz) { px += 6; x.textAlign = 'left'; } else py -= 10; }
          else if (!tot && !st && big) { if (hz) { px = el.x - 8; x.textAlign = 'right'; } else py = el.y + 12; }
          if (t === 'bar' && !st && !big) x.fillStyle = '#3f3f46';
          if (st && Math.abs(hz ? el.width : el.height) < 15) return;
          x.fillText(txt, px, py);
          x.textAlign = 'center';
        });
      });
      x.restore();
    }
  });

  function chart(id, cfg) {
    if (CH[id]) CH[id].destroy();
    const el = document.getElementById(id);
    if (!el || !window.Chart) return;
    Chart.defaults.font.family = "'Plus Jakarta Sans',system-ui,sans-serif";
    Chart.defaults.font.size = 11.5;
    Chart.defaults.color = '#71717a';
    Chart.defaults.borderColor = '#f1eee9';
    cfg.options = Object.assign({
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: 180, easing: 'easeOutQuad' },
      interaction: { mode: 'index', intersect: false }
    }, cfg.options || {});
    cfg.options.plugins = Object.assign({
      legend: { position: 'bottom', labels: { usePointStyle: true, pointStyle: 'circle', boxWidth: 8, padding: 14, font: { weight: '600' } } },
      tooltip: {
        backgroundColor: '#18181b',
        titleColor: '#fff',
        bodyColor: '#e4e4e7',
        padding: 11,
        cornerRadius: 10,
        boxPadding: 5,
        displayColors: true
      }
    }, cfg.options.plugins || {});
    if (cfg.type === 'bar' && cfg.data && cfg.data.datasets) {
      cfg.data.datasets.forEach(d => {
        if (d.borderRadius == null) d.borderRadius = 7;
        if (d.borderSkipped == null) d.borderSkipped = false;
      });
    }
    CH[id] = new Chart(el, cfg);
  }
  const cv = (id, c) => `<div class="ch ${c || ''}"><canvas id="${id}"></canvas></div>`;
  const cnt = (R, f, keys) => keys.map(k => R.filter(r => f(r) === k).length);
  const hb = (id, L, d, color) => chart(id, {
    type: 'bar',
    data: { labels: L, datasets: [{ label: 'Kegiatan', data: d, backgroundColor: color }] },
    options: { indexAxis: 'y', plugins: { legend: { display: false } }, scales: { x: { ticks: { precision: 0 }, grid: { color: '#f1eee9' } }, y: { grid: { display: false } } } }
  });
  const clickIR = (id, ch) => {
    const c = document.getElementById(id);
    if (c) c.onclick = e => {
      const p = CH[id].getElementsAtEventForMode(e, 'nearest', { intersect: true }, true)[0];
      if (p) {
        const picked = ch[p.index];
        S.irat = (S.irat.size === 1 && S.irat.has(picked)) ? new Set(IR) : new Set([picked]);
        render();
      }
    };
  };

  /* ---------- Views ---------- */
  const V = {};

  V.rpt = (R, cut) => {
    const yr = curYear();
    const Rm = S.bm ? R.filter(r => r.bs === +S.bm) : R;
    const totalRM = sum(Rm, r => r.rm || 0);
    const totalPN = sum(Rm, r => r.pnbp || 0);
    const totalAll = totalRM + totalPN;
    const rmCount = Rm.filter(r => (r.rm || 0) > 0).length;
    const pnCount = Rm.filter(r => (r.pnbp || 0) > 0).length;
    const hiCount = Rm.filter(r => r.risiko === 'Sangat Tinggi' || r.risiko === 'Tinggi').length;
    const ir = IR.filter(i => S.irat.has(i));
    const rmRows = Rm.filter(r => (r.rm || 0) > 0);
    const topUnit = [...ir].sort((a, b) => sum(Rm.filter(r => r.irat === b), x => x.pagu) - sum(Rm.filter(r => r.irat === a), x => x.pagu))[0] || '-';
    const topUnitPagu = sum(Rm.filter(r => r.irat === topUnit), x => x.pagu);
    const zeroCount = Rm.filter(r => !r.pagu).length;
    const spOk = Rm.filter(r => r.sp).length;

    const html = `
      <div class="grid g4">
        <div class="card kpi">
          <div class="kpi-top"><label>Rencana Bulan · RPT ${yr}</label><span class="ic c-orange"><i class="bi bi-calendar2-week"></i></span></div>
          <select id="bm"><option value="">Semua bulan (Jan–Des)</option>${MF.map((m, i) => `<option value="${i + 1}" ${+S.bm === i + 1 ? 'selected' : ''}>${m} ${yr}</option>`).join('')}</select>
          <small>${Rm.length} kegiatan · <b>${spOk} ber-SP (${pc(spOk, Rm.length)}%)</b></small>
        </div>
        ${kpi(`Total RPT ${yr}`, f0(Rm.length), `${hiCount} risiko tinggi/sangat tinggi (${pc(hiCount, Rm.length)}%)`, 'clipboard-data', 'c-blue')}
        ${kpi('Pagu RM', rc(totalRM), `${rp(totalRM)} · ${rmCount} kegiatan`, 'wallet2', 'c-teal')}
        ${kpi('Pagu PNBP', totalPN ? rc(totalPN) : '–', totalPN ? `${rp(totalPN)} · ${pnCount} kegiatan (${pc(totalPN, totalAll)}%)` : 'Belum ada data PNBP', 'cash-coin', 'c-violet', totalPN ? '' : 'val-empty')}
      </div>

      <div class="toolbar" style="margin-bottom:0">
        <span class="muted" style="font-size:12.5px">Menampilkan data rencana <b>RPT ${yr}</b> · Klik batang grafik untuk memfilter unit IRAT.</span>
        <span class="sp"></span>
        <button type="button" class="btn tpl-btn sm" id="goTplBtn"><i class="bi bi-file-earmark-richtext"></i>Template PPT/Canva</button>
      </div>

      <div class="grid g2">
        <div class="card"><h3>Jumlah Kegiatan Pengawasan per IRAT</h3><p class="sub">Klik batang untuk fokus atau reset filter unit</p>${cv('p1')}</div>
        <div class="card"><h3>Komposisi Jenis Pengawasan (RM)</h3><p class="sub">Proporsi jumlah kegiatan bersumber anggaran RM</p>${rmRows.length ? cv('p2') : '<p class="empty">Tidak ada kegiatan RM pada filter ini.</p>'}</div>
        <div class="card"><h3>Distribusi Level Risiko</h3><p class="sub">Berdasarkan klasifikasi dampak &amp; risiko</p>${cv('p3')}</div>
        <div class="card"><h3>Distribusi Jenis Pengawasan</h3><p class="sub">Seluruh sumber anggaran (RM &amp; PNBP)</p>${cv('p4')}</div>
      </div>

      <div class="card">
        <h3>Rincian per IRAT (${yr})</h3>
        <p class="sub">Jumlah kegiatan menurut jenis pengawasan, level risiko, pagu RM, pagu PNBP, dan target rekomendasi</p>
        <div class="tw tw-sticky"><table>
          <thead><tr><th>Unit</th><th class="n">Total</th>${JN.map(j => `<th class="n">${j}</th>`).join('')}${RK.map(k => `<th class="n">${k}</th>`).join('')}<th class="n">Pagu RM</th><th class="n">Pagu PNBP</th><th class="n">Total Pagu</th><th class="n">Rek.</th></tr></thead>
          <tbody>${[...ir, 'Total'].map(i => {
            const a = i === 'Total' ? Rm : Rm.filter(r => r.irat === i);
            return `<tr class="${i === 'Total' ? 'tot' : ''}"><td><b>${i}</b></td><td class="n"><b>${a.length}</b></td>${JN.map(j => `<td class="n">${a.filter(r => r.jenis === j).length}</td>`).join('')}${RK.map(k => `<td class="n">${a.filter(r => r.risiko === k).length}</td>`).join('')}<td class="n">${rp(sum(a, r => r.rm || 0))}</td><td class="n">${rp(sum(a, r => r.pnbp || 0))}</td><td class="n"><b>${rp(sum(a, r => r.pagu))}</b></td><td class="n">${sum(a, r => r.rek)}</td></tr>`;
          }).join('')}</tbody>
        </table></div>
      </div>

      <div class="card">
        <div class="card-head">
          <div><h3>Daftar Kegiatan — 15 Pagu Terbesar</h3><p class="sub">Mengikuti filter IRAT dan bulan · klik baris untuk mengisi / mengubah No. SP</p></div>
          <a href="#data" class="btn sm">Lihat Semua</a>
        </div>
        <div class="tw"><table>
          <thead><tr><th>Kode</th><th>Kegiatan</th><th>Jenis</th><th>Sumber</th><th>Risiko</th><th>Jadwal</th><th class="n">Pagu</th><th>Status</th></tr></thead>
          <tbody>${[...Rm].sort((x, y) => y.pagu - x.pagu).slice(0, 15).map(r => `<tr data-edit="${r.id}" style="cursor:pointer"><td class="nw"><b>${esc(r.kode)}</b><small>${r.irat}</small></td><td class="wide">${esc(r.kegiatan)}<small>${esc(r.klien)}</small></td><td>${r.jenis}</td><td><span class="badge ${r.sumber === 'PNBP' ? 'non' : 'rpt'}">${esc(r.sumber)}</span></td><td>${r.risiko}</td><td class="nw">${esc(jd(r))}</td><td class="n"><b>${rp(r.pagu)}</b></td><td>${bdg(r)}</td></tr>`).join('') || '<tr><td colspan="8" class="empty">Tidak ada data.</td></tr>'}</tbody>
        </table></div>
      </div>`;
    return {
      html,
      after() {
        const gt = $('#goTplBtn'); if (gt) gt.onclick = () => { S.realTab = 'template'; go('realisasi'); };
        chart('p1', {
          type: 'bar',
          data: { labels: ir, datasets: [{ label: 'Kegiatan Pengawasan', data: ir.map(i => Rm.filter(r => r.irat === i).length), backgroundColor: COL.filter((_, i) => S.irat.has(IR[i])) }] },
          options: { plugins: { legend: { display: false } }, scales: { y: { ticks: { precision: 0 }, grid: { color: '#f1eee9' } }, x: { grid: { display: false } } } }
        });
        clickIR('p1', ir);
        if (rmRows.length) {
          chart('p2', {
            type: 'doughnut',
            data: { labels: JN, datasets: [{ data: cnt(rmRows, r => r.jenis, JN), backgroundColor: PAL.slice(0, 5), borderColor: '#fff', borderWidth: 3 }] },
            options: { cutout: '58%', plugins: { legend: { position: 'right' } } }
          });
        }
        hb('p3', RK, cnt(Rm, r => r.risiko, RK), ['#dc2626', '#f97316', '#0d9488', '#84cc16']);
        hb('p4', JN, cnt(Rm, r => r.jenis, JN), RC.pri);
      }
    };
  };

  /* ---------- Filter & Ekspor Word Murni Template RPT (PPT / Canva) ---------- */
  function getTemplateList(cut) {
    const yr = curYear();
    let list = rowsF(cut, yr, true);
    if (S.tplM) list = list.filter(r => r.bs === +S.tplM);
    const q = (S.tplQ || '').toLowerCase().trim();
    if (q) {
      list = list.filter(r => (
        r.kode + ' ' + r.kegiatan + ' ' + r.sekuen + ' ' + r.sasaranAsli + ' ' +
        r.tujuan + ' ' + r.konsideran + ' ' + r.klien + ' ' + r.personel + ' ' + r.no
      ).toLowerCase().includes(q));
    }
    list.sort((a, b) => a.bs - b.bs);
    return list;
  }

  function exportWordTemplate(cut) {
    const yr = curYear();
    const list = getTemplateList(cut);
    if (!list.length) return toast('Tidak ada data untuk diunduh', 'exclamation-triangle');
    const nl = s => esc(s || '').replace(/\n/g, '<br>');

    // Lebar eksplisit (cm) untuk A4 Lanskap: 29.7 - 1.2 - 1.2 = 27.3 cm (proporsi untuk font 11pt)
    const W1 = ['3.1cm', '4.6cm', '4.0cm', '2.6cm', '5.5cm', '4.1cm', '3.4cm'];
    const W2_SPACER = '2.0cm';
    const W2 = ['2.9cm', '2.9cm', '2.8cm', '2.2cm', '3.1cm', '3.0cm', '3.6cm', '4.8cm']; // total 25.3cm

    const borderW = 'border:1.5pt solid #ffffff;';
    const thBase = `background:#99cc00;color:#0f172a;font-family:Calibri,Arial,sans-serif;font-weight:bold;font-size:11pt;line-height:1.2;text-align:center;vertical-align:middle;${borderW}padding:6pt 5pt;`;
    const tdBase = `background:#ffffd6;color:#1e293b;font-family:Calibri,Arial,sans-serif;font-size:11pt;line-height:1.3;vertical-align:top;${borderW}padding:6pt 6pt;`;
    const tdC = tdBase + 'text-align:center;';
    const tdR = tdBase + 'text-align:right;white-space:nowrap;';
    const monthBar = `background:#ffe033;color:#1e293b;font-family:Calibri,Arial,sans-serif;font-weight:bold;font-size:11.5pt;line-height:1.2;text-align:left;vertical-align:middle;${borderW}padding:4pt 8pt;`;
    const noBorder = 'border:0;padding:0;margin:0;background:transparent;';

    const cardsHtml = list.map(r => {
      const monthName = MF[(r.bs || 1) - 1] || '';
      const kodeTxt = r.kode ? esc(r.kode) : '–';
      const timTxt = r.personel || (r.tim || []).join(', ') || '–';
      return `
        <table cellpadding="0" cellspacing="0" border="0" style="width:27.3cm;border-collapse:collapse;margin:0 0 18pt 0;page-break-inside:avoid;">
          <tr style="page-break-inside:avoid;mso-yfti-firstrow:yes;mso-yfti-lastrow:yes;">
            <td style="${noBorder}width:27.3cm;vertical-align:top;">
              <!-- Tabel 1: Blok Atas (7 kolom, border putih seperti template PPTX) -->
              <table cellpadding="0" cellspacing="0" border="0" style="width:27.3cm;border-collapse:collapse;table-layout:fixed;mso-table-lspace:0pt;mso-table-rspace:0pt;">
                <colgroup>${W1.map(w => `<col style="width:${w}">`).join('')}</colgroup>
                <tr>
                  <th style="${thBase}width:${W1[0]};">Kode</th>
                  <th style="${thBase}width:${W1[1]};">Kegiatan Pengawasan</th>
                  <th style="${thBase}width:${W1[2]};">Sekuen Proses<br>Bisnis</th>
                  <th style="${thBase}width:${W1[3]};">Sasaran<br>Pengawasan</th>
                  <th style="${thBase}width:${W1[4]};">Tujuan</th>
                  <th style="${thBase}width:${W1[5]};">Konsideran</th>
                  <th style="${thBase}width:${W1[6]};">Klien<br>Pengawasan</th>
                </tr>
                <tr>
                  <td colspan="7" style="${monthBar}width:27.3cm;">${esc(monthName)}</td>
                </tr>
                <tr>
                  <td style="${tdBase}width:${W1[0]};font-weight:bold;white-space:nowrap;">${kodeTxt}</td>
                  <td style="${tdBase}width:${W1[1]};font-weight:bold;">${nl(r.kegiatan)}</td>
                  <td style="${tdC}width:${W1[2]};">${nl(r.sekuen || '–')}</td>
                  <td style="${tdC}width:${W1[3]};">${nl(r.sasaranAsli || r.sasaran || '–')}</td>
                  <td style="${tdBase}width:${W1[4]};">${nl(r.tujuan || '–')}</td>
                  <td style="${tdBase}width:${W1[5]};">${nl(r.konsideran || '–')}</td>
                  <td style="${tdC}width:${W1[6]};">${nl(r.klien || '–')}</td>
                </tr>
              </table>

              <!-- Jarak putih bersih antar blok -->
              <p style="margin:0;padding:0;font-size:7pt;line-height:7pt;">&nbsp;</p>

              <!-- Tabel 2: Blok Bawah (8 kolom, offset elegan ke kanan seperti PPTX) -->
              <table cellpadding="0" cellspacing="0" border="0" style="width:27.3cm;border-collapse:collapse;table-layout:fixed;">
                <colgroup><col style="width:${W2_SPACER}"><col style="width:25.3cm"></colgroup>
                <tr>
                  <td style="${noBorder}width:${W2_SPACER};">&nbsp;</td>
                  <td style="${noBorder}width:25.3cm;vertical-align:top;">
                    <table cellpadding="0" cellspacing="0" border="0" style="width:25.3cm;border-collapse:collapse;table-layout:fixed;mso-table-lspace:0pt;mso-table-rspace:0pt;">
                      <colgroup>${W2.map(w => `<col style="width:${w}">`).join('')}</colgroup>
                      <tr>
                        <th colspan="2" style="${thBase}width:5.8cm;padding:4pt 5pt;">Anggaran</th>
                        <th rowspan="2" style="${thBase}width:${W2[2]};">Timeline</th>
                        <th rowspan="2" style="${thBase}width:${W2[3]};">Personel</th>
                        <th rowspan="2" style="${thBase}width:${W2[4]};">Jenis<br>Pengawasan</th>
                        <th rowspan="2" style="${thBase}width:${W2[5]};">Proses</th>
                        <th rowspan="2" style="${thBase}width:${W2[6]};">Level Risiko</th>
                        <th rowspan="2" style="${thBase}width:${W2[7]};">Indikator<br>Pengawasan</th>
                      </tr>
                      <tr>
                        <th style="${thBase}width:${W2[0]};padding:4pt 5pt;">PNBP</th>
                        <th style="${thBase}width:${W2[1]};padding:4pt 5pt;">RM</th>
                      </tr>
                      <tr>
                        <td style="${tdR}width:${W2[0]};">${r.pnbp ? f0(r.pnbp) : ''}</td>
                        <td style="${tdR}width:${W2[1]};">${r.rm ? f0(r.rm) : ''}</td>
                        <td style="${tdC}width:${W2[2]};">${nl(r.timeline || jd(r))}</td>
                        <td style="${tdC}width:${W2[3]};">${nl(timTxt)}</td>
                        <td style="${tdC}width:${W2[4]};">${nl(r.jenisAsli || r.jenis || '–')}</td>
                        <td style="${tdC}width:${W2[5]};">${nl(r.prosesAsli || r.proses || '–')}</td>
                        <td style="${tdC}width:${W2[6]};">${nl(r.levelRisiko || r.risiko || '–')}</td>
                        <td style="${tdC}width:${W2[7]};">${nl(r.indikator || '–')}</td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>`;
    }).join('');

    const docHtml = `<html xmlns:o="urn:schemas-microsoft-com:office:office"
      xmlns:w="urn:schemas-microsoft-com:office:word"
      xmlns="http://www.w3.org/TR/REC-html40">
      <head>
        <meta charset="utf-8">
        <title>Template RPT ${yr}</title>
        <!--[if gte mso 9]><xml>
          <w:WordDocument>
            <w:View>Print</w:View>
            <w:Zoom>100</w:Zoom>
            <w:DoNotOptimizeForBrowser/>
          </w:WordDocument>
        </xml><![endif]-->
        <style>
          @page Section1 {
            size: 29.7cm 21.0cm;
            mso-page-orientation: landscape;
            margin: 1.0cm 1.2cm 1.2cm 1.2cm;
            mso-header-margin: 0.4cm;
            mso-footer-margin: 0.5cm;
            mso-footer: f1;
          }
          div.Section1 { page: Section1; }
          body { font-family: Calibri, Arial, sans-serif; color: #1e293b; margin: 0; padding: 0; }
          p { margin: 0; padding: 0; }
          table { border-collapse: collapse; }
          tr { mso-height-rule: at-least; page-break-inside: avoid; }
          div.footer { mso-element: footer; id: f1; }
          p.MsoFooter { margin: 0; font-family: Calibri, Arial, sans-serif; font-size: 8pt; color: #64748b; text-align: right; }
        </style>
      </head>
      <body>
        <div class="Section1">
          <!-- Banner judul gaya template resmi (bersih tanpa meta/realisasi) -->
          <table cellpadding="0" cellspacing="0" border="0" style="width:27.3cm;border-collapse:collapse;margin:0 0 14pt 0;">
            <tr>
              <td style="background:#4c8c7c;color:#ffffff;font-family:Calibri,Arial,sans-serif;font-weight:bold;font-size:14pt;letter-spacing:0.5pt;padding:8pt 14pt;border:0;border-bottom:3pt solid #35665a;">
                RENCANA PENGAWASAN TAHUNAN ${yr}
              </td>
            </tr>
          </table>

          ${cardsHtml}

          <!-- Footer nomor halaman otomatis di MS Word -->
          <div style="mso-element:footer;" id="f1">
            <p class="MsoFooter">
              Halaman <!--[if supportFields]><span style="mso-element:field-begin"></span>PAGE<span style="mso-element:field-separator"></span><![endif]-->1<!--[if supportFields]><span style="mso-element:field-end"></span><![endif]-->
              dari <!--[if supportFields]><span style="mso-element:field-begin"></span>NUMPAGES<span style="mso-element:field-separator"></span><![endif]-->1<!--[if supportFields]><span style="mso-element:field-end"></span><![endif]-->
            </p>
          </div>
        </div>
      </body>
    </html>`;

    const suffix = S.tplM ? `_${MF[+S.tplM - 1]}` : '';
    const filename = `Template_RPT_${yr}${suffix}_Itjen_KESDM.doc`;
    dl('\ufeff' + docHtml, filename, 'application/msword;charset=utf-8');
    toast('Berhasil mengunduh ' + filename, 'file-earmark-word');
  }

  /* ---------- Template RPT Official (PPT / Canva Fidelity, Paginated Fast Render) ---------- */
  function renderTemplateView(cut) {
    const yr = curYear();
    const list = getTemplateList(cut);
    const PS = S.tplAll ? Math.max(1, list.length) : 20;
    const np = Math.max(1, Math.ceil(list.length / PS));
    S.page = Math.min(S.page || 1, np);
    const start = (S.page - 1) * PS;
    const pageRows = list.slice(start, start + PS);

    const groups = [];
    pageRows.forEach(r => {
      let g = groups.find(x => x.m === r.bs);
      if (!g) { g = { m: r.bs, name: MF[r.bs - 1], rows: [] }; groups.push(g); }
      g.rows.push(r);
    });

    const body = groups.length ? groups.map(g => {
      const mMain = g.rows.filter(x => !x.isContinuation);
      const mRm = sum(mMain, x => x.rm || 0);
      const mPn = sum(mMain, x => x.pnbp || 0);
      const mOk = mMain.filter(x => x.sp).length;
      return `
        <div>
          <div class="rpt-tpl-month">
            <span>${g.name} ${yr}</span>
            <span class="m-meta">${mMain.length} kegiatan utama · ${mOk} ber-SP · RM ${rc(mRm)}${mPn ? ' · PNBP ' + rc(mPn) : ''}</span>
          </div>
          ${g.rows.map(r => `
            <div class="rpt-tpl-card">
              <div class="tw" style="border:0;border-radius:0">
                <table class="rpt-tpl-tbl">
                  <thead>
                    <tr>
                      <th style="width:110px">Kode</th>
                      <th style="width:205px">Kegiatan Pengawasan</th>
                      <th style="width:118px">Sekuen Proses Bisnis</th>
                      <th style="width:115px">Sasaran Pengawasan</th>
                      <th style="min-width:210px">Tujuan</th>
                      <th style="min-width:185px">Konsideran</th>
                      <th style="min-width:155px">Klien Pengawasan</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td class="kode-cell">${r.kode ? esc(r.kode) : '<span class="muted">– (Lanjutan)</span>'}<small>${r.irat}</small></td>
                      <td><b>${esc(r.kegiatan)}</b></td>
                      <td class="center">${esc(r.sekuen || '–')}</td>
                      <td class="center">${esc(r.sasaranAsli || r.sasaran || '–')}</td>
                      <td>${esc(r.tujuan || '–')}</td>
                      <td>${esc(r.konsideran || '–')}</td>
                      <td class="center">${esc(r.klien || '–')}</td>
                    </tr>
                  </tbody>
                </table>
                <table class="rpt-tpl-tbl rpt-tpl-sub">
                  <thead>
                    <tr>
                      <th colspan="2">Anggaran</th>
                      <th rowspan="2" style="width:115px">Timeline</th>
                      <th rowspan="2" style="width:100px">Personel</th>
                      <th rowspan="2" style="width:115px">Jenis Pengawasan</th>
                      <th rowspan="2" style="width:115px">Proses</th>
                      <th rowspan="2" style="width:120px">Level Risiko</th>
                      <th rowspan="2" style="min-width:180px">Indikator Pengawasan</th>
                    </tr>
                    <tr>
                      <th style="width:110px">PNBP</th>
                      <th style="width:110px">RM</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td class="num">${r.pnbp ? f0(r.pnbp) : ''}</td>
                      <td class="num">${r.rm ? f0(r.rm) : ''}</td>
                      <td class="center">${esc(r.timeline || jd(r))}</td>
                      <td class="center">${esc(r.personel || (r.tim || []).join(', ') || '–')}</td>
                      <td class="center">${esc(r.jenisAsli || r.jenis || '–')}</td>
                      <td class="center">${esc(r.prosesAsli || r.proses || '–')}</td>
                      <td class="center">${esc(r.levelRisiko || r.risiko || '–')}</td>
                      <td>${esc(r.indikator || '–')}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <div class="rpt-tpl-foot">
                <div class="sp-meta">
                  ${bdg(r)}
                  ${r.sp ? `<span class="sp-num"><i class="bi bi-file-earmark-check"></i> ${esc(r.no)} (${MN[(r.sm || 1) - 1]} ${yr})</span>` : (r.isContinuation ? '<span class="muted">Mengikuti SP &amp; anggaran bulan sebelumnya</span>' : '<span class="muted">Belum ada No. SP</span>')}
                </div>
                <div style="display:flex;gap:6px">
                  <button type="button" class="btn sm" data-dbe="${r.id}"><i class="bi bi-pencil-square"></i>Edit RPT</button>
                  ${r.isContinuation ? '' : `<button type="button" class="btn pri sm" data-edit="${r.id}"><i class="bi bi-check2-circle"></i>${r.sp ? 'Ubah SP' : 'Isi SP'}</button>`}
                </div>
              </div>
            </div>
          `).join('')}
        </div>`;
    }).join('') : `<div class="card empty">Tidak ada kegiatan yang cocok dengan filter Template RPT ${yr}.</div>`;

    const pager = list.length > 20 ? `
      <div class="pager" style="border:1px solid var(--line);border-radius:12px;background:#fff">
        <span>Menampilkan ${start + 1}–${Math.min(start + PS, list.length)} dari ${list.length} entri</span>
        <div class="pager-btns">
          ${S.tplAll ? `<button type="button" class="btn sm" id="tplLess">Ringkas (20/hal)</button>` : `
            <button type="button" class="btn sm" data-pg="-1" ${S.page <= 1 ? 'disabled' : ''}>‹ Sebelumnya</button>
            <span class="pg">Hal ${S.page} / ${np}</span>
            <button type="button" class="btn sm" data-pg="1" ${S.page >= np ? 'disabled' : ''}>Berikutnya ›</button>
            <button type="button" class="btn sm" id="tplAllBtn">Tampilkan Semua</button>
          `}
        </div>
      </div>` : '';

    return `
      <div class="rpt-tpl-wrap">
        <div class="rpt-tpl-head-banner">
          <div>
            <h3>Rencana Pengawasan Tahunan ${yr}</h3>
            <p>Format resmi sesuai template PPT/Canva · Unduh Word bersih tanpa ringkasan &amp; status realisasi</p>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button type="button" class="btn sm" id="tplXlsx"><i class="bi bi-file-earmark-excel"></i>Unduh Excel (.xlsx)</button>
            <button type="button" class="btn sm" id="tplWord" style="background:#1d4ed8;color:#fff;border-color:#1d4ed8"><i class="bi bi-file-earmark-word"></i>Unduh Word (.doc)</button>
          </div>
        </div>
        <div class="tpl-filter-bar noprint">
          <input type="search" id="tplQ" placeholder="Cari kode, kegiatan, tujuan, klien, tim, No. SP…" value="${esc(S.tplQ)}" style="width:min(320px,100%)">
          <select id="tplM">
            <option value="">Semua Bulan</option>
            ${MF.map((m, i) => `<option value="${i + 1}" ${+S.tplM === i + 1 ? 'selected' : ''}>${m}</option>`).join('')}
          </select>
          <span class="sp"></span>
          <span class="muted" style="font-size:12px;font-weight:700">${list.length} entri</span>
        </div>
        ${body}
        ${pager}
      </div>`;
  }

  /* ---------- Realisasi RPT ---------- */
  V.realisasi = (R, cut) => {
    const yr = curYear();
    const tabs = `
      <div class="tabs noprint">
        <button type="button" class="tab ${S.realTab === 'grafik' ? 'on' : ''}" data-rtab="grafik"><i class="bi bi-bar-chart"></i> Ringkasan Grafik</button>
        <button type="button" class="tab ${S.realTab === 'template' ? 'on' : ''}" data-rtab="template"><i class="bi bi-file-earmark-richtext"></i> Template RPT (PPT/Canva)</button>
      </div>`;

    if (S.realTab === 'template') {
      return {
        html: tabs + renderTemplateView(cut),
        after() {
          $$('[data-rtab]').forEach(b => b.onclick = () => { S.realTab = b.dataset.rtab; S.page = 1; saveUI(); render(); });
          $$('[data-dbe]').forEach(b => b.onclick = () => editDB(b.dataset.dbe));
          const tm = $('#tplM'); if (tm) tm.onchange = () => { S.tplM = tm.value; S.page = 1; render(); };
          const ta = $('#tplAllBtn'); if (ta) ta.onclick = () => { S.tplAll = true; S.page = 1; render(); };
          const tl = $('#tplLess'); if (tl) tl.onclick = () => { S.tplAll = false; S.page = 1; render(); };
          const tq = $('#tplQ');
          if (tq) tq.oninput = () => {
            S.tplQ = tq.value; S.page = 1;
            clearTimeout(tq._t);
            tq._t = setTimeout(() => { render(); const n = $('#tplQ'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }, 220);
          };
          const bx = $('#tplXlsx'); if (bx) bx.onclick = () => exportExcel();
          const bw = $('#tplWord'); if (bw) bw.onclick = () => exportWordTemplate(cut);
        }
      };
    }

    const ir = IR.filter(i => S.irat.has(i));
    const NRL = rowsNR(cut, yr);
    const pnRows = R.filter(r => (r.pnbp || 0) > 0);
    const hi = R.filter(r => r.risiko === 'Tinggi' || r.risiko === 'Sangat Tinggi');
    const ok = R.filter(r => r.sp).length;
    const pgRM = sum(R, r => r.rm || 0);
    const rlRM = sum(R.filter(r => r.sp), r => r.rm || 0);
    const pgPN = sum(R, r => r.pnbp || 0);
    const rlPN = sum(R.filter(r => r.sp), r => r.pnbp || 0);
    const box = (cls, t, v, extra) => `<div class="card lk ${cls}"><span>${t}</span><b>${v}</b>${extra || ''}</div>`;
    const money = (cls, t, real, pagu, label) => box(cls, t, pagu ? rc(real) : '–', pagu
      ? `<em>${pc(real, pagu)}% dari pagu</em>${bar(pc(real, pagu), cls === 'lk-t' ? 'var(--teal)' : 'var(--pri)')}<small>${rp(real)}<br>Pagu ${label}: ${rp(pagu)}</small>`
      : `<small>Belum ada kegiatan ${label}</small>`);

    const html = tabs + `
      <div class="grid g3">
        ${box('lk-b', 'Realisasi RPT', `${ok}<i> / ${R.length}</i>`, `<em>${pc(ok, R.length)}% dari target</em>${bar(pc(ok, R.length), 'var(--pri)')}<small>Sisa ${R.length - ok} kegiatan</small>`)}
        ${money('lk-t', 'Realisasi RM', rlRM, pgRM, 'RM')}
        ${money('lk-t', 'Realisasi PNBP', rlPN, pgPN, 'PNBP')}
      </div>

      <div class="grid g2">
        <div class="card"><h3>Realisasi RPT terhadap Target ${yr}</h3><p class="sub">Hijau = SP terbit · Abu-abu = sisa target</p>${cv('q1')}</div>
        <div class="card"><h3>Penugasan Non-RPT per Unit</h3><p class="sub">SP di luar rencana tahunan</p>${cv('q2')}</div>
        <div class="card"><h3>Pengawasan Berisiko Tinggi / Sangat Tinggi</h3><p class="sub">Prioritas pengawasan berisiko tinggi</p>${cv('q3')}</div>
        <div class="card"><h3>Pengawasan Sumber Dana PNBP</h3><p class="sub">Capaian realisasi khusus kegiatan PNBP</p>${pnRows.length ? cv('q4') : `<p class="empty">Belum ada kegiatan PNBP pada RPT ${yr}.</p>`}</div>
      </div>

      <div class="card">
        <div class="card-head">
          <div>
            <h3>Rincian Realisasi per IRAT (${yr})</h3>
            <p class="sub">Posisi s.d. ${MF[cut - 1]} ${yr} · Target = rencana utama · Realisasi = No. SP terbit</p>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button type="button" class="btn tpl-btn sm" id="swTpl2"><i class="bi bi-table"></i>Template PPT/Canva</button>
            <button type="button" class="btn pri sm" id="dlTplR"><i class="bi bi-file-earmark-excel"></i>Unduh Excel</button>
          </div>
        </div>
        <div class="tw tw-sticky"><table>
          <thead><tr><th>Unit</th><th class="n">Target</th><th class="n">Realisasi</th><th>Capaian</th><th class="n">Non RPT</th><th class="n">Total SP</th><th class="n">Risiko Tinggi</th><th class="n">Pagu RM</th><th class="n">Real. RM</th><th class="n">Pagu PNBP</th><th class="n">Real. PNBP</th><th class="n">Sisa Pagu</th></tr></thead>
          <tbody>${[...ir, 'Total'].map(i => {
            const a = i === 'Total' ? R : R.filter(r => r.irat === i);
            const h = a.filter(r => r.risiko === 'Tinggi' || r.risiko === 'Sangat Tinggi');
            const o = a.filter(r => r.sp).length;
            const nn = i === 'Total' ? NRL.length : NRL.filter(x => x.irat === i).length;
            const pR = sum(a, r => r.rm || 0), rR = sum(a.filter(r => r.sp), r => r.rm || 0);
            const pP = sum(a, r => r.pnbp || 0), rP = sum(a.filter(r => r.sp), r => r.pnbp || 0);
            return `<tr class="${i === 'Total' ? 'tot' : ''}"><td><b>${i}</b></td><td class="n">${a.length}</td><td class="n">${o}</td><td style="min-width:110px"><b>${pc(o, a.length)}%</b>${bar(pc(o, a.length))}</td><td class="n">${nn}</td><td class="n"><b>${o + nn}</b></td><td class="n">${h.filter(r => r.sp).length} / ${h.length}</td><td class="n">${rp(pR)}</td><td class="n">${rp(rR)}</td><td class="n">${rp(pP)}</td><td class="n">${rp(rP)}</td><td class="n">${rp((pR + pP) - (rR + rP))}</td></tr>`;
          }).join('')}</tbody>
        </table></div>
      </div>

      <div class="card">
        <div class="card-head"><div><h3>Belum Terealisasi — Prioritas</h3><p class="sub">Urut jadwal mulai paling awal · klik baris untuk mengisi No. SP</p></div><a href="#data" class="btn sm">Lihat Semua</a></div>
        ${R.filter(r => !r.sp).sort((x, y) => x.bs - y.bs).slice(0, 10).map(r => `<div class="li" data-edit="${r.id}"><div class="t"><b>${esc(r.kegiatan)}</b><span>${r.irat} · ${r.kode} · ${r.risiko} · ${r.sumber} · ${MN[r.bs - 1]} · ${rc(r.pagu)}</span></div>${bdg(r)}</div>`).join('') || '<p class="empty">Semua kegiatan sudah ber-SP 🎉</p>'}
      </div>`;

    const st = (id, rows, c1, c2, l1, l2) => chart(id, {
      type: 'bar',
      data: {
        labels: ir,
        datasets: [
          { label: l1, data: ir.map(i => rows.filter(r => r.irat === i && r.sp).length), backgroundColor: c1 },
          { label: l2, data: ir.map(i => rows.filter(r => r.irat === i && !r.sp).length), backgroundColor: c2 }
        ]
      },
      options: { scales: { x: { stacked: true, grid: { display: false } }, y: { stacked: true, ticks: { precision: 0 }, grid: { color: '#f1eee9' } } } }
    });

    return {
      html,
      after() {
        $$('[data-rtab]').forEach(b => b.onclick = () => { S.realTab = b.dataset.rtab; saveUI(); render(); });
        const s2 = $('#swTpl2'); if (s2) s2.onclick = () => { S.realTab = 'template'; saveUI(); render(); };
        const dr = $('#dlTplR'); if (dr) dr.onclick = () => exportExcel();
        st('q1', R, RC.ok, RC.rest, 'Realisasi', 'Sisa target');
        chart('q2', { type: 'bar', data: { labels: ir, datasets: [{ label: 'Non-RPT', data: ir.map(i => NRL.filter(x => x.irat === i).length), backgroundColor: RC.non }] }, options: { plugins: { legend: { display: false } }, scales: { y: { ticks: { precision: 0 }, grid: { color: '#f1eee9' } }, x: { grid: { display: false } } } } });
        st('q3', hi, RC.ok, RC.risk, 'Realisasi', 'Sisa target');
        if (pnRows.length) st('q4', pnRows, RC.ok, RC.rest, 'Realisasi', 'Sisa target');
      }
    };
  };

  /* ---------- Ringkasan Eksekutif ---------- */
  V.ringkasan = (R, cut) => {
    const yr = curYear();
    const A = agg(R);
    const se = series(R, cut);
    const tp = pc(A.due, A.n);
    const cap = pc(A.okDue, A.due);
    const NRL = rowsNR(cut, yr);
    const TOT = A.ok + NRL.length;
    const REK = sum(R, r => r.rek);
    const REKsp = sum(R.filter(r => r.sp), r => r.rek);

    const kpis = [
      kpi('Target s.d. ' + MN[cut - 1], A.due, `Jadwal mulai ≤ ${MF[cut - 1]} ${yr}`, 'bullseye', 'c-amber'),
      kpi('Anggaran Ber-SP', rc(A.rAng), `${pc(A.rAng, A.pagu)}% dari pagu RM ${rc(A.rm)}${A.pnbp ? ` · PNBP ${rc(A.pnbp)}` : ''}`, 'cash-stack', 'c-orange'),
      kpi('Total Rekomendasi', REK || '–', REK ? `${REKsp} pada kegiatan ber-SP` : `Belum diisi di data ${yr}`, 'chat-square-text', 'c-blue', REK ? '' : 'val-empty'),
      kpi('SP Non-RPT', NRL.length, `${pc(NRL.length, TOT)}% dari total ${TOT} SP terbit`, 'plus-square-dotted', 'c-violet')
    ].join('');

    const cards = IR.filter(i => S.irat.has(i)).map(i => {
      const g = agg(R.filter(r => r.irat === i));
      const c = COL[IR.indexOf(i)];
      return `
        <div class="card ir" data-go="${i}">
          <div class="ir-top">
            <div><b>${i}</b><div class="muted" style="font-size:12px">${g.n} kegiatan · ${rc(g.pagu)}</div></div>
            <div class="ring" style="--p:${pc(g.ok, g.n)};--c:${c}"><span>${pc(g.ok, g.n)}%</span></div>
          </div>
          <div><div class="row2"><span>SP terbit</span><b>${g.ok} / ${g.n}</b></div>${bar(pc(g.ok, g.n), c)}</div>
          <div><div class="row2"><span>Capaian target</span><b>${g.okDue} / ${g.due}</b></div>${bar(pc(g.okDue, g.due), c)}</div>
          <div class="row2"><span>Terlambat <b class="${g.late ? 'down' : ''}">${g.late}</b></span><span>Bulan ini <b>${g.soon}</b></span></div>
        </div>`;
    }).join('');

    const hm = `
      <div class="hm">
        <span></span>
        ${MN.map((m, idx) => `<span class="h ${idx + 1 === cut ? 'cur-h' : ''}">${m}</span>`).join('')}
        ${IR.filter(i => S.irat.has(i)).map(i => `<span class="l">${i}</span>` + MN.map((_, m) => {
          const a = R.filter(r => r.irat === i && r.bs === m + 1);
          const o = a.filter(r => r.sp).length;
          const c = !a.length ? '' : o === a.length ? 'ok' : m + 1 <= cut && o < a.length ? (o ? 'part' : 'late') : 'plan';
          return `<span class="c ${c} ${m + 1 === cut ? 'cur' : ''}" title="${i} · ${MF[m]} ${yr}: ${o} dari ${a.length} sudah ber-SP">${a.length ? o + '/' + a.length : '·'}</span>`;
        }).join('')).join('')}
      </div>`;

    const att = R.filter(r => r.cls === 'late').sort((x, y) => x.bs - y.bs).slice(0, 6);
    const html = `
      <div class="hero">
        <div>
          <span class="eyb"><i class="bi bi-patch-check"></i> Surat Tugas (SP) Terbit · RPT ${yr}</span>
          <div class="big">${A.ok}<small>/ ${A.n} kegiatan</small></div>
          <div class="track"><i style="width:${pc(A.ok, A.n)}%"></i><u style="left:${tp}%"></u><span class="track-lbl" style="--tp:${tp}%">Target ${MN[cut - 1]} (${tp}%)</span></div>
          <span class="hero-meta">${pc(A.ok, A.n)}% dari seluruh rencana · posisi kumulatif s.d. ${MF[cut - 1]} ${yr}</span>
        </div>
        <div class="hs">
          <div><b>${cap}%</b><span>Target sudah ber-SP</span></div>
          <div><b>${A.due - A.okDue}</b><span>Target belum ber-SP</span></div>
          <div><b>${A.late}</b><span>Terlambat</span></div>
          <div><b>${A.soon}</b><span>Mulai bulan ini</span></div>
        </div>
      </div>
      <div class="grid g4">${kpis}</div>
      <div class="grid g2">
        <div class="card"><h3>Kumulatif SP — Target vs Realisasi</h3><p class="sub">s.d. ${MF[cut - 1]} ${yr}</p>${cv('c1')}</div>
        <div class="card"><h3>Status Kegiatan</h3><p class="sub">Posisi s.d. ${MF[cut - 1]} ${yr}</p>${cv('c2')}</div>
      </div>
      <div>
        <div class="section-title"><h3>Capaian per Inspektorat</h3><span>Klik kartu untuk langsung membuka daftar kegiatan unit kerja</span></div>
        <div class="grid g-irat">${cards}</div>
      </div>
      ${att.length ? `
      <div class="card">
        <div class="card-head"><div><h3>Perlu Perhatian (${A.late} terlambat)</h3><p class="sub">Jadwal mulai sudah terlewati namun No. SP belum terbit — klik baris untuk mengisi</p></div><a href="#data" class="btn sm">Lihat Semua</a></div>
        <div>${att.map(r => `<div class="li" data-edit="${r.id}"><div class="t"><b>${esc(r.kegiatan)}</b><span>${r.irat} · ${r.kode} · rencana mulai ${MN[r.bs - 1]}</span></div>${bdg(r)}</div>`).join('')}</div>
      </div>` : ''}
      <div class="card">
        <div class="card-head"><div><h3>Kalender SP per IRAT (${yr})</h3><p class="sub">Garis oranye menandai bulan posisi</p></div><div class="hm-legend"><span><i class="ok"></i>Lengkap</span><span><i class="part"></i>Sebagian</span><span><i class="late"></i>Terlambat</span></div></div>
        <div class="hm-scroll">${hm}</div>
      </div>`;

    return {
      html,
      after() {
        chart('c1', {
          type: 'line',
          data: {
            labels: MN,
            datasets: [
              { label: 'Target (jadwal mulai)', data: se.t, borderColor: '#a1a1aa', borderDash: [6, 4], pointRadius: 0, borderWidth: 2.2, tension: .32 },
              { label: 'Realisasi (SP terbit)', data: se.r, borderColor: '#ea580c', backgroundColor: 'rgba(234,88,12,.12)', fill: true, tension: .32, borderWidth: 3, pointRadius: 4, pointBackgroundColor: '#ea580c' }
            ]
          },
          options: { scales: { y: { beginAtZero: true, ticks: { precision: 0 }, grid: { color: '#f1eee9' } }, x: { grid: { display: false } } } }
        });
        const sc = ['Terealisasi', 'Terlambat', 'Mulai bulan ini', 'Terjadwal'];
        chart('c2', {
          type: 'doughnut',
          data: {
            labels: sc,
            datasets: [{ data: sc.map(s => R.filter(r => r.st === s).length), backgroundColor: ['#059669', '#dc2626', '#f59e0b', '#e7e2da'], borderWidth: 3, borderColor: '#fff' }]
          },
          options: { cutout: '64%', plugins: { legend: { position: 'right' } } }
        });
      }
    };
  };

  /* ---------- NEW: Komparasi YoY (2026 vs 2027) ---------- */
  V.komparasi = () => {
    const r26 = enrich(12, 2026, false).filter(r => S.irat.has(r.irat));
    const r27 = enrich(12, 2027, false).filter(r => S.irat.has(r.irat));
    const a26 = agg(r26), a27 = agg(r27);
    const hi26 = r26.filter(r => r.risiko === 'Tinggi' || r.risiko === 'Sangat Tinggi');
    const hi27 = r27.filter(r => r.risiko === 'Tinggi' || r.risiko === 'Sangat Tinggi');
    const ir = IR.filter(i => S.irat.has(i));
    const deltaPct = (cur, prev) => {
      if (!prev) return { txt: 'baru', cls: 'neu' };
      const d = ((cur - prev) / prev) * 100;
      const sign = d > 0 ? '+' : '';
      return { txt: `${sign}${d.toFixed(1).replace('.', ',')}%`, cls: d >= 0 ? 'up' : 'down' };
    };
    const dVol = deltaPct(a27.n, a26.n);
    const dRM = deltaPct(a27.rm, a26.rm);
    const dTot = deltaPct(a27.pagu, a26.pagu);
    const avg26 = a26.n ? a26.pagu / a26.n : 0;
    const avg27 = a27.n ? a27.pagu / a27.n : 0;
    const dAvg = deltaPct(avg27, avg26);
    const qCnt = (rows, q) => rows.filter(r => Math.floor((r.bs - 1) / 3) + 1 === q).length;
    const nr26 = Object.values(NR_MAP[2026]).filter(x => S.irat.has(x.irat));
    const nr26H2 = nr26.filter(x => (x.m || 0) > 6).length;

    const html = `
      <div class="grid g4">
        <div class="card kpi">
          <div class="kpi-top"><label>Volume Kegiatan (26 → 27)</label><span class="delta-pill ${dVol.cls}">${dVol.txt}</span></div>
          <b>${a27.n} <span style="font-size:16px;color:var(--mut-2);font-weight:600">vs ${a26.n}</span></b>
          <small>Selisih ${a27.n - a26.n} kegiatan utama</small>
        </div>
        <div class="card kpi">
          <div class="kpi-top"><label>Pagu RM (26 → 27)</label><span class="delta-pill ${dRM.cls}">${dRM.txt}</span></div>
          <b>${rc(a27.rm)}</b>
          <small>2026: ${rc(a26.rm)} (naik ${rc(a27.rm - a26.rm)})</small>
        </div>
        <div class="card kpi">
          <div class="kpi-top"><label>Total Pagu (RM + PNBP)</label><span class="delta-pill ${dTot.cls}">${dTot.txt}</span></div>
          <b>${rc(a27.pagu)}</b>
          <small>2026: ${rc(a26.pagu)} · PNBP 2027 masih Rp 0</small>
        </div>
        <div class="card kpi">
          <div class="kpi-top"><label>Biaya Rata-rata / Kegiatan</label><span class="delta-pill ${dAvg.cls}">${dAvg.txt}</span></div>
          <b>${rc(avg27)}</b>
          <small>2026: ${rc(avg26)} (seluruh kegiatan)</small>
        </div>
      </div>

      <div class="insight-grid">
        <div class="ins-card">
          <span class="ins-ic c-violet"><i class="bi bi-pie-chart"></i></span>
          <div><b>Ketergantungan PNBP Tinggi di 2026</b><p>PNBP menyumbang ${pc(a26.pnbp, a26.pagu)}% pagu 2026 (${rc(a26.pnbp)}), namun belum masuk di RPT 2027.</p></div>
        </div>
        <div class="ins-card">
          <span class="ins-ic c-orange"><i class="bi bi-lightning-charge"></i></span>
          <div><b>Lonjakan Non-RPT Semester II 2026</b><p>${nr26H2} dari ${nr26.length} penugasan Non-RPT (${pc(nr26H2, nr26.length)}%) terjadi di Juli–Desember 2026.</p></div>
        </div>
        <div class="ins-card">
          <span class="ins-ic c-red"><i class="bi bi-bullseye"></i></span>
          <div><b>Konsentrasi Risiko Tinggi</b><p>Proporsi risiko Tinggi/Sangat Tinggi: ${pc(hi26.length, a26.n)}% (2026) vs ${pc(hi27.length, a27.n)}% (2027).</p></div>
        </div>
      </div>

      <div class="grid g2">
        <div class="card"><h3>Perbandingan Jumlah Kegiatan per IRAT</h3><p class="sub">2026 (abu gelap) vs 2027 (oranye)</p>${cv('yoy1')}</div>
        <div class="card"><h3>Perbandingan Total Pagu per IRAT</h3><p class="sub">RM + PNBP 2026 vs RM 2027</p>${cv('yoy2')}</div>
        <div class="card"><h3>Distribusi Beban Kerja Kuartalan (Q1–Q4)</h3><p class="sub">Puncak kegiatan selalu terjadi di awal tahun (Q1)</p>${cv('yoy3')}</div>
        <div class="card"><h3>Pergeseran Jenis Pengawasan</h3><p class="sub">Audit, Reviu, Evaluasi, Pemantauan, Lainnya</p>${cv('yoy4')}</div>
      </div>

      <div class="card">
        <h3>Tabel Komparasi Lengkap per Unit</h3>
        <div class="tw tw-sticky"><table>
          <thead><tr><th>Unit</th><th class="n">Keg. 2026</th><th class="n">Keg. 2027</th><th class="n">Perubahan</th><th class="n">Pagu 2026</th><th class="n">Pagu 2027</th><th class="n">Risiko T/ST 26</th><th class="n">Risiko T/ST 27</th></tr></thead>
          <tbody>${[...ir, 'Total'].map(i => {
            const x = i === 'Total' ? r26 : r26.filter(r => r.irat === i);
            const y = i === 'Total' ? r27 : r27.filter(r => r.irat === i);
            const gx = agg(x), gy = agg(y), dp = deltaPct(gy.n, gx.n);
            const hx = x.filter(r => r.risiko === 'Tinggi' || r.risiko === 'Sangat Tinggi').length;
            const hy = y.filter(r => r.risiko === 'Tinggi' || r.risiko === 'Sangat Tinggi').length;
            return `<tr class="${i === 'Total' ? 'tot' : ''}"><td><b>${i}</b></td><td class="n">${gx.n}</td><td class="n">${gy.n}</td><td class="n"><span class="delta-pill ${dp.cls}">${dp.txt}</span></td><td class="n">${rp(gx.pagu)}</td><td class="n">${rp(gy.pagu)}</td><td class="n">${hx} (${pc(hx, gx.n)}%)</td><td class="n">${hy} (${pc(hy, gy.n)}%)</td></tr>`;
          }).join('')}</tbody>
        </table></div>
      </div>`;

    return {
      html,
      after() {
        chart('yoy1', {
          type: 'bar',
          data: { labels: ir, datasets: [{ label: 'RPT 2026', data: ir.map(i => r26.filter(r => r.irat === i).length), backgroundColor: '#18181b' }, { label: 'RPT 2027', data: ir.map(i => r27.filter(r => r.irat === i).length), backgroundColor: '#ea580c' }] },
          options: { scales: { y: { ticks: { precision: 0 }, grid: { color: '#f1eee9' } }, x: { grid: { display: false } } } }
        });
        chart('yoy2', {
          type: 'bar',
          data: { labels: ir, datasets: [{ label: 'Pagu 2026', data: ir.map(i => sum(r26.filter(r => r.irat === i), x => x.pagu)), backgroundColor: '#18181b' }, { label: 'Pagu 2027', data: ir.map(i => sum(r27.filter(r => r.irat === i), x => x.pagu)), backgroundColor: '#ea580c' }] },
          options: { scales: { y: { ticks: { callback: v => rc(v) }, grid: { color: '#f1eee9' } }, x: { grid: { display: false } } }, plugins: { tooltip: { callbacks: { label: c => c.dataset.label + ': ' + rc(c.raw) } } } }
        });
        chart('yoy3', {
          type: 'bar',
          data: { labels: ['Q1 (Jan–Mar)', 'Q2 (Apr–Jun)', 'Q3 (Jul–Sep)', 'Q4 (Okt–Des)'], datasets: [{ label: '2026', data: [1, 2, 3, 4].map(q => qCnt(r26, q)), backgroundColor: '#18181b' }, { label: '2027', data: [1, 2, 3, 4].map(q => qCnt(r27, q)), backgroundColor: '#ea580c' }] },
          options: { scales: { y: { ticks: { precision: 0 }, grid: { color: '#f1eee9' } }, x: { grid: { display: false } } } }
        });
        chart('yoy4', {
          type: 'bar',
          data: { labels: JN, datasets: [{ label: '2026', data: cnt(r26, r => r.jenis, JN), backgroundColor: '#18181b' }, { label: '2027', data: cnt(r27, r => r.jenis, JN), backgroundColor: '#ea580c' }] },
          options: { scales: { y: { ticks: { precision: 0 }, grid: { color: '#f1eee9' } }, x: { grid: { display: false } } } }
        });
      }
    };
  };

  /* ---------- NEW: Kualitas Data & Anomali ---------- */
  V.kualitas = () => {
    const yr = curYear();
    const Q = auditQuality(yr);
    const delayList = Q.delayed.map(r => {
      const sp = getSP(r.id, yr);
      return { r, sm: sp.m, diff: sp.m - r.bs };
    }).sort((a, b) => b.diff - a.diff);

    const html = `
      <div class="grid g4">
        ${kpi(`Skor Kelengkapan ${yr}`, Q.score + '%', `${Q.rows} kegiatan utama diperiksa`, 'shield-check', Q.score >= 85 ? 'c-green' : Q.score >= 65 ? 'c-amber' : 'c-red')}
        ${kpi('Kode Duplikat', Q.dupCodes.length, Q.dupCodes.length ? 'Harap rapikan sebelum impor Excel' : 'Semua kode unik', 'copy', Q.dupCodes.length ? 'c-red' : 'c-green')}
        ${kpi('SP Molor dari Rencana', Q.delayed.length, Q.delayed.length ? 'Bulan SP > bulan rencana mulai' : 'Tidak ada keterlambatan bulan SP', 'hourglass-split', Q.delayed.length ? 'c-amber' : 'c-green')}
        ${kpi('Anomali Kapitalisasi', Q.caseIssueTim.length + Q.grcLong.length, `TIM kapital: ${Q.caseIssueTim.length} · Label GRC panjang: ${Q.grcLong.length}`, 'wrench-adjustable', (Q.caseIssueTim.length + Q.grcLong.length) ? 'c-blue' : 'c-green')}
      </div>

      <div class="grid g2">
        <div class="card">
          <h3>Kelengkapan Kolom Utama — RPT ${yr}</h3>
          <p class="sub">Persentase kolom terisi untuk kebutuhan analitik &amp; Template RPT (PPT/Canva)</p>
          <div style="display:flex;flex-direction:column;gap:12px">
            ${Q.stats.map(s => {
              const col = s.pct >= 90 ? '#059669' : s.pct >= 50 ? '#f59e0b' : '#dc2626';
              return `<div><div class="row2"><span style="color:var(--ink);font-weight:600">${esc(s.label)}</span><b>${s.filled}/${Q.rows} (${s.pct}%)${s.missing ? ` · <span class="down">${s.missing} kosong</span>` : ''}</b></div>${bar(s.pct, col)}</div>`;
            }).join('')}
          </div>
        </div>
        <div class="card">
          <h3>Visualisasi Kelengkapan (%)</h3>
          <p class="sub">Area merah perlu dilengkapi agar Template &amp; Analitik optimal</p>
          ${cv('ql1', 'lg')}
        </div>
      </div>

      ${Q.dupCodes.length ? `
      <div class="card">
        <h3><i class="bi bi-exclamation-triangle" style="color:var(--bad)"></i> Daftar Kode Kegiatan Duplikat (${Q.dupCodes.length})</h3>
        <p class="sub">Saat impor Excel tanpa kolom ID, kode yang sama dapat memicu baris dilewati. Klik tombol ubah untuk membedakan kode.</p>
        <div class="tw"><table>
          <thead><tr><th>Kode</th><th>IRAT</th><th>Jumlah</th><th>Kegiatan Terkait</th><th></th></tr></thead>
          <tbody>${Q.dupCodes.map(([code, arr]) => `
            <tr>
              <td class="mono"><b>${esc(code)}</b></td>
              <td>${esc([...new Set(arr.map(x => x.irat))].join(', '))}</td>
              <td><span class="badge late">${arr.length} baris</span></td>
              <td>${arr.map(x => `<div style="margin:2px 0">• ${esc(x.kegiatan)}</div>`).join('')}</td>
              <td class="nw"><button type="button" class="btn sm" data-dbe="${arr[0].id}"><i class="bi bi-pencil"></i> Ubah</button></td>
            </tr>`).join('')}</tbody>
        </table></div>
      </div>` : ''}

      ${delayList.length ? `
      <div class="card">
        <h3><i class="bi bi-clock-history" style="color:var(--warn)"></i> Ketepatan Waktu SP vs Rencana (${delayList.length} kegiatan molor)</h3>
        <p class="sub">Menampilkan 12 pergeseran terbesar di RPT ${yr} (bulan terbit SP melebihi bulan rencana mulai)</p>
        <div class="tw"><table>
          <thead><tr><th>Kode</th><th>Kegiatan</th><th>Rencana</th><th>SP Terbit</th><th class="n">Selisih</th><th>No. SP</th></tr></thead>
          <tbody>${delayList.slice(0, 12).map(({ r, sm, diff }) => {
            const sp = getSP(r.id, yr);
            return `<tr><td class="nw"><b>${esc(r.kode)}</b><small>${r.irat}</small></td><td class="wide">${esc(r.kegiatan)}</td><td>${MF[r.bs - 1]}</td><td>${MF[sm - 1]}</td><td class="n"><span class="badge ${diff >= 4 ? 'late' : 'soon'}">+${diff} bln</span></td><td class="mono">${esc(sp ? sp.n : '')}</td></tr>`;
          }).join('')}</tbody>
        </table></div>
      </div>` : ''}

      <div class="card">
        <h3>Rekomendasi Peningkatan Aplikasi</h3>
        <p class="sub">Otomatis diringkas dari arsitektur &amp; kondisi data proyek saat ini</p>
        <div class="insight-grid">
          <div class="ins-card"><span class="ins-ic c-red"><i class="bi bi-database-lock"></i></span><div><b>Backend &amp; Autentikasi Asli</b><p>Ganti <code>localStorage</code> + CSS role hiding dengan database server (mis. Supabase/PostgreSQL) dan RBAC nyata.</p></div></div>
          <div class="ins-card"><span class="ins-ic c-amber"><i class="bi bi-cash-stack"></i></span><div><b>Realisasi Anggaran Aktual (SPJ)</b><p>Tambahkan kolom realisasi pencairan agar tidak hanya menghitung pagu ber-SP (komitmen).</p></div></div>
          <div class="ins-card"><span class="ins-ic c-blue"><i class="bi bi-check2-all"></i></span><div><b>Pelacakan TLHP / Rekomendasi</b><p>Pantau status tindak lanjut rekomendasi (Selesai / Dalam Proses / Belum) beserta nilai temuan.</p></div></div>
          <div class="ins-card"><span class="ins-ic c-green"><i class="bi bi-clock-history"></i></span><div><b>Audit Log &amp; Undo Impor</b><p>Catat siapa mengubah apa dan kapan, serta sediakan tombol rollback satu klik setelah impor.</p></div></div>
        </div>
      </div>`;

    return {
      html,
      after() {
        $$('[data-dbe]').forEach(b => b.onclick = () => editDB(b.dataset.dbe));
        chart('ql1', {
          type: 'bar',
          data: {
            labels: Q.stats.map(s => s.label),
            datasets: [{
              label: 'Kelengkapan (%)',
              data: Q.stats.map(s => s.pct),
              backgroundColor: Q.stats.map(s => s.pct >= 90 ? '#059669' : s.pct >= 50 ? '#f59e0b' : '#dc2626')
            }]
          },
          options: { indexAxis: 'y', plugins: { legend: { display: false } }, scales: { x: { max: 100, grid: { color: '#f1eee9' } }, y: { grid: { display: false } } } }
        });
      }
    };
  };

  /* ---------- Rekap & Anggaran ---------- */
  V.rekap = (R, cut) => {
    const yr = curYear();
    const NRL = rowsNR(cut, yr);
    const nrc = n => (n === 'Total' ? NRL.length : NRL.filter(x => x.irat === n).length);
    const ir = IR.filter(i => S.irat.has(i));
    const A = ir.map(i => [i, agg(R.filter(r => r.irat === i))]);
    const T = agg(R);

    const row = (n, a, t) => `
      <tr class="${t ? 'tot' : ''}">
        <td><b>${n}</b></td>
        <td class="n">${a.n}</td>
        <td class="n">${a.due}</td>
        <td class="n">${a.ok}</td>
        <td class="n">${nrc(n)}</td>
        <td class="n"><b>${a.ok + nrc(n)}</b></td>
        <td style="min-width:110px"><b>${pc(a.okDue, a.due)}%</b>${bar(pc(a.okDue, a.due))}</td>
        <td class="n">${rp(a.rm)}</td>
        <td class="n">${rp(a.pnbp)}</td>
        <td class="n"><b>${rp(a.pagu)}</b></td>
        <td class="n">${rp(a.rAng)}</td>
        <td class="n">${rp(a.pagu - a.rAng)}</td>
        <td class="n ${a.rAng >= a.tAng ? 'up' : 'down'}">${a.rAng >= a.tAng ? '+' : '−'}${rp(Math.abs(a.rAng - a.tAng))}</td>
      </tr>`;

    const jt = (i, rs) => `
      <tr class="${i === 'Total' ? 'tot' : ''}">
        <td><b>${i}</b></td>
        ${JN.map(j => {
          const t = rs.filter(r => r.jenis === j);
          const o = t.filter(r => r.sp).length;
          return t.length ? `<td><b>${o}</b> <span class="muted">/ ${t.length}</span>${bar(pc(o, t.length))}</td>` : '<td class="muted">–</td>';
        }).join('')}
      </tr>`;

    const mrow = MN.map((m, i) => {
      const a = R.filter(r => r.bs === i + 1);
      return [m, a.length, a.filter(r => r.sp).length, sum(a, r => r.rm || 0), sum(a, r => r.pnbp || 0), sum(a, r => r.pagu), sum(a.filter(r => r.sp), r => r.pagu), sum(a, r => r.rek)];
    });
    const rrow = RK.map(k => {
      const a = R.filter(r => r.risiko === k);
      return [k, a.length, a.filter(r => r.sp).length, sum(a, r => r.rm || 0), sum(a, r => r.pnbp || 0), sum(a, r => r.pagu), sum(a.filter(r => r.sp), r => r.pagu), sum(a, r => r.rek)];
    });

    const trE = (x, k) => `<tr class="${k ? 'tot' : ''}"><td><b>${x[0]}</b></td><td class="n">${x[1]}</td><td class="n">${x[2]}</td><td class="n">${pc(x[2], x[1])}%</td><td class="n">${rp(x[3])}</td><td class="n">${rp(x[4])}</td><td class="n">${rp(x[6])}</td></tr>`;
    const totE = a => ['Total', ...[1, 2, 3, 4, 5, 6, 7].map(i => sum(a, x => x[i]))];
    const thE = n => `<thead><tr><th>${n}</th><th class="n">Rencana</th><th class="n">Ber-SP</th><th class="n">Capaian</th><th class="n">RM</th><th class="n">PNBP</th><th class="n">Pagu Ber-SP</th></tr></thead>`;

    const html = `
      <div class="card">
        <div class="card-head">
          <div><h3>Rekap Target vs Realisasi per Inspektorat (${yr})</h3><p class="sub">Posisi s.d. ${MF[cut - 1]} ${yr} · Anggaran mencakup RM &amp; PNBP</p></div>
          <button type="button" class="btn pri sm" id="rkx"><i class="bi bi-file-earmark-excel"></i>Unduh Excel (.xlsx)</button>
        </div>
        <div class="tw tw-sticky"><table>
          <thead><tr><th>Unit Kerja</th><th class="n">Rencana</th><th class="n">Target SP</th><th class="n">SP RPT</th><th class="n">Non-RPT</th><th class="n">Total SP</th><th>Capaian</th><th class="n">Pagu RM</th><th class="n">Pagu PNBP</th><th class="n">Total Pagu</th><th class="n">Ber-SP</th><th class="n">Sisa</th><th class="n">Deviasi</th></tr></thead>
          <tbody>${A.map(x => row(x[0], x[1])).join('')}${row('Total', T, 1)}</tbody>
        </table></div>
      </div>

      <div class="grid g2">
        <div class="card"><h3>Target vs Realisasi SP per Inspektorat</h3><p class="sub">s.d. ${MF[cut - 1]} ${yr}</p>${cv('r1')}</div>
        <div class="card"><h3>Pagu (RM + PNBP) vs Anggaran Ber-SP</h3><p class="sub">Per inspektorat</p>${cv('r2')}</div>
      </div>

      <div class="card">
        <h3>SP Terbit per Jenis Pengawasan</h3>
        <div class="tw"><table><thead><tr><th>Unit Kerja</th>${JN.map(j => `<th>${j}</th>`).join('')}</tr></thead><tbody>${ir.map(i => jt(i, R.filter(r => r.irat === i))).join('')}${jt('Total', R)}</tbody></table></div>
      </div>

      <div class="grid g2">
        <div class="card"><h3>Rekap per Bulan Rencana</h3><div class="tw"><table>${thE('Bulan')}<tbody>${mrow.map(x => trE(x)).join('')}${trE(totE(mrow), 1)}</tbody></table></div></div>
        <div class="card"><h3>Rekap per Level Risiko</h3><div class="tw"><table>${thE('Risiko')}<tbody>${rrow.map(x => trE(x)).join('')}${trE(totE(rrow), 1)}</tbody></table></div></div>
      </div>`;

    return {
      html,
      after() {
        const rx = $('#rkx'); if (rx) rx.onclick = () => exportExcel();
        chart('r1', {
          type: 'bar',
          data: { labels: ir, datasets: [{ label: 'Target SP', data: A.map(x => x[1].due), backgroundColor: '#e7e2da' }, { label: 'Realisasi SP', data: A.map(x => x[1].ok), backgroundColor: '#059669' }] },
          options: { scales: { y: { ticks: { precision: 0 }, grid: { color: '#f1eee9' } }, x: { grid: { display: false } } } }
        });
        chart('r2', {
          type: 'bar',
          data: { labels: ir, datasets: [{ label: 'Total Pagu', data: A.map(x => x[1].pagu), backgroundColor: '#e7e2da' }, { label: 'Target', data: A.map(x => x[1].tAng), backgroundColor: '#f59e0b' }, { label: 'Ber-SP', data: A.map(x => x[1].rAng), backgroundColor: '#ea580c' }] },
          options: { scales: { y: { ticks: { callback: v => rc(v) }, grid: { color: '#f1eee9' } }, x: { grid: { display: false } } }, plugins: { tooltip: { callbacks: { label: c => c.dataset.label + ': ' + rc(c.raw) } } } }
        });
      }
    };
  };

  /* ---------- Analisis ---------- */
  V.analisis = (R, cut) => {
    const dimMap = {
      jenis: ['Jenis Pengawasan', JN, r => r.jenis],
      proses: ['GRC (Proses)', ['Governance', 'Risk Management', 'Compliance', 'GRC'], r => r.proses],
      sasaran: ['Sasaran Pengawasan', [...new Set(R.map(r => r.sasaran))], r => r.sasaran],
      risiko: ['Level Risiko', RK, r => r.risiko],
      sumber: ['Sumber Anggaran', ['RM', 'PNBP', 'RM + PNBP'], r => r.sumber],
      sekuen: ['Sekuen Proses Bisnis', [...new Set(R.map(r => r.sekuen || '(Kosong)'))], r => r.sekuen || '(Kosong)']
    };
    if (!dimMap[S.dim]) S.dim = 'jenis';
    const [t, cats, fn] = dimMap[S.dim];
    const used = cats.filter(c => R.some(r => fn(r) === c));
    const h = Math.max(260, 70 + used.length * 44);
    const html = `
      <div class="tabs">${Object.entries(dimMap).map(([k, v]) => `<button type="button" class="tab ${S.dim === k ? 'on' : ''}" data-dim="${k}">${v[0]}</button>`).join('')}</div>
      <div class="grid g2">
        <div class="card"><h3>${t} — Rencana vs SP Terbit (${curYear()})</h3><p class="sub">Semua IRAT terpilih · Total ${R.length} kegiatan terhitung penuh</p><div class="ch" style="height:${h}px"><canvas id="d1"></canvas></div></div>
        <div class="card"><h3>Rincian Capaian</h3><p class="sub">SP terbit dari rencana · s.d. ${MN[cut - 1]}</p>
          <div style="display:flex;flex-direction:column;gap:14px">${used.map(c => {
            const a = agg(R.filter(r => fn(r) === c));
            return `<div><div class="row2"><span style="color:var(--ink);font-weight:600">${esc(c)}</span><b>${a.ok} / ${a.n} (${pc(a.ok, a.n)}%)${a.late ? ` · <span class="down">${a.late} terlambat</span>` : ''}</b></div>${bar(pc(a.ok, a.n), a.late ? '#ea580c' : '#059669')}</div>`;
          }).join('')}</div>
        </div>
      </div>`;
    return {
      html,
      after() {
        const L = used.map(c => (c.length > 30 ? c.slice(0, 29) + '…' : c));
        chart('d1', {
          type: 'bar',
          data: {
            labels: L,
            datasets: [
              { label: 'Rencana', data: used.map(c => R.filter(r => fn(r) === c).length), backgroundColor: '#e7e2da' },
              { label: 'Target s.d. ' + MN[cut - 1], data: used.map(c => R.filter(r => fn(r) === c && r.due).length), backgroundColor: '#f59e0b' },
              { label: 'SP terbit', data: used.map(c => R.filter(r => fn(r) === c && r.sp).length), backgroundColor: '#059669' }
            ]
          },
          options: { indexAxis: 'y', scales: { x: { ticks: { precision: 0 }, grid: { color: '#f1eee9' } }, y: { grid: { display: false } } } }
        });
      }
    };
  };

  /* ---------- Kegiatan & No. SP ---------- */
  V.data = (R) => {
    const yr = curYear();
    let a = R;
    const q = S.q.toLowerCase();
    if (q) a = a.filter(r => (r.kode + ' ' + r.kegiatan + ' ' + r.klien + ' ' + r.no).toLowerCase().includes(q));
    if (S.fj) a = a.filter(r => r.jenis === S.fj);
    if (S.fs) a = a.filter(r => r.st === S.fs);
    const PS = 20;
    const np = Math.max(1, Math.ceil(a.length / PS));
    S.page = Math.min(S.page, np);
    const start = (S.page - 1) * PS;
    const p = a.slice(start, start + PS);
    const o = (arr, v) => arr.map(x => `<option ${v === x ? 'selected' : ''}>${x}</option>`).join('');

    const html = `
      <div class="card">
        <div class="toolbar">
          <input type="search" id="q" placeholder="Cari kode / kegiatan / klien / No. SP…" value="${esc(S.q)}" style="width:min(320px,100%)">
          <select id="fj"><option value="">Semua jenis</option>${o(JN, S.fj)}</select>
          <select id="fs"><option value="">Semua status</option>${o(['Terealisasi', 'Terlambat', 'Mulai bulan ini', 'Terjadwal'], S.fs)}</select>
          <span class="sp"></span>
          <span class="muted" style="font-size:12.5px;font-weight:600">${a.length} kegiatan (${yr})</span>
        </div>
        <div class="tw">
          <table>
            <thead><tr><th>Kode</th><th>Kegiatan</th><th>Sumber</th><th>Jenis</th><th>Risiko</th><th>Jadwal</th><th class="n">Pagu</th><th>Status</th><th>Nomor SP</th><th></th></tr></thead>
            <tbody>
              ${p.map(r => `
                <tr>
                  <td class="nw"><b>${esc(r.kode)}</b><small>${r.irat}</small></td>
                  <td class="wide">${esc(r.kegiatan)}<small>${esc(r.klien)}</small></td>
                  <td><span class="badge ${r.sumber === 'PNBP' ? 'non' : 'rpt'}">${esc(r.sumber)}</span></td>
                  <td>${r.jenis}</td>
                  <td>${r.risiko}</td>
                  <td class="nw">${esc(jd(r))}</td>
                  <td class="n">${rc(r.pagu)}</td>
                  <td>${bdg(r)}</td>
                  <td><input type="text" class="spin ${SP_MAP[yr][r.id] ? 'filled' : ''}" data-sp="${r.id}" value="${esc(SP_MAP[yr][r.id] ? SP_MAP[yr][r.id].n : '')}" placeholder="ketik No. SP…" aria-label="Nomor SP ${esc(r.kode)}"></td>
                  <td><button type="button" class="btn sm" data-edit="${r.id}" title="Ubah detail SP"><i class="bi bi-pencil"></i></button></td>
                </tr>`).join('') || '<tr><td colspan="10" class="empty">Tidak ada kegiatan yang cocok.</td></tr>'}
            </tbody>
          </table>
          <div class="pager">
            <span>${a.length ? `Menampilkan ${start + 1}–${Math.min(start + PS, a.length)} dari ${a.length}` : '0 kegiatan'}</span>
            <div class="pager-btns">
              <button type="button" class="btn sm" data-pg="-1" ${S.page <= 1 ? 'disabled' : ''}>‹ Sebelumnya</button>
              <span class="pg">Hal ${S.page} / ${np}</span>
              <button type="button" class="btn sm" data-pg="1" ${S.page >= np ? 'disabled' : ''}>Berikutnya ›</button>
            </div>
          </div>
        </div>
      </div>`;
    return { html, after() {} };
  };

  /* ---------- Non-RPT ---------- */
  V.nonrpt = (R, cut) => {
    const yr = curYear();
    const q = S.q.toLowerCase();
    const all = rowsNR(cut, yr).sort((a, b) => (b.m || 0) - (a.m || 0));
    const L = q ? all.filter(x => (x.keg + ' ' + x.n + ' ' + x.irat + ' ' + (x.jenis || '')).toLowerCase().includes(q)) : all;
    const ii = IR.filter(i => S.irat.has(i));
    const html = `
      <div class="card">
        <div class="toolbar" style="margin-bottom:10px">
          <div><h3>Penugasan Non-RPT ${yr} (${all.length})</h3><p class="sub" style="margin:0">Penugasan ber-SP di luar RPT ${yr} · s.d. ${MF[cut - 1]}</p></div>
          <span class="sp"></span>
          <input type="search" id="q" placeholder="Cari kegiatan / No. SP…" value="${esc(S.q)}" style="width:min(240px,100%)">
          <button type="button" class="btn pri" data-addnr><i class="bi bi-plus-lg"></i>Tambah Non-RPT</button>
        </div>
        <div class="nr-pills">${ii.map(i => `<span class="nr-pill"><span>${i}</span><b>${all.filter(x => x.irat === i).length}</b></span>`).join('')}</div>
        <div class="tw">
          <table>
            <thead><tr><th>Status</th><th>IRAT</th><th>Judul / Kegiatan</th><th>Jenis</th><th>Nomor SP</th><th>Bulan SP</th><th></th></tr></thead>
            <tbody>${L.map(x => `
              <tr>
                <td><span class="badge non">Non RPT</span></td>
                <td class="nw">${x.irat}</td>
                <td class="wide">${esc(x.keg)}</td>
                <td>${x.jenis || '–'}</td>
                <td class="mono nw"><b>${esc(x.n)}</b></td>
                <td class="nw">${MN[(x.m || 1) - 1]}</td>
                <td>${NR_MAP[yr][x.id] ? `<button type="button" class="btn sm" data-editnr="${x.id}"><i class="bi bi-pencil"></i></button>` : '<span class="muted">contoh</span>'}</td>
              </tr>`).join('') || `<tr><td colspan="7" class="empty">Belum ada penugasan Non-RPT ${yr} yang cocok.</td></tr>`}
            </tbody>
          </table>
        </div>
      </div>`;
    return { html, after() {} };
  };

  /* ---------- Database (Fixed full pagination across ALL tabs!) ---------- */
  V.database = () => {
    const yr = curYear();
    const t = S.dbt;
    const q = S.q.toLowerCase();
    const spObj = SP_MAP[yr];
    const nrObj = NR_MAP[yr];
    const PS = 25;
    let head, rows, n, pager = '';

    const makePager = total => {
      const np = Math.max(1, Math.ceil(total / PS));
      S.page = Math.min(S.page, np);
      return {
        np,
        html: `<div class="pager"><span>${total ? `Menampilkan ${(S.page - 1) * PS + 1}–${Math.min(S.page * PS, total)} dari ${total}` : '0 baris'}</span><div class="pager-btns"><button type="button" class="btn sm" data-pg="-1" ${S.page <= 1 ? 'disabled' : ''}>‹ Sebelumnya</button><span class="pg">Hal ${S.page} / ${np}</span><button type="button" class="btn sm" data-pg="1" ${S.page >= np ? 'disabled' : ''}>Berikutnya ›</button></div></div>`
      };
    };

    if (t === 'rpt') {
      const a = allRows(yr).filter(r => S.irat.has(r.irat)).filter(r => !q || (r.kode + ' ' + r.kegiatan + ' ' + r.klien + ' ' + r.sekuen + ' ' + r.personel).toLowerCase().includes(q));
      n = a.length;
      pager = makePager(n).html;
      head = ['Kode', 'Kegiatan', 'Bulan', 'Jenis', 'Level Risiko', 'Pagu', 'No. SP', ''];
      rows = a.slice((S.page - 1) * PS, S.page * PS).map(r => `
        <tr>
          <td class="nw"><b>${r.kode ? esc(r.kode) : '<span class="badge cont">Lanjutan</span>'}</b><small>${r.irat}</small></td>
          <td class="wide">${esc(r.kegiatan)}<small>${esc([r.klien, r.sekuen].filter(Boolean).join(' · '))}</small></td>
          <td class="nw">${esc(MF[r.bs - 1])}<small>${esc(r.timeline)}</small></td>
          <td>${esc(r.jenisAsli || r.jenis)}<small>${esc(r.personel)}</small></td>
          <td>${esc(r.levelRisiko || r.risiko)}</td>
          <td class="n">${rp((r.pnbp || 0) + (r.rm || 0))}<small>${esc(r.sumber)}</small></td>
          <td class="mono">${esc(spObj[r.id] ? spObj[r.id].n : '–')}</td>
          <td class="nw">
            <button type="button" class="btn sm" data-dbe="${r.id}" title="Ubah" aria-label="Ubah"><i class="bi bi-pencil"></i></button>
            <button type="button" class="btn sm dng" data-dbd="${r.id}" title="Hapus" aria-label="Hapus"><i class="bi bi-trash"></i></button>
          </td>
        </tr>`);
    } else if (t === 'sp') {
      const a = Object.entries(spObj)
        .map(([id, x]) => ({ id, ...x, r: allRows(yr).find(r => r.id === id) }))
        .filter(x => x.r && S.irat.has(x.r.irat))
        .filter(x => !q || (x.r.kode + ' ' + x.r.kegiatan + ' ' + x.n).toLowerCase().includes(q));
      n = a.length;
      pager = makePager(n).html;
      head = ['Kode', 'IRAT', 'Kegiatan', 'Nomor SP', 'Bulan SP', ''];
      rows = a.slice((S.page - 1) * PS, S.page * PS).map(x => `
        <tr>
          <td class="nw"><b>${esc(x.r.kode)}</b></td>
          <td class="nw">${x.r.irat}</td>
          <td class="wide">${esc(x.r.kegiatan)}</td>
          <td class="mono nw">${esc(x.n)}</td>
          <td class="nw">${MN[(x.m || 1) - 1]} ${yr}</td>
          <td><button type="button" class="btn sm" data-edit="${x.id}"><i class="bi bi-pencil"></i></button></td>
        </tr>`);
    } else {
      const a = Object.values(nrObj)
        .filter(x => S.irat.has(x.irat))
        .filter(x => !q || (x.keg + ' ' + x.n + ' ' + (x.jenis || '')).toLowerCase().includes(q));
      n = a.length;
      pager = makePager(n).html;
      head = ['IRAT', 'Kegiatan Non-RPT', 'Jenis', 'Nomor SP', 'Bulan SP', ''];
      rows = a.slice((S.page - 1) * PS, S.page * PS).map(x => `
        <tr>
          <td class="nw">${x.irat}</td>
          <td class="wide">${esc(x.keg)}</td>
          <td>${x.jenis || '–'}</td>
          <td class="mono nw">${esc(x.n)}</td>
          <td class="nw">${MN[(x.m || 1) - 1]} ${yr}</td>
          <td><button type="button" class="btn sm" data-editnr="${x.id}"><i class="bi bi-pencil"></i></button></td>
        </tr>`);
    }

    const tb = [['rpt', `Data RPT ${yr}`], ['sp', `Nomor SP ${yr} (${Object.keys(spObj).length})`], ['nr', `Non-RPT ${yr} (${Object.keys(nrObj).length})`]];
    const html = `
      <div class="tabs">${tb.map(x => `<button type="button" class="tab ${t === x[0] ? 'on' : ''}" data-dbt="${x[0]}">${x[1]}</button>`).join('')}</div>
      <div class="card">
        <div class="toolbar">
          <input type="search" id="q" placeholder="Cari di tabel ini…" value="${esc(S.q)}" style="width:min(280px,100%)">
          <span class="sp"></span>
          <span class="muted" style="font-size:12.5px;font-weight:600">${n} baris</span>
          ${t === 'rpt' ? `<button type="button" class="btn pri sm" data-dbe="new"><i class="bi bi-plus-lg"></i>Tambah Data</button>` : ''}
          <button type="button" class="btn tpl-btn sm" id="dbTpl"><i class="bi bi-file-earmark-excel"></i>Unduh Excel</button>
          <button type="button" class="btn dng sm" id="dbr" title="Kembalikan data RPT tahun ini ke versi awal">Reset</button>
        </div>
        <div class="tw"><table><thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.join('') || `<tr><td colspan="${head.length}" class="empty">Tidak ada data.</td></tr>`}</tbody></table>${pager}</div>
      </div>`;

    return {
      html,
      after() {
        $$('[data-dbt]').forEach(e => e.onclick = () => { S.dbt = e.dataset.dbt; S.q = ''; S.page = 1; render(); });
        $$('[data-dbe]').forEach(e => e.onclick = () => editDB(e.dataset.dbe));
        $$('[data-dbd]').forEach(e => e.onclick = () => {
          if (!confirm(`Hapus data RPT ini dari database ${yr}?`)) return;
          const id = e.dataset.dbd;
          if (Array.isArray(DBX[yr].replace) && DBX[yr].replace.length) {
            DBX[yr].replace = DBX[yr].replace.filter(r => r.id !== id);
          } else {
            DBX[yr].add = (DBX[yr].add || []).filter(r => r.id !== id);
            if (!id.startsWith('DB~')) DBX[yr].del.push(id);
          }
          delete SP_MAP[yr][id];
          rebuildYearData(yr);
          if (saveSPNR(yr) && saveDB(yr)) toast('Data dihapus', 'trash');
          render();
        });
        $('#dbTpl').onclick = () => exportExcel();
        $('#dbr').onclick = () => {
          if (confirm(`Kembalikan database RPT ${yr} ke versi bawaan file? (Nomor SP tetap tersimpan)`)) {
            DBX[yr] = { add: [], edit: {}, del: [], replace: null };
            saveDB(yr);
            rebuildYearData(yr);
            toast(`Database ${yr} dikembalikan ke versi awal`);
            render();
          }
        };
      }
    };
  };

  /* ---------- Laporan Cetak ---------- */
  V.laporan = (R, cut) => {
    const yr = curYear();
    const ir = IR.filter(i => S.irat.has(i));
    const NRL = rowsNR(cut, yr);
    const row = (n, a, t) => `<tr class="${t ? 'tot' : ''}"><td><b>${n}</b></td><td class="n">${a.length}</td><td class="n">${rp(sum(a, r => r.rm || 0))}</td><td class="n">${rp(sum(a, r => r.pnbp || 0))}</td><td class="n">${rp(sum(a, r => r.pagu))}</td><td class="n">${a.filter(r => r.sp).length}</td><td class="n">${rp(sum(a.filter(r => r.sp), r => r.pagu))}</td></tr>`;
    const tbl = (t, keys, f) => `<h4>${t}</h4><div class="tw"><table><thead><tr><th>${t.replace('Rekap per ', '')}</th><th class="n">Kegiatan</th><th class="n">RM</th><th class="n">PNBP</th><th class="n">Total Pagu</th><th class="n">Ber-SP</th><th class="n">Pagu Ber-SP</th></tr></thead><tbody>${keys.map(k => row(k, R.filter(r => f(r) === k))).join('')}${row('Total', R, 1)}</tbody></table></div>`;
    const html = `
      <div class="toolbar noprint"><span class="muted">Laporan mengikuti tahun <b>RPT ${yr}</b>, filter IRAT, dan bulan posisi. Gunakan A4 Lanskap saat mencetak.</span><span class="sp"></span><button type="button" class="btn tpl-btn sm" id="lapTpl"><i class="bi bi-file-earmark-richtext"></i>Versi Template PPT</button><button type="button" class="btn pri" onclick="window.print()"><i class="bi bi-printer"></i>Cetak / Simpan PDF</button></div>
      <div class="card rpt-print">
        <div class="pr-head"><img src="assets/images/logo-esdm.jpg" alt="" height="54"><div><h2>Laporan Realisasi Rencana Pengawasan Tahunan (RPT) ${yr}</h2><p>Inspektorat Jenderal Kementerian ESDM · Posisi s.d. ${MF[cut - 1]} ${yr} · Dicetak ${new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</p></div></div>
        <div class="pr-kpi"><div><b>${R.length}</b><span>Kegiatan RPT</span></div><div><b>${rp(sum(R, r => r.rm || 0))}</b><span>Pagu RM</span></div><div><b>${rp(sum(R, r => r.pnbp || 0))}</b><span>Pagu PNBP</span></div><div><b>${R.filter(r => r.sp).length}</b><span>Ber-SP</span></div><div><b>${NRL.length}</b><span>SP Non-RPT</span></div><div><b>${rp(sum(R.filter(r => r.sp), r => r.pagu))}</b><span>Pagu Ber-SP</span></div></div>
        ${tbl('Rekap per IRAT', ir, r => r.irat)}
        ${tbl('Rekap per Jenis Pengawasan', JN, r => r.jenis)}
        ${tbl('Rekap per Level Risiko', RK, r => r.risiko)}
        ${tbl('Rekap per Bulan Mulai', MN.map((_, i) => i + 1), r => r.bs).replace(/<td><b>(\d+)<\/b>/g, (m, d) => `<td><b>${MF[d - 1]}</b>`)}
        ${ir.map(i => {
          const a = R.filter(r => r.irat === i);
          if (!a.length) return '';
          return `<div class="pbreak"><h4>Daftar Kegiatan ${i} — ${a.length} kegiatan · ${rp(sum(a, r => r.pagu))}</h4><div class="tw"><table class="dense"><thead><tr><th>No</th><th>Kode</th><th>Kegiatan</th><th>Jenis</th><th>Sumber</th><th>Risiko</th><th>Jadwal</th><th class="n">Pagu (Rp)</th><th>Status</th><th>No. SP</th></tr></thead><tbody>${a.map((r, k) => `<tr><td>${k + 1}</td><td>${esc(r.kode)}</td><td>${esc(r.kegiatan)}<small>${esc(r.klien)}</small></td><td>${r.jenis}</td><td>${r.sumber}</td><td>${r.risiko}</td><td>${esc(jd(r))}</td><td class="n">${f0(r.pagu)}</td><td>${r.st}</td><td>${esc(r.no)}</td></tr>`).join('')}<tr class="tot"><td colspan="7"><b>Subtotal ${i}</b> (${a.length} kegiatan)</td><td class="n"><b>${f0(sum(a, r => r.pagu))}</b></td><td colspan="2"></td></tr></tbody></table></div></div>`;
        }).join('')}
      </div>`;
    return {
      html,
      after() {
        const lt = $('#lapTpl');
        if (lt) lt.onclick = () => { S.realTab = 'template'; go('realisasi'); };
      }
    };
  };

  /* ---------- Impor & Kelola ---------- */
  V.impor = () => {
    const yr = curYear();
    const n = Object.keys(SP_MAP[yr]).length;
    return {
      html: `
        <div class="grid g2">
          <div class="card">
            <h3><i class="bi bi-upload"></i> Impor hasil isian (Excel / CSV)</h3>
            <p class="sub">Tahun tujuan dibaca dari nama tab (<code>Database_RPT_${yr}</code>). Perubahan ditampilkan dulu dan baru disimpan setelah Anda menekan <b>Terapkan</b>.</p>
            <div class="dz" id="dz" role="button" tabindex="0">
              <i class="bi bi-file-earmark-spreadsheet"></i>
              <p><b>Seret file ke sini</b> atau klik untuk memilih (.xlsx, .xls, .csv)</p>
              <input type="file" id="fi" accept=".xlsx,.xls,.csv" hidden>
            </div>
            <div id="ir" class="mt"></div>
          </div>
          <div class="card">
            <h3><i class="bi bi-file-earmark-excel"></i> Isi lewat Google Sheets</h3>
            <p class="sub">Alur pertukaran data aman tanpa sambungan langsung ke Google.</p>
            <ol class="steps">
              <li>Unduh template ${yr}, lalu unggah ke Google Drive dan buka dengan Google Spreadsheet.</li>
              <li>Isi No. SP atau data kegiatan di tab <code>Database_RPT_${yr}</code>, dan penugasan luar RPT di <code>Non_RPT_${yr}</code>.</li>
              <li>Pilih <b>File → Download → Microsoft Excel</b>, lalu impor file itu di sini.</li>
            </ol>
            <div class="stack">
              <button type="button" class="btn pri" id="tpl"><i class="bi bi-download"></i>Unduh Template ${yr}</button>
              <button type="button" class="btn" id="tplAll">Unduh 2026 &amp; 2027</button>
            </div>
          </div>
        </div>
        <div class="card">
          <h3><i class="bi bi-tools"></i> Cadangan &amp; pemeliharaan</h3>
          <p class="sub">Tersimpan di browser ini untuk ${yr}: ${n} No. SP dan ${Object.keys(NR_MAP[yr]).length} penugasan Non-RPT. Buat cadangan berkala sebelum membersihkan data browser.</p>
          <div class="stack">
            <button type="button" class="btn" id="bk"><i class="bi bi-cloud-download"></i>Cadangkan Semua (JSON)</button>
            <label class="btn"><i class="bi bi-cloud-upload"></i>Pulihkan JSON<input type="file" id="rs" accept=".json" hidden></label>
            <button type="button" class="btn" id="sim"><i class="bi bi-magic"></i>${DEMO ? 'Matikan' : 'Aktifkan'} Mode Contoh</button>
            <button type="button" class="btn dng" id="rst"><i class="bi bi-trash"></i>Hapus No. SP ${yr}</button>
          </div>
        </div>`,
      after: bindImport
    };
  };

  /* ---------- Impor Excel Round-Trip ---------- */
  const hd = s => String(s == null ? '' : s).toLowerCase().replace(/\s+/g, ' ').trim();
  const mon = (v, yr = S.year) => {
    if (v == null || v === '') return null;
    if (v instanceof Date) return v.getFullYear() === yr ? v.getMonth() + 1 : null;
    if (typeof v === 'number') return v >= 1 && v <= 12 ? v : null;
    const s = hd(v);
    const i = MN.findIndex(m => s.startsWith(m.toLowerCase()));
    if (i >= 0) return i + 1;
    const n = parseInt(s, 10);
    return n >= 1 && n <= 12 ? n : null;
  };
  function parseSP(v, yr = S.year) {
    const t = String(v);
    const n = t.split(/\n/).map(x => x.trim()).filter(Boolean)[0] || t;
    let m = null, x;
    if ((x = t.match(/(\d{1,2})\s+(jan|feb|mar|apr|mei|jun|jul|agu|sep|okt|nov|des)[a-z]*\s+(\d{4})/i))) {
      if (+x[3] === yr) m = MN.findIndex(q => q.toLowerCase() === x[2].toLowerCase()) + 1;
    } else if ((x = t.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/))) {
      if (+x[3] === yr) m = +x[2];
    }
    return { n, m: m >= 1 && m <= 12 ? m : null };
  }
  const text2 = v => String(v == null ? '' : v).replace(/\r\n/g, '\n').trim();
  const iratOf = v => IR.find(i => i.toLowerCase() === hd(v)) || null;

  function putRow(yr, row) {
    const dx = DBX[yr];
    const put = list => {
      const i = list.findIndex(r => r.id === row.id);
      if (i >= 0) list[i] = row; else list.push(row);
    };
    if (Array.isArray(dx.replace) && dx.replace.length) put(dx.replace);
    else if (BASE_DATA[yr].some(r => r.id === row.id)) dx.edit[row.id] = row;
    else put(dx.add);
  }

  function planImport(wb) {
    const plan = { rows: [], sp: [], nr: [], years: new Set(), errors: [], added: 0, edited: 0, spSet: 0, spDel: 0, nrSet: 0, noMonth: 0 };
    const yearOf = name => { const m = name.match(/(20\d\d)\s*$/); return m && YEARS.includes(+m[1]) ? +m[1] : curYear(); };
    const newId = (p, yr) => p + '~' + yr + '~' + Date.now() + '~' + Math.random().toString(36).slice(2, 7);
    const sheetOf = n => XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1, defval: '', raw: true });
    let found = 0;

    const planSP = (yr, id, n, m, fallbackMonth) => {
      const old = SP_MAP[yr][id];
      if (!n) return;
      if (/^hapus$/i.test(n)) { if (old) { plan.sp.push({ yr, id, del: true }); plan.spDel++; } return; }
      const month = m || (old && old.m) || fallbackMonth;
      if (old && old.n === n && old.m === month) return;
      if (!m && !(old && old.m)) plan.noMonth++;
      plan.sp.push({ yr, id, val: { n, m: month } });
      plan.spSet++;
    };

    wb.SheetNames.forEach(name => {
      if (/^(petunjuk|template|rekap)/i.test(name)) return;
      const aoa = sheetOf(name);
      if (!aoa.length) return;
      const yr = yearOf(name);
      const head = aoa[0].map(hd);
      const fail = (line, why) => plan.errors.push(`${name} baris ${line}: ${why}`);

      if (head.includes('kegiatan non-rpt')) {
        found++;
        RPTExcel.readNonRpt(aoa).forEach(x => {
          if (!x.keg && !x.n && !x.irat) return;
          const irat = iratOf(x.irat);
          if (!irat) return fail(x.line, 'IRAT tidak dikenal');
          if (!x.keg || !x.n) return fail(x.line, 'Kegiatan dan Nomor SP wajib diisi');
          const old = NR_MAP[yr][x.id] || Object.values(NR_MAP[yr]).find(o => o.irat === irat && o.n === x.n && hd(o.keg) === hd(x.keg));
          const id = old ? old.id : (x.id || newId('NR', yr));
          const val = { id, irat, keg: x.keg, jenis: x.jenis ? normJenis(x.jenis) : '', n: x.n, m: mon(x.m, yr) || mon(+x.m, yr) || (old && old.m) || curCut() };
          if (old && ['irat', 'keg', 'jenis', 'n', 'm'].every(k => (old[k] || '') === (val[k] || ''))) return;
          plan.nr.push({ yr, id, val }); plan.nrSet++; plan.years.add(yr);
        });
        return;
      }

      if (head.includes('kegiatan pengawasan') && head.includes('anggaran rm')) {
        found++;
        const current = new Map(allRows(yr).map(r => [r.id, r]));
        const seen = new Set();
        RPTExcel.readDatabase(aoa).forEach(x => {
          if (!x.kegiatan && !x.kode && !x.irat) return;
          if (!x.kegiatan) return fail(x.line, 'Kegiatan Pengawasan kosong');
          let old = current.get(x.id);
          if (!old && !x.id) old = allRows(yr).find(r => r.irat === iratOf(x.irat) && r.kode === (x.kode || '') && hd(r.kegiatan) === hd(x.kegiatan));
          if (old && seen.has(old.id)) return fail(x.line, 'ID ganda (baris salinan). Kosongkan kolom ID untuk kegiatan baru');
          const irat = x.irat === undefined && old ? old.irat : iratOf(x.irat);
          if (!irat) return fail(x.line, 'IRAT tidak dikenal');
          for (const k of ['pnbp', 'rm', 'rek']) if (x[k] && !(Number(x[k]) >= 0)) return fail(x.line, `${k === 'rek' ? 'Rekomendasi' : 'Anggaran'} harus angka, tanpa "Rp" atau titik`);
          for (const k of ['bs', 'be']) if (x[k] && !(Number(x[k]) >= 1 && Number(x[k]) <= 12)) return fail(x.line, 'Bulan Mulai/Selesai harus 1–12');

          const before = old ? RPTExcel.record(old, null) : {};
          const changed = {};
          Object.keys(x).forEach(k => {
            if (['line', 'id', 'bulan', 'total', 'sumber', 'sp', 'bulanSp'].includes(k)) return;
            if (old && !x.id && x[k] === '') return;
            const blankZero = ['pnbp', 'rm', 'rek'].includes(k) && x[k] === '' && before[k] === 0;
            if (!blankZero && text2(x[k]) !== text2(before[k])) changed[k] = x[k];
          });
          let row = old;
          if (!old || Object.keys(changed).length) {
            const src = Object.assign({}, old || { proses: 'Compliance', rek: 0, bs: curCut() }, changed, { irat, id: old ? old.id : newId('DB', yr) });
            if ('sasaran' in changed) src.sasaranAsli = changed.sasaran;
            if ('jenis' in changed && !('jenisAsli' in changed)) src.jenisAsli = changed.jenis;
            if ('levelRisiko' in changed && !('risiko' in changed)) src.risiko = '';
            if ('personel' in changed) src.tim = [];
            if ('lanjutan' in changed || !old) src.isContinuation = /^ya$/i.test(x.lanjutan || '');
            if ('bs' in changed) src.bulanLabel = '';
            src.anggaran = (+src.pnbp || 0) + (+src.rm || 0);
            row = normRow(src, yr);
            plan.rows.push({ yr, row });
            old ? plan.edited++ : plan.added++;
          }
          seen.add(row.id);
          if (!row.isContinuation) planSP(yr, row.id, x.sp || '', mon(x.bulanSp, yr), curCut());
          plan.years.add(yr);
        });
        return;
      }

      const by = {};
      allRows(yr).forEach(r => { if (r.kode) (by[r.kode] = by[r.kode] || []).push(r); });
      let h = -1, kc, sc, ic, mc, gc;
      for (let i = 0; i < Math.min(aoa.length, 8) && h < 0; i++) {
        const c = (aoa[i] || []).map(hd);
        kc = c.findIndex(x => x === 'kode' || x === 'column 1');
        sc = c.findIndex(x => ['sp', 'no sp', 'no. sp', 'nomor sp'].includes(x));
        ic = c.findIndex(x => x === 'irat' || x === 'unit pengawas');
        mc = c.findIndex(x => /^(bulan|tanggal|tgl) sp/.test(x));
        gc = c.findIndex(x => x === 'kegiatan pengawasan');
        if (kc >= 0 && sc >= 0) h = i;
      }
      if (h < 0) return;
      found++;
      aoa.slice(h + 1).forEach((r, i) => {
        const k = text2(r[kc]), v = text2(r[sc]);
        if (!/^IR/i.test(k) || !v || /^(false|-|0|tidak)$/i.test(v)) return;
        let c = by[k] || [];
        if (ic >= 0 && c.length > 1) c = c.filter(x => x.irat.toLowerCase() === hd(r[ic]));
        if (gc >= 0 && c.length > 1) c = c.filter(x => hd(x.kegiatan) === hd(r[gc]));
        if (c.length !== 1) return fail(h + i + 2, c.length ? `Kode ${k} dipakai lebih dari satu kegiatan` : `Kode ${k} tidak ditemukan`);
        const ps = parseSP(v, yr);
        planSP(yr, c[0].id, ps.n, (mc >= 0 ? mon(r[mc], yr) : null) || ps.m, curCut());
        plan.years.add(yr);
      });
    });
    if (!found) throw new Error('Tidak ada tab yang dikenali. Gunakan template dari aplikasi ini.');
    return plan;
  }

  function applyPlan(plan) {
    plan.rows.forEach(x => putRow(x.yr, x.row));
    plan.sp.forEach(x => { if (x.del) delete SP_MAP[x.yr][x.id]; else SP_MAP[x.yr][x.id] = x.val; });
    plan.nr.forEach(x => { NR_MAP[x.yr][x.id] = x.val; });
    let ok = true;
    plan.years.forEach(yr => { ok = saveDB(yr) && saveSPNR(yr) && ok; rebuildYearData(yr); });
    return ok;
  }

  function showPlan(plan) {
    const total = plan.rows.length + plan.sp.length + plan.nr.length;
    const items = [[plan.added, 'kegiatan baru'], [plan.edited, 'kegiatan diubah'], [plan.spSet, 'No. SP diisi / diubah'], [plan.spDel, 'No. SP dihapus'], [plan.nrSet, 'penugasan Non-RPT']].filter(x => x[0]);
    $('#ir').innerHTML = `
      <div class="plan">
        <b>${total ? `Akan diterapkan ke RPT ${[...plan.years].join(' & ')}` : 'Tidak ada perubahan dibanding data saat ini'}</b>
        ${items.length ? `<ul>${items.map(x => `<li><strong>${x[0]}</strong> ${x[1]}</li>`).join('')}</ul>` : ''}
        ${plan.noMonth ? `<p>${plan.noMonth} No. SP tanpa Bulan SP, dicatat pada bulan ${MF[curCut() - 1]}.</p>` : ''}
        ${plan.errors.length ? `<div class="alert"><i class="bi bi-exclamation-triangle"></i><div><b>${plan.errors.length} baris dilewati</b><br>${plan.errors.slice(0, 8).map(esc).join('<br>')}${plan.errors.length > 8 ? '<br>…' : ''}</div></div>` : ''}
        ${total ? '<div class="stack"><button type="button" class="btn pri" id="apply">Terapkan</button><button type="button" class="btn" id="cancel">Batal</button></div>' : ''}
      </div>`;
    if (!total) return;
    $('#cancel').onclick = () => { $('#ir').innerHTML = ''; };
    $('#apply').onclick = () => {
      const ok = applyPlan(plan);
      render();
      toast(ok ? 'Impor tersimpan' : 'Impor gagal disimpan', ok ? 'check-circle-fill' : 'exclamation-triangle');
    };
  }

  function backupJSON() {
    dl(JSON.stringify({ v: 4, years: { 2026: { sp: SP_MAP[2026], nr: NR_MAP[2026], db: DBX[2026] }, 2027: { sp: SP_MAP[2027], nr: NR_MAP[2027], db: DBX[2027] } } }), 'backup-rpt-2026-2027.json', 'application/json');
    toast('Cadangan JSON diunduh', 'cloud-download');
  }

  function bindImport() {
    const dz = $('#dz'), fi = $('#fi');
    if (!dz) return;
    dz.onclick = () => fi.click();
    fi.onclick = e => e.stopPropagation();
    dz.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fi.click(); } };
    ['dragover', 'dragenter'].forEach(e => dz.addEventListener(e, ev => { ev.preventDefault(); dz.classList.add('hv'); }));
    ['dragleave', 'drop'].forEach(e => dz.addEventListener(e, () => dz.classList.remove('hv')));
    dz.addEventListener('drop', ev => { ev.preventDefault(); doFile(ev.dataTransfer.files[0]); });
    fi.onchange = () => { doFile(fi.files[0]); fi.value = ''; };
    function doFile(f) {
      if (!f) return;
      const rd = new FileReader();
      rd.onload = e => {
        try { showPlan(planImport(XLSX.read(e.target.result, { type: 'array', cellDates: true }))); }
        catch (er) { $('#ir').innerHTML = '<div class="alert err"><i class="bi bi-x-circle"></i><div>Gagal membaca file: ' + esc(er.message) + '</div></div>'; }
      };
      rd.onerror = () => toast('File tidak bisa dibaca', 'exclamation-triangle');
      rd.readAsArrayBuffer(f);
    }
    $('#tpl').onclick = () => exportExcel();
    $('#tplAll').onclick = () => exportExcel(YEARS);
    $('#bk').onclick = backupJSON;
    $('#rs').onchange = e => {
      const f = e.target.files[0]; if (!f) return;
      const rd = new FileReader();
      rd.onload = x => {
        try {
          const j = JSON.parse(x.target.result);
          if (!confirm('Data di browser ini akan DIGANTI dengan isi cadangan. Lanjutkan?')) return;
          if (j.v === 4 && j.years) {
            YEARS.forEach(yr => {
              if (j.years[yr]) {
                SP_MAP[yr] = j.years[yr].sp || {};
                NR_MAP[yr] = j.years[yr].nr || {};
                DBX[yr] = j.years[yr].db || { add: [], edit: {}, del: [], replace: null };
                saveDB(yr); saveSPNR(yr); rebuildYearData(yr);
              }
            });
          } else if (j.v === 3) {
            SP_MAP[2027] = j.sp || {}; NR_MAP[2027] = j.nr || {}; saveSPNR(2027);
          } else throw new Error('format');
          toast('Cadangan berhasil dipulihkan'); render();
        } catch (er) { toast('File cadangan tidak valid', 'exclamation-triangle'); }
      };
      rd.readAsText(f);
    };
    $('#sim').onclick = () => { DEMO = !DEMO; toast(DEMO ? 'Mode contoh aktif' : 'Mode contoh dimatikan', 'magic'); go('ringkasan'); };
    $('#rst').onclick = () => {
      if (confirm(`Hapus SEMUA Nomor SP dan Non-RPT tahun ${curYear()} yang tersimpan di browser ini?`)) {
        SP_MAP[curYear()] = {}; NR_MAP[curYear()] = {}; saveSPNR(curYear()); render();
        toast(`Data SP & Non-RPT ${curYear()} dihapus`, 'trash');
      }
    };
  }

  function dl(c, n, t) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([c], { type: t }));
    a.download = n;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 600);
  }

  let exporting = false;
  async function exportExcel(years = [curYear()]) {
    if (exporting) return;
    if (!window.ExcelJS) return toast('Pustaka Excel gagal dimuat. Muat ulang halaman.', 'exclamation-triangle');
    exporting = true;
    toast('Menyiapkan file Excel…', 'file-earmark-excel');
    try {
      const wb = RPTExcel.build(ExcelJS, years.map(yr => ({
        year: yr,
        rows: [...allRows(yr)],
        sp: SP_MAP[yr],
        nr: Object.values(NR_MAP[yr]),
        cut: S.cutByYear[yr] || defCut(yr)
      })));
      const name = `RPT_${years.join('_')}_Itjen_KESDM.xlsx`;
      dl(await wb.xlsx.writeBuffer(), name, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      toast('Berhasil mengunduh ' + name, 'check-circle-fill');
    } catch (e) {
      console.error(e);
      toast('Gagal membuat Excel: ' + e.message, 'exclamation-triangle');
    } finally {
      exporting = false;
    }
  }

  /* ---------- Modals ---------- */
  function editRec(id) {
    const yr = curYear();
    const r = allRows(yr).find(x => x.id === id);
    if (!r || r.isContinuation) return;
    const x = SP_MAP[yr][id] || {};
    const d = $('#dlg');
    d.className = '';
    d.innerHTML = `
      <form method="dialog" id="ef">
        <div class="dh">
          <div>
            <h2>${esc(r.kegiatan)}</h2>
            <p>${r.irat} · ${esc(r.kode)} · ${r.jenis} · jadwal ${esc(jd(r))} ${yr} · pagu ${rp(r.pagu)}<br>${esc(r.klien)}</p>
          </div>
          <button type="button" class="dh-x" aria-label="Tutup"><i class="bi bi-x-lg"></i></button>
        </div>
        <div class="db">
          <label>Nomor SP / Surat Tugas
            <input type="text" name="n" value="${esc(x.n || '')}" placeholder="mis. 41.Pr/PW.02/IJN.I/${yr}" autofocus>
          </label>
          <label>Bulan SP terbit
            <select name="m">
              <option value="">Otomatis (bulan posisi)</option>
              ${MF.map((m, i) => `<option value="${i + 1}" ${x.m == i + 1 ? 'selected' : ''}>${m} ${yr}</option>`).join('')}
            </select>
          </label>
          <p class="muted" style="margin:0;font-size:12px">Kegiatan otomatis berstatus <b>Terealisasi</b> setelah Nomor SP terisi.</p>
        </div>
        <div class="df">
          <button class="btn dng" value="del" formnovalidate>Hapus SP</button>
          <button class="btn" value="x" formnovalidate>Batal</button>
          <button class="btn pri" value="ok">Simpan</button>
        </div>
      </form>`;
    d.showModal();
    d.querySelector('.dh-x').onclick = () => d.close();
    $('#ef').onsubmit = e => {
      const v = e.submitter && e.submitter.value;
      if (v === 'del') delete SP_MAP[yr][id];
      else if (v === 'ok') {
        const f = new FormData($('#ef'));
        const n = (f.get('n') || '').trim();
        if (n) SP_MAP[yr][id] = { n, m: +f.get('m') || curCut() };
        else delete SP_MAP[yr][id];
      } else return;
      if (saveSPNR(yr)) toast('Tersimpan');
      setTimeout(render, 0);
    };
  }

  function editNR(id) {
    const yr = curYear();
    const x = id ? (NR_MAP[yr][id] || {}) : {};
    const d = $('#dlg');
    d.className = '';
    d.innerHTML = `
      <form method="dialog" id="ef">
        <div class="dh">
          <div><h2>${id ? 'Ubah' : 'Tambah'} Penugasan Non-RPT ${yr}</h2><p>Penugasan ber-SP di luar RPT ${yr}</p></div>
          <button type="button" class="dh-x" aria-label="Tutup"><i class="bi bi-x-lg"></i></button>
        </div>
        <div class="db">
          <label>Unit pengawas<select name="irat">${IR.map(i => `<option ${x.irat === i ? 'selected' : ''}>${i}</option>`).join('')}</select></label>
          <label>Judul / Kegiatan<input type="text" name="keg" required value="${esc(x.keg || '')}"></label>
          <label>Jenis pengawasan<select name="jenis"><option value="">–</option>${JN.map(j => `<option ${x.jenis === j ? 'selected' : ''}>${j}</option>`).join('')}</select></label>
          <label>Nomor SP<input type="text" name="n" required value="${esc(x.n || '')}"></label>
          <label>Bulan SP terbit<select name="m">${MF.map((m, i) => `<option value="${i + 1}" ${(x.m || curCut()) == i + 1 ? 'selected' : ''}>${m} ${yr}</option>`).join('')}</select></label>
        </div>
        <div class="df">
          ${id ? '<button class="btn dng" value="del" formnovalidate>Hapus</button>' : ''}
          <button class="btn" value="x" formnovalidate>Batal</button>
          <button class="btn pri" value="ok">Simpan</button>
        </div>
      </form>`;
    d.showModal();
    d.querySelector('.dh-x').onclick = () => d.close();
    $('#ef').onsubmit = e => {
      const v = e.submitter && e.submitter.value;
      if (v === 'del') delete NR_MAP[yr][id];
      else if (v === 'ok') {
        const f = new FormData($('#ef'));
        const k = id || 'NR~' + Date.now();
        NR_MAP[yr][k] = { id: k, irat: f.get('irat'), keg: f.get('keg').trim(), jenis: f.get('jenis'), n: f.get('n').trim(), m: +f.get('m') };
      } else return;
      if (saveSPNR(yr)) toast('Tersimpan');
      setTimeout(render, 0);
    };
  }

  function editDB(id) {
    const yr = curYear();
    const x = id === 'new'
      ? { irat: 'IRAT I', jenis: 'Reviu', jenisAsli: 'Reviu', proses: 'Compliance', levelRisiko: 'High Impact - Low Risk', risiko: 'Sedang', pnbp: 0, rm: 0, bs: curCut(), be: curCut(), rek: 1, sekuen: 'Perencanaan', sasaranAsli: 'Kinerja Organisasi', isContinuation: false }
      : (allRows(yr).find(r => r.id === id) || {});
    const sel = (n, o, cur) => `<select name="${n}">${o.map(v => `<option ${cur === v ? 'selected' : ''}>${v}</option>`).join('')}</select>`;
    const d = $('#dlg');
    d.className = 'modal-wide';
    d.innerHTML = `<form method="dialog" id="ef">
      <div class="dh">
        <div><h2>${id === 'new' ? 'Tambah' : 'Ubah'} Data RPT ${yr} (Template PPT/Canva)</h2><p>Perubahan tersimpan di browser ini</p></div>
        <button type="button" class="dh-x" aria-label="Tutup"><i class="bi bi-x-lg"></i></button>
      </div>
      <div class="db db-grid2">
        <label>Kode<input name="kode" value="${esc(x.kode || '')}" placeholder="mis. IR1-RV-B01-1"></label>
        <label>IRAT${sel('irat', IR, x.irat)}</label>
        <label class="full">Kegiatan Pengawasan<input name="kegiatan" required value="${esc(x.kegiatan || '')}"></label>
        <label>Sekuen Proses Bisnis<input name="sekuen" value="${esc(x.sekuen || '')}" placeholder="Perencanaan / Pelaksanaan / Pengawasan / Pertanggungjawaban"></label>
        <label>Sasaran Pengawasan<input name="sasaranAsli" value="${esc(x.sasaranAsli || x.sasaran || '')}"></label>
        <label class="full">Tujuan<textarea name="tujuan">${esc(x.tujuan || '')}</textarea></label>
        <label class="full">Konsideran<textarea name="konsideran">${esc(x.konsideran || '')}</textarea></label>
        <label>Klien Pengawasan<input name="klien" value="${esc(x.klien || '')}"></label>
        <label>Personel / Tim<input name="personel" value="${esc(x.personel || (x.tim || []).join(', '))}" placeholder="Tim 1, Tim 2"></label>
        <label>Anggaran PNBP (Rp)<input type="number" name="pnbp" min="0" value="${x.pnbp || 0}"></label>
        <label>Anggaran RM (Rp)<input type="number" name="rm" min="0" value="${x.rm || 0}"></label>
        <label>Timeline<input name="timeline" value="${esc(x.timeline || '')}" placeholder="B01/M1 --> B01/M4"></label>
        <div class="db-grid2" style="gap:8px">
          <label>Bln Mulai<input type="number" name="bs" min="1" max="12" value="${x.bs || 1}"></label>
          <label>Bln Selesai<input type="number" name="be" min="1" max="12" value="${x.be || 1}"></label>
        </div>
        <label>Jenis Pengawasan${sel('jenis', JN, x.jenis)}</label>
        <label>Proses (GRC)${sel('proses', ['Governance', 'Risk Management', 'Compliance', 'GRC', 'All Process'], x.proses)}</label>
        <label>Level Risiko (Template)<input name="levelRisiko" value="${esc(x.levelRisiko || '')}" placeholder="High Impact - High Risk"></label>
        <label>Rekomendasi (jml)<input type="number" name="rek" min="0" value="${x.rek || 0}"></label>
        <label class="full">Indikator Pengawasan<input name="indikator" value="${esc(x.indikator || '')}"></label>
        <label class="check-row full"><input type="checkbox" name="isContinuation" ${x.isContinuation ? 'checked' : ''}>Tandai sebagai baris Lanjutan (tampil di template, tidak dihitung ganda di pagu/total)</label>
      </div>
      <div class="df"><button class="btn" value="x" formnovalidate>Batal</button><button class="btn pri" value="ok">Simpan Perubahan</button></div>
    </form>`;
    d.showModal();
    d.querySelector('.dh-x').onclick = () => d.close();
    $('#ef').onsubmit = e => {
      if (!e.submitter || e.submitter.value !== 'ok') return;
      const fd = new FormData($('#ef'));
      const f = Object.fromEntries(fd);
      f.pnbp = +f.pnbp || 0; f.rm = +f.rm || 0; f.anggaran = f.pnbp + f.rm;
      f.bs = Math.max(1, Math.min(12, +f.bs || 1)); f.be = Math.max(f.bs, Math.min(12, +f.be || f.bs));
      f.rek = +f.rek || 0; f.sasaran = f.sasaranAsli || '-'; f.jenisAsli = f.jenis;
      f.isContinuation = fd.has('isContinuation'); f.risiko = normRisikoFromLevel(f.levelRisiko, '');
      f.bulanLabel = MF[f.bs - 1];
      f.tim = f.personel ? String(f.personel).split(/[,;]/).map(s => s.trim()).filter(Boolean) : [];
      const recId = id === 'new' ? ('DB~' + yr + '~' + Date.now()) : id;
      putRow(yr, normRow({ ...x, ...f, id: recId }, yr));
      const saved = saveDB(yr);
      rebuildYearData(yr);
      if (saved) toast('Data RPT tersimpan');
      setTimeout(render, 0);
    };
  }

  function showHelpDialog() {
    const d = $('#dlg');
    d.className = '';
    d.innerHTML = `
      <div class="dh">
        <div><h2>Pintasan &amp; Pengaturan Cepat</h2><p>Dashboard Realisasi RPT 2026 &amp; 2027 · Itjen KESDM</p></div>
        <button type="button" class="dh-x" aria-label="Tutup"><i class="bi bi-x-lg"></i></button>
      </div>
      <div class="db">
        <div class="row2" style="padding:6px 0"><span>Pencarian cepat menu &amp; kegiatan</span><kbd>Ctrl + K</kbd></div>
        <div class="row2" style="padding:6px 0;border-top:1px solid var(--line)"><span>Ciutkan / perluas sidebar (mode ringkas)</span><kbd>Ctrl + B</kbd></div>
        <div class="row2" style="padding:6px 0;border-top:1px solid var(--line)"><span>Tutup dialog / popover</span><kbd>Esc</kbd></div>
        <div class="row2" style="padding:6px 0;border-top:1px solid var(--line)"><span>Peran aktif</span><span class="badge rpt">${isAdmin ? 'Administrator' : 'Pegawai (Baca)'}</span></div>
        <div class="row2" style="padding:6px 0;border-top:1px solid var(--line)"><span>Penyimpanan</span><span class="muted">Lokal browser (offline)</span></div>
      </div>
      <div class="df">
        <button type="button" class="btn" id="hlpSim"><i class="bi bi-magic"></i>${DEMO ? 'Matikan' : 'Aktifkan'} Mode Contoh</button>
        <button type="button" class="btn pri" id="hlpClose">Selesai</button>
      </div>`;
    d.showModal();
    d.querySelector('.dh-x').onclick = () => d.close();
    $('#hlpClose').onclick = () => d.close();
    $('#hlpSim').onclick = () => { DEMO = !DEMO; d.close(); toast(DEMO ? 'Mode contoh aktif' : 'Mode contoh dimatikan', 'magic'); render(); };
  }

  /* ---------- Command Palette (Ctrl+K) ---------- */
  function openCmd() {
    const dlg = $('#cmdDlg');
    if (!dlg) return;
    const yr = curYear();
    const flatNav = navGroups().flatMap(g => g.items.map(it => ({ grp: g.label, ...it })));

    const renderList = (q) => {
      const t = (q || '').toLowerCase().trim();
      const matchedNav = flatNav.filter(it => !t || (it[1] + ' ' + it[3] + ' ' + it.grp).toLowerCase().includes(t));
      const matchedRows = t.length >= 2
        ? calcRows(yr).filter(r => (r.kode + ' ' + r.kegiatan + ' ' + r.klien).toLowerCase().includes(t)).slice(0, 8)
        : [];
      let h = '';
      if (matchedNav.length) {
        h += `<div class="cmd-sec">Menu Navigasi</div>` + matchedNav.map((it, idx) =>
          `<button type="button" class="cmd-item ${idx === 0 ? 'act' : ''}" data-cnav="${it[0]}"><i class="bi bi-${it[2]}"></i><div class="ci-txt"><b>${esc(it[1])}</b><span>${esc(it[3])}</span></div><span class="badge">${esc(it.grp)}</span></button>`
        ).join('');
      }
      if (matchedRows.length) {
        h += `<div class="cmd-sec">Kegiatan RPT ${yr}</div>` + matchedRows.map(r =>
          `<button type="button" class="cmd-item" data-cedit="${r.id}"><i class="bi bi-file-earmark-text"></i><div class="ci-txt"><b>${esc(r.kegiatan)}</b><span>${r.irat} · ${esc(r.kode)} · ${esc(r.klien)}</span></div><span class="badge ${SP_MAP[yr][r.id] ? 'ok' : ''}">${SP_MAP[yr][r.id] ? 'Ber-SP' : 'Isi SP'}</span></button>`
        ).join('');
      }
      if (!h) h = `<div class="empty">Tidak ditemukan hasil untuk "<b>${esc(q)}</b>".</div>`;
      $('#cmdRes').innerHTML = h;
      $$('[data-cnav]', dlg).forEach(b => b.onclick = () => { dlg.close(); go(b.dataset.cnav); });
      $$('[data-cedit]', dlg).forEach(b => b.onclick = () => { dlg.close(); editRec(b.dataset.cedit); });
    };

    dlg.innerHTML = `
      <div class="cmd-box">
        <div class="cmd-input-row">
          <i class="bi bi-search"></i>
          <input type="search" id="cmdInp" placeholder="Ketik nama menu, kode kegiatan, klien, atau judul RPT ${yr}…" autofocus>
          <button type="button" class="dh-x" id="cmdClose" aria-label="Tutup"><i class="bi bi-x-lg"></i></button>
        </div>
        <div class="cmd-results" id="cmdRes"></div>
        <div class="cmd-foot">
          <span><kbd>Enter</kbd> Pilih pertama</span>
          <span><kbd>Esc</kbd> Tutup</span>
          <span style="margin-left:auto">Tahun aktif: <b>RPT ${yr}</b></span>
        </div>
      </div>`;
    dlg.showModal();
    renderList('');
    const inp = $('#cmdInp', dlg);
    inp.oninput = () => renderList(inp.value);
    inp.onkeydown = e => {
      if (e.key === 'Enter') {
        const first = $('.cmd-item', dlg);
        if (first) first.click();
      }
    };
    $('#cmdClose', dlg).onclick = () => dlg.close();
  }

  /* ---------- Navigasi Grouped Menu ---------- */
  const navGroups = () => {
    const yr = curYear();
    const groups = [
      {
        label: 'Utama',
        items: [
          ['rpt', `Dashboard RPT ${yr}`, 'grid-1x2', 'Rencana pengawasan: jumlah, risiko, RM & PNBP'],
          ['realisasi', 'Realisasi RPT', 'check2-square', 'Realisasi vs target & Template RPT (PPT/Canva)'],
          ['ringkasan', 'Ringkasan Eksekutif', 'speedometer2', 'Hero capaian SP & kalender tahunan']
        ]
      },
      {
        label: 'Monitoring & Data',
        items: [
          ['rekap', 'Rekap & Anggaran', 'table', 'Target vs realisasi RM & PNBP per inspektorat'],
          ['analisis', 'Analisis & Risiko', 'bar-chart-line', 'Capaian per jenis, GRC, sasaran, risiko, sekuen'],
          ['data', 'Kegiatan & No. SP', 'list-check', 'Isi Nomor SP untuk menandai kegiatan terealisasi']
        ]
      },
      {
        label: 'Kelola & Laporan',
        items: [
          ['database', 'Database RPT', 'database', `Basis data RPT ${yr} (tambah, ubah, hapus)`],
          ['laporan', 'Laporan Cetak', 'printer', 'Laporan detail kegiatan & pagu siap cetak A4 Lanskap']
        ]
      }
    ];
    if (isAdmin) {
      groups[2].items.push(['impor', 'Impor & Kelola', 'cloud-arrow-up', 'Impor Excel / Google Sheets, unduh template, cadangan']);
    }
    return groups;
  };

  function renderNavMenu(A, nrCount, issueCount) {
    const q = (S.navQ || '').toLowerCase().trim();
    const groups = navGroups();
    const html = groups.map(g => {
      const items = g.items.filter(n => !q || (n[1] + ' ' + n[3] + ' ' + g.label).toLowerCase().includes(q));
      if (!items.length) return '';
      return `
        <div class="nav-grp">
          <div class="nav-grp-l">${g.label}</div>
          ${items.map(n => {
            let badge = '';
            if (n[0] === 'data') badge = `<span class="nav-badge ${A.ok === A.n && A.n ? 'ok' : ''}">${A.ok}/${A.n}</span>`;
            else if (n[0] === 'nonrpt' && nrCount) badge = `<span class="nav-badge">${nrCount}</span>`;
            else if (n[0] === 'kualitas' && issueCount) badge = `<span class="nav-badge warn">${issueCount}</span>`;
            return `<a href="#${n[0]}" data-v="${n[0]}" title="${esc(n[1])}" class="${S.view === n[0] ? 'on' : ''}"><i class="bi bi-${n[2]}"></i><span class="nav-txt">${n[1]}</span>${badge}</a>`;
          }).join('')}
        </div>`;
    }).join('');
    $('#nav').innerHTML = html || `<div class="nav-empty">Menu “${esc(S.navQ)}” tidak ditemukan.</div>`;
  }

  function go(v) {
    S.view = v;
    S.page = 1;
    location.hash = v;
    if (isMobile()) { document.body.classList.remove('nav'); syncSidebar(); }
    render();
  }

  function render() {
    const allowedViews = new Set(navGroups().flatMap(g => g.items.map(i => i[0])));
    if (!allowedViews.has(S.view) || !V[S.view]) S.view = 'rpt';
    const yr = curYear();
    const cut = curCut();
    const R = rowsF(cut, yr, false);
    const allNav = navGroups().flatMap(g => g.items);
    const meta = allNav.find(n => n[0] === S.view) || allNav[0];
    const A = agg(enrich(12, yr, false));

    $('#pt').textContent = meta[1];
    $('#ps').textContent = meta[3] + ` · RPT Tahun ${yr}`;
    $('#brandYr').textContent = `Itjen KESDM · RPT ${yr}`;

    $$('.yr-btn').forEach(b => b.classList.toggle('on', +b.dataset.yr === yr));

    renderNavMenu(A, 0, 0);

    $('#cut').innerHTML = MF.map((m, i) => `<option value="${i + 1}" ${cut === i + 1 ? 'selected' : ''}>${m} ${yr}</option>`).join('');

    $('#chips').innerHTML =
      `<span class="chips-label">Unit:</span>` +
      `<button type="button" class="chip all ${S.irat.size === 5 ? 'on' : ''}" data-all="1">Semua IRAT</button>` +
      IR.map((i, k) => `<button type="button" class="chip ${S.irat.size < 5 && S.irat.has(i) ? 'on' : ''}" data-ir="${i}"><i style="background:${COL[k]}"></i>${i}</button>`).join('') +
      `<span class="chips-count">${R.length} dari ${calcRows(yr).length} kegiatan (${yr})</span>`;

    $('#simTag').innerHTML = DEMO ? '<span class="tag"><i class="bi bi-magic"></i> MODE CONTOH</span>' : '';

    $('#banner').innerHTML = DEMO
      ? `<div class="alert sim"><i class="bi bi-exclamation-diamond"></i><div><b>Mode contoh aktif.</b> Nomor “DEMO/…” hanyalah ilustrasi tampilan, bukan data nyata. Matikan di menu <a href="#impor" style="font-weight:700">Impor &amp; Kelola</a>.</div></div>`
      : (!A.ok && ['ringkasan', 'rekap', 'analisis', 'data'].includes(S.view)
        ? `<div class="alert"><i class="bi bi-info-circle"></i><div><b>Belum ada Nomor SP tercatat untuk RPT ${yr}.</b> Seluruh ${calcRows(yr).length} kegiatan rencana sudah termuat. Isi No. SP di <a href="#data" style="font-weight:700">Kegiatan &amp; No. SP</a>, <a href="#realisasi" style="font-weight:700">Template RPT</a>, atau <a href="#impor" style="font-weight:700">impor dari Excel</a>.</div></div>`
        : '');

    Object.values(CH).forEach(c => c.destroy());
    CH = {};
    const y = scrollY;
    const alwaysRender = ['impor', 'nonrpt', 'database', 'komparasi', 'kualitas'].includes(S.view) || (S.view === 'realisasi' && S.realTab === 'template');
    const canShow = R.length || alwaysRender;
    const v = V[S.view](R, cut);
    $('#view').innerHTML = canShow
      ? v.html
      : `<div class="card empty"><p style="margin:0 0 12px">Belum ada kegiatan pada filter IRAT terpilih untuk <b>RPT ${yr}</b>.</p><button type="button" class="btn pri sm" data-all-reset>Tampilkan Semua IRAT</button></div>`;
    if (canShow) v.after();
    bindView();
    syncSidebar();
    saveUI();
    scrollTo(0, y);
  }

  function bindView() {
    $$('[data-addnr]').forEach(e => e.onclick = () => editNR(null));
    $$('[data-editnr]').forEach(e => e.onclick = () => editNR(e.dataset.editnr));
    $$('[data-edit]').forEach(e => e.onclick = () => editRec(e.dataset.edit));
    $$('[data-go]').forEach(e => e.onclick = () => { S.irat = new Set([e.dataset.go]); go('data'); });
    $$('[data-all-reset]').forEach(e => e.onclick = () => { S.irat = new Set(IR); render(); });
    $$('[data-dim]').forEach(e => e.onclick = () => { S.dim = e.dataset.dim; render(); });
    $$('[data-pg]').forEach(e => e.onclick = () => { S.page += +e.dataset.pg; render(); });
    $$('[data-sp]').forEach(e => e.onchange = () => {
      const yr = curYear();
      const v = e.value.trim();
      const id = e.dataset.sp;
      if (v) SP_MAP[yr][id] = { n: v, m: (SP_MAP[yr][id] && SP_MAP[yr][id].m) || curCut() };
      else delete SP_MAP[yr][id];
      saveSPNR(yr);
      toast(v ? 'No. SP tersimpan' : 'No. SP dihapus');
      render();
    });
    const bm = $('#bm'); if (bm) bm.onchange = () => { S.bm = bm.value; render(); };
    const q = $('#q');
    if (q) {
      q.oninput = () => {
        S.q = q.value; S.page = 1;
        clearTimeout(q._t);
        q._t = setTimeout(() => { render(); const n = $('#q'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }, 240);
      };
      if ($('#fj')) $('#fj').onchange = e => { S.fj = e.target.value; S.page = 1; render(); };
      if ($('#fs')) $('#fs').onchange = e => { S.fs = e.target.value; S.page = 1; render(); };
    }
  }

  /* Event Delegation */
  document.addEventListener('click', e => {
    const a = e.target.closest('#nav a');
    if (a) { e.preventDefault(); go(a.dataset.v); return; }
    const yb = e.target.closest('.yr-btn');
    if (yb) {
      const ny = +yb.dataset.yr;
      if (YEARS.includes(ny) && ny !== S.year) {
        S.year = ny; S.page = 1; S.bm = ''; S.tplM = ''; S.q = '';
        saveUI();
        render();
        toast(`Menampilkan data RPT ${ny}`, 'calendar-event');
      }
      return;
    }
    const c = e.target.closest('.chip');
    if (c) {
      if (c.dataset.all) S.irat = new Set(IR);
      else {
        const unit = c.dataset.ir;
        S.irat = (S.irat.size === 1 && S.irat.has(unit)) ? new Set(IR) : new Set([unit]);
      }
      S.page = 1;
      render();
      return;
    }
    const pop = $('#notifPop'), btn = $('#notifBtn');
    if (pop && !pop.hidden && !e.target.closest('.notif-wrap')) {
      pop.hidden = true;
      if (btn) btn.setAttribute('aria-expanded', 'false');
    }
  });

  /* Live Sidebar Search */
  const navSearch = $('#navSearch');
  if (navSearch) {
    navSearch.oninput = () => {
      S.navQ = navSearch.value;
      const A = agg(enrich(12, curYear(), false));
      renderNavMenu(A, 0, 0);
    };
    navSearch.onkeydown = e => {
      if (e.key === 'Enter') {
        const first = $('#nav a');
        if (first) { go(first.dataset.v); navSearch.blur(); }
      }
    };
  }

  /* Keyboard shortcuts */
  addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
      e.preventDefault();
      toggleSidebar();
    } else if (e.key === 'Escape' && isMobile() && document.body.classList.contains('nav')) {
      closeSidebar();
    }
  });

  addEventListener('hashchange', () => {
    const h = location.hash.slice(1);
    if (h && h !== S.view && V[h]) { S.view = h; render(); }
  });
  addEventListener('resize', syncSidebar);

  $('#cut').onchange = e => { setCut(e.target.value); render(); };
  $('#tg').onclick = toggleSidebar;
  $('#sbClose').onclick = toggleSidebar;
  $('#scrim').onclick = closeSidebar;
  $('#dlg').addEventListener('click', e => { if (e.target.id === 'dlg') e.target.close(); });

  $('#dlTop').onclick = () => exportExcel();

  /* ---------- Login, Logout & Animasi Transisi (SIPANTAU RPT) ---------- */
  let authBusy = false;
  function showAuthAnim(type, title, sub, onDone) {
    const ov = $('#authOverlay');
    if (!ov) { if (onDone) onDone(); return; }
    if (authBusy) return;
    authBusy = true;

    const ic = $('#authIcon');
    const ti = $('#authTitle');
    const su = $('#authSub');
    if (ti) ti.textContent = title;
    if (su) su.textContent = sub;
    if (ic) {
      ic.innerHTML = type === 'success'
        ? `<svg class="auth-check-svg" viewBox="0 0 36 36"><path class="auth-check-path" d="M8 18.5 L15 25.5 L28 11.5"/></svg>`
        : `<i class="bi bi-box-arrow-right"></i>`;
    }

    ov.className = `auth-overlay ${type}`;
    ov.hidden = false;
    void ov.offsetWidth;
    ov.classList.add('show');

    setTimeout(() => {
      if (onDone) onDone();
      ov.classList.add('out');
      setTimeout(() => {
        ov.hidden = true;
        ov.className = 'auth-overlay';
        authBusy = false;
      }, 240);
    }, 1100);
  }

  function showLogin() {
    document.body.classList.add('locked');
    const nip = $('#loginNip'), pw = $('#loginPass'), er = $('#loginErr');
    if (pw) { pw.value = ''; pw.type = 'password'; }
    const tp = $('#togglePass'); if (tp) tp.textContent = 'Tampilkan';
    if (er) { er.hidden = true; er.textContent = ''; }
    if (nip) setTimeout(() => { try { nip.focus(); } catch (e) {} }, 80);
  }

  function enterDashboard(user, silent) {
    CUR_USER = user;
    isAdmin = AUTH_ON ? Boolean(user && user.role === 'admin') : (CFG.admin !== false);
    applyRoleClass();
    document.body.classList.remove('locked');
    syncSidebar();
    render();
    refreshChartsAfterTransition();
    if (!silent && user) toast(`Selamat datang, ${user.name || user.nip}`, 'person-check-fill');
  }

  function initAuth() {
    const form = $('#loginForm');
    const tp = $('#togglePass');
    const pw = $('#loginPass');
    const nipEl = $('#loginNip');
    const er = $('#loginErr');
    const lb = $('#logoutBtn');

    if (tp && pw) {
      tp.onclick = () => {
        const show = pw.type === 'password';
        pw.type = show ? 'text' : 'password';
        tp.textContent = show ? 'Sembunyikan' : 'Tampilkan';
        tp.setAttribute('aria-label', show ? 'Sembunyikan password' : 'Tampilkan password');
        pw.focus();
      };
    }

    if (lb) {
      lb.onclick = () => {
        if (authBusy) return;
        const name = CUR_USER ? (CUR_USER.name || CUR_USER.nip) : '';
        showAuthAnim(
          'logout',
          'Anda berhasil keluar',
          name ? `Sampai jumpa, ${name}. Mengalihkan ke halaman masuk…` : 'Sampai jumpa kembali di SIPANTAU RPT…',
          () => {
            saveSession(null);
            CUR_USER = null;
            Object.values(CH).forEach(c => { try { c.destroy(); } catch (e) {} });
            CH = {};
            showLogin();
          }
        );
      };
    }

    const showErr = msg => {
      if (er) { er.textContent = msg; er.hidden = false; }
      if (form) {
        form.classList.remove('shake');
        void form.offsetWidth;
        form.classList.add('shake');
      }
    };

    if (form) {
      form.onsubmit = e => {
        e.preventDefault();
        if (authBusy) return;
        const nip = String((nipEl && nipEl.value) || '').replace(/\s+/g, '');
        const pass = String((pw && pw.value) || '');
        if (!nip || !pass) return showErr('NIP dan password wajib diisi.');
        const acc = (CFG.accounts || []).find(a => String(a.nip || '').replace(/\s+/g, '') === nip && String(a.password || '') === pass);
        let user = null;
        if (acc) {
          user = { nip: acc.nip, name: acc.name || acc.nip, role: acc.role || 'admin' };
        } else if (CFG.allowAnyNip && pass === String(CFG.defaultPassword || 'password')) {
          user = { nip, name: 'NIP ' + nip, role: 'admin' };
        }
        if (!user) return showErr('NIP atau password tidak sesuai.');
        saveSession(user);
        if (er) er.hidden = true;
        showAuthAnim(
          'success',
          'Selamat, Anda berhasil login!',
          `Selamat datang, ${user.name || user.nip}. Membuka dashboard…`,
          () => enterDashboard(user, true)
        );
      };
    }

    if (!AUTH_ON) {
      document.body.classList.remove('locked');
      syncSidebar();
      render();
      return;
    }

    if (CUR_USER) enterDashboard(CUR_USER, true);
    else showLogin();
  }

  initAuth();
})();
