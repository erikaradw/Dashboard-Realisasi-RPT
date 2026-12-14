/* Dashboard Realisasi RPT 2027 — Itjen KESDM.
   Rencana = RPT_DATA (Excel IRAT I–V). Realisasi = Nomor SP terbit (input/impor, disimpan di LocalStorage). */
(() => {
  /* pengaman: buang baris RPT yang identik 100% (selain id) */
  {
    const seen = new Set();
    const u = RPT_DATA.filter(r => {
      const k = JSON.stringify({ ...r, id: 0 });
      return seen.has(k) ? false : (seen.add(k), true);
    });
    if (u.length !== RPT_DATA.length) {
      RPT_DATA.length = 0;
      RPT_DATA.push(...u);
    }
  }


  /* ---------- database RPT (tambah/ubah/hapus, tersimpan di browser) ---------- */
  const DBK = 'rpt27.db.v1';
  let DBX = (() => { try { return JSON.parse(localStorage.getItem(DBK)) || { add: [], edit: {}, del: [] }; } catch (e) { return { add: [], edit: {}, del: [] }; } })();
  const saveDB = () => { try { localStorage.setItem(DBK, JSON.stringify(DBX)); } catch (e) {} };
  (() => {
    const keep = RPT_DATA.filter(r => !DBX.del.includes(r.id));
    keep.forEach(r => DBX.edit[r.id] && Object.assign(r, DBX.edit[r.id]));
    RPT_DATA.length = 0;
    RPT_DATA.push(...keep, ...DBX.add);
  })();

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const IR = ['IRAT I', 'IRAT II', 'IRAT III', 'IRAT IV', 'IRAT V'];
  const COL = ['#0d9488', '#2563eb', '#7c3aed', '#d97706', '#059669'];
  const MN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const MF = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  const JN = ['Audit', 'Reviu', 'Evaluasi', 'Pemantauan', 'Pengawasan Lainnya'];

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
  const pc = (a, b) => (b ? Math.round((a / b) * 100) : 0);
  const sum = (a, f) => a.reduce((s, x) => s + (f(x) || 0), 0);

  const KEY = 'rpt27.sp.v3';
  const UK = 'rpt27.ui.v3';
  const ld = (k, d) => {
    try { return JSON.parse(localStorage.getItem(k)) ?? d; }
    catch (e) { return d; }
  };

  let SP = ld(KEY, {});
  let NR = ld('rpt27.nonrpt.v1', {});
  let UI = ld(UK, {});
  let DEMO = false;
  let CH = {};
  const RC = { red: '#d32f2f', teal: '#0097a7', grn: '#81c784', yel: '#fad200', dred: '#b71c1c', pink: '#ff9a9a' };

  /* migrasi dari penyimpanan lama jika ada */
  (() => {
    try {
      const o = JSON.parse(localStorage.getItem('rpt27.real.v1') || '{}');
      Object.entries(o).forEach(([id, x]) => {
        if (x.sp && !SP[id]) SP[id] = { n: x.sp, m: x.sm || null };
      });
    } catch (e) {}
  })();

  const now = new Date();
  const cut0 = now.getFullYear() < 2027 ? 1 : now.getFullYear() > 2027 ? 12 : now.getMonth() + 1;
  const S = {
    view: (location.hash || '#rpt').slice(1),
    irat: new Set(UI.irat || IR),
    cut: UI.cut || cut0,
    sbClosed: Boolean(UI.sbClosed),
    page: 1,
    q: '',
    fj: '',
    fs: '',
    dim: 'jenis',
    bm: '',
    dbt: 'rpt'
  };

  const save = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify(SP));
      localStorage.setItem('rpt27.nonrpt.v1', JSON.stringify(NR));
    } catch (e) {
      toast('Penyimpanan browser penuh');
    }
  };
  const saveUI = () => {
    try {
      localStorage.setItem(UK, JSON.stringify({
        irat: [...S.irat],
        cut: S.cut,
        sbClosed: S.sbClosed
      }));
    } catch (e) {}
  };

  function toast(m) {
    const t = document.createElement('div');
    t.textContent = m;
    t.style.cssText = 'position:fixed;right:20px;bottom:20px;background:#0f172a;color:#fff;padding:10px 16px;border-radius:11px;font-size:13px;font-weight:600;z-index:99;box-shadow:0 12px 30px rgba(15,23,42,.32)';
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 2200);
  }

  /* ---------- sidebar state ---------- */
  const isMobile = () => window.innerWidth <= 960;
  let resizeTimer = null;
  function refreshChartsAfterTransition() {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      Object.values(CH).forEach(c => {
        try { c.resize(); } catch (e) {}
      });
    }, 300);
  }

  function syncSidebar() {
    const mobile = isMobile();
    const closedDesktop = !mobile && S.sbClosed;
    document.body.classList.toggle('sb-closed', closedDesktop);
    if (!mobile) document.body.classList.remove('nav');

    const navOpen = mobile ? document.body.classList.contains('nav') : !S.sbClosed;
    const tg = $('#tg');
    const sb = $('#sb');
    const sbClose = $('#sbClose');
    if (tg) {
      tg.setAttribute('aria-expanded', String(navOpen));
      tg.title = navOpen ? 'Tutup sidebar' : 'Buka sidebar';
      tg.innerHTML = `<i class="bi ${navOpen ? 'bi-layout-sidebar' : 'bi-list'}"></i>`;
    }
    if (sb) {
      sb.setAttribute('aria-hidden', String(!navOpen));
    }
    if (sbClose) {
      sbClose.innerHTML = `<i class="bi ${mobile ? 'bi-x-lg' : 'bi-chevron-left'}"></i>`;
      sbClose.title = 'Tutup sidebar';
    }
  }

  function toggleSidebar() {
    if (isMobile()) {
      document.body.classList.toggle('nav');
    } else {
      S.sbClosed = !S.sbClosed;
      saveUI();
    }
    syncSidebar();
    refreshChartsAfterTransition();
  }

  function closeSidebar() {
    if (isMobile()) {
      document.body.classList.remove('nav');
    } else {
      S.sbClosed = true;
      saveUI();
    }
    syncSidebar();
    refreshChartsAfterTransition();
  }

  /* contoh (bukan data nyata) */
  const DM = {};
  RPT_DATA.forEach(r => {
    let h = 0;
    for (const c of r.id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    if (r.bs <= 4 && h % 10 < 7) {
      DM[r.id] = { n: 'DEMO/' + r.kode, m: Math.min(12, r.bs + (h % 7 === 0 ? 1 : 0)) };
    }
  });
  const getSP = id => SP[id] || (DEMO ? DM[id] : null);
  const DN = {};
  [
    ['IRAT I', 'Reviu Usulan Revisi Anggaran atas Permintaan Sekretaris Jenderal', 'Reviu', 2],
    ['IRAT II', 'Pemantauan atas Tindak Lanjut Hasil Pemeriksaan BPK', 'Pemantauan', 1],
    ['IRAT III', 'Reviu atas Usulan Revisi dan Pergeseran Anggaran', 'Reviu', 3],
    ['IRAT IV', 'Evaluasi atas Permintaan Pimpinan', 'Evaluasi', 2],
    ['IRAT IV', 'Pemantauan atas Pelaksanaan Kegiatan Prioritas', 'Pemantauan', 1],
    ['IRAT V', 'Pengawasan Lainnya atas Permintaan Pimpinan', 'Pengawasan Lainnya', 3]
  ].forEach((x, i) => {
    DN['DN' + i] = { id: 'DN' + i, irat: x[0], keg: x[1], jenis: x[2], n: 'DEMO/NR-' + (i + 1), m: x[3] };
  });
  const nrAll = () => Object.values(DEMO ? Object.assign({}, DN, NR) : NR);
  const rowsNR = cut => nrAll().filter(x => S.irat.has(x.irat) && (x.m || 1) <= cut);

  /* ---------- perhitungan ---------- */
  function enrich(cut) {
    return RPT_DATA.map(r => {
      const s = getSP(r.id);
      const sp = !!s;
      const sm = sp ? (s.m || Math.min(r.bs, cut)) : null;
      const st = sp ? 'Terealisasi' : r.bs < cut ? 'Terlambat' : r.bs === cut ? 'Mulai bulan ini' : 'Terjadwal';
      return {
        ...r,
        sp,
        no: sp ? s.n : '',
        sm,
        st,
        cls: sp ? 'ok' : r.bs < cut ? 'late' : r.bs === cut ? 'soon' : '',
        due: r.bs <= cut,
        pagu: r.anggaran || 0
      };
    });
  }

  function agg(a) {
    const d = a.filter(r => r.due);
    const o = a.filter(r => r.sp);
    return {
      n: a.length,
      ok: o.length,
      due: d.length,
      okDue: d.filter(r => r.sp).length,
      late: a.filter(r => r.cls === 'late').length,
      soon: a.filter(r => r.cls === 'soon').length,
      pagu: sum(a, r => r.pagu),
      tAng: sum(d, r => r.pagu),
      rAng: sum(o, r => r.pagu)
    };
  }

  const series = (a, cut) => ({
    t: MN.map((_, i) => a.filter(r => r.bs <= i + 1).length),
    r: MN.map((_, i) => (i < cut ? a.filter(r => r.sp && r.sm <= i + 1).length : null))
  });
  const rowsF = cut => enrich(cut).filter(r => S.irat.has(r.irat));

  /* ---------- komponen ---------- */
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
  const jd = r => (r.bs === r.be ? MN[r.bs - 1] : MN[r.bs - 1] + '–' + MN[r.be - 1]);


  /* label nilai pada batang & persen pada pie */
  if (window.Chart) Chart.register({
    id: 'vl',
    afterDatasetsDraw(ch) {
      const t = ch.config.type, x = ch.ctx;
      if (!['bar', 'pie', 'doughnut'].includes(t)) return;
      const hz = ch.options.indexAxis === 'y', st = ch.options.scales && ch.options.scales.x && ch.options.scales.x.stacked;
      x.save(); x.font = '700 11px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
      ch.data.datasets.forEach((ds, i) => {
        const m = ch.getDatasetMeta(i); if (m.hidden) return;
        const tot = t === 'bar' ? 0 : ds.data.reduce((s, v) => s + (v || 0), 0);
        m.data.forEach((el, j) => {
          const v = ds.data[j]; if (!v || (tot && v / tot < .04)) return;
          const p = el.tooltipPosition(); const big = Math.abs(hz ? el.width : el.height) > 16;
          let txt = tot ? Math.round(v / tot * 1000) / 10 + '%' : (v >= 1e6 ? rc(v) : String(v));
          x.fillStyle = tot || st || big ? '#fff' : '#334155';
          let px = p.x, py = p.y;
          if (!tot && !st && !big) { if (hz) { px += 14; x.textAlign = 'left'; } else py -= 10; }
          else if (!tot && !st && big) { if (hz) { px = el.x - 14; x.textAlign = 'right'; } else py = el.y + 11; }
          if (t === 'bar' && !st && !big) x.fillStyle = '#334155';
          x.fillText(txt, px, py); x.textAlign = 'center';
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
    Chart.defaults.color = '#64748b';
    cfg.options = Object.assign({
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false }
    }, cfg.options || {});
    cfg.options.plugins = Object.assign({
      legend: { position: 'bottom', labels: { usePointStyle: true, boxWidth: 8, padding: 14 } }
    }, cfg.options.plugins || {});
    CH[id] = new Chart(el, cfg);
  }
  const cv = (id, c) => `<div class="ch ${c || ''}"><canvas id="${id}"></canvas></div>`;

  const DIM = {
    jenis: ['Jenis Pengawasan', JN, r => r.jenis],
    proses: ['GRC (Proses)', ['Governance', 'Risk Management', 'Compliance', 'GRC'], r => r.proses],
    sasaran: ['Sasaran Pengawasan', [...new Set(RPT_DATA.map(r => r.sasaran))], r => r.sasaran],
    risiko: ['Level Risiko', ['Rendah', 'Sedang', 'Tinggi', 'Sangat Tinggi'], r => r.risiko]
  };

  /* ---------- halaman ---------- */
  const V = {};

  V.ringkasan = (R, cut) => {
    const A = agg(R);
    const se = series(R, cut);
    const tp = pc(A.due, A.n);
    const cap = pc(A.okDue, A.due);
    const NRL = rowsNR(cut);
    const TOT = A.ok + NRL.length;
    const rmR = R.filter(r => r.sumber === 'RM');
    const pnR = R.filter(r => r.sumber === 'PNBP');
    const RM = sum(rmR, r => r.pagu);
    const PN = sum(pnR, r => r.pagu);
    const REK = sum(R, r => r.rek);
    const REKsp = sum(R.filter(r => r.sp), r => r.rek);

    const kpis = [
      kpi('Target s.d. ' + MN[cut - 1], A.due, `Jadwal mulai ≤ ${MF[cut - 1]}`, 'bullseye', 'c-amber'),
      kpi(
        'Anggaran Ber-SP',
        rc(A.rAng),
        `${pc(A.rAng, A.pagu)}% dari pagu RM ${rc(RM)}${PN ? ` · PNBP ${rc(PN)}` : ''}`,
        'cash-stack',
        'c-blue'
      ),
      kpi('Total Rekomendasi', REK, `${REKsp} pada kegiatan ber-SP`, 'chat-square-text', 'c-violet'),
      kpi('SP Non-RPT', NRL.length, `${pc(NRL.length, TOT)}% dari total ${TOT} SP terbit`, 'plus-square-dotted', 'c-teal')
    ].join('');

    const cards = IR.filter(i => S.irat.has(i)).map(i => {
      const g = agg(R.filter(r => r.irat === i));
      const c = COL[IR.indexOf(i)];
      return `
        <div class="card ir" data-go="${i}">
          <div class="ir-top">
            <div>
              <b>${i}</b>
              <div class="muted" style="font-size:12px">${g.n} kegiatan · ${rc(g.pagu)}</div>
            </div>
            <div class="ring" style="--p:${pc(g.ok, g.n)};--c:${c}"><span>${pc(g.ok, g.n)}%</span></div>
          </div>
          <div>
            <div class="row2"><span>SP terbit</span><b>${g.ok} / ${g.n}</b></div>
            ${bar(pc(g.ok, g.n), c)}
          </div>
          <div>
            <div class="row2"><span>Capaian target</span><b>${g.okDue} / ${g.due}</b></div>
            ${bar(pc(g.okDue, g.due), c)}
          </div>
          <div class="row2">
            <span>Terlambat <b class="${g.late ? 'down' : ''}">${g.late}</b></span>
            <span>Bulan ini <b>${g.soon}</b></span>
          </div>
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
          return `<span class="c ${c} ${m + 1 === cut ? 'cur' : ''}" title="${i} · ${MF[m]}: ${o} dari ${a.length} sudah ber-SP">${a.length ? o + '/' + a.length : '·'}</span>`;
        }).join('')).join('')}
      </div>`;

    const att = R.filter(r => r.cls === 'late').sort((x, y) => x.bs - y.bs).slice(0, 6);

    const html = `
      <div class="hero">
        <div>
          <span class="eyb">Surat Tugas (SP) Terbit · RPT 2027</span>
          <div class="big">${A.ok}<small>/ ${A.n} kegiatan</small></div>
          <div class="track">
            <i style="width:${pc(A.ok, A.n)}%"></i>
            <u style="left:${tp}%"></u>
            <span class="track-lbl" style="--tp:${tp}%">Target ${MN[cut - 1]} (${tp}%)</span>
          </div>
          <span class="hero-meta">${pc(A.ok, A.n)}% dari seluruh rencana · target kumulatif s.d. ${MF[cut - 1]}</span>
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
        <div class="card">
          <h3>Kumulatif SP — Target vs Realisasi</h3>
          <p class="sub">Target = jadwal mulai di RPT · Realisasi = SP terbit (s.d. ${MF[cut - 1]})</p>
          ${cv('c1')}
        </div>
        <div class="card">
          <h3>Status Kegiatan</h3>
          <p class="sub">Posisi s.d. ${MF[cut - 1]} 2027</p>
          ${cv('c2')}
        </div>
      </div>

      <div>
        <div class="section-title">
          <h3>Capaian per Inspektorat</h3>
          <span>Klik kartu untuk melihat daftar kegiatan unit kerja</span>
        </div>
        <div class="grid g-irat">${cards}</div>
      </div>

      ${att.length ? `
      <div class="card">
        <div class="card-head">
          <div>
            <h3>Perlu Perhatian (${A.late} terlambat)</h3>
            <p class="sub">Jadwal mulai sudah terlewati namun No. SP belum terbit — klik baris untuk mengisi</p>
          </div>
          <a href="#data" class="btn sm">Lihat Semua</a>
        </div>
        <div>
          ${att.map(r => `
            <div class="li" data-edit="${r.id}">
              <div class="t"><b>${esc(r.kegiatan)}</b><span>${r.irat} · ${r.kode} · rencana mulai ${MN[r.bs - 1]}</span></div>
              ${bdg(r)}
            </div>`).join('')}
        </div>
      </div>` : ''}

      <div class="card">
        <div class="card-head">
          <div>
            <h3>Kalender SP per IRAT</h3>
            <p class="sub">Jumlah kegiatan ber-SP per rencana mulai bulanan · kotak biru menandai bulan posisi</p>
          </div>
          <div class="hm-legend">
            <span><i class="ok"></i>Lengkap</span>
            <span><i class="part"></i>Sebagian</span>
            <span><i class="late"></i>Terlambat</span>
          </div>
        </div>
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
              { label: 'Target (jadwal mulai)', data: se.t, borderColor: '#94a3b8', borderDash: [6, 4], pointRadius: 0, borderWidth: 2.5, tension: .3 },
              { label: 'Realisasi (SP terbit)', data: se.r, borderColor: '#059669', backgroundColor: 'rgba(5,150,105,.14)', fill: true, tension: .3, borderWidth: 3, pointRadius: 3.5 }
            ]
          },
          options: { scales: { y: { beginAtZero: true, ticks: { precision: 0 } } } }
        });

        const sc = ['Terealisasi', 'Terlambat', 'Mulai bulan ini', 'Terjadwal'];
        chart('c2', {
          type: 'doughnut',
          data: {
            labels: sc,
            datasets: [{
              data: sc.map(s => R.filter(r => r.st === s).length),
              backgroundColor: ['#059669', '#dc2626', '#d97706', '#cbd5e1'],
              borderWidth: 3,
              borderColor: '#fff'
            }]
          },
          options: {
            cutout: '64%',
            plugins: { legend: { position: 'right', labels: { usePointStyle: true, boxWidth: 9, padding: 14 } } }
          }
        });
      }
    };
  };

  V.rekap = (R, cut) => {
    const NRL = rowsNR(cut);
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
        <td class="n ${a.due - a.okDue > 0 ? 'down' : ''}">${a.due - a.okDue}</td>
        <td style="min-width:115px"><b>${pc(a.okDue, a.due)}%</b>${bar(pc(a.okDue, a.due))}</td>
        <td class="n">${rp(a.pagu)}</td>
        <td class="n">${rp(a.tAng)}</td>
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

    const html = `
      <div class="card">
        <h3>Rekap Target vs Realisasi per Inspektorat</h3>
        <p class="sub">Posisi s.d. ${MF[cut - 1]} 2027 · Target SP = jadwal mulai ≤ bulan posisi · Anggaran ber-SP = pagu RM kegiatan ber-SP · Deviasi = Anggaran ber-SP − Target anggaran</p>
        <div class="tw tw-sticky">
          <table>
            <thead>
              <tr>
                <th>Unit Kerja</th>
                <th class="n">Rencana</th>
                <th class="n">Target SP</th>
                <th class="n">SP RPT</th>
                <th class="n">SP Non-RPT</th>
                <th class="n">Total SP</th>
                <th class="n">Selisih</th>
                <th>Capaian</th>
                <th class="n">Pagu RM</th>
                <th class="n">Target Anggaran</th>
                <th class="n">Anggaran Ber-SP</th>
                <th class="n">Sisa</th>
                <th class="n">Deviasi</th>
              </tr>
            </thead>
            <tbody>${A.map(x => row(x[0], x[1])).join('')}${row('Total', T, 1)}</tbody>
          </table>
        </div>
      </div>

      <div class="grid g2">
        <div class="card"><h3>Target vs Realisasi SP per Inspektorat</h3><p class="sub">s.d. ${MF[cut - 1]}</p>${cv('r1')}</div>
        <div class="card"><h3>Pagu vs Anggaran Ber-SP</h3><p class="sub">Per inspektorat</p>${cv('r2')}</div>
      </div>

      <div class="card">
        <h3>SP Terbit per Jenis Pengawasan</h3>
        <p class="sub">Kegiatan ber-SP / total rencana pada jenis tersebut</p>
        <div class="tw">
          <table>
            <thead><tr><th>Unit Kerja</th>${JN.map(j => `<th>${j}</th>`).join('')}</tr></thead>
            <tbody>${ir.map(i => jt(i, R.filter(r => r.irat === i))).join('')}${jt('Total', R)}</tbody>
          </table>
        </div>
      </div>`;

    return {
      html: html + rekapExtra(R, cut),
      after() {
        const rx = $('#rkx'); if (rx) rx.onclick = exportRekap;
        chart('r1', {
          type: 'bar',
          data: {
            labels: ir,
            datasets: [
              { label: 'Target SP', data: A.map(x => x[1].due), backgroundColor: '#cbd5e1', borderRadius: 6 },
              { label: 'Realisasi SP', data: A.map(x => x[1].ok), backgroundColor: '#059669', borderRadius: 6 }
            ]
          },
          options: { scales: { y: { ticks: { precision: 0 } } } }
        });
        chart('r2', {
          type: 'bar',
          data: {
            labels: ir,
            datasets: [
              { label: 'Pagu', data: A.map(x => x[1].pagu), backgroundColor: '#cbd5e1', borderRadius: 6 },
              { label: 'Target', data: A.map(x => x[1].tAng), backgroundColor: '#f59e0b', borderRadius: 6 },
              { label: 'Ber-SP', data: A.map(x => x[1].rAng), backgroundColor: '#7c3aed', borderRadius: 6 }
            ]
          },
          options: {
            scales: { y: { ticks: { callback: v => rc(v) } } },
            plugins: { tooltip: { callbacks: { label: c => c.dataset.label + ': ' + rc(c.raw) } } }
          }
        });
      }
    };
  };

  V.analisis = (R, cut) => {
    const [t, cats, fn] = DIM[S.dim];
    const used = cats.filter(c => R.some(r => fn(r) === c));
    const h = Math.max(260, 70 + used.length * 44);
    const html = `
      <div class="tabs">${Object.entries(DIM).map(([k, v]) => `<button type="button" class="tab ${S.dim === k ? 'on' : ''}" data-dim="${k}">${v[0]}</button>`).join('')}</div>
      <div class="grid g2">
        <div class="card">
          <h3>${t} — Rencana vs SP Terbit</h3>
          <p class="sub">Semua IRAT terpilih</p>
          <div class="ch" style="height:${h}px"><canvas id="d1"></canvas></div>
        </div>
        <div class="card">
          <h3>Rincian</h3>
          <p class="sub">SP terbit dari rencana · penanda = target s.d. ${MN[cut - 1]}</p>
          <div style="display:flex;flex-direction:column;gap:14px">
            ${used.map(c => {
              const a = agg(R.filter(r => fn(r) === c));
              return `
                <div>
                  <div class="row2">
                    <span style="color:var(--ink);font-weight:600">${esc(c)}</span>
                    <b>${a.ok} / ${a.n} (${pc(a.ok, a.n)}%)${a.late ? ` · <span class="down">${a.late} terlambat</span>` : ''}</b>
                  </div>
                  ${bar(pc(a.ok, a.n))}
                </div>`;
            }).join('')}
          </div>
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
              { label: 'Rencana', data: used.map(c => R.filter(r => fn(r) === c).length), backgroundColor: '#cbd5e1', borderRadius: 6 },
              { label: 'Target s.d. ' + MN[cut - 1], data: used.map(c => R.filter(r => fn(r) === c && r.due).length), backgroundColor: '#f59e0b', borderRadius: 6 },
              { label: 'SP terbit', data: used.map(c => R.filter(r => fn(r) === c && r.sp).length), backgroundColor: '#059669', borderRadius: 6 }
            ]
          },
          options: { indexAxis: 'y', scales: { x: { ticks: { precision: 0 } } } }
        });
      }
    };
  };

  V.data = (R) => {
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
          <span class="muted" style="font-size:12.5px;font-weight:600">${a.length} kegiatan</span>
        </div>
        <div class="tw">
          <table>
            <thead>
              <tr>
                <th>Kode</th>
                <th>Kegiatan</th>
                <th>Status RPT</th>
                <th>Jenis</th>
                <th>Risiko</th>
                <th>Jadwal</th>
                <th class="n">Pagu</th>
                <th>Status</th>
                <th>Nomor SP</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              ${p.map(r => `
                <tr>
                  <td style="white-space:nowrap;font-weight:700;font-size:12px">${r.kode}<small>${r.irat}</small></td>
                  <td style="min-width:260px">${esc(r.kegiatan)}<small>${esc(r.klien)}</small></td>
                  <td><span class="badge rpt">RPT</span></td>
                  <td>${r.jenis}</td>
                  <td>${r.risiko}</td>
                  <td style="white-space:nowrap">${jd(r)}</td>
                  <td class="n">${rc(r.pagu)}</td>
                  <td>${bdg(r)}</td>
                  <td>
                    <input type="text" class="spin ${SP[r.id] ? 'filled' : ''}" data-sp="${r.id}" value="${esc(SP[r.id] ? SP[r.id].n : '')}" placeholder="${DEMO && DM[r.id] ? DM[r.id].n : 'ketik No. SP…'}" aria-label="Nomor SP ${r.kode}">
                  </td>
                  <td>
                    <button type="button" class="btn sm" data-edit="${r.id}" title="Ubah detail SP"><i class="bi bi-pencil"></i></button>
                  </td>
                </tr>`).join('') || '<tr><td colspan="10" class="empty">Tidak ada kegiatan yang cocok.</td></tr>'}
            </tbody>
          </table>
          <div class="pager">
            <span>${a.length ? `Menampilkan ${start + 1}–${Math.min(start + PS, a.length)} dari ${a.length}` : '0 kegiatan'}</span>
            <div class="pager-btns">
              <button type="button" class="btn sm" data-pg="-1" ${S.page <= 1 ? 'disabled' : ''}>‹ Sebelumnya</button>
              <span style="padding:0 6px;font-weight:600;color:var(--ink)">Hal ${S.page} / ${np}</span>
              <button type="button" class="btn sm" data-pg="1" ${S.page >= np ? 'disabled' : ''}>Berikutnya ›</button>
            </div>
          </div>
        </div>
      </div>`;
    return { html, after() {} };
  };

  V.impor = () => {
    const n = Object.keys(SP).length;
    return {
      html: `
        <div class="grid g2">
          <div class="card">
            <h3><i class="bi bi-upload"></i> Impor Nomor SP (Excel/CSV)</h3>
            <p class="sub">Dicocokkan lewat kolom <b>Kode</b>; kolom nomor bernama <b>SP</b> / <b>No SP</b>. Format sheet <i>Data Source</i> pada file dummy juga terbaca. Baris tanpa kode dengan <b>Status RPT = Non RPT</b> otomatis masuk sebagai penugasan Non-RPT. Kolom opsional <b>Bulan SP</b>/<b>Tanggal SP</b> menentukan bulan realisasi (bila kosong dipakai bulan posisi saat ini).</p>
            <div class="dz" id="dz">
              <i class="bi bi-file-earmark-spreadsheet"></i>
              <p><b>Seret file ke sini</b> atau klik untuk memilih (.xlsx, .xls, .csv)</p>
              <input type="file" id="fi" accept=".xlsx,.xls,.csv" hidden>
            </div>
            <div id="ir" class="mt"></div>
          </div>
          <div class="card">
            <h3><i class="bi bi-tools"></i> Kelola Data</h3>
            <p class="sub">${n} kegiatan memiliki No. SP dan ${Object.keys(NR).length} penugasan Non-RPT tersimpan di browser ini.</p>
            <div class="stack">
              <button type="button" class="btn pri" id="tpl"><i class="bi bi-file-earmark-arrow-down"></i>Ekspor / Unduh Template (.xlsx)</button>
              <button type="button" class="btn" id="bk"><i class="bi bi-cloud-download"></i>Cadangkan (JSON)</button>
              <label class="btn"><i class="bi bi-cloud-upload"></i>Pulihkan dari JSON<input type="file" id="rs" accept=".json" hidden></label>
              <button type="button" class="btn" id="sim"><i class="bi bi-magic"></i>${DEMO ? 'Matikan' : 'Aktifkan'} Mode Contoh</button>
              <button type="button" class="btn dng" id="rst"><i class="bi bi-trash"></i>Hapus semua No. SP</button>
            </div>
            <p class="sub" style="margin-top:16px;margin-bottom:0">Mode contoh hanya untuk melihat tampilan saat terisi; angkanya <b>bukan data nyata</b> dan tidak disimpan.</p>
          </div>
        </div>`,
      after: bindImport
    };
  };

  V.nonrpt = (R, cut) => {
    const L = rowsNR(cut).sort((a, b) => (b.m || 0) - (a.m || 0));
    const ii = IR.filter(i => S.irat.has(i));
    const html = `
      <div class="card">
        <div class="toolbar" style="margin-bottom:10px">
          <div>
            <h3>Penugasan Non-RPT (${L.length})</h3>
            <p class="sub" style="margin:0">Penugasan yang sudah ber-SP di luar RPT 2027 · s.d. ${MF[cut - 1]}</p>
          </div>
          <span class="sp"></span>
          <button type="button" class="btn pri" data-addnr><i class="bi bi-plus-lg"></i>Tambah Non-RPT</button>
        </div>
        <div class="nr-pills">
          ${ii.map(i => `<span class="nr-pill"><span>${i}</span><b>${L.filter(x => x.irat === i).length}</b></span>`).join('')}
        </div>
        <div class="tw">
          <table>
            <thead><tr><th>Status RPT</th><th>IRAT</th><th>Judul / Kegiatan</th><th>Jenis</th><th>Nomor SP</th><th>Bulan SP</th><th></th></tr></thead>
            <tbody>
              ${L.map(x => `
                <tr>
                  <td><span class="badge non">Non RPT</span></td>
                  <td>${x.irat}</td>
                  <td style="min-width:260px">${esc(x.keg)}</td>
                  <td>${x.jenis || '–'}</td>
                  <td style="font-weight:600;font-size:12.5px">${esc(x.n)}</td>
                  <td>${MN[(x.m || 1) - 1]}</td>
                  <td>${NR[x.id] ? `<button type="button" class="btn sm" data-editnr="${x.id}"><i class="bi bi-pencil"></i></button>` : '<span class="muted">contoh</span>'}</td>
                </tr>`).join('') || '<tr><td colspan="7" class="empty">Belum ada penugasan Non-RPT. Klik “Tambah Non-RPT” atau impor Excel (baris dengan Status RPT = Non RPT).</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>`;
    return { html, after() {} };
  };


  /* ---------- tampilan gaya Looker: RPT 2027 ---------- */
  const PAL = ['#4285f4', '#ff9800', '#a259d9', '#8bc34a', '#00bcd4', '#f6c026', '#e8639f', '#5c6bc0', '#d9b27c'];
  const cnt = (R, f, keys) => keys.map(k => R.filter(r => f(r) === k).length);
  const hb = (id, L, d, color) => chart(id, { type: 'bar', data: { labels: L, datasets: [{ label: 'Kegiatan', data: d, backgroundColor: color }] }, options: { indexAxis: 'y', plugins: { legend: { display: false }, datalabels: false }, scales: { x: { ticks: { precision: 0 } } } } });
  const clickIR = (id, ch) => { const c = document.getElementById(id); if (c) c.onclick = e => { const p = CH[id].getElementsAtEventForMode(e, 'nearest', { intersect: true }, true)[0]; if (p) { S.irat = new Set([ch[p.index]]); render(); } }; };

  V.rpt = (R, cut) => {
    const Rm = S.bm ? R.filter(r => r.bs === +S.bm) : R;
    const rm = Rm.filter(r => r.sumber === 'RM');
    const pn = Rm.filter(r => r.sumber === 'PNBP');
    const ir = IR.filter(i => S.irat.has(i));
    const html = `
      <div class="grid g4">
        <div class="card kpi"><label>Rencana Bulan Pelaksanaan</label>
          <select id="bm" style="margin-top:8px"><option value="">Semua bulan</option>${MF.map((m, i) => `<option value="${i + 1}" ${+S.bm === i + 1 ? 'selected' : ''}>${m}</option>`).join('')}</select>
          <small>Unit pelaksana: gunakan filter IRAT di atas</small></div>
        <div class="card kpi"><label>Total RPT 2027</label><b>${Rm.length}</b><small>kegiatan pengawasan</small></div>
        <div class="card kpi"><label>Pagu RM</label><b>${f0(sum(rm, r => r.pagu))}</b><small>${rm.length} kegiatan</small></div>
        <div class="card kpi"><label>Pagu PNBP</label><b>${pn.length ? f0(sum(pn, r => r.pagu)) : '–'}</b><small>${pn.length ? pn.length + ' kegiatan' : 'Belum ada data'}</small></div>
      </div>
      <div class="grid g2">
        <div class="card"><h3>Jumlah Kegiatan Pengawasan</h3><p class="sub">Klik batang untuk memfilter IRAT</p>${cv('p1')}</div>
        <div class="card"><h3>Jenis Pengawasan Sumber Anggaran RM</h3><p class="sub">Proporsi jumlah kegiatan</p>${cv('p2')}</div>
        <div class="card"><h3>Kegiatan Pengawasan berdasarkan Level Risiko</h3>${cv('p3')}</div>
        <div class="card"><h3>Kegiatan Pengawasan berdasarkan Jenis Pengawasan</h3>${cv('p4')}</div>

      <div class="card">
        <h3>Rincian per IRAT</h3>
        <p class="sub">Jumlah kegiatan menurut jenis pengawasan dan level risiko, beserta pagu dan rekomendasi</p>
        <div class="tw"><table>
          <thead><tr><th>Unit</th><th class="n">Total</th>${JN.map(j => `<th class="n">${j}</th>`).join('')}<th class="n">Sangat Tinggi</th><th class="n">Tinggi</th><th class="n">Sedang</th><th class="n">Rendah</th><th class="n">Pagu</th><th class="n">Rekomendasi</th></tr></thead>
          <tbody>${[...ir, 'Total'].map(i => { const a = i === 'Total' ? Rm : Rm.filter(r => r.irat === i); return `<tr class="${i === 'Total' ? 'tot' : ''}"><td><b>${i}</b></td><td class="n"><b>${a.length}</b></td>${JN.map(j => `<td class="n">${a.filter(r => r.jenis === j).length}</td>`).join('')}${['Sangat Tinggi', 'Tinggi', 'Sedang', 'Rendah'].map(k => `<td class="n">${a.filter(r => r.risiko === k).length}</td>`).join('')}<td class="n">${rp(sum(a, r => r.pagu))}</td><td class="n">${sum(a, r => r.rek)}</td></tr>`; }).join('')}</tbody>
        </table></div>
      </div>
      <div class="card">
        <h3>Daftar Kegiatan (15 pagu terbesar)</h3>
        <p class="sub">Mengikuti filter IRAT dan bulan · daftar lengkap ada di menu Database</p>
        <div class="tw"><table>
          <thead><tr><th>Kode</th><th>Kegiatan</th><th>Jenis</th><th>Risiko</th><th>Jadwal</th><th class="n">Pagu</th></tr></thead>
          <tbody>${[...Rm].sort((x, y) => y.pagu - x.pagu).slice(0, 15).map(r => `<tr><td style="white-space:nowrap;font-weight:700;font-size:12px">${r.kode}<small>${r.irat}</small></td><td style="min-width:260px">${esc(r.kegiatan)}<small>${esc(r.klien)}</small></td><td>${r.jenis}</td><td>${r.risiko}</td><td style="white-space:nowrap">${jd(r)}</td><td class="n">${rp(r.pagu)}</td></tr>`).join('') || '<tr><td colspan="6" class="empty">Tidak ada data.</td></tr>'}</tbody>
        </table></div>
      </div>`;
    return { html, after() {
      chart('p1', { type: 'bar', data: { labels: ir, datasets: [{ label: 'Kegiatan Pengawasan', data: ir.map(i => Rm.filter(r => r.irat === i).length), backgroundColor: RC.red, borderRadius: 4 }] }, options: { plugins: { legend: { display: false } }, scales: { y: { ticks: { precision: 0 } } } } });
      clickIR('p1', ir);
      chart('p2', { type: 'pie', data: { labels: JN, datasets: [{ data: cnt(rm, r => r.jenis, JN), backgroundColor: PAL.slice(0, 5), borderColor: '#fff', borderWidth: 2 }] }, options: { plugins: { legend: { position: 'right' } } } });
      const RK = ['Sangat Tinggi', 'Tinggi', 'Sedang', 'Rendah'];
      hb('p3', RK, cnt(Rm, r => r.risiko, RK), '#fdbf00');
      hb('p4', JN, cnt(Rm, r => r.jenis, JN), '#81c784');
    } };
  };

  /* ---------- Realisasi RPT / Non-RPT / RM / Risiko tinggi / PNBP ---------- */
  V.realisasi = (R, cut) => {
    const ir = IR.filter(i => S.irat.has(i));
    const NRL = rowsNR(cut);
    const rm = R.filter(r => r.sumber === 'RM');
    const pn = R.filter(r => r.sumber === 'PNBP');
    const hi = R.filter(r => r.risiko === 'Tinggi' || r.risiko === 'Sangat Tinggi');
    const ok = R.filter(r => r.sp).length;
    const pg = sum(rm, r => r.pagu);
    const rr = sum(rm.filter(r => r.sp), r => r.pagu);
    const box = (cls, t, v, extra) => `<div class="lk ${cls}"><span>${t}</span><b>${v}</b>${extra || ''}</div>`;
    const html = `
      <div class="grid g3">
        ${box('lk-b', 'Realisasi RPT', ok, `<em>${pc(ok, R.length)}%</em>${bar(pc(ok, R.length), '#1565c0')}<small>Target RPT : ${R.length}</small>`)}
        ${box('lk-y', 'Realisasi Non RPT', NRL.length)}
        ${box('lk-r', 'Realisasi RM', f0(rr), `<em>${pc(rr, pg)}%</em>${bar(pc(rr, pg), '#1565c0')}<small>Pagu : ${f0(pg)}</small>`)}
      </div>
      <div class="grid g2">
        <div class="card lk-b"><h3>Realisasi RPT terhadap Target 2027</h3>${cv('q1')}</div>
        <div class="card lk-y"><h3>Realisasi Non RPT</h3>${cv('q2')}</div>
        <div class="card lk-r"><h3>Realisasi Pengawasan Berisiko Tinggi terhadap Target 2027</h3>${cv('q3')}</div>
        <div class="card lk-b"><h3>Realisasi Pengawasan PNBP terhadap Target 2027</h3>${pn.length ? cv('q4') : '<p class="empty">Belum ada kegiatan PNBP pada RPT 2027.</p>'}</div>

      <div class="card">
        <h3>Rincian Realisasi per IRAT</h3>
        <p class="sub">Posisi s.d. ${MF[cut - 1]} 2027 · Target = seluruh rencana RPT · Realisasi = No. SP terbit · Risiko tinggi = Tinggi + Sangat Tinggi</p>
        <div class="tw"><table>
          <thead><tr><th>Unit</th><th class="n">Target RPT</th><th class="n">Realisasi RPT</th><th>Capaian</th><th class="n">Non RPT</th><th class="n">Total SP</th><th class="n">Target Risiko Tinggi</th><th class="n">Realisasi Risiko Tinggi</th><th class="n">Pagu RM</th><th class="n">Realisasi RM</th><th class="n">Sisa Pagu</th></tr></thead>
          <tbody>${[...ir, 'Total'].map(i => { const a = i === 'Total' ? R : R.filter(r => r.irat === i); const h = a.filter(r => r.risiko === 'Tinggi' || r.risiko === 'Sangat Tinggi'); const o = a.filter(r => r.sp).length; const nn = i === 'Total' ? NRL.length : NRL.filter(x => x.irat === i).length; const pg2 = sum(a.filter(r => r.sumber === 'RM'), r => r.pagu), rl2 = sum(a.filter(r => r.sumber === 'RM' && r.sp), r => r.pagu); return `<tr class="${i === 'Total' ? 'tot' : ''}"><td><b>${i}</b></td><td class="n">${a.length}</td><td class="n">${o}</td><td style="min-width:110px"><b>${pc(o, a.length)}%</b>${bar(pc(o, a.length))}</td><td class="n">${nn}</td><td class="n"><b>${o + nn}</b></td><td class="n">${h.length}</td><td class="n">${h.filter(r => r.sp).length} <span class="muted">(${pc(h.filter(r => r.sp).length, h.length)}%)</span></td><td class="n">${rp(pg2)}</td><td class="n">${rp(rl2)}</td><td class="n">${rp(pg2 - rl2)}</td></tr>`; }).join('')}</tbody>
        </table></div>
      </div>
      <div class="card">
        <div class="card-head"><div><h3>Belum Terealisasi — Prioritas</h3><p class="sub">Urut jadwal mulai paling awal · klik baris untuk mengisi No. SP</p></div><a href="#data" class="btn sm">Lihat Semua</a></div>
        ${R.filter(r => !r.sp).sort((x, y) => x.bs - y.bs).slice(0, 10).map(r => `<div class="li" data-edit="${r.id}"><div class="t"><b>${esc(r.kegiatan)}</b><span>${r.irat} · ${r.kode} · ${r.risiko} · rencana mulai ${MN[r.bs - 1]} · ${rc(r.pagu)}</span></div>${bdg(r)}</div>`).join('') || '<p class="empty">Semua kegiatan sudah ber-SP.</p>'}
      </div>`;
    const st = (id, rows, c1, c2, l1, l2) => chart(id, { type: 'bar', data: { labels: ir, datasets: [
      { label: l1, data: ir.map(i => rows.filter(r => r.irat === i && r.sp).length), backgroundColor: c1 },
      { label: l2, data: ir.map(i => rows.filter(r => r.irat === i && !r.sp).length), backgroundColor: c2 }] },
      options: { scales: { x: { stacked: true }, y: { stacked: true, ticks: { precision: 0 } } } } });
    return { html, after() {
      st('q1', R, RC.grn, RC.teal, 'Realisasi RPT', 'Sisa Target RPT');
      chart('q2', { type: 'bar', data: { labels: ir, datasets: [{ label: 'Jumlah Kegiatan Pengawasan Non-RPT', data: ir.map(i => NRL.filter(x => x.irat === i).length), backgroundColor: RC.yel }] }, options: { scales: { y: { ticks: { precision: 0 } } } } });
      st('q3', hi, RC.pink, RC.dred, 'Realisasi', 'Sisa Target');
      if (pn.length) st('q4', pn, RC.grn, RC.teal, 'Realisasi RPT', 'Sisa Target RPT');
    } };
  };

  /* ---------- Database ---------- */
  const DF = [['kode', 'Kode'], ['irat', 'IRAT'], ['kegiatan', 'Kegiatan'], ['jenis', 'Jenis'], ['risiko', 'Risiko'], ['sumber', 'Sumber'], ['anggaran', 'Pagu'], ['bs', 'Mulai (bln)'], ['be', 'Selesai (bln)'], ['klien', 'Klien/Objek'], ['rek', 'Rekomendasi']];
  V.database = (R) => {
    const t = S.dbt;
    const q = S.q.toLowerCase();
    let head, rows, n;
    if (t === 'rpt') {
      const a = RPT_DATA.filter(r => !q || (r.kode + r.kegiatan + r.klien).toLowerCase().includes(q));
      n = a.length;
      head = DF.map(f => f[1]).concat(['No. SP', '']);
      rows = a.slice(0, 60).map(r => `<tr>${DF.map(f => `<td class="${['anggaran', 'bs', 'be', 'rek'].includes(f[0]) ? 'n' : ''}">${f[0] === 'anggaran' ? f0(r[f[0]]) : esc(r[f[0]])}</td>`).join('')}<td>${esc(SP[r.id] ? SP[r.id].n : '')}</td><td style="white-space:nowrap"><button type="button" class="btn sm" data-dbe="${r.id}"><i class="bi bi-pencil"></i></button> <button type="button" class="btn sm dng" data-dbd="${r.id}"><i class="bi bi-trash"></i></button></td></tr>`);
    } else if (t === 'sp') {
      const a = Object.entries(SP).map(([id, x]) => ({ ...x, r: RPT_DATA.find(r => r.id === id) })).filter(x => x.r);
      n = a.length; head = ['Kode', 'IRAT', 'Kegiatan', 'Nomor SP', 'Bulan SP'];
      rows = a.slice(0, 200).map(x => `<tr><td>${x.r.kode}</td><td>${x.r.irat}</td><td>${esc(x.r.kegiatan)}</td><td>${esc(x.n)}</td><td>${MN[(x.m || 1) - 1]}</td></tr>`);
    } else {
      const a = Object.values(NR); n = a.length; head = ['IRAT', 'Kegiatan Non-RPT', 'Jenis', 'Nomor SP', 'Bulan SP'];
      rows = a.map(x => `<tr><td>${x.irat}</td><td>${esc(x.keg)}</td><td>${x.jenis || '–'}</td><td>${esc(x.n)}</td><td>${MN[(x.m || 1) - 1]}</td></tr>`);
    }
    const tb = [['rpt', 'Data RPT'], ['sp', 'Nomor SP'], ['nr', 'Non-RPT']];
    const html = `
      <div class="tabs">${tb.map(x => `<button type="button" class="tab ${t === x[0] ? 'on' : ''}" data-dbt="${x[0]}">${x[1]}</button>`).join('')}</div>
      <div class="card">
        <div class="toolbar">
          ${t === 'rpt' ? `<input type="search" id="q" placeholder="Cari kode / kegiatan / klien…" value="${esc(S.q)}" style="width:min(300px,100%)">` : ''}
          <span class="sp"></span><span class="muted" style="font-size:12.5px;font-weight:600">${n} baris${t === 'rpt' && n > 60 ? ' (60 pertama ditampilkan, gunakan pencarian)' : ''}</span>
          ${t === 'rpt' ? '<button type="button" class="btn pri" data-dbe="new"><i class="bi bi-plus-lg"></i>Tambah Data RPT</button>' : ''}
          <button type="button" class="btn" id="dbx"><i class="bi bi-file-earmark-excel"></i>Ekspor Database (.xlsx)</button>
          <button type="button" class="btn dng" id="dbr" title="Kembalikan data RPT ke aslinya">Reset Perubahan</button>
        </div>
        <div class="tw"><table><thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.join('') || `<tr><td colspan="${head.length}" class="empty">Tidak ada data.</td></tr>`}</tbody></table></div>
      </div>`;
    return { html, after() {
      $$('[data-dbt]').forEach(e => e.onclick = () => { S.dbt = e.dataset.dbt; S.q = ''; render(); });
      $$('[data-dbe]').forEach(e => e.onclick = () => editDB(e.dataset.dbe));
      $$('[data-dbd]').forEach(e => e.onclick = () => {
        if (!confirm('Hapus data RPT ini dari database?')) return;
        const id = e.dataset.dbd, i = RPT_DATA.findIndex(r => r.id === id);
        if (i >= 0) RPT_DATA.splice(i, 1);
        DBX.add = DBX.add.filter(r => r.id !== id);
        if (!id.startsWith('DB~')) DBX.del.push(id);
        delete SP[id]; save(); saveDB(); render();
      });
      $('#dbx').onclick = exportDB;
      $('#dbr').onclick = () => { if (confirm('Kembalikan data RPT ke versi asli? (No. SP tetap)')) { localStorage.removeItem(DBK); location.reload(); } };
    } };
  };

  function editDB(id) {
    const x = id === 'new' ? { irat: 'IRAT I', jenis: 'Reviu', risiko: 'Sedang', sumber: 'RM', anggaran: 0, bs: 1, be: 1, rek: 0 } : RPT_DATA.find(r => r.id === id);
    const sel = (n, o) => `<select name="${n}">${o.map(v => `<option ${x[n] === v ? 'selected' : ''}>${v}</option>`).join('')}</select>`;
    const d = $('#dlg');
    d.innerHTML = `<form method="dialog" id="ef"><div class="dh"><div><h2>${id === 'new' ? 'Tambah' : 'Ubah'} Data RPT</h2><p>Perubahan tersimpan di browser ini</p></div><button type="button" class="dh-x" aria-label="Tutup"><i class="bi bi-x-lg"></i></button></div>
      <div class="db">
        <label>Kode<input name="kode" required value="${esc(x.kode || '')}"></label>
        <label>IRAT${sel('irat', IR)}</label>
        <label>Kegiatan<input name="kegiatan" required value="${esc(x.kegiatan || '')}"></label>
        <label>Jenis${sel('jenis', JN)}</label>
        <label>Level risiko${sel('risiko', ['Rendah', 'Sedang', 'Tinggi', 'Sangat Tinggi'])}</label>
        <label>Sumber anggaran${sel('sumber', ['RM', 'PNBP'])}</label>
        <label>Pagu (Rp)<input type="number" name="anggaran" min="0" value="${x.anggaran || 0}"></label>
        <label>Bulan mulai (1-12)<input type="number" name="bs" min="1" max="12" value="${x.bs}"></label>
        <label>Bulan selesai (1-12)<input type="number" name="be" min="1" max="12" value="${x.be}"></label>
        <label>Klien / objek<input name="klien" value="${esc(x.klien || '')}"></label>
        <label>Rekomendasi (jumlah)<input type="number" name="rek" min="0" value="${x.rek || 0}"></label>
      </div>
      <div class="df"><button class="btn" value="x" formnovalidate>Batal</button><button class="btn pri" value="ok">Simpan</button></div></form>`;
    d.showModal();
    d.querySelector('.dh-x').onclick = () => d.close();
    $('#ef').onsubmit = e => {
      if (!e.submitter || e.submitter.value !== 'ok') return;
      const f = Object.fromEntries(new FormData($('#ef')));
      ['anggaran', 'bs', 'be', 'rek'].forEach(k => f[k] = +f[k] || 0);
      f.be = Math.max(f.bs, f.be); f.sasaran = x.sasaran || '-'; f.proses = x.proses || '-';
      if (id === 'new') { f.id = 'DB~' + Date.now(); f.tim = []; f.lap = 0; DBX.add.push(f); RPT_DATA.push(f); }
      else { Object.assign(x, f); if (id.startsWith('DB~')) Object.assign(DBX.add.find(r => r.id === id) || {}, f); else DBX.edit[id] = f; }
      saveDB(); toast('Tersimpan'); setTimeout(render, 0);
    };
  }

  function exportDB() {
    const wb = XLSX.utils.book_new();
    const E = enrich(S.cut);
    const add = (n, h, rows) => { const w = XLSX.utils.aoa_to_sheet([h, ...rows]); XLSX.utils.book_append_sheet(wb, w, n); };
    add('Data RPT', [...DF.map(f => f[1]), 'Status', 'Nomor SP', 'Bulan SP'], E.map(r => [...DF.map(f => r[f[0]]), r.st, r.no, r.sm || '']));
    add('Non RPT', ['IRAT', 'Kegiatan', 'Jenis', 'Nomor SP', 'Bulan SP'], Object.values(NR).map(x => [x.irat, x.keg, x.jenis || '', x.n, x.m]));
    XLSX.writeFile(wb, 'Database_RPT_2027.xlsx');
  }

  /* rekap tambahan: per bulan, risiko, sumber + ekspor */
  function rekapExtra(R, cut) {
    const mrow = MN.map((m, i) => { const a = R.filter(r => r.bs === i + 1); return [m, a.length, a.filter(r => r.sp).length, sum(a, r => r.pagu), sum(a.filter(r => r.sp), r => r.pagu), sum(a, r => r.rek)]; });
    const RK = ['Sangat Tinggi', 'Tinggi', 'Sedang', 'Rendah'];
    const rrow = RK.map(k => { const a = R.filter(r => r.risiko === k); return [k, a.length, a.filter(r => r.sp).length, sum(a, r => r.pagu), sum(a.filter(r => r.sp), r => r.pagu), sum(a, r => r.rek)]; });
    const tr = (x, k) => `<tr class="${k ? 'tot' : ''}"><td><b>${x[0]}</b></td><td class="n">${x[1]}</td><td class="n">${x[2]}</td><td class="n">${pc(x[2], x[1])}%</td><td class="n">${rp(x[3])}</td><td class="n">${rp(x[4])}</td><td class="n">${x[5]}</td></tr>`;
    const tot = a => ['Total', ...[1, 2, 3, 4, 5].map(i => sum(a, x => x[i]))];
    const th = n => `<thead><tr><th>${n}</th><th class="n">Rencana</th><th class="n">Ber-SP</th><th class="n">Capaian</th><th class="n">Pagu</th><th class="n">Pagu Ber-SP</th><th class="n">Rekomendasi</th></tr></thead>`;
    window._rk = { mrow, rrow };
    return `<div class="grid g2">
      <div class="card"><h3>Rekap per Bulan Rencana</h3><p class="sub">Berdasarkan bulan mulai kegiatan</p><div class="tw"><table>${th('Bulan')}<tbody>${mrow.map(x => tr(x)).join('')}${tr(tot(mrow), 1)}</tbody></table></div></div>
      <div class="card"><h3>Rekap per Level Risiko</h3><p class="sub">Termasuk pagu dan rekomendasi</p><div class="tw"><table>${th('Risiko')}<tbody>${rrow.map(x => tr(x)).join('')}${tr(tot(rrow), 1)}</tbody></table></div>
      <button type="button" class="btn pri" id="rkx" style="margin-top:14px"><i class="bi bi-file-earmark-excel"></i>Unduh Rekap (.xlsx)</button></div></div>`;
  }
  function exportRekap() {
    const R = rowsF(S.cut), wb = XLSX.utils.book_new();
    const h = ['Unit', 'Rencana', 'Target SP', 'SP RPT', 'SP Non-RPT', 'Pagu RM', 'Anggaran Ber-SP'];
    const rows = IR.filter(i => S.irat.has(i)).map(i => { const g = agg(R.filter(r => r.irat === i)); return [i, g.n, g.due, g.ok, rowsNR(S.cut).filter(x => x.irat === i).length, g.pagu, g.rAng]; });
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([h, ...rows]), 'Per IRAT');
    const hh = ['', 'Rencana', 'Ber-SP', 'Pagu', 'Pagu Ber-SP', 'Rekomendasi'];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([hh, ...window._rk.mrow.map(x => [x[0], x[1], x[2], x[3], x[4], x[5]])]), 'Per Bulan');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([hh, ...window._rk.rrow.map(x => [x[0], x[1], x[2], x[3], x[4], x[5]])]), 'Per Risiko');
    XLSX.writeFile(wb, 'Rekap_RPT_2027.xlsx');
  }


  /* ---------- Laporan cetak ---------- */
  V.laporan = (R, cut) => {
    const ir = IR.filter(i => S.irat.has(i));
    const NRL = rowsNR(cut);
    const row = (n, a, t) => `<tr class="${t ? 'tot' : ''}"><td><b>${n}</b></td><td class="n">${a.length}</td><td class="n">${rp(sum(a, r => r.pagu))}</td><td class="n">${a.filter(r => r.sp).length}</td><td class="n">${rp(sum(a.filter(r => r.sp), r => r.pagu))}</td><td class="n">${sum(a, r => r.rek)}</td></tr>`;
    const tbl = (t, keys, f) => `<h4>${t}</h4><div class="tw"><table><thead><tr><th>${t.replace('Rekap per ', '')}</th><th class="n">Jumlah Kegiatan</th><th class="n">Pagu Anggaran</th><th class="n">Ber-SP</th><th class="n">Pagu Ber-SP</th><th class="n">Rekomendasi</th></tr></thead><tbody>${keys.map(k => row(k, R.filter(r => f(r) === k))).join('')}${row('Total', R, 1)}</tbody></table></div>`;
    const html = `
      <div class="toolbar noprint"><span class="muted">Laporan mengikuti filter IRAT dan posisi bulan. Atur kertas ke A4 Lanskap saat mencetak.</span><span class="sp"></span><button type="button" class="btn pri" onclick="window.print()"><i class="bi bi-printer"></i>Cetak / Simpan PDF</button></div>
      <div class="card rpt-print">
        <div class="pr-head"><img src="assets/images/logo-esdm.jpg" alt="" height="54"><div><h2>Laporan Realisasi Rencana Pengawasan Tahunan (RPT) 2027</h2><p>Inspektorat Jenderal Kementerian ESDM · Posisi s.d. ${MF[cut - 1]} 2027 · Dicetak ${new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</p></div></div>
        <div class="pr-kpi"><div><b>${R.length}</b><span>Jumlah Kegiatan RPT</span></div><div><b>${rp(sum(R, r => r.pagu))}</b><span>Total Pagu Anggaran</span></div><div><b>${R.filter(r => r.sp).length}</b><span>Kegiatan Ber-SP</span></div><div><b>${NRL.length}</b><span>SP Non-RPT</span></div><div><b>${rp(sum(R.filter(r => r.sp), r => r.pagu))}</b><span>Pagu Ber-SP</span></div><div><b>${sum(R, r => r.rek)}</b><span>Total Rekomendasi</span></div></div>
        ${tbl('Rekap per IRAT', ir, r => r.irat)}
        ${tbl('Rekap per Jenis Pengawasan', JN, r => r.jenis)}
        ${tbl('Rekap per Level Risiko', ['Sangat Tinggi', 'Tinggi', 'Sedang', 'Rendah'], r => r.risiko)}
        ${tbl('Rekap per Bulan Mulai', MN.map((_, i) => i + 1), r => r.bs).replace(/<td><b>(\d+)<\/b>/g, (m, d) => `<td><b>${MF[d - 1]}</b>`)}
        ${ir.map(i => { const a = R.filter(r => r.irat === i); return `<div class="pbreak"><h4>Daftar Kegiatan ${i} — ${a.length} kegiatan · ${rp(sum(a, r => r.pagu))}</h4><div class="tw"><table class="dense"><thead><tr><th>No</th><th>Kode</th><th>Kegiatan</th><th>Jenis</th><th>Risiko</th><th>Jadwal</th><th class="n">Pagu (Rp)</th><th>Status</th><th>No. SP</th></tr></thead><tbody>${a.map((r, k) => `<tr><td>${k + 1}</td><td>${r.kode}</td><td>${esc(r.kegiatan)}<small>${esc(r.klien)}</small></td><td>${r.jenis}</td><td>${r.risiko}</td><td>${jd(r)}</td><td class="n">${f0(r.pagu)}</td><td>${r.st}</td><td>${esc(r.no)}</td></tr>`).join('')}<tr class="tot"><td colspan="6"><b>Subtotal ${i}</b> (${a.length} kegiatan)</td><td class="n"><b>${f0(sum(a, r => r.pagu))}</b></td><td colspan="2"></td></tr></tbody></table></div></div>`; }).join('')}
        <p class="muted" style="font-size:11px">Kegiatan terealisasi bila Nomor SP sudah terbit. Pagu = anggaran kegiatan pada RPT 2027.</p>
      </div>`;
    return { html, after() {} };
  };

  const NAV = [
    ['rpt', 'RPT 2027', 'clipboard-data', 'Rencana pengawasan: jumlah, risiko, jenis, pagu'],
    ['realisasi', 'Realisasi RPT', 'check2-square', 'Realisasi vs target: RPT, Non-RPT, RM, risiko tinggi, PNBP'],
    ['ringkasan', 'Ringkasan', 'speedometer2', 'Realisasi SP terhadap rencana pengawasan'],
    ['rekap', 'Rekap & Anggaran', 'table', 'Target vs realisasi per inspektorat'],
    ['analisis', 'Analisis', 'bar-chart-line', 'Capaian per jenis, GRC, sasaran, risiko'],
    ['data', 'Kegiatan & No. SP', 'list-check', 'Isi Nomor SP untuk menandai kegiatan terealisasi'],
    ['nonrpt', 'Non-RPT', 'plus-square-dotted', 'Penugasan ber-SP di luar RPT 2027'],
    ['database', 'Database', 'database', 'Basis data RPT, No. SP dan Non-RPT (tambah, ubah, hapus, ekspor)'],
    ['laporan', 'Laporan Cetak', 'printer', 'Laporan detail kegiatan dan pagu siap cetak'],
    ['impor', 'Impor & Kelola', 'cloud-arrow-up', 'Impor Excel, ekspor, cadangan']
  ];

  /* ---------- impor / ekspor ---------- */
  const hd = s => String(s == null ? '' : s).toLowerCase().replace(/\s+/g, ' ').trim();
  const mon = v => {
    if (v == null || v === '') return null;
    if (v instanceof Date) return v.getFullYear() === 2027 ? v.getMonth() + 1 : null;
    if (typeof v === 'number') return v >= 1 && v <= 12 ? v : null;
    const s = hd(v);
    const i = MN.findIndex(m => s.startsWith(m.toLowerCase()));
    if (i >= 0) return i + 1;
    const n = parseInt(s);
    return n >= 1 && n <= 12 ? n : null;
  };
  function parseSP(v) {
    const t = String(v);
    const n = t.split(/\n/).map(x => x.trim()).filter(Boolean)[0] || t;
    let m = null;
    let x;
    if ((x = t.match(/(\d{1,2})\s+(jan|feb|mar|apr|mei|jun|jul|agu|sep|okt|nov|des)[a-z]*\s+(\d{4})/i))) {
      if (x[3] === '2027') m = MN.findIndex(q => q.toLowerCase() === x[2].toLowerCase()) + 1;
    } else if ((x = t.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/))) {
      if (x[3] === '2027') m = +x[2];
    }
    return { n, m: m >= 1 && m <= 12 ? m : null };
  }
  const iratOf = v => IR.find(i => i.toLowerCase() === hd(v)) || null;
  const normJ = v => {
    const t = hd(v);
    return JN.find(j => j.toLowerCase() === t) || (t.startsWith('audit') ? 'Audit' : t === 'monitoring' ? 'Pemantauan' : '');
  };

  function importWB(wb) {
    const by = {};
    RPT_DATA.forEach(r => (by[r.kode] = by[r.kode] || []).push(r));
    let ok = 0, miss = 0, sh = 0, nr = 0;
    wb.SheetNames.forEach(n => {
      const a = XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1, defval: null, cellDates: true });
      let h = -1, kc, sc, ic, mc, gc, jc, rcCol;
      for (let i = 0; i < Math.min(a.length, 8) && h < 0; i++) {
        const c = (a[i] || []).map(hd);
        kc = c.findIndex(x => x === 'kode' || x === 'column 1');
        sc = c.findIndex(x => ['sp', 'no sp', 'no. sp', 'nomor sp'].includes(x));
        ic = c.findIndex(x => x === 'irat' || x === 'unit pengawas');
        mc = c.findIndex(x => /^(bulan|tanggal|tgl) sp$/.test(x));
        gc = c.findIndex(x => x === 'kegiatan pengawasan');
        jc = c.findIndex(x => x === 'jenis pengawasan');
        rcCol = c.findIndex(x => x === 'status rpt');
        if (kc >= 0 && sc >= 0) h = i;
      }
      if (h < 0) return;
      sh++;
      const seen = {};
      for (let i = h + 1; i < a.length; i++) {
        const k = String(a[i][kc] == null ? '' : a[i][kc]).trim();
        const v = String(a[i][sc] == null ? '' : a[i][sc]).trim();
        if (!/^IR/i.test(k) && rcCol >= 0 && /non/i.test(String(a[i][rcCol] || '')) && v && !/^(false|-|0|tidak)$/i.test(v)) {
          const ps = parseSP(v);
          const ir = ic >= 0 ? iratOf(a[i][ic]) : null;
          const kg = gc >= 0 ? String(a[i][gc] || '').trim() : '';
          if (ir && kg) {
            const id = 'NR~' + ir + '~' + ps.n;
            NR[id] = { id, irat: ir, keg: kg, jenis: jc >= 0 ? normJ(a[i][jc]) : '', n: ps.n, m: (mc >= 0 ? mon(a[i][mc]) : null) || ps.m || S.cut };
            nr++;
          }
          continue;
        }
        if (!/^IR/i.test(k)) continue;
        let c = by[k];
        if (!c) {
          if (v && !/^(false|-|0|tidak)$/i.test(v)) miss++;
          continue;
        }
        if (ic >= 0 && c.length > 1) {
          const m = c.filter(r => r.irat.toLowerCase() === hd(a[i][ic]));
          if (m.length) c = m;
        }
        const sk = k + '|' + (ic >= 0 ? hd(a[i][ic]) : '');
        const ix = seen[sk] = (seen[sk] == null ? 0 : seen[sk] + 1);
        if (!v || /^(false|-|0|tidak)$/i.test(v)) continue;
        let target = c[Math.min(ix, c.length - 1)];
        if (gc >= 0 && c.length > 1) {
          const kg = hd(a[i][gc]);
          const exact = c.find(r => hd(r.kegiatan) === kg);
          if (exact) target = exact;
        }
        const ps = parseSP(v);
        SP[target.id] = { n: ps.n, m: (mc >= 0 ? mon(a[i][mc]) : null) || ps.m || S.cut };
        ok++;
      }
    });
    save();
    return { ok, miss, sh, nr };
  }

  function bindImport() {
    const dz = $('#dz');
    const fi = $('#fi');
    if (!dz) return;
    dz.onclick = () => fi.click();
    ['dragover', 'dragenter'].forEach(e => dz.addEventListener(e, ev => { ev.preventDefault(); dz.classList.add('hv'); }));
    ['dragleave', 'drop'].forEach(e => dz.addEventListener(e, () => dz.classList.remove('hv')));
    dz.addEventListener('drop', ev => { ev.preventDefault(); doFile(ev.dataTransfer.files[0]); });
    fi.onchange = () => doFile(fi.files[0]);
    function doFile(f) {
      if (!f) return;
      const rd = new FileReader();
      rd.onload = e => {
        try {
          const r = importWB(XLSX.read(e.target.result, { type: 'array', cellDates: true }));
          $('#ir').innerHTML = `<div class="alert" style="margin:0;background:${r.ok ? '#ecfdf5' : '#fef2f2'};border-color:${r.ok ? '#a7f3d0' : '#fecaca'};color:#0f172a"><i class="bi bi-${r.ok ? 'check-circle' : 'x-circle'}"></i><div><b>${r.ok} Nomor SP diimpor</b> dari ${r.sh} sheet${r.nr ? ` · ${r.nr} Non-RPT` : ''}${r.miss ? ` · ${r.miss} kode tidak ditemukan di RPT` : ''}${r.sh ? '' : '<br>Tidak ada sheet dengan kolom “Kode” dan “SP”. Gunakan Ekspor sebagai template.'}</div></div>`;
          if (r.ok || r.nr) {
            toast('Impor berhasil');
            setTimeout(() => go('ringkasan'), 1300);
          }
        } catch (er) {
          $('#ir').innerHTML = '<div class="alert">Gagal membaca file: ' + esc(er.message) + '</div>';
        }
      };
      rd.readAsArrayBuffer(f);
    }
    $('#tpl').onclick = exportXLSX;
    $('#bk').onclick = () => dl(JSON.stringify({ v: 3, sp: SP, nr: NR }), 'backup-sp-rpt2027.json', 'application/json');
    $('#rs').onchange = e => {
      const f = e.target.files[0];
      if (!f) return;
      const rd = new FileReader();
      rd.onload = x => {
        try {
          const j = JSON.parse(x.target.result);
          if (typeof j !== 'object') throw 0;
          if (j.v === 3) { SP = j.sp || {}; NR = j.nr || {}; }
          else SP = j;
          save();
          toast('Data dipulihkan');
          render();
        } catch (er) {
          toast('File JSON tidak valid');
        }
      };
      rd.readAsText(f);
    };
    $('#sim').onclick = () => { DEMO = !DEMO; go('ringkasan'); };
    $('#rst').onclick = () => {
      if (confirm('Hapus SEMUA Nomor SP yang tersimpan di browser ini?')) {
        SP = {};
        NR = {};
        save();
        render();
      }
    };
  }

  function dl(c, n, t) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([c], { type: t }));
    a.download = n;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 500);
  }

  function exportXLSX() {
    const h = ['Kode', 'IRAT', 'Kegiatan Pengawasan', 'Jenis Pengawasan', 'Jadwal Rencana', 'Pagu RM', 'Status', 'SP', 'Bulan SP (1-12)', 'Status RPT'];
    const R = enrich(S.cut);
    const ws = XLSX.utils.aoa_to_sheet([h, ...R.map(r => [r.kode, r.irat, r.kegiatan, r.jenis, jd(r), r.pagu, r.st, SP[r.id] ? SP[r.id].n : '', SP[r.id] ? SP[r.id].m || '' : '', 'RPT'])]);
    ws['!cols'] = [16, 9, 70, 18, 12, 16, 16, 32, 14, 12].map(w => ({ wch: w }));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Realisasi SP');
    const w2 = XLSX.utils.aoa_to_sheet([['Kode', 'Kegiatan Pengawasan', 'Unit Pengawas', 'Jenis Pengawasan', 'SP', 'Bulan SP (1-12)', 'Status RPT'], ...Object.values(NR).map(x => ['', x.keg, x.irat, x.jenis || '', x.n, x.m || '', 'Non RPT'])]);
    w2['!cols'] = [8, 70, 12, 18, 32, 12, 12].map(w => ({ wch: w }));
    XLSX.utils.book_append_sheet(wb, w2, 'Non RPT');
    XLSX.writeFile(wb, 'Realisasi_SP_RPT_2027.xlsx');
  }

  /* ---------- modal ---------- */
  function editRec(id) {
    const r = RPT_DATA.find(x => x.id === id);
    const x = SP[id] || {};
    const d = $('#dlg');
    d.innerHTML = `
      <form method="dialog" id="ef">
        <div class="dh">
          <div>
            <h2>${esc(r.kegiatan)}</h2>
            <p>${r.irat} · ${r.kode} · ${r.jenis} · jadwal ${jd(r)} 2027 · pagu ${rp(r.anggaran)}<br>${esc(r.klien)}</p>
          </div>
          <button type="button" class="dh-x" aria-label="Tutup"><i class="bi bi-x-lg"></i></button>
        </div>
        <div class="db">
          <label>Nomor SP / Surat Tugas
            <input type="text" name="n" value="${esc(x.n || '')}" placeholder="mis. 41.Pr/PW.02/IJN.I/2027" autofocus>
          </label>
          <label>Bulan SP terbit
            <select name="m">
              <option value="">Otomatis (bulan posisi)</option>
              ${MF.map((m, i) => `<option value="${i + 1}" ${x.m == i + 1 ? 'selected' : ''}>${m} 2027</option>`).join('')}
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
      if (v === 'del') delete SP[id];
      else if (v === 'ok') {
        const f = new FormData($('#ef'));
        const n = (f.get('n') || '').trim();
        if (n) SP[id] = { n, m: +f.get('m') || S.cut };
        else delete SP[id];
      } else return;
      save();
      toast('Tersimpan');
      setTimeout(render, 0);
    };
  }

  function editNR(id) {
    const x = id ? (NR[id] || {}) : {};
    const d = $('#dlg');
    d.innerHTML = `
      <form method="dialog" id="ef">
        <div class="dh">
          <div>
            <h2>${id ? 'Ubah' : 'Tambah'} Penugasan Non-RPT</h2>
            <p>Penugasan yang sudah ber-SP tetapi tidak tercantum di RPT 2027</p>
          </div>
          <button type="button" class="dh-x" aria-label="Tutup"><i class="bi bi-x-lg"></i></button>
        </div>
        <div class="db">
          <label>Unit pengawas<select name="irat">${IR.map(i => `<option ${x.irat === i ? 'selected' : ''}>${i}</option>`).join('')}</select></label>
          <label>Judul / Kegiatan<input type="text" name="keg" required value="${esc(x.keg || '')}"></label>
          <label>Jenis pengawasan<select name="jenis"><option value="">–</option>${JN.map(j => `<option ${x.jenis === j ? 'selected' : ''}>${j}</option>`).join('')}</select></label>
          <label>Nomor SP<input type="text" name="n" required value="${esc(x.n || '')}"></label>
          <label>Bulan SP terbit<select name="m">${MF.map((m, i) => `<option value="${i + 1}" ${(x.m || S.cut) == i + 1 ? 'selected' : ''}>${m} 2027</option>`).join('')}</select></label>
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
      if (v === 'del') delete NR[id];
      else if (v === 'ok') {
        const f = new FormData($('#ef'));
        const k = id || 'NR~' + Date.now();
        NR[k] = { id: k, irat: f.get('irat'), keg: f.get('keg').trim(), jenis: f.get('jenis'), n: f.get('n').trim(), m: +f.get('m') };
      } else return;
      save();
      toast('Tersimpan');
      setTimeout(render, 0);
    };
  }

  /* ---------- shell ---------- */
  function go(v) {
    S.view = v;
    S.page = 1;
    location.hash = v;
    if (isMobile()) {
      document.body.classList.remove('nav');
      syncSidebar();
    }
    render();
  }

  function render() {
    if (!V[S.view]) S.view = 'rpt';
    const cut = S.cut;
    const R = rowsF(cut);
    const meta = NAV.find(n => n[0] === S.view);
    const A = agg(enrich(12));
    const nrCount = rowsNR(cut).length;

    $('#pt').textContent = meta[1];
    $('#ps').textContent = meta[3] + ' · RPT Tahun 2027';

    $('#nav').innerHTML = NAV.map(n => {
      let badge = '';
      if (n[0] === 'data') badge = `<span class="nav-badge">${A.ok}/${A.n}</span>`;
      else if (n[0] === 'nonrpt' && nrCount) badge = `<span class="nav-badge">${nrCount}</span>`;
      return `<a href="#${n[0]}" data-v="${n[0]}" class="${S.view === n[0] ? 'on' : ''}"><i class="bi bi-${n[2]}"></i><span class="nav-txt">${n[1]}</span>${badge}</a>`;
    }).join('');

    $('#cut').innerHTML = MF.map((m, i) => `<option value="${i + 1}" ${cut === i + 1 ? 'selected' : ''}>${m} 2027</option>`).join('');

    $('#chips').innerHTML =
      `<span class="chips-label">Unit:</span>` +
      `<button type="button" class="chip all ${S.irat.size === 5 ? 'on' : ''}" data-all="1">Semua IRAT</button>` +
      IR.map((i, k) => `<button type="button" class="chip ${S.irat.has(i) ? 'on' : ''}" data-ir="${i}"><i style="background:${COL[k]}"></i>${i}</button>`).join('') +
      `<span class="chips-count">${R.length} dari ${RPT_DATA.length} kegiatan</span>`;

    $('#simTag').innerHTML = DEMO ? '<span class="tag"><i class="bi bi-magic"></i> MODE CONTOH</span>' : '';

    $('#banner').innerHTML = DEMO
      ? `<div class="alert sim"><i class="bi bi-exclamation-diamond"></i><div><b>Mode contoh aktif.</b> Nomor “DEMO/…” hanyalah ilustrasi tampilan, bukan data nyata. Matikan di menu <a href="#impor" style="font-weight:700">Impor &amp; Kelola</a>.</div></div>`
      : (!A.ok && S.view !== 'impor' && S.view !== 'rpt' && S.view !== 'database' && S.view !== 'laporan'
        ? `<div class="alert"><i class="bi bi-info-circle"></i><div><b>Belum ada Nomor SP tercatat.</b> Wajar sebelum 2027: seluruh rencana (${RPT_DATA.length} kegiatan) sudah termuat sebagai target. Begitu No. SP diisi di menu <a href="#data" style="font-weight:700">Kegiatan &amp; No. SP</a> atau diimpor dari Excel, kegiatan otomatis berstatus <b>Terealisasi</b>.</div></div>`
        : '');

    Object.values(CH).forEach(c => c.destroy());
    CH = {};
    const y = scrollY;
    const canShowEmpty = R.length || ['impor', 'nonrpt', 'database'].includes(S.view);
    const v = V[S.view](R, cut);
    $('#view').innerHTML = canShowEmpty
      ? v.html
      : `<div class="card empty"><p style="margin:0 0 12px">Pilih minimal satu IRAT pada filter di atas untuk menampilkan data.</p><button type="button" class="btn pri sm" data-all-reset>Tampilkan Semua IRAT</button></div>`;
    if (canShowEmpty) v.after();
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
      const v = e.value.trim();
      const id = e.dataset.sp;
      if (v) SP[id] = { n: v, m: (SP[id] && SP[id].m) || S.cut };
      else delete SP[id];
      save();
      render();
    });
    const bm = $('#bm'); if (bm) bm.onchange = () => { S.bm = bm.value; render(); };
    const q = $('#q');
    if (q) {
      q.oninput = () => {
        S.q = q.value;
        S.page = 1;
        clearTimeout(q._t);
        q._t = setTimeout(() => {
          render();
          const n = $('#q');
          if (n) {
            n.focus();
            n.setSelectionRange(n.value.length, n.value.length);
          }
        }, 250);
      };
      if ($('#fj')) $('#fj').onchange = e => { S.fj = e.target.value; S.page = 1; render(); };
      if ($('#fs')) $('#fs').onchange = e => { S.fs = e.target.value; S.page = 1; render(); };
    }
  }

  document.addEventListener('click', e => {
    const a = e.target.closest('#nav a');
    if (a) {
      e.preventDefault();
      go(a.dataset.v);
    }
    const c = e.target.closest('.chip');
    if (c) {
      if (c.dataset.all) S.irat = new Set(S.irat.size === 5 ? [] : IR);
      else {
        const i = c.dataset.ir;
        S.irat.has(i) ? S.irat.delete(i) : S.irat.add(i);
      }
      S.page = 1;
      render();
    }
  });

  addEventListener('hashchange', () => {
    const h = location.hash.slice(1);
    if (h && h !== S.view && V[h]) {
      S.view = h;
      render();
    }
  });

  addEventListener('keydown', e => {
    if (e.key === 'Escape' && isMobile() && document.body.classList.contains('nav')) {
      closeSidebar();
    }
  });

  addEventListener('resize', () => {
    syncSidebar();
  });

  $('#cut').onchange = e => { S.cut = +e.target.value; render(); };
  $('#tg').onclick = toggleSidebar;
  $('#sbClose').onclick = closeSidebar;
  $('#scrim').onclick = closeSidebar;
  $('#dlg').addEventListener('click', e => { if (e.target.id === 'dlg') e.target.close(); });

  syncSidebar();
  render();
})();
