# SKILLS.md — Katalog Kemampuan & SOP Teknis

Dokumen ini mendefinisikan prosedur standar (*skills*) yang dipakai saat menambah data RPT tahun baru, memperbarui template PPT/Canva, mengimpor hasil isian, atau mengekspor laporan Excel.

---

## Skill 1: `extract-rpt-template-data`
**Tujuan**: Mengekstrak dokumen PDF/PPT/Canva Rencana Pengawasan Tahunan menjadi file data JS terstruktur (`data/rpt-<tahun>-data.js`).

### Langkah
1. Identifikasi struktur header 2-baris pada slide:
   - **Baris 1**: `Kode`, `Kegiatan Pengawasan`, `Sekuen Proses Bisnis`, `Sasaran Pengawasan`, `Tujuan`, `Konsideran`, `Klien Pengawasan`.
   - **Baris 2**: `Anggaran` (`PNBP` | `RM`), `Timeline`, `Personel`, `Jenis Pengawasan`, `Proses`, `Level Risiko`, `Indikator Pengawasan`.
2. Petakan nilai `Level Risiko` template ke kategori dashboard:
   - `High Impact - High Risk` → `Sangat Tinggi`
   - `Low Impact - High Risk` → `Tinggi`
   - `High Impact - Low Risk` → `Sedang`
   - `Low Impact - Low Risk` → `Rendah`
3. Petakan `Jenis Pengawasan` asli ke 5 kategori standar dashboard (`Audit`, `Reviu`, `Evaluasi`, `Pemantauan`, `Pengawasan Lainnya`), sambil mempertahankan teks asli pada field `jenisAsli`.
4. Deteksi baris *Lanjutan* (tidak memiliki `Kode` baru & anggaran kosong karena sudah masuk di bulan sebelumnya) dan beri penanda `isContinuation: true` agar tampil di template bulanan tanpa double-count anggaran.
5. Validasi jumlah entri per bulan terhadap jumlah slide sumber serta total `PNBP` + `RM`.

---

## Skill 2: `render-rpt-ppt-template`
**Tujuan**: Menampilkan data rencana & realisasi RPT dalam format visual persis seperti template PPT/Canva resmi.

### Aturan
- Gunakan kelas CSS `.rpt-tpl-*` dengan palet resmi:
  - Header tabel: `#99cc00` (hijau lime) dengan teks `#0f172a` bold.
  - Banner bulan: `#ffe033` (kuning amber) dengan teks bold kiri.
  - Isi sel: `#ffffd6` (krem lembut) dengan border `#cbd5e1` tipis rapi.
- Setiap entri menampilkan dua blok tabel tersambung + strip status realisasi (No. SP, Bulan SP, Status, aksi Edit SP).
- Pada layar sempit (mobile/tablet), bungkus dengan horizontal scroll `.tw` agar layout tidak pecah.

---

## Skill 3: `gsheets-manual-exchange`
Tidak ada sambungan langsung ke Google. Alur data lewat file: **Unduh Excel** dari aplikasi → unggah ke Google Drive dan buka sebagai Google Spreadsheet → isi tab `Database_RPT_<tahun>` / `Non_RPT_<tahun>` → unduh `.xlsx` → **Impor & Kelola** → periksa ringkasan perubahan → **Terapkan**.

---

## Skill 4: `export-excel-rpt-template`
Satu file `RPT_<tahun>_Itjen_KESDM.xlsx` (dibuat `assets/js/excel.js` dengan ExcelJS): `Petunjuk`, `Template RPT <tahun>` (layout 2 blok berwarna PPT/Canva, merujuk ke Database), `Database_RPT_<tahun>` (tab isian dengan daftar pilihan), `Non_RPT_<tahun>`, `Rekap <tahun>` (rumus). Data Mode Contoh tidak ikut diekspor.

---

## Skill 5: `safe-roundtrip-import`
**Tujuan**: Mengimpor ulang file `.xlsx`/`.csv` hasil edit manual tanpa kehilangan data existing.

### Aturan
- Jenis tab dikenali dari header: Database (kolom template), Non-RPT (`Kegiatan Non-RPT`), atau format lama (`Kode` & `SP`).
- Kolom dicocokkan berdasarkan nama header; baris dicocokkan berdasarkan `ID` (tanpa ID: IRAT + Kode + Kegiatan).
- Sel `No. SP` kosong tidak menghapus SP; isi `HAPUS` untuk menghapus. Baris yang tidak ada di file tidak dihapus.
- Tahun tujuan dibaca dari nama tab. Baris tidak valid dilewati dan dilaporkan. Tidak ada yang tersimpan sebelum pengguna menekan Terapkan.
