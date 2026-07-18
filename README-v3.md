# Kawal Studi — v3 (rebrand + database + profil risiko)

## Cara pakai
1. Ganti file lama dengan: `index.html`, `data.js`, `script.js`, `style-additions.css`.
2. Tambahkan file BARU: `db.js` (lapisan database lokal).
3. `style.css` lama TIDAK perlu diubah.
4. Buka index.html → muncul onboarding pilih profil risiko → jelajahi tab
   baru **Profil & Data** untuk mengubah data (semua tersimpan otomatis).

Catatan: localStorage butuh dibuka lewat server lokal atau browser biasa dari
file — kalau data tidak tersimpan di beberapa browser saat dibuka via file://,
jalankan `python -m http.server` di folder proyek lalu buka localhost:8000.

## Judul
Disarankan (hindari frasa "Media Pembelajaran Digital" karena itu terminologi
divisi IPDP, bukan ITDP):

  Kawal Studi: Platform Pendampingan Akademik Berbasis Explainable AI
  untuk Deteksi Dini Mahasiswa Berisiko

## Fitur baru v3

1. **Database lokal (db.js)** — localStorage: persisten antar sesi, ekspor/
   impor JSON, reset ke seed. Semua render membaca STATE dari database;
   semua input pengguna menulis balik ke database.
   Framing proposal: "database lokal client-side, privacy by design;
   roadmap tahap final: sinkronisasi SIAKAD / basis data terpusat
   (mis. Supabase/MySQL)."

2. **Profil risiko 3 kelompok target** (bisa kombinasi):
   - Penerima KIP-Kuliah → ambang IP minimum (default 2.75, bisa diubah),
     margin dipantau di ribbon konteks, Peringatan Dini, grafik IP (garis
     ambang), simulasi what-if, dan jawaban Kalika.
   - Aktivis Organisasi → input jam organisasi/minggu; dipakai sebagai
     KONTEKS rekomendasi & jawaban Kalika (sengaja tidak dimasukkan ke skor
     — beban bukan indikator performa; ini keputusan desain yang bisa
     kamu pertahankan di depan juri).
   - Kuliah Sambil Bekerja → input jam kerja/minggu, perlakuan serupa.

3. **Tab Profil & Data** — antarmuka database untuk pengguna: edit profil,
   edit kehadiran/kuis/tugas per kelas (model menghitung ulang live saat
   demo — ini momen demo paling meyakinkan!), tombol "Catat minggu baru"
   menambah titik tren mingguan, plus ekspor/impor/reset.

4. **Onboarding** pemilihan profil saat pertama kali dibuka.

5. Semua fitur v2 dipertahankan: skor komposit explainable, breakdown
   "Kenapa skor ini?", faktor per kelas, Peringatan Dini regresi linear,
   rekomendasi beralasan, simulator semua mata kuliah, Kalika data-live,
   rule keselamatan konseling.

## Skenario demo yang disarankan (untuk video)
1. Onboarding: pilih KIP + Organisasi.
2. Ringkasan: tunjukkan ribbon "margin 0.45 di atas ambang KIP" + skor +
   klik "Kenapa skor ini?".
3. Peringatan Dini: Struktur Data diproyeksikan 39% dalam 3 minggu.
4. Buka Profil & Data → ubah kehadiran Struktur Data dari 62 → 85 →
   kembali ke Ringkasan: status, skor, peringatan, dan rekomendasi
   BERUBAH LIVE. (Bukti sistem dinamis + database bekerja.)
5. Simulasi what-if: tunjukkan catatan keamanan ambang KIP.
6. Kalika: klik quick reply "Aman nggak KIP-ku?" dan "Organisasi lagi
   padat banget".

## Ide fitur pendukung (kalau masih ada waktu / untuk roadmap proposal)
- Ekspor "Laporan Konsultasi" PDF/print satu halaman untuk dibawa ke dosen
  wali (murah: window.print() dengan CSS print).
- Mode dosen wali (multi-mahasiswa) — cukup jadi roadmap di proposal.
- Pengingat/notifikasi browser saat proyeksi mendekati ambang.
- Integrasi kalender kegiatan organisasi (impor .ics) — roadmap.
- Daftarkan HKI dengan nama "Kawal Studi" (syarat finalis).

## Jangan lupa
- Judul video YouTube & nama file PDF proposal harus memakai judul BARU.
- Screenshot di proposal harus dari versi Kawal Studi (bukan EduTwin).
- Pernyataan transparansi AI (Lampiran 5.c) tetap wajib.
