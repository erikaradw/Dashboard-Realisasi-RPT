# Dashboard Realisasi RPT 2026 & 2027 — Itjen KESDM

Buka `index.html` di browser (klik dua kali). Aplikasi berjalan penuh tanpa server lokal (seluruhnya offline).

## Fitur Utama (v2.1)
1. **RPT 2026 & 2027**: tombol `2026 | 2027` di kanan atas.
2. **Realisasi RPT**: ringkasan grafik dan tampilan Template RPT (PPT/Canva).
3. **Database**: tambah, ubah, hapus. Data tersimpan di browser komputer ini; buat cadangan JSON berkala.
4. **Unduh Excel** sesuai template, dari tombol kanan atas.

## Mengisi lewat Google Sheets
Tidak ada sambungan langsung ke Google. Alur data lewat file: **Unduh Excel** dari aplikasi → unggah ke Google Drive dan buka sebagai Google Spreadsheet → isi tab `Database_RPT_<tahun>` / `Non_RPT_<tahun>` → unduh `.xlsx` → **Impor & Kelola** → periksa ringkasan perubahan → **Terapkan**.

- Kolom dicocokkan berdasarkan nama header; baris dicocokkan berdasarkan `ID` (tanpa ID: IRAT + Kode + Kegiatan).
- Sel `No. SP` kosong tidak menghapus SP; isi `HAPUS` untuk menghapus. Baris yang tidak ada di file tidak dihapus.
- Tahun tujuan dibaca dari nama tab. Baris tidak valid dilewati dan dilaporkan. Tidak ada yang tersimpan sebelum pengguna menekan Terapkan.

## Dokumentasi Proyek
- [`prd.md`](prd.md) — Product Requirements Document
- [`agents.md`](agents.md) — Panduan arsitektur & konvensi agen/developer
- [`skills.md`](skills.md) — SOP teknis ekstraksi data, template, impor, dan unduh Excel
- [`design.md`](design.md) — Sistem desain UI/UX, token warna, tipografi, dan layout cetak

## Aturan Inti
**Kegiatan terealisasi bila Nomor SP sudah terbit.** Baris *lanjutan* (seperti lanjutan Audit Juni 2026) tetap tampil pada tampilan & ekspor template PPT/Canva tetapi tidak dihitung ganda dalam total jumlah kegiatan maupun pagu anggaran.

## Struktur Proyek
```text
index.html
assets/css/style.css
assets/js/ (app.js, excel.js, config.js)
assets/vendor/ (Chart.js, SheetJS, ExcelJS, Bootstrap Icons, font)
data/rpt-2026-data.js · data/rpt-data.js
prd.md · agents.md · skills.md · design.md
```
