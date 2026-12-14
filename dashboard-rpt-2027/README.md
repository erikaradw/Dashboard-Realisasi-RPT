# Dashboard Realisasi RPT 2027 — Itjen KESDM

Buka `index.html` di browser (klik dua kali). Tidak perlu server/internet (hanya font Plus Jakarta Sans memakai Google Fonts, ada cadangan font sistem).

## Aturan inti
**Kegiatan terealisasi bila Nomor SP sudah terbit.** File RPT hanya berisi rencana, jadi saat pertama dibuka semua kegiatan berstatus Terjadwal; status berubah otomatis setelah No. SP diisi.

## Mengisi No. SP
1. **Manual**: menu *Kegiatan & No. SP* → ketik di kolom Nomor SP (atau klik petak kegiatan di Ringkasan).
2. **Impor Excel**: menu *Impor & Kelola* → unggah file yang punya kolom `Kode` dan `SP` (format sheet *Data Source* dummy terbaca). Kolom opsional `Bulan SP`/`Tanggal SP`.
3. Tombol *Mode Contoh* menampilkan data ilustrasi (bukan data nyata).

## RPT vs Non-RPT
Mengikuti kolom **Status RPT** pada sheet dummy. Kegiatan yang ada di RPT 2027 berlabel **RPT** (target dari rencana). Penugasan ber-SP yang tidak ada di RPT berlabel **Non RPT**: dicatat di menu *Non-RPT* (tambah manual) atau lewat impor (baris tanpa kode dengan Status RPT = Non RPT). Non-RPT tidak menambah target, hanya menambah jumlah SP terbit; tampil di Ringkasan dan Rekap sebagai kolom terpisah.

## Definisi
- **Posisi s.d.** = bulan acuan (bawaan: bulan berjalan di 2027; sebelum 2027 = Januari).
- **Target SP** = kegiatan dengan jadwal mulai ≤ bulan posisi. **Terlambat** = jadwal mulai lewat, SP belum ada. **Mulai bulan ini** = jadwal mulai = bulan posisi.
- **Anggaran ber-SP** = pagu RM kegiatan yang sudah ber-SP (komitmen, bukan serapan kas). **Target anggaran** = pagu kegiatan yang jadwal mulainya ≤ bulan posisi. Deviasi = ber-SP − target.
- Bulan realisasi SP = bulan yang dipilih/diimpor; bila kosong dipakai bulan posisi saat SP dimasukkan.

## Kartu anggaran & rekomendasi
Ringkasan menampilkan **Total Anggaran RM**, **Total Anggaran PNBP** ("Belum ada data" bila RPT tidak memuat kegiatan PNBP), dan **Total Rekomendasi** (keluaran rekomendasi yang direncanakan di RPT). Mengikuti filter IRAT.

## Data ganda
Baris RPT yang identik 100% otomatis dibuang saat dimuat. Kode yang sama tetapi kegiatan/klien berbeda (mis. IR3-RV-B07-1 ×4) adalah kegiatan berbeda dan dipertahankan.

## Struktur
```
index.html · assets/css/style.css · assets/js/app.js · assets/vendor/ (Chart.js, SheetJS, Bootstrap Icons) · data/rpt-data.js
```
Data tersimpan di LocalStorage browser; gunakan *Cadangkan (JSON)* berkala.
