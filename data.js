/* =========================================================
   Kawal Studi — data.js (Seed Database)
   Data contoh (dummy) untuk demo/prototipe. Saat aplikasi
   pertama dibuka, seed ini ditanam ke database lokal (db.js);
   selanjutnya semua perubahan dibaca/ditulis dari database.
   ========================================================= */

const GROUP_META = {
  kip: {
    label: "Penerima KIP-Kuliah",
    short: "KIP-K",
    desc: "Wajib menjaga IP di atas ambang minimum agar pendanaan tidak dievaluasi/dicabut.",
  },
  organisasi: {
    label: "Aktivis Organisasi (BEM/UKM)",
    short: "Organisasi",
    desc: "Beban kegiatan organisasi berisiko menggerus kehadiran & waktu belajar.",
  },
  kerja: {
    label: "Kuliah Sambil Bekerja",
    short: "Bekerja",
    desc: "Jam kerja mengurangi waktu belajar dan fleksibilitas jadwal kuliah.",
  },
};

const SEED_DB = {
  version: 1,
  student: {
    name: "Nadira Putri Ramadhani",
    firstName: "Nadira",
    prodi: "Teknik Informatika",
    semester: 5,
    // Profil risiko — bisa lebih dari satu, diubah di tab Profil & Data
    groups: ["kip", "organisasi"],
    kipMinIP: 2.75, // ambang IP KIP — sesuaikan dengan ketentuan PT
    bebanMingguan: { organisasi: 14, kerja: 0 }, // jam/minggu
  },
  classes: [
    {
      id: "struktur-data",
      nama: "Struktur Data & Algoritma",
      dosen: "Dr. Amir Hidayat",
      sks: 3,
      kehadiran: 62,
      nilaiMutu: 2.0,
      catatan: "2 tugas belum dikumpulkan & nilai kuis turun 2 minggu berturut-turut.",
      mono: "SD",
      icon: "tree",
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
      catatan: "Performa stabil, terus pertahankan ritmenya.",
      mono: "BD",
      icon: "database",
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
      catatan: "Kelas paling konsisten semester ini. Mantap!",
      mono: "PW",
      icon: "code",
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
      catatan: "Nilai tugas terakhir sedikit di bawah rata-rata kelas.",
      mono: "MD",
      icon: "sigma",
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
      catatan: "Kehadiran sempurna, partisipasi diskusi aktif.",
      mono: "EP",
      icon: "scale",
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
      catatan: "Partisipasi forum diskusi menurun 2 minggu terakhir.",
      mono: "KB",
      icon: "brain",
      tugas: { terkumpul: 5, total: 6 },
      kuis: 75,
      tren: [88, 85, 82, 80],
    },
  ],
  // Titik semester berjalan diisi runtime dari computeIP()
  ipHistory: [
    { semester: "Sem 1", ip: 3.75 },
    { semester: "Sem 2", ip: 3.6 },
    { semester: "Sem 3", ip: 3.42 },
    { semester: "Sem 4", ip: 3.25 },
    { semester: "Sem 5*", ip: null },
  ],
};

/* ---------------------------------------------------------
   KALIKA — asisten AI personal (rule-based + data live)
   `reply` = fungsi(ctx) → teks selalu sinkron dengan database
   & profil risiko pengguna (KIP-K / organisasi / bekerja).
--------------------------------------------------------- */
const KALIKA_INTRO = [
  "Halo! Aku Kalika, asisten personal kamu di Kawal Studi 🙂",
  "Aku tahu kamu punya banyak peran — yuk kita jaga bareng-bareng supaya studimu tetap terkawal. Ada yang mau diceritain?",
];

const KALIKA_QUICK_REPLIES = [
  "Aku stres deadline 😩",
  "IP aku turun terus",
  "Aman nggak KIP-ku?",
  "Organisasi lagi padat banget",
];

const KALIKA_RULES = [
  {
    keywords: ["halo", "hai", "hi ", "pagi", "siang", "malam", "assalamualaikum"],
    reply: () =>
      "Halo juga! Ada yang lagi kamu pikirin soal kuliah, atau mau lihat-lihat kondisi akademikmu dulu?",
  },
  {
    keywords: ["makasih", "terima kasih", "thanks", "thank you"],
    reply: () =>
      "Sama-sama! Aku selalu di sini kalau kamu butuh cerita atau cek kondisi akademik lagi 🙂",
  },
  {
    keywords: ["stres", "capek", "burnout", "cape", "lelah", "deadline", "overwhelmed"],
    reply: (ctx) => {
      const w = ctx.worst;
      const missing = w.tugas.total - w.tugas.terkumpul;
      const detilTugas = missing > 0 ? ` dan ada ${missing} tugas yang belum kekirim` : "";
      const beban = ctx.totalBeban > 0 ? ` Ditambah ${ctx.totalBeban} jam/minggu buat ${ctx.bebanLabel}, wajar kalau energimu kebagi.` : "";
      return `Wajar banget kalau lagi berat.${beban} Dari datamu, ${w.nama} kelihatan jadi sumber tekanan terbesar — kehadiranmu di sana ${w.kehadiran}%${detilTugas}. Coba pecah jadi target kecil: hari ini fokus 1 tugas dulu aja, nggak perlu semua sekaligus.`;
    },
    action: { label: "Lihat detail kelasnya →", target: "kelas" },
  },
  {
    // Rule keselamatan — JANGAN diubah menjadi berbasis data.
    keywords: ["nyerah", "gak kuat", "ga kuat", "capek hidup", "give up", "menyerah"],
    reply: () =>
      "Makasih udah mau cerita ini ke aku. Kalau rasanya udah berat banget sampai segitunya, penting buat ngobrol juga sama orang yang bisa bantu langsung — misalnya Layanan Konseling Mahasiswa di kampusmu atau orang terdekat yang kamu percaya. Aku tetap di sini kalau kamu mau lanjut cerita soal kuliahnya.",
  },
  {
    keywords: ["kip", "beasiswa", "bidikmisi"],
    reply: (ctx) => {
      if (!ctx.groups.includes("kip"))
        return "Di profilmu, kamu belum ditandai sebagai penerima KIP-Kuliah. Kalau ternyata iya, ubah dulu di tab Profil & Data, nanti aku bantu pantau ambang IP-nya.";
      const margin = (ctx.ip - ctx.kipMinIP).toFixed(2);
      if (ctx.ip < ctx.kipMinIP)
        return `Perlu perhatian serius: IP berjalanmu ${ctx.ip.toFixed(2)}, di BAWAH ambang minimum KIP (${ctx.kipMinIP.toFixed(2)}). Segera temui dosen wali/pengelola KIP di kampusmu untuk menyusun rencana perbaikan — makin cepat, makin banyak opsi.`;
      return `IP berjalanmu ${ctx.ip.toFixed(2)}, masih ${margin} poin di atas ambang minimum KIP (${ctx.kipMinIP.toFixed(2)}). Tapi tren IP-mu menurun beberapa semester terakhir, jadi margin ini bisa menipis. Coba cek tab Tren & Simulasi — di sana kelihatan nilai mana yang paling efektif diperbaiki buat mengamankan margin-mu.`;
    },
    action: { label: "Buka Tren IP & Simulasi →", target: "tren" },
  },
  {
    keywords: ["organisasi", "bem", "ukm", "kepanitiaan", "rapat", "event", "proker"],
    reply: (ctx) => {
      const jam = ctx.beban.organisasi || 0;
      const risky = ctx.riskClasses[0] || ctx.worst;
      const pembuka =
        jam >= 12
          ? `Beban organisasimu tercatat ${jam} jam/minggu — itu setara 4-5 mata kuliah tambahan.`
          : `Beban organisasimu tercatat ${jam} jam/minggu.`;
      return `${pembuka} Yang perlu diwaspadai: kehadiran ${risky.nama} kamu ${risky.kehadiran}% dan trennya menurun — pola klasik minggu-minggu padat kegiatan. Bukan berarti harus berhenti organisasi; coba blokir dulu jadwal kuliah & deadline di kalender SEBELUM ambil tugas kepanitiaan baru, dan komunikasikan ke tim kalau minggu ujian kamu off.`;
    },
    action: { label: "Cek kelas berisiko →", target: "kelas" },
  },
  {
    keywords: ["kerja", "shift", "part time", "part-time", "lembur"],
    reply: (ctx) => {
      const jam = ctx.beban.kerja || 0;
      if (!ctx.groups.includes("kerja") && jam === 0)
        return "Kamu belum menandai profil 'kuliah sambil bekerja'. Kalau kamu bekerja, isi jam kerjamu di tab Profil & Data supaya aku bisa bantu perhitungkan bebannya.";
      return `Dengan ${jam} jam kerja/minggu, waktu belajarmu memang terbatas — jadi kuncinya efisiensi, bukan durasi. Prioritaskan kelas dengan skor terendah (${ctx.worst.nama}, skor ${ctx.worst.assessment.score}/100), manfaatkan waktu commute buat review materi ringan, dan kalau memungkinkan negosiasikan shift agar tidak bentrok jam kuliah wajib.`;
    },
  },
  {
    keywords: ["ipk", "ip semester", " ip ", "ip aku", "ip turun", "ip normal", "nilai jelek", "anjlok"],
    reply: (ctx) => {
      const first = ctx.ipTrend[0];
      const arah = ctx.ip < first.ip ? "turun pelan-pelan" : "cenderung stabil";
      const kip = ctx.groups.includes("kip")
        ? ` Sebagai penerima KIP, jaga jaraknya dari ambang ${ctx.kipMinIP.toFixed(2)} ya.`
        : "";
      return `IP kamu tren-nya ${arah}: dari ${first.ip.toFixed(2)} di ${first.semester} jadi proyeksi ${ctx.ip.toFixed(2)} semester ini. Penyumbang terbesarnya ${ctx.worst.nama} (nilai saat ini ${ctx.worst.nilaiMutu.toFixed(1)}).${kip} Coba simulasi di tab Tren — kelihatan seberapa besar IP-mu naik kalau nilai itu membaik.`;
    },
    action: { label: "Buka Tren IP & Simulasi →", target: "tren" },
  },
  {
    keywords: ["waktu", "atur", "jadwal", "manajemen waktu"],
    reply: (ctx) => {
      const beban = ctx.totalBeban > 0 ? ` Sisihkan dulu ${ctx.totalBeban} jam ${ctx.bebanLabel}-mu di kalender, baru` : " Mulai dengan";
      return `Buat manajemen waktu:${beban} blok 2 jam khusus untuk ${ctx.worst.nama} di jam kamu paling fokus. Nanya langsung di sesi asistensi/konsultasi jauh lebih efisien daripada belajar sendirian pas materi udah ketinggalan.`;
    },
  },
  {
    keywords: ["kehadiran", "absen", "bolos"],
    reply: (ctx) => {
      const risky = ctx.riskClasses;
      if (!risky.length)
        return `Rata-rata kehadiranmu semester ini ${ctx.avgAttendance}% dan nggak ada kelas berstatus risiko tinggi. Aman — pertahankan ya!`;
      const r = risky[0];
      return `Rata-rata kehadiranmu ${ctx.avgAttendance}%, tapi ${r.nama} masih ${r.kehadiran}% dan model menandainya '${r.assessment.statusLabel}' (skor ${r.assessment.score}). Ingat, kehadiran di bawah 75% umumnya jadi syarat tidak boleh ikut ujian. Hadir penuh beberapa minggu ke depan bisa membalik proyeksinya.`;
    },
    action: { label: "Lihat semua kelas →", target: "kelas" },
  },
  {
    keywords: ["dosen", "cpmk", "pengajuan", "ajukan ide", "konsul"],
    reply: () =>
      "Sebelum ngobrol ke dosen, siapin 3 hal dulu: (1) ide/pertanyaanmu dalam 1-2 kalimat, (2) alasan singkat kaitannya ke materi/CPMK, (3) pertanyaan spesifik yang mau kamu tanyakan. Kirim email dulu buat minta waktu konsultasi, biar dosennya juga siap.",
  },
  {
    keywords: ["tugas", "pr ", "deadline tugas"],
    reply: (ctx) => {
      const behind = [...ctx.classes]
        .filter((c) => c.tugas.terkumpul < c.tugas.total)
        .sort((a, b) => a.tugas.terkumpul / a.tugas.total - b.tugas.terkumpul / b.tugas.total)[0];
      if (!behind) return "Semua tugasmu terkumpul lengkap di semua kelas. Keren!";
      return `Progres tugasmu paling ketinggalan ada di ${behind.nama} (${behind.tugas.terkumpul} dari ${behind.tugas.total} terkumpul). Selesaikan yang itu dulu sebelum ambil tugas baru dari kelas lain, biar nggak numpuk.`;
    },
    action: { label: "Cek progres tugas →", target: "kelas" },
  },
];

const KALIKA_FALLBACK = [
  "Boleh cerita lebih detail? Biar aku bisa bantu kaitkan sama data akademikmu juga.",
  "Hmm, aku belum sepenuhnya nangkep maksudnya. Ini soal mata kuliah tertentu, jadwal, organisasi/kerjaan, atau lebih ke perasaan capeknya?",
  "Coba ceritain dengan kata lain, atau pilih salah satu topik cepat di bawah ya.",
];
