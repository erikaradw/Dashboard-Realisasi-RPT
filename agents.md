# AGENTS.md — Panduan Kerja Agen & Developer

Dokumen ini menjadi referensi operasional bagi AI agent maupun developer yang memelihara dan mengembangkan **Dashboard Realisasi RPT 2026 & 2027 — Itjen KESDM**.

---

## 1. Peta Struktur Proyek

```text
dashboard-rpt-2027/
├── index.html                  # Shell HTML utama, topbar (Year Switcher + Cutoff), sidebar, dialog, script loader
├── README.md                   # Ringkasan penggunaan cepat untuk end-user
├── prd.md                      # Product Requirements Document (v2.0)
├── agents.md                   # Panduan agen & developer (file ini)
├── skills.md                   # Katalog SOP/skill teknis pemeliharaan sistem
├── design.md                   # Spesifikasi design system, warna, tipografi, komponen, print
├── assets/
│   ├── css/style.css           # Seluruh styling aplikasi (dashboard + Template RPT PPT/Canva + Print)
│   ├── js/excel.js             # Pembuat workbook & pembaca file isian
│   ├── js/app.js               # Logika state multi-tahun, kalkulasi, chart, CRUD DB, template view, impor & unduh Excel
│   ├── images/logo-esdm.jpg    # Logo resmi Kementerian ESDM
│   └── vendor/
│       ├── bootstrap-icons.min.css
│       ├── chart.umd.js        # Chart.js v4
│       └── xlsx.full.min.js    # SheetJS CE untuk baca/tulis Excel (.xlsx / .csv)
├── data/
│   ├── rpt-data.js             # Dataset rencana RPT 2027 (IRAT I–V) — variabel global `RPT_DATA`
│   └── rpt-2026-data.js        # Dataset rencana RPT 2026 (Inspektorat I, 48 utama + 3 lanjutan) — variabel global `RPT_2026_DATA`
```

---

## 2. Arsitektur State & Penyimpanan

Jangan mencampur data antar tahun! Semua state runtime dikelola di dalam IIFE pada `assets/js/app.js`:

- `YEARS = [2026, 2027]`
- `S.year`: Tahun aktif (`2026` atau `2027`).
- **Namespace `localStorage` per tahun**:
  - Tahun `2027`: `rpt27.sp.v3`, `rpt27.nonrpt.v1`, `rpt27.db.v1` *(dipertahankan agar backward-compatible dengan data lama pengguna!)*
  - Tahun `2026`: `rpt26.sp.v1`, `rpt26.nonrpt.v1`, `rpt26.db.v1`
- **Konfigurasi UI**: `rpt.ui.v4`.

---

## 3. Aturan Skema Data RPT

Setiap objek kegiatan di `RPT_2026_DATA` / `RPT_DATA` dinormalisasi ke atribut berikut saat dimuat:

| Field | Tipe | Keterangan |
|---|---|---|
| `id` | `string` | Identifier unik internal (mis. `2026~IR1-RV-B01-1` atau `II~IR1-RV-B01-1`) |
| `kode` | `string` | Kode pengawasan resmi (boleh kosong pada baris `isContinuation: true`) |
| `irat` | `string` | `IRAT I` s.d. `IRAT V` |
| `kegiatan` | `string` | Judul lengkap kegiatan pengawasan |
| `sekuen` | `string` | Sekuen Proses Bisnis (`Perencanaan`, `Pelaksanaan`, `Pengawasan`, `Pertanggungjawaban`, `All Process`) |
| `sasaran` / `sasaranAsli` | `string` | Sasaran Pengawasan (mis. `Kinerja Organisasi`, `Pengawasan PN`, `Optimalisasi PNBP`) |
| `tujuan` | `string` | Uraian tujuan pengawasan |
| `konsideran` | `string` | Dasar hukum / alasan / konsideran pengawasan |
| `klien` | `string` | Klien / objek pengawasan |
| `pnbp` | `number` | Pagu anggaran sumber PNBP (Rp) |
| `rm` | `number` | Pagu anggaran sumber RM (Rp) |
| `anggaran` | `number` | Total pagu (`pnbp + rm`) |
| `sumber` | `string` | Sumber utama (`PNBP`, `RM`, atau `RM + PNBP`) |
| `timeline` | `string` | String jadwal asli (mis. `B01/M2 - B01/M5`) |
| `bs` / `be` | `number` | Bulan mulai & selesai (1–12) |
| `tim` / `personel` | `string[]` / `string` | Daftar tim personel (mis. `['Tim 2', 'Tim 3']` / `'Tim 2, Tim 3'`) |
| `jenis` / `jenisAsli` | `string` | Jenis ternormalisasi (`Audit`, `Reviu`, `Evaluasi`, `Pemantauan`, `Pengawasan Lainnya`) & label asli |
| `proses` | `string` | Kategori GRC (`Governance`, `Risk Management`, `Compliance`, `GRC`) |
| `levelRisiko` | `string` | Format template PPT/Canva (`High Impact - High Risk`, `High Impact - Low Risk`, dll.) |
| `risiko` | `string` | Normalisasi 4 tingkat (`Sangat Tinggi`, `Tinggi`, `Sedang`, `Rendah`) |
| `indikator` | `string` | Indikator pengawasan (mis. `Indeks Efektivitas Pengawasan Intern dan Pencegahan Korupsi`) |
| `rek` / `lap` | `number` | Target jumlah rekomendasi & laporan |
| `isContinuation` | `boolean` | `true` khusus baris lanjutan (seperti Juni 2026) — tampil di template, tidak dihitung ganda di KPI/pagu |

---

## 4. Konvensi Pengembangan

1. **Pure Static Web App**: Hindari menambahkan dependensi npm/bundler yang mengharuskan `node_modules` atau dev server. Semua perubahan harus tetap jalan dengan membuka `index.html` langsung.
2. **Keamanan Rendering**: Selalu bungkus data string dari user/spreadsheet/file impor dengan helper `esc(...)` sebelum dimasukkan ke template literal HTML.
3. **Zero Breaking Changes**:
   - Jangan mengubah nama key `localStorage` lama untuk 2027 (`rpt27.sp.v3`, `rpt27.nonrpt.v1`, `rpt27.db.v1`).
   - Pastikan fungsi `planImport` tetap bisa membaca file Excel format lama (`Kode` & `SP`, lewat `planImport`) maupun format baru (`Database RPT 2026/2027`).
4. **Pertukaran data lewat file** (tanpa koneksi Google):
   - Kolom dicocokkan berdasarkan nama header; baris dicocokkan berdasarkan `ID` (tanpa ID: IRAT + Kode + Kegiatan).
   - Sel `No. SP` kosong tidak menghapus SP; isi `HAPUS` untuk menghapus. Baris yang tidak ada di file tidak dihapus.
   - Tahun tujuan dibaca dari nama tab. Baris tidak valid dilewati dan dilaporkan. Tidak ada yang tersimpan sebelum pengguna menekan Terapkan.
5. **Konsistensi Bahasa**: Seluruh teks UI, pesan toast, nama tab Excel, dan dokumentasi ditulis dalam **Bahasa Indonesia** yang jelas dan formal-ringkas sesuai istilah pengawasan Itjen KESDM.

---

## 5. Checklist Sebelum Selesai (QA Manual)

- [ ] Tidak ada error sintaks JS / bracket tidak seimbang di `data/rpt-2026-data.js`, `data/rpt-data.js`, dan `assets/js/app.js`.
- [ ] Ganti tahun `2026` ↔ `2027` memperbarui KPI, grafik, tabel, Non-RPT, Database, dan Laporan Cetak tanpa kebocoran data lintas tahun.
- [ ] Di RPT 2026, Pagu PNBP dan RM terhitung benar tanpa double-counting 3 baris lanjutan Juni (`isContinuation: true`).
- [ ] Sub-tab **Template RPT (PPT/Canva)** di menu **Realisasi RPT** menampilkan seluruh kolom template 2-baris dan memungkinkan input/ubah No. SP langsung.
- [ ] Unduh `.xlsx` lalu impor kembali tanpa diubah menghasilkan "Tidak ada perubahan".
- [ ] `window.print()` menghasilkan halaman A4 Lanskap rapi tanpa elemen navigasi.
