# Product Requirements Document (PRD)
## Dashboard Realisasi RPT 2026 & 2027 — Itjen KESDM

| Atribut | Nilai |
|---|---|
| **Nama Produk** | Dashboard Realisasi Rencana Pengawasan Tahunan (RPT) Itjen KESDM |
| **Versi Dokumen** | 2.1 (Sinkronisasi Google Sheets dihapus; unduh & impor Excel sesuai template) |
| **Pemilik Produk** | Inspektorat Jenderal Kementerian ESDM (khususnya Inspektorat I–V) |
| **Arsitektur** | Static Web App (`index.html`, Vanilla JS, CSS, Chart.js, SheetJS) + ExcelJS; tanpa backend |
| **Status** | Implementasi Aktif |

---

## 1. Latar Belakang & Tujuan

Dashboard ini digunakan untuk memantau perencanaan dan realisasi kegiatan **Rencana Pengawasan Tahunan (RPT)** di lingkungan Inspektorat Jenderal Kementerian ESDM (IRAT I–V). Sebelumnya, aplikasi hanya mendukung data RPT 2027 dan penyimpanan lokal browser (`localStorage`).

Pembaruan v2.0 bertujuan untuk:
1. Memungkinkan pengguna melihat, membandingkan, dan mengelola **data RPT 2026** (bersumber dari dokumen RPT 2026 Inspektorat I, 27 halaman) sekaligus **RPT 2027** (IRAT I–V).
2. Menyesuaikan tampilan **Realisasi RPT** agar memiliki mode **Template RPT (PPT/Canva)** yang mereplikasi struktur tabel resmi 2-baris per kegiatan.
3. Menyediakan **database 2026 & 2027** yang dapat diedit di aplikasi atau lewat file Excel/Google Sheets (impor manual).
4. Unduhan Excel mengikuti template RPT resmi.

---

## 2. Pengguna & Persona

| Persona | Kebutuhan Utama |
|---|---|
| **Pimpinan / Inspektur (I–V)** | Melihat capaian realisasi SP, serapan komitmen anggaran (RM & PNBP), risiko tinggi, serta mencetak laporan PDF / mengunduh Excel siap rapat. |
| **Tim Perencana / Sekretariat Itjen** | Memutakhirkan database RPT, mengisi data di Google Sheets, lalu mengimpornya ke aplikasi. |
| **Administrator / Koordinator Tim** | Mengisi Nomor SP & Bulan SP agar status berubah menjadi `Terealisasi`, mengelola penugasan Non-RPT. |

---

## 3. Aturan Bisnis Inti

1. **Definisi Realisasi**: Kegiatan berstatus **`Terealisasi`** apabila **Nomor SP (Surat Perintah/Surat Tugas)** sudah terbit/terisi.
2. **Pemisahan Data per Tahun**: Data realisasi (`SP`), `Non-RPT`, dan perubahan database (`DBX`) diisolasi per tahun (`2026` vs `2027`) agar tidak bercampur.
3. **Kegiatan Lanjutan (`isContinuation`)**: Pada RPT 2026 (khususnya Juni lanjutan Audit Kinerja/Tematik Mei), baris lanjutan tetap tampil di **Template RPT (PPT/Canva)** dan **ekspor template**, tetapi **dikecualikan dari perhitungan total jumlah kegiatan dan pagu anggaran** untuk mencegah *double counting*.
4. **Sumber Anggaran Ganda (`RM` & `PNBP`)**: Setiap kegiatan mendukung nilai anggaran `RM` dan `PNBP` secara terpisah. Pada RPT 2026 terdapat kegiatan dengan sumber dana `PNBP` maupun `RM`, sedangkan RPT 2027 saat ini mayoritas `RM`.
5. **Non-RPT**: Penugasan ber-SP di luar rencana RPT dicatat terpisah dan menambah jumlah total SP terbit tanpa menambah target rencana RPT.

---

## 4. Fitur Utama & Spesifikasi Fungsional

### F1 — Switcher Multi-Tahun (RPT 2026 & RPT 2027)
- Pilihan tahun aktif (`2026` | `2027`) tersedia di topbar (`Tahun RPT`).
- Mengubah tahun otomatis memperbarui: judul header, pilihan bulan `Posisi s.d.`, semua KPI, grafik, tabel, database, template RPT, dan ekspor Excel.
- **Data RPT 2026** memuat 284 kegiatan IRAT I–V (sumber: `data/rpt-2026-data.js`, dari Monitoring RPT 2026).
- **Data RPT 2027** mempertahankan seluruh data existing IRAT I–V (backward-compatible dengan `localStorage` `rpt27.*`).

### F2 — Realisasi RPT & Tampilan Template RPT (PPT/Canva)
- Halaman **Realisasi RPT** menyediakan dua sub-tab:
  1. **Ringkasan Grafik**: Kartu KPI Looker-style (Realisasi RPT, Non-RPT, Realisasi RM, **Realisasi PNBP**, Risiko Tinggi), grafik bertumpuk per IRAT, tabel rincian, dan daftar prioritas belum terealisasi.
  2. **Template RPT (PPT/Canva)**: Replikasi visual tabel resmi 2-baris per kegiatan:
     - **Banner Bulan**: Latar kuning-amber (`#FFE033`), mengelompokkan kegiatan per bulan (Januari–Desember).
     - **Tabel Atas (Header Hijau Lime `#99CC00`, Isi Krem `#FFFFD6`)**: `Kode` | `Kegiatan Pengawasan` | `Sekuen Proses Bisnis` | `Sasaran Pengawasan` | `Tujuan` | `Konsideran` | `Klien Pengawasan`.
     - **Tabel Bawah (Header Hijau Lime `#99CC00`, Isi Krem `#FFFFD6`)**: `Anggaran` (`PNBP` | `RM`) | `Timeline` | `Personel` | `Jenis Pengawasan` | `Proses` | `Level Risiko` | `Indikator Pengawasan`.
     - **Panel Status Realisasi** terintegrasi di setiap kartu: status badge, Nomor SP, Bulan SP, dan tombol cepat untuk mengisi/mengedit SP.
     - Dilengkapi filter bulan, pencarian kata kunci, tombol **Unduh Excel (.xlsx)** dan **Cetak PDF**.

### F3 — Database 2026 & 2027 + Edit Manual
- Menu **Database** mendukung penuh tambah/ubah/hapus untuk tahun aktif (`2026` maupun `2027`).
- Formulir edit mendukung seluruh atribut template RPT PPT/Canva (`kode`, `irat`, `kegiatan`, `sekuen`, `sasaran`, `tujuan`, `konsideran`, `klien`, `pnbp`, `rm`, `timeline`, `bs`, `be`, `personel`, `jenis`, `proses`, `levelRisiko`, `risiko`, `indikator`, `rek`).

### F4 — Isi Manual lewat Google Sheets (impor file)
Tidak ada sambungan langsung ke Google. Alur data lewat file: **Unduh Excel** dari aplikasi → unggah ke Google Drive dan buka sebagai Google Spreadsheet → isi tab `Database_RPT_<tahun>` / `Non_RPT_<tahun>` → unduh `.xlsx` → **Impor & Kelola** → periksa ringkasan perubahan → **Terapkan**.

- Kolom dicocokkan berdasarkan nama header; baris dicocokkan berdasarkan `ID` (tanpa ID: IRAT + Kode + Kegiatan).
- Sel `No. SP` kosong tidak menghapus SP; isi `HAPUS` untuk menghapus. Baris yang tidak ada di file tidak dihapus.
- Tahun tujuan dibaca dari nama tab. Baris tidak valid dilewati dan dilaporkan. Tidak ada yang tersimpan sebelum pengguna menekan Terapkan.

### F5 — Unduh Excel Sesuai Template
Satu file `RPT_<tahun>_Itjen_KESDM.xlsx` (dibuat `assets/js/excel.js` dengan ExcelJS): `Petunjuk`, `Template RPT <tahun>` (layout 2 blok berwarna PPT/Canva, merujuk ke Database), `Database_RPT_<tahun>` (tab isian dengan daftar pilihan), `Non_RPT_<tahun>`, `Rekap <tahun>` (rumus). Data Mode Contoh tidak ikut diekspor.

---

## 5. Kebutuhan Non-Fungsional

| Aspek | Persyaratan |
|---|---|
| **Kompatibilitas Offline** | Tetap dapat dibuka langsung lewat `index.html` tanpa server lokal maupun build step. |
| **Persistensi Aman** | `localStorage` terpisah per tahun (`rpt26.*`, `rpt27.*`) dengan cadangan JSON. |
| **Keamanan** | Semua input teks di-escape (`esc()`) sebelum dirender ke DOM untuk mencegah XSS; tidak ada kredensial rahasia hard-coded di repo. |
| **Kinerja** | Rendering tabel & chart < 300ms untuk dataset 100–500 baris kegiatan. |
| **Aksesibilitas & Cetak** | Responsif desktop/tablet/mobile; mode `@media print` A4 Lanskap rapi tanpa sidebar/tombol. |

---

## 6. Kriteria Penerimaan (Acceptance Criteria)

- [x] Pengguna dapat berpindah antara **RPT 2026** dan **RPT 2027** dan melihat seluruh metrik serta daftar kegiatan sesuai tahunnya.
- [x] 284 kegiatan RPT 2026 IRAT I–V tersedia.
- [x] Halaman **Realisasi RPT** memiliki tampilan **Template RPT (PPT/Canva)** yang sesuai struktur 2-baris per kegiatan dan dapat langsung dipakai mengisi No. SP.
- [x] Unduh Excel menghasilkan workbook sesuai template RPT; file hasil isian dapat diimpor kembali dengan pratinjau perubahan.
- [x] Tersedia dokumentasi lengkap `prd.md`, `agents.md`, `skills.md`, dan `design.md`.
