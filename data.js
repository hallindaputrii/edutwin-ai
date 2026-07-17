/* =========================================================
   EduTwin AI — Dummy Data
   Semua data di file ini adalah data contoh (dummy) untuk
   keperluan demo/prototipe, bukan data mahasiswa sungguhan.
   ========================================================= */

const STUDENT = {
  name: "Nadira Putri Ramadhani",
  firstName: "Nadira",
  prodi: "Teknik Informatika",
  semester: 5,
};

// Rata-rata angkatan (dummy) — dipakai untuk grafik perbandingan "Kamu vs Angkatan"
const COHORT_AVERAGE = {
  ip: 3.08,
  kehadiran: 79,
  label: "Rata-rata Angkatan TI Sem. 5",
};

// Setiap kelas: kehadiran (%), sks, nilaiMutu (grade point saat ini),
// tugas & kuis untuk gambaran lebih detail, tren 4 minggu terakhir untuk sparkline.
const CLASSES = [
  {
    id: "struktur-data",
    nama: "Struktur Data & Algoritma",
    dosen: "Dr. Amir Hidayat",
    sks: 3,
    kehadiran: 62,
    nilaiMutu: 2.0,
    status: "risk",
    catatan:
      "2 tugas belum dikumpulkan & nilai kuis turun 2 minggu berturut-turut.",
    mono: "SD",
    icon: "tree",
    color: "#D9483A",
    tugas: { terkumpul: 3, total: 5 },
    kuis: 58,
    tren: [85, 78, 70, 62],
  },
  {
    id: "basis-data",
    nama: "Basis Data Lanjut",
    dosen: "Rina Kartika, M.Kom",
    sks: 3,
    kehadiran: 88,
    nilaiMutu: 3.7,
    status: "good",
    catatan: "Performa stabil, terus pertahankan ritmenya.",
    mono: "BD",
    icon: "database",
    color: "#1F9D5B",
    tugas: { terkumpul: 6, total: 6 },
    kuis: 88,
    tren: [90, 89, 86, 88],
  },
  {
    id: "pemrograman-web",
    nama: "Pemrograman Web",
    dosen: "Fajar Nugroho, M.T",
    sks: 3,
    kehadiran: 95,
    nilaiMutu: 4.0,
    status: "good",
    catatan: "Kelas paling konsisten semester ini. Mantap!",
    mono: "PW",
    icon: "code",
    color: "#1F9D5B",
    tugas: { terkumpul: 7, total: 7 },
    kuis: 93,
    tren: [96, 94, 95, 95],
  },
  {
    id: "matematika-diskrit",
    nama: "Matematika Diskrit",
    dosen: "Dr. Siti Rahmawati",
    sks: 2,
    kehadiran: 74,
    nilaiMutu: 3.0,
    status: "warn",
    catatan: "Nilai tugas terakhir sedikit di bawah rata-rata kelas.",
    mono: "MD",
    icon: "sigma",
    color: "#E4A11B",
    tugas: { terkumpul: 4, total: 5 },
    kuis: 71,
    tren: [80, 78, 76, 74],
  },
  {
    id: "etika-profesi",
    nama: "Etika & Profesi TI",
    dosen: "Bayu Saputra, M.Kom",
    sks: 2,
    kehadiran: 100,
    nilaiMutu: 4.0,
    status: "good",
    catatan: "Kehadiran sempurna, partisipasi diskusi aktif.",
    mono: "EP",
    icon: "scale",
    color: "#1F9D5B",
    tugas: { terkumpul: 5, total: 5 },
    kuis: 95,
    tren: [100, 100, 100, 100],
  },
  {
    id: "kecerdasan-buatan",
    nama: "Kecerdasan Buatan",
    dosen: "Dr. Amir Hidayat",
    sks: 3,
    kehadiran: 80,
    nilaiMutu: 2.7,
    status: "warn",
    catatan: "Partisipasi forum diskusi menurun 2 minggu terakhir.",
    mono: "KB",
    icon: "brain",
    color: "#E4A11B",
    tugas: { terkumpul: 5, total: 6 },
    kuis: 75,
    tren: [88, 85, 82, 80],
  },
];

// Tren IP per semester (semester 5 = proyeksi berjalan)
const IP_TREND = [
  { semester: "Sem 1", ip: 3.75 },
  { semester: "Sem 2", ip: 3.6 },
  { semester: "Sem 3", ip: 3.42 },
  { semester: "Sem 4", ip: 3.25 },
  { semester: "Sem 5*", ip: 3.2 },
];

const RECOMMENDATIONS = [
  {
    title: "Fokus Struktur Data & Algoritma",
    text: "Tambah 2 jam belajar mandiri tiap minggu, prioritaskan materi rekursi & pohon biner.",
  },
  {
    title: "Ikuti kelas asistensi",
    text: "Asistensi Struktur Data ada tiap Rabu 15.00 di Lab 3 — cocok buat kejar ketertinggalan tugas.",
  },
  {
    title: "Konsultasi dosen wali",
    text: "Jadwalkan konsultasi sebelum UTS minggu depan supaya strategi belajarmu lebih terarah.",
  },
];

/* ---------------------------------------------------------
   KALIKA — basis jawaban chat (rule-based)
   Setiap rule bisa punya "action" -> tombol yang langsung
   membawa mahasiswa ke tab terkait (biar bukan cuma teks).
--------------------------------------------------------- */
const KALIKA_INTRO = [
  "Halo, Nadira. Aku Kalika, kembaran digitalmu di EduTwin AI 🙂",
  "Ada yang mau diceritain soal kuliah minggu ini? Aku di sini buat dengerin, sekaligus bantu lihat datanya.",
];

const KALIKA_QUICK_REPLIES = [
  "Aku stres deadline 😩",
  "IP aku turun terus",
  "Gimana atur waktu belajar?",
  "Kehadiranku aman nggak?",
];

const KALIKA_RULES = [
  {
    keywords: [
      "halo",
      "hai",
      "hi ",
      "pagi",
      "siang",
      "malam",
      "assalamualaikum",
    ],
    reply:
      "Halo juga! Ada yang lagi kamu pikirin soal kuliah, atau mau lihat-lihat kondisi akademikmu dulu?",
  },
  {
    keywords: ["makasih", "terima kasih", "thanks", "thank you"],
    reply:
      "Sama-sama! Aku selalu di sini kalau kamu butuh cerita atau cek kondisi akademik lagi 🙂",
  },
  {
    keywords: [
      "stres",
      "capek",
      "burnout",
      "cape",
      "lelah",
      "deadline",
      "overwhelmed",
    ],
    reply:
      "Wajar banget kalau lagi berat, apalagi Struktur Data & Algoritma kehadiranmu baru 62% dan ada 2 tugas yang belum kekirim — itu bisa jadi salah satu sumber tekanannya. Coba pecah jadi target kecil: hari ini fokus 1 tugas dulu aja, nggak perlu semua sekaligus.",
    action: { label: "Lihat detail Struktur Data →", target: "kelas" },
  },
  {
    keywords: [
      "nyerah",
      "gak kuat",
      "ga kuat",
      "capek hidup",
      "give up",
      "menyerah",
    ],
    reply:
      "Makasih udah mau cerita ini ke aku. Kalau rasanya udah berat banget sampai segitunya, penting buat ngobrol juga sama orang yang bisa bantu langsung — misalnya Layanan Konseling Mahasiswa di kampusmu atau orang terdekat yang kamu percaya. Aku tetap di sini kalau kamu mau lanjut cerita soal kuliahnya.",
  },
  {
    keywords: [
      "ipk",
      "ip semester",
      " ip ",
      "ip aku",
      "ip turun",
      "ip normal",
      "nilai jelek",
      "anjlok",
    ],
    reply:
      "IP kamu memang tren-nya turun pelan-pelan: dari 3.75 di semester 1 jadi proyeksi 3.20 semester ini. Penyumbang terbesarnya kelihatan dari Struktur Data & Algoritma. Coba buka tab 'Tren IP & Simulasi' — kamu bisa lihat kalau nilai itu naik jadi B aja, proyeksi IP-mu bisa naik lumayan. Soal 'IP normal berapa', sebenarnya nggak ada angka baku — yang penting tren kamu ke arah naik, bukan angka sempurna.",
    action: { label: "Buka Tren IP & Simulasi →", target: "tren" },
  },
  {
    keywords: ["waktu", "atur", "jadwal", "manajemen waktu"],
    reply:
      "Buat manajemen waktu, coba mulai dari 1 hal: blok 2 jam di kalendermu khusus buat Struktur Data, taruh di jam kamu paling fokus. Terus manfaatin asistensi hari Rabu 15.00 — itu waktu paling efisien buat nanya langsung ketimbang belajar sendirian.",
  },
  {
    keywords: ["kehadiran", "absen", "bolos"],
    reply:
      "Rata-rata kehadiranmu semester ini 83%, cukup baik — cuma Struktur Data & Algoritma yang masih 62% dan itu yang bikin statusnya 'Risiko Tinggi'. Kalau bisa hadir penuh 3 minggu ke depan, statusnya berpotensi turun ke 'Perlu Perhatian'.",
    action: { label: "Lihat semua kelas →", target: "kelas" },
  },
  {
    keywords: ["dosen", "cpmk", "pengajuan", "ajukan ide", "konsul"],
    reply:
      "Sebelum ngobrol ke dosen, coba siapin 3 hal dulu: (1) ide/pertanyaanmu dalam 1-2 kalimat, (2) alasan singkat kaitannya ke materi/CPMK, (3) pertanyaan spesifik yang mau kamu tanyakan. Kirim email dulu buat minta waktu konsultasi, biar dosennya juga siap.",
  },
  {
    keywords: ["tugas", "pr ", "deadline tugas"],
    reply:
      "Progres tugasmu paling ketinggalan ada di Struktur Data & Algoritma (3 dari 5 terkumpul). Coba selesaikan yang belum dikumpulkan itu dulu sebelum ambil tugas baru dari kelas lain, biar nggak numpuk.",
    action: { label: "Cek progres tugas →", target: "kelas" },
  },
];

const KALIKA_FALLBACK = [
  "Boleh cerita lebih detail? Biar aku bisa bantu kaitkan sama data akademikmu juga.",
  "Hmm, aku belum sepenuhnya nangkep maksudnya. Ini soal mata kuliah tertentu, jadwal, atau lebih ke perasaan capeknya?",
  "Coba ceritain dengan kata lain, atau pilih salah satu topik cepat di bawah ya.",
];

/* ---------------------------------------------------------
   Tabel perbandingan — "Kenapa EduTwin AI?"
   mark: "yes" | "no" | "partial"
--------------------------------------------------------- */
const COMPARISON = [
  {
    aspek: "Sumber data",
    siakad: { mark: "partial", text: "Nilai akhir per semester" },
    lms: { mark: "partial", text: "Materi & pengumpulan tugas" },
    edutwin: {
      mark: "yes",
      text: "Nilai, kehadiran, tugas, kuis & aktivitas — real-time",
    },
  },
  {
    aspek: "Deteksi risiko akademik",
    siakad: { mark: "no", text: "Baru terlihat saat nilai akhir keluar" },
    lms: { mark: "no", text: "Tidak tersedia" },
    edutwin: { mark: "yes", text: "Sejak pertengahan semester" },
  },
  {
    aspek: "Alasan yang bisa dijelaskan (Explainable AI)",
    siakad: { mark: "no", text: "Tidak ada" },
    lms: { mark: "no", text: "Tidak ada" },
    edutwin: { mark: "yes", text: "Alasan spesifik per mata kuliah" },
  },
  {
    aspek: "Rekomendasi belajar",
    siakad: { mark: "no", text: "Tidak ada" },
    lms: { mark: "partial", text: "Generik, sama untuk semua" },
    edutwin: { mark: "yes", text: "Personal, sesuai data individu" },
  },
  {
    aspek: 'Simulasi "what-if" nilai',
    siakad: { mark: "no", text: "Tidak ada" },
    lms: { mark: "no", text: "Tidak ada" },
    edutwin: { mark: "yes", text: "Proyeksi IP langsung dihitung" },
  },
  {
    aspek: "Dashboard prioritas untuk dosen wali",
    siakad: { mark: "no", text: "Harus cek satu-satu manual" },
    lms: { mark: "no", text: "Tidak tersedia" },
    edutwin: { mark: "yes", text: "Otomatis terurut berdasarkan risiko" },
  },
];
