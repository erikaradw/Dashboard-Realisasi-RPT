# DESIGN.md — Sistem Desain UI/UX
## Dashboard Realisasi RPT 2026 & 2027 — Itjen KESDM

Dokumen ini mengatur bahasa visual, token warna, tipografi, tata letak, dan pola komponen agar konsisten antara dashboard modern Itjen KESDM dan **Template RPT resmi (PPT/Canva)**.

---

## 1. Filosofi Desain

- **Executive Clarity**: Tampilan bersih, lega, kontras tinggi, dan *data-dense* yang mudah dipindai pimpinan saat rapat.
- **Institutional Identity**: Memadukan identitas visual **Kementerian ESDM / Itjen** (biru laut dalam `#0c5684` – `#072f4a`, aksen teal `#0d9488`) dengan aksen resmi **Template RPT Canva/PPT** (hijau lime `#99cc00`, kuning amber `#ffe033`, krem lembut `#ffffd6`).
- **Dual-Mode Familiarity**: Pengguna dapat melihat data sebagai **analitik modern** (KPI, Chart.js, heatmap) atau beralih ke **Template RPT (PPT/Canva)** yang identik dengan dokumen paparan mereka.

---

## 2. Token Warna (CSS Variables)

### Palet Dashboard Utama
| Token | Nilai | Penggunaan |
|---|---|---|
| `--bg` | `#f3f6fb` | Latar workspace utama |
| `--card` | `#ffffff` | Latar kartu, tabel, panel |
| `--surface` | `#f8fafc` | Latar baris hover, header tabel, area dropzone |
| `--ink` | `#0f172a` | Teks judul & angka utama |
| `--ink-2` | `#334155` | Teks sekunder / body |
| `--mut` | `#64748b` | Label metadata, caption, subtitle |
| `--line` | `#e2e8f0` | Garis batas kartu & tabel |
| `--pri` | `#0c5684` | Warna primer ESDM (tombol utama, tab aktif, ikon) |
| `--pri2` | `#072f4a` | Hover primer, sidebar gradient gelap, chip aktif |
| `--teal` | `#0d9488` | Aksen sekunder & IRAT I |
| `--ok` / `--okbg` | `#059669` / `#dcfce7` | Status `Terealisasi` |
| `--bad` / `--badbg` | `#dc2626` / `#fee2e2` | Status `Terlambat` / aksi hapus / error |
| `--warn` / `--warnbg` | `#d97706` / `#fef3c7` | Status `Mulai bulan ini` / peringatan |

### Palet Template RPT Resmi (PPT/Canva Fidelity)
| Token | Nilai | Penggunaan |
|---|---|---|
| `--tpl-green` | `#99cc00` | Header kolom tabel template RPT |
| `--tpl-green-dark` | `#5f8500` | Aksen border & judul section template |
| `--tpl-banner` | `#ffe033` | Pita judul bulan (Januari–Desember) |
| `--tpl-cream` | `#ffffd6` | Latar sel isi kegiatan pada template RPT |
| `--tpl-banner-top` | `#4c8c7c` | Pita judul utama "RENCANA PENGAWASAN TAHUNAN" |
| `--tpl-border` | `#cbd5a1` | Border grid tabel template |

### Palet Identitas Unit (IRAT I–V)
- **IRAT I**: `#0d9488` (Teal)
- **IRAT II**: `#2563eb` (Blue)
- **IRAT III**: `#7c3aed` (Violet)
- **IRAT IV**: `#d97706` (Amber)
- **IRAT V**: `#059669` (Emerald)

---

## 3. Tipografi

- **Font Utama**: `'Plus Jakarta Sans', system-ui, -apple-system, 'Segoe UI', sans-serif`
- **Monospace**: `ui-monospace, Consolas, monospace` (Nomor SP, kode kegiatan)
- **Angka Tabular**: Seluruh KPI, tabel pagu, dan badge persentase menggunakan `font-variant-numeric: tabular-nums` agar kolom angka sejajar vertikal.
- **Hierarki Ukuran**:
  - Judul halaman (`h1`): `20px` / `800` / letter-spacing `-0.4px`
  - Judul kartu (`h3`): `15px` / `800`
  - Angka Hero: `clamp(48px, 6vw, 72px)` / `800`
  - Angka KPI: `26px` / `800`
  - Body / Tabel: `13px–14px`
  - Label header tabel: `11px` uppercase / `700` / letter-spacing `0.05em`

---

## 4. Tata Letak & Navigasi

- **Shell Flex**: Sidebar tetap (`264px`) di kiri dengan gradien gelap `#092c46 → #051827` + workspace fleksibel di kanan.
- **Topbar Sticky (`blur(14px)`)**:
  - Kiri: Tombol toggle sidebar + Judul halaman + Subjudul dinamis sesuai tahun aktif (`RPT 2026` / `RPT 2027`).
  - Kanan: **Segmented/Select Switcher Tahun (`2026` | `2027`)**, dropdown **Posisi s.d. (Bulan)**, dan tombol primer **Unduh Excel**.
- **Urutan Menu Sidebar**:
  1. `RPT <tahun>` (Dashboard perencanaan)
  2. `Realisasi RPT` (Looker KPI + **Template RPT PPT/Canva**)
  3. `Ringkasan` (Hero progress + heatmap kalender)
  4. `Rekap & Anggaran` (RM + PNBP + ekspor)
  5. `Analisis` (Jenis, GRC, Sasaran, Risiko)
  6. `Kegiatan & No. SP` (Input cepat inline SP)
  7. `Non-RPT` (Penugasan di luar RPT)
  8. `Database` (CRUD penuh atribut template 2026/2027)
  9. `Laporan Cetak` (Siap cetak A4 Lanskap)
  10. `Impor & Kelola` (Impor Excel, ekspor template, cadangan JSON, mode contoh)

---

## 5. Komponen Kunci Baru (v2.0)

### A. Year Switcher (`.yr-switch`)
Segmented control kompak di topbar dengan 2 tombol (`2026`, `2027`). Tahun aktif memiliki latar `--pri2` putih tebal, bayangan halus, dan memperbarui label subjudul sidebar (`Itjen KESDM · 2026 / 2027`).

### B. Kartu KPI Realisasi (`.lk`)
Kartu putih, garis aksen atas 3px (primer / violet Non-RPT / teal anggaran). Nilai rupiah ditampilkan ringkas (`Rp12,82 M`) dengan angka penuh di bawahnya. Persentase dibulatkan ke bawah.

### C. Kartu Template RPT (`.rpt-tpl-card`)
Mereplikasi slide PPT/Canva user:
- Strip atas `.rpt-tpl-month` berwarna `#ffe033` menampilkan nama bulan (muncul saat pergantian bulan).
- Tabel 1 (7 kolom): `Kode`, `Kegiatan Pengawasan`, `Sekuen Proses Bisnis`, `Sasaran Pengawasan`, `Tujuan`, `Konsideran`, `Klien Pengawasan`.
- Tabel 2 (8 kolom dengan parent header `Anggaran` colSpan 2): `PNBP`, `RM`, `Timeline`, `Personel`, `Jenis Pengawasan`, `Proses`, `Level Risiko`, `Indikator Pengawasan`.
- Footer aksi tipis `.rpt-tpl-foot`: Badge status realisasi (`Terealisasi` / `Terlambat` / `Mulai bulan ini` / `Terjadwal` / `Lanjutan`), Nomor SP, dan tombol cepat `Isi / Ubah SP`.

---

## 6. Responsivitas & Print

- **Desktop (`> 1180px`)**: Grid KPI 4–5 kolom, chart 2 kolom berdampingan.
- **Tablet (`640px – 960px`)**: Sidebar berubah menjadi *slide-in drawer* dengan scrim backdrop; grid chart menjadi 1 kolom.
- **Mobile (`< 640px`)**: Topbar *wrap* rapi, kontrol tahun/bulan/unduh memenuhi lebar nyaman sentuh, tabel memakai scroll horizontal `.tw`.
- **Print (`@media print`)**: Ukuran `@page { size: A4 landscape; margin: 10mm; }`, menyembunyikan `#sb`, `#top`, `#chips`, `#banner`, tombol, dan mengaktifkan `print-color-adjust: exact` sehingga warna hijau-kuning-krem Template RPT tercetak akurat.
