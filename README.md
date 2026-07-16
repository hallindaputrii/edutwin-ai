# EduTwin AI — Ruang Akademikmu

Prototipe dashboard akademik mahasiswa dengan "kembaran digital" (Kalika) berbasis chat rule-based. Dibuat untuk **LIDM 2026 · Divisi ITDP**.

🔗 Demo: buka `index.html` langsung di browser (tidak perlu server/build tools).

## ✨ Fitur

- **Ringkasan** — skor kesehatan akademik, rata-rata kehadiran, IP semester berjalan, dan mata kuliah yang perlu perhatian.
- **Kelas Saya** — daftar kelas dengan filter status (Aman / Perlu Perhatian / Risiko Tinggi) dan pencarian.
- **Tren IP & Simulasi** — grafik tren IP per semester + simulasi what-if nilai.
- **Ngobrol dengan Kalika** — chat rule-based (keyword matching) untuk refleksi belajar.

## 🗂️ Struktur Proyek

```
.
├── index.html      # Struktur halaman & semua section (Ringkasan, Kelas, Tren, Chat)
├── style.css        # Seluruh styling
├── data.js          # Data dummy (mahasiswa, kelas, tren IP, rekomendasi, rule chat Kalika)
└── script.js        # Logika interaktif (render, filter, chart, simulator, chat)
```

> Semua data di `data.js` adalah data contoh (dummy), bukan data mahasiswa sungguhan.

## 🛠️ Tech Stack

Vanilla HTML/CSS/JS — tanpa framework, tanpa build step, tanpa dependency. Font dimuat dari Google Fonts via CDN.

## 🚀 Menjalankan Secara Lokal

Karena tidak ada backend/build process, cukup buka filenya:

**Opsi 1 — langsung buka file**
Klik dua kali `index.html`, atau buka lewat browser.

**Opsi 2 — pakai local server (disarankan, biar path/font lebih stabil)**
```bash
# pakai Python
python3 -m http.server 8000

# atau pakai Node (butuh npx)
npx serve .
```
Lalu buka `http://localhost:8000`.

## 🤝 Kontribusi / Kerja Bareng Tim

1. Clone repo ini.
2. Buat branch baru untuk fitur/perbaikanmu, jangan langsung push ke `main`.
3. Commit dengan pesan yang jelas.
4. Push branch-mu, lalu buka Pull Request ke `main` supaya anggota lain bisa review.

## 📄 Lisensi

Proyek prototipe untuk keperluan lomba/akademik. Belum ada lisensi resmi — tambahkan sesuai kebutuhan tim.
