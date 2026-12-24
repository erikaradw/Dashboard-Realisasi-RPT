/* Excel: satu-satunya pembuat workbook RPT (ExcelJS) dan pembaca hasil isian (baris dari SheetJS).
   Kolom dicocokkan lewat NAMA header, bukan posisi, sehingga urutan boleh diubah pengguna. */
window.RPTExcel = (() => {
  const IR = ['IRAT I', 'IRAT II', 'IRAT III', 'IRAT IV', 'IRAT V'];
  const MF = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  const JENIS = ['Audit', 'Reviu', 'Evaluasi', 'Pemantauan', 'Pengawasan Lainnya'];
  const PROSES = ['Governance', 'Risk Management', 'Compliance', 'GRC', 'All Process'];
  const LEVEL = ['High Impact - High Risk', 'Low Impact - High Risk', 'High Impact - Low Risk', 'Low Impact - Low Risk', 'Sangat Tinggi', 'Tinggi', 'Sedang', 'Rendah'];
  const RISIKO = ['Sangat Tinggi', 'Tinggi', 'Sedang', 'Rendah'];

  /* [header, field, lebar] */
  const COLS = [
    ['ID', 'id', 14], ['Kode', 'kode', 15], ['IRAT', 'irat', 9], ['Bulan', 'bulan', 11],
    ['Kegiatan Pengawasan', 'kegiatan', 46], ['No. SP', 'sp', 28], ['Bulan SP', 'bulanSp', 12],
    ['Sekuen Proses Bisnis', 'sekuen', 20], ['Sasaran Pengawasan', 'sasaran', 20], ['Tujuan', 'tujuan', 44],
    ['Konsideran', 'konsideran', 40], ['Klien Pengawasan', 'klien', 26], ['Anggaran PNBP', 'pnbp', 16],
    ['Anggaran RM', 'rm', 16], ['Total Pagu', 'total', 16], ['Sumber', 'sumber', 11],
    ['Timeline', 'timeline', 18], ['Bulan Mulai', 'bs', 12], ['Bulan Selesai', 'be', 13], ['Personel', 'personel', 18],
    ['Jenis Pengawasan', 'jenis', 19], ['Jenis Asli', 'jenisAsli', 19], ['Proses', 'proses', 17],
    ['Level Risiko', 'levelRisiko', 23], ['Risiko', 'risiko', 14], ['Indikator Pengawasan', 'indikator', 34],
    ['Rekomendasi', 'rek', 13], ['Lanjutan', 'lanjutan', 10]
  ];
  const NR_COLS = [['ID', 14], ['IRAT', 10], ['Kegiatan Non-RPT', 60], ['Jenis Pengawasan', 20], ['Nomor SP', 30], ['Bulan SP', 14]];
  const LETTER = i => (i >= 26 ? String.fromCharCode(64 + Math.floor(i / 26)) : '') + String.fromCharCode(65 + (i % 26));
  const COL = Object.fromEntries(COLS.map((c, i) => [c[1], LETTER(i)]));
  const SPARE = 100; // baris kosong siap isi

  /* Nilai satu kegiatan seperti yang tertulis di sheet Database */
  const record = (r, sp) => ({
    id: r.id, kode: r.kode, irat: r.irat, bulan: MF[r.bs - 1], kegiatan: r.kegiatan,
    sp: sp ? sp.n : '', bulanSp: sp && sp.m ? MF[sp.m - 1] : '',
    sekuen: r.sekuen, sasaran: r.sasaranAsli || r.sasaran, tujuan: r.tujuan, konsideran: r.konsideran,
    klien: r.klien, pnbp: r.pnbp || 0, rm: r.rm || 0, total: (r.pnbp || 0) + (r.rm || 0), sumber: r.sumber,
    timeline: r.timeline, bs: r.bs, be: r.be, personel: r.personel || (r.tim || []).join(', '),
    jenis: r.jenis, jenisAsli: r.jenisAsli || r.jenis, proses: r.proses, levelRisiko: r.levelRisiko || r.risiko,
    risiko: r.risiko, indikator: r.indikator, rek: r.rek || 0, lanjutan: r.isContinuation ? 'Ya' : 'Tidak'
  });

  /* ---------- Tulis ---------- */
  const argb = hex => 'FF' + hex.replace('#', '').toUpperCase();
  const fill = hex => ({ type: 'pattern', pattern: 'solid', fgColor: { argb: argb(hex) } });
  const line = hex => { const s = { style: 'thin', color: { argb: argb(hex) } }; return { top: s, left: s, bottom: s, right: s }; };
  function paint(cell, o) {
    cell.font = Object.assign({ name: 'Calibri', size: 10, color: { argb: argb(o.color || '#1e293b') } }, o.bold ? { bold: true } : {}, o.size ? { size: o.size } : {});
    if (o.bg) cell.fill = fill(o.bg);
    if (o.border) cell.border = line(o.border);
    cell.alignment = { vertical: o.v || 'top', horizontal: o.h || 'left', wrapText: true };
    if (o.fmt) cell.numFmt = o.fmt;
  }
  const lines = (text, width) => String(text || '').split('\n').reduce((n, s) => n + Math.max(1, Math.ceil(s.length / (width * 1.05))), 0);

  function addGuide(wb, years) {
    const ws = wb.addWorksheet('Petunjuk', { pageSetup: { orientation: 'landscape', paperSize: 9, fitToPage: true, fitToWidth: 1, fitToHeight: 0 } });
    ws.columns = [{ width: 4 }, { width: 110 }];
    const y = years[0];
    const rows = [
      `Cara mengisi RPT ${years.join(' & ')} di Google Sheets atau Excel`,
      `Unggah file ini ke Google Drive, klik kanan, lalu "Buka dengan > Google Spreadsheet".`,
      `Isi hanya di tab Database_RPT_${y} dan Non_RPT_${y}. Tab Template dan Rekap terisi otomatis dari sana.`,
      'Kegiatan dianggap terealisasi bila kolom No. SP terisi. Pilih Bulan SP dari daftar.',
      'Kegiatan baru: isi baris kosong paling bawah, kosongkan kolom ID. IRAT dan Kegiatan Pengawasan wajib diisi.',
      'Jangan mengubah isi kolom ID dan jangan mengganti nama kolom atau nama tab.',
      'Sel No. SP yang dikosongkan TIDAK menghapus SP di aplikasi. Untuk menghapus, ketik HAPUS.',
      'Menghapus baris di sheet tidak menghapus kegiatan di aplikasi. Hapus lewat menu Database.',
      'Selesai mengisi: File > Download > Microsoft Excel (.xlsx), lalu di aplikasi buka menu Impor & Kelola.',
      'Aplikasi menampilkan ringkasan perubahan dulu. Data baru tersimpan setelah Anda menekan Terapkan.'
    ];
    rows.forEach((t, i) => {
      const row = ws.addRow(i ? [i, t] : [t]);
      if (!i) { ws.mergeCells('A1:B1'); paint(row.getCell(1), { bg: '#4c8c7c', color: '#ffffff', bold: true, size: 14, v: 'middle' }); row.height = 30; return; }
      paint(row.getCell(1), { h: 'center', border: '#cbd5a1', bg: '#ffffd6', bold: true });
      paint(row.getCell(2), { border: '#cbd5a1' });
      row.height = 20;
    });
  }

  function addDatabase(wb, d) {
    const name = `Database_RPT_${d.year}`;
    const ws = wb.addWorksheet(name, { views: [{ state: 'frozen', xSplit: 5, ySplit: 1 }] });
    ws.columns = COLS.map(c => ({ header: c[0], width: c[2] }));
    ws.getRow(1).height = 30;
    ws.getRow(1).eachCell((c, i) => paint(c, { bg: ['sp', 'bulanSp'].includes(COLS[i - 1][1]) ? '#ffe033' : '#99cc00', bold: true, border: '#82ad00', h: 'center', v: 'middle' }));
    const total = d.rows.length + SPARE;
    for (let i = 0; i < total; i++) {
      const n = i + 2, r = d.rows[i], rec = r ? record(r, d.sp[r.id]) : null;
      const row = ws.getRow(n);
      COLS.forEach(([, f], k) => {
        const cell = row.getCell(k + 1);
        let v = rec ? rec[f] : null;
        if (f === 'bulan') v = { formula: `IF(${COL.bs}${n}="","",CHOOSE(${COL.bs}${n},${MF.map(m => `"${m}"`).join(',')}))`, result: rec ? rec.bulan : '' };
        if (f === 'total') v = { formula: `IF(AND(${COL.pnbp}${n}="",${COL.rm}${n}=""),"",N(${COL.pnbp}${n})+N(${COL.rm}${n}))`, result: rec ? rec.total : '' };
        cell.value = v === '' ? null : v;
        const input = f === 'sp' || f === 'bulanSp';
        const auto = f === 'id' || f === 'bulan' || f === 'total';
        paint(cell, { border: '#d9dfc0', bg: input ? '#fffbe0' : auto ? '#f1f5f9' : null, color: f === 'id' ? '#94a3b8' : null,
          fmt: ['pnbp', 'rm', 'total'].includes(f) ? '#,##0' : ['sp', 'kode'].includes(f) ? '@' : null });
      });
      const list = (f, values, strict) => {
        row.getCell(COLS.findIndex(c => c[1] === f) + 1).dataValidation = { type: 'list', allowBlank: true, showErrorMessage: strict, formulae: [`"${values.join(',')}"`] };
      };
      list('irat', IR, true); list('bulanSp', MF, true); list('jenis', JENIS, true); list('proses', PROSES, false);
      list('levelRisiko', LEVEL, false); list('risiko', RISIKO, true); list('lanjutan', ['Ya', 'Tidak'], true);
      ['bs', 'be'].forEach(f => { row.getCell(COLS.findIndex(c => c[1] === f) + 1).dataValidation = { type: 'whole', allowBlank: true, showErrorMessage: true, operator: 'between', formulae: [1, 12] }; });
    }
    ws.autoFilter = `A1:${LETTER(COLS.length - 1)}1`;
    return name;
  }

  function addNonRpt(wb, d) {
    const ws = wb.addWorksheet(`Non_RPT_${d.year}`, { views: [{ state: 'frozen', ySplit: 1 }] });
    ws.columns = NR_COLS.map(c => ({ header: c[0], width: c[1] }));
    ws.getRow(1).eachCell(c => paint(c, { bg: '#99cc00', bold: true, border: '#82ad00', h: 'center', v: 'middle' }));
    for (let i = 0; i < d.nr.length + SPARE; i++) {
      const x = d.nr[i], row = ws.getRow(i + 2);
      const v = x ? [x.id, x.irat, x.keg, x.jenis, x.n, x.m ? MF[x.m - 1] : ''] : [];
      NR_COLS.forEach((_, k) => {
        row.getCell(k + 1).value = v[k] || null;
        paint(row.getCell(k + 1), { border: '#d9dfc0', bg: k ? null : '#f1f5f9', color: k ? null : '#94a3b8', fmt: k === 4 ? '@' : null });
      });
      row.getCell(2).dataValidation = { type: 'list', allowBlank: true, showErrorMessage: true, formulae: [`"${IR.join(',')}"`] };
      row.getCell(4).dataValidation = { type: 'list', allowBlank: true, showErrorMessage: false, formulae: [`"${JENIS.join(',')}"`] };
      row.getCell(6).dataValidation = { type: 'list', allowBlank: true, showErrorMessage: true, formulae: [`"${MF.join(',')}"`] };
    }
  }

  /* Tampilan resmi PPT/Canva: 2 blok per kegiatan, sel merujuk ke sheet Database */
  function addTemplate(wb, d, dbName) {
    const widths = [18, 34, 18, 20, 40, 34, 24, 34];
    const ws = wb.addWorksheet(`Template RPT ${d.year}`, {
      views: [{ showGridLines: false }],
      pageSetup: { orientation: 'landscape', paperSize: 9, fitToPage: true, fitToWidth: 1, fitToHeight: 0, margins: { left: .3, right: .3, top: .4, bottom: .4, header: .2, footer: .2 } }
    });
    ws.columns = widths.map(width => ({ width }));
    let n = 0;
    const next = h => { const row = ws.getRow(++n); if (h) row.height = h; return row; };
    const band = (text, o, h) => { const row = next(h); ws.mergeCells(n, 1, n, 8); row.getCell(1).value = text; paint(row.getCell(1), Object.assign({ bold: true, v: 'middle' }, o)); };
    const head = (row, c, text) => { row.getCell(c).value = text; paint(row.getCell(c), { bg: '#99cc00', bold: true, border: '#82ad00', h: 'center', v: 'middle' }); };
    band(`RENCANA PENGAWASAN TAHUNAN ${d.year} — INSPEKTORAT JENDERAL KESDM`, { bg: '#4c8c7c', color: '#ffffff', size: 14 }, 30);
    next(6);
    const index = new Map(d.rows.map((r, i) => [r.id, i + 2]));
    const ref = (f, row, result, number) => {
      const a = `'${dbName}'!${COL[f]}${row}`;
      return { formula: number ? `IF(N(${a})=0,"",${a})` : `${a}&""`, result: number ? (result || '') : String(result == null ? '' : result) };
    };
    const body = (row, c, value, o) => { row.getCell(c).value = value; paint(row.getCell(c), Object.assign({ bg: '#ffffd6', border: '#cbd5a1' }, o)); };
    let month = 0;
    [...d.rows].sort((a, b) => a.bs - b.bs).forEach(r => {
      const i = index.get(r.id), x = record(r, d.sp[r.id]);
      if (r.bs !== month) { month = r.bs; band(`${MF[month - 1]} ${d.year}`, { bg: '#ffe033', size: 11 }, 20); }
      let row = next(28);
      ['Kode', 'Kegiatan Pengawasan', 'Sekuen Proses Bisnis', 'Sasaran Pengawasan', 'Tujuan', 'Konsideran', 'Klien Pengawasan', 'No. SP'].forEach((t, k) => head(row, k + 1, t));
      row = next();
      const keys = ['kode', 'kegiatan', 'sekuen', 'sasaran', 'tujuan', 'konsideran', 'klien', 'sp'];
      keys.forEach((f, k) => body(row, k + 1, ref(f, i, x[f]), { bold: f === 'kode' || f === 'sp', h: f === 'sp' || f === 'klien' ? 'center' : 'left' }));
      row.height = Math.min(220, Math.max(30, ...keys.map((f, k) => lines(x[f], widths[k]) * 13.5 + 6)));
      row = next(18); head(row, 1, 'Anggaran'); head(row, 2, '');
      const sub = ['Timeline', 'Personel', 'Jenis Pengawasan', 'Proses', 'Level Risiko', 'Indikator Pengawasan'];
      sub.forEach((t, k) => head(row, k + 3, t));
      const h2 = n;
      row = next(18); head(row, 1, 'PNBP'); head(row, 2, 'RM');
      for (let c = 3; c <= 8; c++) { head(row, c, ''); ws.mergeCells(h2, c, h2 + 1, c); }
      ws.mergeCells(h2, 1, h2, 2);
      row = next();
      body(row, 1, ref('pnbp', i, x.pnbp, true), { h: 'right', fmt: '#,##0' });
      body(row, 2, ref('rm', i, x.rm, true), { h: 'right', fmt: '#,##0' });
      ['timeline', 'personel', 'jenisAsli', 'proses', 'levelRisiko', 'indikator'].forEach((f, k) => body(row, k + 3, ref(f, i, x[f]), { h: 'center' }));
      row.height = Math.max(30, lines(x.indikator, widths[7]) * 13.5 + 6);
      next(8);
    });
  }

  function addRekap(wb, d, dbName) {
    const ws = wb.addWorksheet(`Rekap ${d.year}`, { views: [{ showGridLines: false }] });
    ws.columns = [16, 12, 14, 12, 12, 18, 18, 18, 18].map(width => ({ width }));
    const last = d.rows.length + SPARE + 1;
    const rg = f => `'${dbName}'!$${COL[f]}$2:$${COL[f]}$${last}`;
    const nr = c => `'Non_RPT_${d.year}'!$${c}$2:$${c}$${d.nr.length + SPARE + 1}`;
    const main = d.rows.filter(r => !r.isContinuation);
    const has = r => Boolean(d.sp[r.id]);
    const sum = (a, f) => a.reduce((s, r) => s + (r[f] || 0), 0);
    const title = ws.getRow(1); title.getCell(1).value = `REKAP RPT ${d.year}`; paint(title.getCell(1), { bold: true, size: 14, color: '#072f4a' }); ws.mergeCells('A1:I1'); title.height = 24;
    ws.getCell('A2').value = 'Posisi s.d. bulan (1-12)'; ws.mergeCells('A2:B2'); paint(ws.getCell('A2'), { bold: true });
    ws.getCell('C2').value = d.cut; paint(ws.getCell('C2'), { bg: '#ffe033', bold: true, h: 'center', border: '#d4b800' });
    ws.getCell('C2').dataValidation = { type: 'whole', operator: 'between', formulae: [1, 12], showErrorMessage: true };
    let n = 3;
    const table = (header, items) => {
      n++;
      header.forEach((t, k) => { const c = ws.getCell(n, k + 1); c.value = t; paint(c, { bg: '#99cc00', bold: true, border: '#82ad00', h: 'center', v: 'middle' }); });
      const first = ++n;
      items.forEach(values => { values.forEach((v, k) => { const c = ws.getCell(n, k + 1); c.value = v; paint(c, { border: '#cbd5a1', h: k ? 'right' : 'left', fmt: k ? '#,##0' : null }); }); n++; });
      header.forEach((_, k) => {
        const c = ws.getCell(n, k + 1), L = LETTER(k);
        c.value = k ? { formula: `SUM(${L}${first}:${L}${n - 1})`, result: items.reduce((s, v) => s + (v[k].result || 0), 0) } : 'TOTAL';
        paint(c, { border: '#cbd5a1', bg: '#f1f5f9', bold: true, h: k ? 'right' : 'left', fmt: k ? '#,##0' : null });
      });
      n++;
    };
    const f = (formula, result) => ({ formula, result });
    table(['Unit', 'Rencana', 'Target s.d. bulan', 'SP RPT', 'Non-RPT', 'Pagu RM', 'Pagu PNBP', 'Total Pagu', 'Pagu Ber-SP'], IR.map(i => {
      const a = main.filter(r => r.irat === i), q = `${rg('irat')},"${i}",${rg('lanjutan')},"Tidak"`;
      return [i, f(`COUNTIFS(${q})`, a.length), f(`COUNTIFS(${q},${rg('bs')},"<="&$C$2)`, a.filter(r => r.bs <= d.cut).length),
        f(`COUNTIFS(${q},${rg('sp')},"<>")`, a.filter(has).length),
        f(`COUNTIFS(${nr('B')},"${i}",${nr('E')},"<>")`, d.nr.filter(x => x.irat === i).length),
        f(`SUMIFS(${rg('rm')},${q})`, sum(a, 'rm')), f(`SUMIFS(${rg('pnbp')},${q})`, sum(a, 'pnbp')),
        f(`SUMIFS(${rg('total')},${q})`, sum(a, 'rm') + sum(a, 'pnbp')),
        f(`SUMIFS(${rg('total')},${q},${rg('sp')},"<>")`, sum(a.filter(has), 'rm') + sum(a.filter(has), 'pnbp'))];
    }));
    table(['Bulan', 'Rencana', 'Ber-SP', 'Pagu RM', 'Pagu PNBP'], MF.map((m, k) => {
      const a = main.filter(r => r.bs === k + 1), q = `${rg('bs')},${k + 1},${rg('lanjutan')},"Tidak"`;
      return [m, f(`COUNTIFS(${q})`, a.length), f(`COUNTIFS(${q},${rg('sp')},"<>")`, a.filter(has).length),
        f(`SUMIFS(${rg('rm')},${q})`, sum(a, 'rm')), f(`SUMIFS(${rg('pnbp')},${q})`, sum(a, 'pnbp'))];
    }));
  }

  /* datasets: [{year, rows, sp:{id:{n,m}}, nr:[], cut}] */
  function build(ExcelJS, datasets) {
    const wb = new ExcelJS.Workbook();
    wb.creator = 'Dashboard RPT Itjen KESDM';
    wb.calcProperties.fullCalcOnLoad = true;
    addGuide(wb, datasets.map(d => d.year));
    datasets.forEach(d => {
      const dbName = `Database_RPT_${d.year}`;
      addTemplate(wb, d, dbName);
      addDatabase(wb, d);
      addNonRpt(wb, d);
      addRekap(wb, d, dbName);
    });
    return wb;
  }

  /* ---------- Baca ---------- */
  const key = s => String(s == null ? '' : s).toLowerCase().replace(/\s+/g, ' ').trim();
  const text = v => String(v == null ? '' : v).replace(/\r\n/g, '\n').trim();

  /* Tabel (array of arrays) -> [{line, field:value}] hanya untuk kolom yang ada di file */
  function readTable(aoa, headers) {
    const head = (aoa[0] || []).map(key);
    const map = headers.map(([h, f]) => [head.indexOf(key(h)), f]).filter(x => x[0] >= 0);
    return aoa.slice(1).map((row, i) => Object.assign({ line: i + 2 }, Object.fromEntries(map.map(([c, f]) => [f, text(row[c])]))));
  }
  const readDatabase = aoa => readTable(aoa, COLS.map(c => [c[0], c[1]]));
  const readNonRpt = aoa => readTable(aoa, [['ID', 'id'], ['IRAT', 'irat'], ['Kegiatan Non-RPT', 'keg'], ['Jenis Pengawasan', 'jenis'], ['Nomor SP', 'n'], ['Bulan SP', 'm'], ['Bulan SP (1-12)', 'm']]);

  return { build, record, readDatabase, readNonRpt, IR, MF };
})();
