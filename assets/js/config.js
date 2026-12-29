/* PENGATURAN APLIKASI */
window.RPT_CONFIG = {
  tahun: 2027,          // tahun yang tampil saat pertama dibuka
  admin: true,          // default jika auth dimatikan
  auth: true,           // true: tampilkan halaman login saat membuka index.html
  allowAnyNip: true,    // true: semua NIP yang diisi + defaultPassword bisa masuk dengan akses penuh
  defaultPassword: 'password',
  // Daftar akun khusus (digunakan jika allowAnyNip: false)
  // Catatan: autentikasi client-side untuk penggunaan offline/prototipe; untuk produksi gunakan backend + hash password
  accounts: [
    {
      nip: '199001012020121001',
      password: 'password',
      name: 'Admin Itjen',
      role: 'admin'
    }
  ]
};
