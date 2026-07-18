/* =========================================================
   Kawal Studi — script.js (v3)
   Platform pendampingan akademik berbasis explainable AI
   untuk mahasiswa berisiko: penerima KIP-K, aktivis
   organisasi, dan mahasiswa yang kuliah sambil bekerja.

   Arsitektur:
   [db.js: database lokal] → STATE → [model risiko + XAI]
   → render UI → input pengguna → STATE → DB.save → render
   ========================================================= */

let STATE = null;
let classFilter = "semua";
let classSearch = "";
let goToView = () => {};
let askKalikaAbout = () => {};

/* ---------------------------------------------------------
   MODEL RISIKO PER KELAS (explainable) — sama dengan v2:
   35% kehadiran + 25% tugas + 25% kuis + 15% tren.
   Ambang: <65 Risiko Tinggi, 65-79 Perlu Perhatian, ≥80 Aman.
   Catatan desain: beban eksternal (organisasi/kerja) TIDAK
   dimasukkan ke skor — ia bukan indikator performa, melainkan
   KONTEKS yang dipakai untuk penjelasan & rekomendasi.
--------------------------------------------------------- */
const RISK_THRESHOLDS = { risk: 65, warn: 80 };
const STATUS_LABEL = { good: "Aman", warn: "Perlu Perhatian", risk: "Risiko Tinggi" };
const STATUS_COLOR = { good: "#1F9D5B", warn: "#E4A11B", risk: "#D9483A" };
const SAFE_ATTENDANCE = 75; // umum: syarat minimal ikut ujian
const KIP_SAFE_MARGIN = 0.3; // margin IP di atas ambang KIP yang dianggap aman

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

function linearSlope(values) {
  const n = values.length;
  if (n < 2) return 0;
  const xMean = (n - 1) / 2;
  const yMean = values.reduce((a, b) => a + b, 0) / n;
  let num = 0, den = 0;
  values.forEach((v, i) => {
    num += (i - xMean) * (v - yMean);
    den += (i - xMean) ** 2;
  });
  return den ? num / den : 0;
}

function projectWeeksAhead(tren, weeks = 3) {
  const last4 = tren.slice(-4);
  return clamp(Math.round(last4[last4.length - 1] + linearSlope(last4) * weeks), 0, 100);
}

function computeRiskAssessment(c) {
  const tugasPct = (c.tugas.terkumpul / c.tugas.total) * 100;
  const last4 = c.tren.slice(-4);
  const slope = linearSlope(last4);
  const trendScore = clamp(50 + slope * 5, 0, 100);

  const factors = [
    { key: "kehadiran", label: "Kehadiran", weight: 0.35, value: c.kehadiran, satuan: "%" },
    { key: "tugas", label: "Tugas terkumpul", weight: 0.25, value: tugasPct, satuan: "%" },
    { key: "kuis", label: "Rata-rata kuis", weight: 0.25, value: c.kuis, satuan: "" },
    { key: "tren", label: "Tren 4 minggu", weight: 0.15, value: trendScore, satuan: "" },
  ].map((f) => ({ ...f, kontribusi: +(f.weight * f.value).toFixed(1) }));

  const score = Math.round(factors.reduce((s, f) => s + f.kontribusi, 0));
  const status = score < RISK_THRESHOLDS.risk ? "risk" : score < RISK_THRESHOLDS.warn ? "warn" : "good";
  const weakest = factors.filter((f) => f.key !== "tren").sort((a, b) => a.value - b.value)[0];

  return {
    score,
    status,
    statusLabel: STATUS_LABEL[status],
    factors,
    weakest,
    slope: +slope.toFixed(1),
    projectedAttendance: projectWeeksAhead(c.tren, 3),
  };
}

function assessAllClasses() {
  STATE.classes.forEach((c) => {
    c.assessment = computeRiskAssessment(c);
    c.status = c.assessment.status;
    c.color = STATUS_COLOR[c.status];
  });
  STATE.ipHistory[STATE.ipHistory.length - 1].ip = computeIP(STATE.classes);
}

function computeAverageAttendance() {
  const total = STATE.classes.reduce((sum, c) => sum + c.kehadiran, 0);
  return Math.round(total / STATE.classes.length);
}

function computeIP(classes) {
  const totalSKS = classes.reduce((sum, c) => sum + c.sks, 0);
  const weighted = classes.reduce((sum, c) => sum + c.sks * c.nilaiMutu, 0);
  return weighted / totalSKS;
}

function computeHealthScoreExplained() {
  const avgAttendance = computeAverageAttendance();
  const ip = computeIP(STATE.classes);
  const goodRatio = STATE.classes.filter((c) => c.status === "good").length / STATE.classes.length;

  const parts = [
    { label: "Rata-rata kehadiran", weight: 0.4, value: avgAttendance, tampil: `${avgAttendance}%` },
    { label: "IP semester berjalan", weight: 0.4, value: (ip / 4) * 100, tampil: ip.toFixed(2) + " / 4.00" },
    { label: "Rasio kelas berstatus Aman", weight: 0.2, value: goodRatio * 100, tampil: `${Math.round(goodRatio * 100)}%` },
  ].map((p) => ({ ...p, kontribusi: +(p.weight * p.value).toFixed(1) }));

  const score = Math.round(parts.reduce((s, p) => s + p.kontribusi, 0));
  return { score, parts, avgAttendance, ip };
}

function statusFromScore(score) {
  if (score >= 85) return { label: "Kondisimu solid, terus pertahankan!", cls: "good" };
  if (score >= 60) return { label: "Perlu perhatian di beberapa mata kuliah.", cls: "warn" };
  return { label: "Risiko tinggi — yuk cari bantuan lebih awal.", cls: "risk" };
}

/* ---------------------------------------------------------
   BOOTSTRAP + RERENDER TERPUSAT
--------------------------------------------------------- */
document.addEventListener("DOMContentLoaded", () => {
  const { state, isFirstRun } = DB.init(SEED_DB);
  STATE = state;

  initNavigation();
  initClassToolbar();
  initSimulator();
  initChat();
  initProfileForm();
  initDataTools();
  initExplainToggle();

  rerenderAll();

  if (isFirstRun) openOnboarding();
});

function persistAndRerender() {
  assessAllClasses();
  DB.save(STATE);
  rerenderAll();
}

function rerenderAll() {
  assessAllClasses();
  renderIdentity();
  renderHero();
  renderContextRibbon();
  renderScoreExplain();
  renderEarlyWarnings();
  renderClassPreview();
  renderClassFull();
  renderRecommendations();
  drawLineChart(document.getElementById("ipChartMini"), STATE.ipHistory, { compact: true });
  drawLineChart(document.getElementById("ipChartFull"), STATE.ipHistory, { compact: false });
  refreshSimulator();
  renderProfileForm();
  renderClassEditor();
}

/* ---------------------------------------------------------
   NAVIGATION
--------------------------------------------------------- */
function initNavigation() {
  const navItems = document.querySelectorAll("[data-target]");
  const views = document.querySelectorAll(".view");
  const topbarTitle = document.getElementById("topbarTitle");
  const sidebar = document.getElementById("sidebar");
  const menuToggle = document.getElementById("menuToggle");
  const openChatBtn = document.getElementById("openChatBtn");

  const titleMap = {
    ringkasan: "Ringkasan",
    kelas: "Kelas Saya",
    tren: "Tren IP & Simulasi",
    profil: "Profil & Data",
    chat: "Ngobrol dengan Kalika",
  };

  function goTo(target) {
    views.forEach((v) => v.classList.toggle("is-active", v.id === `view-${target}`));
    document.querySelectorAll(".nav__item").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.target === target);
    });
    topbarTitle.textContent = titleMap[target] || "";
    sidebar.classList.remove("is-open");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  goToView = goTo;

  navItems.forEach((btn) => btn.addEventListener("click", () => goTo(btn.dataset.target)));
  openChatBtn.addEventListener("click", () => goTo("chat"));
  menuToggle.addEventListener("click", () => sidebar.classList.toggle("is-open"));
}

/* ---------------------------------------------------------
   IDENTITAS + KONTEKS PROFIL RISIKO
--------------------------------------------------------- */
function renderIdentity() {
  const s = STATE.student;
  const nameEl = document.getElementById("chipName");
  const metaEl = document.getElementById("chipMeta");
  const avatarEl = document.getElementById("chipAvatar");
  const greetEl = document.getElementById("greetName");
  if (nameEl) nameEl.textContent = s.name.split(" ").slice(0, 3).join(" ");
  if (metaEl) metaEl.textContent = `${s.prodi} · Sem. ${s.semester}`;
  if (avatarEl) avatarEl.textContent = s.name.split(" ").map((w) => w[0]).slice(0, 2).join("");
  if (greetEl) greetEl.textContent = s.firstName;
}

function renderContextRibbon() {
  const el = document.getElementById("contextRibbon");
  if (!el) return;
  const s = STATE.student;
  const ip = computeIP(STATE.classes);

  const chips = s.groups.map((g) => `<span class="ctx-chip">${GROUP_META[g].short}</span>`).join("");
  let kipLine = "";
  if (s.groups.includes("kip")) {
    const margin = ip - s.kipMinIP;
    const cls = margin < 0 ? "risk" : margin < KIP_SAFE_MARGIN ? "warn" : "good";
    const teks =
      margin < 0
        ? `IP berjalan ${ip.toFixed(2)} berada DI BAWAH ambang minimum KIP-Kuliah (${s.kipMinIP.toFixed(2)}). Segera hubungi dosen wali/pengelola KIP.`
        : `IP berjalan ${ip.toFixed(2)} masih ${margin.toFixed(2)} poin di atas ambang minimum KIP-Kuliah (${s.kipMinIP.toFixed(2)})${margin < KIP_SAFE_MARGIN ? " — margin menipis, waspadai tren menurun." : "."}`;
    kipLine = `<p class="ctx-kip ctx-kip--${cls}">${teks}</p>`;
  }
  const beban = s.bebanMingguan.organisasi + s.bebanMingguan.kerja;
  const bebanLine =
    beban > 0
      ? `<p class="ctx-beban">Beban di luar kuliah: <b>${beban} jam/minggu</b>${s.bebanMingguan.organisasi ? ` (organisasi ${s.bebanMingguan.organisasi} jam` : ""}${s.bebanMingguan.kerja ? `${s.bebanMingguan.organisasi ? ", " : " ("}kerja ${s.bebanMingguan.kerja} jam` : ""}${beban ? ")" : ""} — dipakai model sebagai konteks rekomendasi.</p>`
      : "";

  el.innerHTML = `<div class="ctx-chips"><span class="ctx-label">Profil risiko:</span>${chips || '<span class="ctx-chip ctx-chip--empty">belum diatur</span>'}</div>${kipLine}${bebanLine}`;
}

/* ---------------------------------------------------------
   HERO + EXPLAINABILITY SKOR
--------------------------------------------------------- */
function renderHero() {
  const { score, avgAttendance, ip } = computeHealthScoreExplained();
  const prevIP = STATE.ipHistory[STATE.ipHistory.length - 2].ip;
  const status = statusFromScore(score);
  const riskCount = STATE.classes.filter((c) => c.status !== "good").length;

  const ring = document.getElementById("heroRing");
  ring.style.setProperty("--self-pct", avgAttendance);
  ring.style.setProperty("--twin-pct", score);

  document.getElementById("heroScore").textContent = score;
  document.getElementById("heroStatus").textContent = status.label;

  const upd = STATE.updatedAt ? new Date(STATE.updatedAt) : new Date();
  document.getElementById("heroUpdated").textContent =
    "Data diperbarui " + upd.toLocaleString("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

  document.getElementById("statAttendance").textContent = `${avgAttendance}%`;
  document.getElementById("statIP").textContent = ip.toFixed(2);

  const delta = +(ip - prevIP).toFixed(2);
  document.getElementById("statIPDelta").textContent =
    delta < 0 ? `turun ${Math.abs(delta)} dari semester lalu` : delta > 0 ? `naik ${delta} dari semester lalu` : "sama seperti semester lalu";

  document.getElementById("statRiskCount").textContent = riskCount;
}

function initExplainToggle() {
  const wrap = document.getElementById("scoreExplain");
  const toggle = document.getElementById("explainToggle");
  if (!wrap || !toggle) return;
  toggle.addEventListener("click", () => {
    wrap.hidden = !wrap.hidden;
    toggle.textContent = wrap.hidden ? "Kenapa skor ini? ▾" : "Sembunyikan penjelasan ▴";
  });
}

function renderScoreExplain() {
  const wrap = document.getElementById("scoreExplain");
  if (!wrap) return;
  const { score, parts } = computeHealthScoreExplained();
  wrap.innerHTML = `
    <p class="score-explain__intro">Skor <b>${score}</b> adalah jumlah kontribusi tiga faktor berikut (bobot × nilai):</p>
    ${parts
      .map(
        (p) => `
      <div class="explain-row">
        <div class="explain-row__head">
          <span>${p.label}</span>
          <span class="explain-row__math">${Math.round(p.weight * 100)}% × ${p.tampil} = <b>${p.kontribusi} poin</b></span>
        </div>
        <div class="explain-track"><div class="explain-fill" style="width:${(p.kontribusi / score) * 100}%"></div></div>
      </div>`
      )
      .join("")}
    <p class="score-explain__note">Model, bobot, dan ambang bersifat transparan dan dapat diaudit — pendekatan <i>explainable AI</i> Kawal Studi.</p>
  `;
}

/* ---------------------------------------------------------
   DETEKSI DINI — proyeksi 3 minggu + ambang KIP
--------------------------------------------------------- */
function renderEarlyWarnings() {
  const list = document.getElementById("earlyWarnList");
  const panel = document.getElementById("earlyWarnPanel");
  if (!list || !panel) return;

  const items = [];

  // 1) Peringatan KIP (jika relevan)
  const s = STATE.student;
  if (s.groups.includes("kip")) {
    const ip = computeIP(STATE.classes);
    const margin = ip - s.kipMinIP;
    if (margin < KIP_SAFE_MARGIN) {
      items.push(`
        <li class="warn-item">
          <span class="warn-item__badge" style="background:${margin < 0 ? STATUS_COLOR.risk : STATUS_COLOR.warn}">KIP</span>
          <div>
            <p class="warn-item__title">Margin IP terhadap ambang KIP-Kuliah menipis</p>
            <p class="warn-item__text">IP berjalan <b>${ip.toFixed(2)}</b> vs ambang minimum <b>${s.kipMinIP.toFixed(2)}</b>
            (selisih ${margin.toFixed(2)}). ${margin < 0 ? "Status pendanaan berisiko dievaluasi — segera konsultasi ke dosen wali/pengelola KIP." : "Gunakan Simulasi What-If untuk melihat nilai mana yang paling efektif diperbaiki."}</p>
          </div>
        </li>`);
    }
  }

  // 2) Peringatan proyeksi kehadiran per kelas
  STATE.classes
    .filter((c) => c.assessment.projectedAttendance < SAFE_ATTENDANCE)
    .sort((a, b) => a.assessment.projectedAttendance - b.assessment.projectedAttendance)
    .forEach((c) => {
      const a = c.assessment;
      items.push(`
      <li class="warn-item">
        <span class="warn-item__badge" style="background:${c.color}">${c.mono}</span>
        <div>
          <p class="warn-item__title">${c.nama}</p>
          <p class="warn-item__text">
            Kehadiran turun rata-rata <b>${Math.abs(a.slope)}%/minggu</b>.
            Jika pola berlanjut, dalam 3 minggu diproyeksikan
            <b>${a.projectedAttendance}%</b> — di bawah ambang ${SAFE_ATTENDANCE}% (umumnya syarat ikut ujian).
          </p>
        </div>
      </li>`);
    });

  panel.hidden = items.length === 0;
  list.innerHTML = items.join("");
}

/* ---------------------------------------------------------
   CLASS CARDS (+ breakdown faktor per kelas)
--------------------------------------------------------- */
function classCardHTML(c, gridPrefix) {
  const a = c.assessment;
  const tren4 = c.tren.slice(-4);
  const maxTren = Math.max(...tren4);
  const sparkBars = tren4
    .map((v, i) => {
      const h = Math.max(14, Math.round((v / maxTren) * 44));
      return `<div class="sparkline__bar" style="height:${h}px; background:${i === tren4.length - 1 ? c.color : "var(--twin-tint)"}">
        <span>${v}%</span>
      </div>`;
    })
    .join("");

  const factorRows = a.factors
    .map(
      (f) => `
      <div class="factor-row">
        <span class="factor-row__label">${f.label}</span>
        <span class="factor-row__math">${Math.round(f.weight * 100)}% × ${Math.round(f.value)}${f.satuan} = <b>${f.kontribusi}</b></span>
      </div>`
    )
    .join("");

  return `
    <article class="class-card" id="card-${gridPrefix}-${c.id}" data-course="${c.id}">
      <div class="class-card__top">
        <div class="class-card__icon" style="background:${c.color}">
          <span class="class-card__icon-glyph icon-${c.icon}"></span>
        </div>
        <div>
          <p class="class-card__title">${c.nama}</p>
          <p class="class-card__lecturer">${c.dosen} · ${c.sks} SKS</p>
        </div>
      </div>

      <div class="class-card__metrics">
        <div class="metric-block">
          <span class="metric-block__label">Kehadiran</span>
          <div class="mini-ring" style="--pct:${c.kehadiran}; --ring-color:${c.color}; width:34px; height:34px;">
            <div class="mini-ring__inner" style="width:24px;height:24px;font-size:0.52rem;">${c.kehadiran}%</div>
          </div>
        </div>
        <div class="metric-block">
          <span class="metric-block__label">Tugas</span>
          <span class="metric-block__value">${c.tugas.terkumpul}/${c.tugas.total}</span>
          <div class="progress-track"><div class="progress-fill" style="width:${(c.tugas.terkumpul / c.tugas.total) * 100}%; background:${c.color}"></div></div>
        </div>
        <div class="metric-block">
          <span class="metric-block__label">Rata² Kuis</span>
          <span class="metric-block__value">${c.kuis}</span>
        </div>
      </div>

      <span class="chip chip--${c.status}" title="Skor komposit ${a.score}/100 — dihitung dari 4 faktor berbobot">${STATUS_LABEL[c.status]} · ${a.score}</span>
      <p class="class-card__note">${c.catatan || ""}</p>

      <button class="class-card__toggle" data-toggle>
        <span class="chevron">▾</span> Lihat tren & alasan status
      </button>
      <div class="class-card__detail">
        <p class="sparkline__label">Tren kehadiran mingguan (4 terakhir)</p>
        <div class="sparkline">${sparkBars}</div>
        <p class="sparkline__label" style="margin-top:10px;">Kenapa statusnya ${STATUS_LABEL[c.status]}? (skor ${a.score}/100)</p>
        <div class="factor-list">${factorRows}</div>
        <p class="class-card__projection">Proyeksi kehadiran 3 minggu ke depan: <b>${a.projectedAttendance}%</b></p>
        <button class="class-card__cta" data-ask="${c.id}">💬 Tanya Kalika soal kelas ini →</button>
      </div>
    </article>
  `;
}

function renderClassPreview() {
  const preview = document.getElementById("classGridPreview");
  const sorted = [...STATE.classes].sort((a, b) => a.assessment.score - b.assessment.score);
  preview.innerHTML = sorted.slice(0, 3).map((c) => classCardHTML(c, "preview")).join("");
  attachClassCardEvents(preview);
}

function renderClassFull() {
  const full = document.getElementById("classGridFull");
  const emptyState = document.getElementById("classEmptyState");

  const filtered = STATE.classes.filter((c) => {
    const matchesFilter = classFilter === "semua" || c.status === classFilter;
    const matchesSearch = c.nama.toLowerCase().includes(classSearch.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  emptyState.hidden = filtered.length > 0;
  full.innerHTML = filtered.map((c) => classCardHTML(c, "full")).join("");
  attachClassCardEvents(full);
}

function attachClassCardEvents(container) {
  container.querySelectorAll("[data-toggle]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const card = btn.closest(".class-card");
      card.classList.toggle("is-expanded");
      const expanded = card.classList.contains("is-expanded");
      btn.innerHTML = `<span class="chevron">▾</span> ${expanded ? "Sembunyikan detail" : "Lihat tren & alasan status"}`;
    });
  });

  container.querySelectorAll("[data-ask]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const c = STATE.classes.find((x) => x.id === btn.dataset.ask);
      goToView("chat");
      setTimeout(() => askKalikaAbout(c), 250);
    });
  });
}

function initClassToolbar() {
  const searchInput = document.getElementById("classSearch");
  const chips = document.querySelectorAll("#classFilterChips .filter-chip");

  searchInput.addEventListener("input", (e) => {
    classSearch = e.target.value;
    renderClassFull();
  });

  chips.forEach((chip) => {
    chip.addEventListener("click", () => {
      chips.forEach((c) => c.classList.remove("is-active"));
      chip.classList.add("is-active");
      classFilter = chip.dataset.status;
      renderClassFull();
    });
  });
}

/* ---------------------------------------------------------
   REKOMENDASI — dari data + konteks profil (XAI)
--------------------------------------------------------- */
function generateRecommendations() {
  const s = STATE.student;
  const templates = {
    kehadiran: (c) => ({
      title: `Hadiri kelas ${c.nama}`,
      text: `Targetkan hadir penuh 3 minggu ke depan; ini faktor dengan bobot terbesar (35%) di skor kelasmu.`,
    }),
    tugas: (c) => ({
      title: `Cicil tugas ${c.nama}`,
      text: `Masih ${c.tugas.total - c.tugas.terkumpul} tugas belum terkumpul. Selesaikan satu per satu mulai dari deadline terdekat.`,
    }),
    kuis: (c) => ({
      title: `Perkuat materi kuis ${c.nama}`,
      text: `Ikuti sesi asistensi/belajar kelompok dan kerjakan ulang soal kuis sebelumnya.`,
    }),
  };

  const recs = STATE.classes
    .filter((c) => c.status !== "good")
    .sort((a, b) => a.assessment.score - b.assessment.score)
    .map((c) => {
      const w = c.assessment.weakest;
      const base = templates[w.key](c);
      return {
        ...base,
        reason: `Karena "${w.label}" adalah faktor terlemah di ${c.nama} (nilai ${Math.round(w.value)}${w.satuan}, skor kelas ${c.assessment.score}/100).`,
      };
    });

  // Rekomendasi kontekstual berbasis profil risiko
  const beban = s.bebanMingguan.organisasi + s.bebanMingguan.kerja;
  const declining = STATE.classes.filter((c) => c.assessment.slope < -1).length;
  if (beban >= 12 && declining > 0) {
    const src = s.bebanMingguan.organisasi >= s.bebanMingguan.kerja ? "organisasi" : "kerja";
    recs.push({
      title: src === "organisasi" ? "Atur ulang komitmen organisasi minggu ini" : "Negosiasikan jadwal kerja",
      text:
        src === "organisasi"
          ? "Blokir jam kuliah & deadline di kalender sebelum menerima tugas kepanitiaan baru; delegasikan yang bisa didelegasikan."
          : "Hindari shift yang bentrok jam kuliah wajib; manfaatkan waktu luang di tempat kerja untuk review materi ringan.",
      reason: `Karena beban ${src}-mu ${s.bebanMingguan[src]} jam/minggu dan ${declining} kelas menunjukkan tren menurun — pola konflik waktu yang umum pada profilmu.`,
    });
  }
  if (s.groups.includes("kip")) {
    const ip = computeIP(STATE.classes);
    if (ip - s.kipMinIP < KIP_SAFE_MARGIN) {
      recs.unshift({
        title: "Konsultasi dosen wali / pengelola KIP",
        text: "Bawa ringkasan data dari Kawal Studi ini agar diskusinya berbasis data dan rencana perbaikannya konkret.",
        reason: `Karena margin IP-mu terhadap ambang KIP tinggal ${(ip - s.kipMinIP).toFixed(2)} poin.`,
      });
    }
  }

  if (!recs.length) {
    recs.push({
      title: "Pertahankan ritme belajarmu",
      text: "Semua kelas berstatus Aman. Gunakan waktu luang untuk memperdalam materi favoritmu.",
      reason: "Tidak ada kelas dengan skor di bawah ambang perhatian.",
    });
  }
  return recs.slice(0, 4);
}

function renderRecommendations() {
  const list = document.getElementById("recoList");
  list.innerHTML = generateRecommendations()
    .map(
      (r) => `
    <li class="reco-item">
      <span class="reco-item__dot"></span>
      <div class="reco-item__text">
        <b>${r.title}</b>${r.text}
        <span class="reco-item__reason">${r.reason}</span>
      </div>
    </li>`
    )
    .join("");
}

/* ---------------------------------------------------------
   IP LINE CHART
--------------------------------------------------------- */
function drawLineChart(svg, data, { compact }) {
  if (!svg) return;
  const width = compact ? 480 : 700;
  const height = compact ? 200 : 260;
  const padX = compact ? 30 : 46;
  const padY = compact ? 26 : 32;

  const values = data.map((d) => d.ip);
  const min = Math.min(...values) - 0.15;
  const max = Math.max(...values) + 0.15;

  const stepX = (width - padX * 2) / (data.length - 1);
  const scaleY = (v) => height - padY - ((v - min) / (max - min)) * (height - padY * 2);
  const points = data.map((d, i) => [padX + i * stepX, scaleY(d.ip)]);

  const linePath = points.map((p, i) => (i === 0 ? `M${p[0]},${p[1]}` : `L${p[0]},${p[1]}`)).join(" ");
  const areaPath = linePath + ` L${points[points.length - 1][0]},${height - padY} L${points[0][0]},${height - padY} Z`;

  let svgContent = `
    <defs>
      <linearGradient id="areaGrad-${compact ? "mini" : "full"}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#12B3A8" stop-opacity="0.28"/>
        <stop offset="100%" stop-color="#12B3A8" stop-opacity="0"/>
      </linearGradient>
    </defs>
    <path d="${areaPath}" fill="url(#areaGrad-${compact ? "mini" : "full"})" stroke="none"/>
    <path d="${linePath}" fill="none" stroke="#12B3A8" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
  `;

  // Garis ambang KIP (jika profil KIP aktif dan dalam rentang grafik)
  const s = STATE.student;
  if (s.groups.includes("kip") && s.kipMinIP > min && s.kipMinIP < max) {
    const y = scaleY(s.kipMinIP);
    svgContent += `
      <line x1="${padX}" y1="${y}" x2="${width - padX}" y2="${y}" stroke="#D9483A" stroke-width="1.5" stroke-dasharray="6 4"/>
      <text x="${width - padX}" y="${y - 6}" text-anchor="end" font-size="${compact ? 9 : 11}" fill="#D9483A" font-family="Plus Jakarta Sans, sans-serif">Ambang KIP ${s.kipMinIP.toFixed(2)}</text>
    `;
  }

  points.forEach((p, i) => {
    const isLast = i === points.length - 1;
    svgContent += `
      <circle cx="${p[0]}" cy="${p[1]}" r="${isLast ? 6 : 4.5}" fill="${isLast ? "#FF7A59" : "#ffffff"}" stroke="#12B3A8" stroke-width="2.5"/>
      <text x="${p[0]}" y="${height - 8}" text-anchor="middle" font-size="${compact ? 9 : 11}" fill="#5B6478" font-family="Plus Jakarta Sans, sans-serif">${data[i].semester}</text>
      <text x="${p[0]}" y="${p[1] - 12}" text-anchor="middle" font-size="${compact ? 10 : 12}" fill="#131B33" font-family="IBM Plex Mono, monospace" font-weight="600">${data[i].ip.toFixed(2)}</text>
    `;
  });

  svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
  svg.innerHTML = svgContent;
}

/* ---------------------------------------------------------
   WHAT-IF SIMULATOR — semua mata kuliah
--------------------------------------------------------- */
const GRADE_OPTIONS = [
  { v: 2.0, l: "C (2.0)" },
  { v: 2.3, l: "C+ (2.3)" },
  { v: 2.7, l: "B- (2.7)" },
  { v: 3.0, l: "B (3.0)" },
  { v: 3.3, l: "B+ (3.3)" },
  { v: 3.7, l: "A- (3.7)" },
  { v: 4.0, l: "A (4.0)" },
];

function initSimulator() {
  document.getElementById("courseSelect").addEventListener("change", () => {
    rebuildGrades();
    updateSimulator();
  });
  document.getElementById("gradeSelect").addEventListener("change", updateSimulator);
}

function refreshSimulator() {
  const courseSelect = document.getElementById("courseSelect");
  const prev = courseSelect.value;
  const sorted = [...STATE.classes].sort((a, b) => a.assessment.score - b.assessment.score);
  courseSelect.innerHTML = sorted
    .map((c) => `<option value="${c.id}">${c.nama} — nilai saat ini ${GRADE_OPTIONS.find((g) => g.v === c.nilaiMutu)?.l || c.nilaiMutu}</option>`)
    .join("");
  if (prev && STATE.classes.some((c) => c.id === prev)) courseSelect.value = prev;
  rebuildGrades();
  updateSimulator();
}

function rebuildGrades() {
  const course = STATE.classes.find((c) => c.id === document.getElementById("courseSelect").value);
  document.getElementById("gradeSelect").innerHTML = GRADE_OPTIONS.map(
    (g) => `<option value="${g.v}" ${g.v === course.nilaiMutu ? "selected" : ""}>${g.l}${g.v === course.nilaiMutu ? " — nilai saat ini" : ""}</option>`
  ).join("");
}

function updateSimulator() {
  const course = STATE.classes.find((c) => c.id === document.getElementById("courseSelect").value);
  const newGrade = parseFloat(document.getElementById("gradeSelect").value);
  const baseline = computeIP(STATE.classes);
  const totalSKS = STATE.classes.reduce((sum, c) => sum + c.sks, 0);
  const weightedWithout = STATE.classes.reduce((sum, c) => (c.id === course.id ? sum : sum + c.sks * c.nilaiMutu), 0);
  const projected = (weightedWithout + course.sks * newGrade) / totalSKS;

  document.getElementById("simCourseName").textContent = course.nama;
  document.getElementById("simCurrent").textContent = baseline.toFixed(2);
  document.getElementById("simProjected").textContent = projected.toFixed(2);

  const hintEl = document.getElementById("simHint");
  const diff = projected - baseline;
  let kipNote = "";
  const s = STATE.student;
  if (s.groups.includes("kip")) {
    kipNote =
      projected >= s.kipMinIP + KIP_SAFE_MARGIN
        ? ` Proyeksi ini aman terhadap ambang KIP (${s.kipMinIP.toFixed(2)}).`
        : projected >= s.kipMinIP
        ? ` Proyeksi ini masih di atas ambang KIP (${s.kipMinIP.toFixed(2)}), tapi marginnya tipis.`
        : ` ⚠ Proyeksi ini DI BAWAH ambang KIP (${s.kipMinIP.toFixed(2)}).`;
  }
  if (diff > 0.001)
    hintEl.textContent = `Kalau nilai ${course.nama} jadi segini, proyeksi IP kamu naik ${diff.toFixed(2)} poin (bobot ${course.sks} dari ${totalSKS} SKS).${kipNote}`;
  else if (diff < -0.001) hintEl.textContent = `Proyeksi IP kamu turun ${Math.abs(diff).toFixed(2)} poin dari sekarang.${kipNote}`;
  else hintEl.textContent = `Ini nilai yang sama dengan kondisi kamu saat ini.${kipNote}`;
}

/* ---------------------------------------------------------
   PROFIL & DATA — form profil risiko + editor data kelas
   (inilah antarmuka "database" bagi pengguna)
--------------------------------------------------------- */
function initProfileForm() {
  document.getElementById("profileForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const s = STATE.student;
    s.name = document.getElementById("fName").value.trim() || s.name;
    s.firstName = s.name.split(" ")[0];
    s.prodi = document.getElementById("fProdi").value.trim() || s.prodi;
    s.semester = parseInt(document.getElementById("fSemester").value) || s.semester;
    s.groups = ["kip", "organisasi", "kerja"].filter((g) => document.getElementById("g-" + g).checked);
    s.kipMinIP = clamp(parseFloat(document.getElementById("fKipMin").value) || 2.75, 1, 4);
    s.bebanMingguan.organisasi = clamp(parseInt(document.getElementById("fJamOrg").value) || 0, 0, 80);
    s.bebanMingguan.kerja = clamp(parseInt(document.getElementById("fJamKerja").value) || 0, 0, 80);
    persistAndRerender();
    flash("Profil tersimpan ke database lokal ✓");
  });
}

function renderProfileForm() {
  const s = STATE.student;
  document.getElementById("fName").value = s.name;
  document.getElementById("fProdi").value = s.prodi;
  document.getElementById("fSemester").value = s.semester;
  ["kip", "organisasi", "kerja"].forEach((g) => (document.getElementById("g-" + g).checked = s.groups.includes(g)));
  document.getElementById("fKipMin").value = s.kipMinIP;
  document.getElementById("fJamOrg").value = s.bebanMingguan.organisasi;
  document.getElementById("fJamKerja").value = s.bebanMingguan.kerja;
  document.getElementById("fKipMinWrap").hidden = !s.groups.includes("kip");
}

function renderClassEditor() {
  const wrap = document.getElementById("classEditor");
  wrap.innerHTML = STATE.classes
    .map(
      (c) => `
    <div class="edit-row" data-id="${c.id}">
      <div class="edit-row__name"><b>${c.nama}</b><span>${c.sks} SKS · skor ${c.assessment.score}</span></div>
      <label>Kehadiran %<input type="number" min="0" max="100" data-f="kehadiran" value="${c.kehadiran}"></label>
      <label>Kuis<input type="number" min="0" max="100" data-f="kuis" value="${c.kuis}"></label>
      <label>Tugas<input type="number" min="0" max="${c.tugas.total}" data-f="terkumpul" value="${c.tugas.terkumpul}"> / ${c.tugas.total}</label>
      <button type="button" class="edit-row__week" data-week>+ Catat minggu baru</button>
    </div>`
    )
    .join("");

  wrap.querySelectorAll(".edit-row").forEach((row) => {
    const c = STATE.classes.find((x) => x.id === row.dataset.id);
    row.querySelectorAll("input").forEach((inp) => {
      inp.addEventListener("change", () => {
        const v = clamp(parseInt(inp.value) || 0, parseInt(inp.min), parseInt(inp.max));
        if (inp.dataset.f === "terkumpul") c.tugas.terkumpul = v;
        else c[inp.dataset.f] = v;
        persistAndRerender();
        flash("Data kelas tersimpan ✓");
      });
    });
    row.querySelector("[data-week]").addEventListener("click", () => {
      c.tren.push(c.kehadiran); // catat kehadiran saat ini sebagai titik minggu baru
      if (c.tren.length > 8) c.tren.shift();
      persistAndRerender();
      flash(`Minggu baru dicatat untuk ${c.nama} ✓`);
    });
  });
}

function initDataTools() {
  document.getElementById("btnExport").addEventListener("click", () => DB.exportJSON(STATE));
  document.getElementById("btnReset").addEventListener("click", () => {
    if (confirm("Kembalikan seluruh data ke data contoh awal? Perubahanmu akan hilang.")) {
      STATE = DB.reset(SEED_DB);
      rerenderAll();
      flash("Database direset ke data contoh ✓");
    }
  });
  document.getElementById("fileImport").addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file) return;
    DB.importJSON(file, (err, data) => {
      if (err) return flash("Impor gagal: " + err.message, true);
      STATE = data;
      rerenderAll();
      flash("Data berhasil diimpor ✓");
    });
    e.target.value = "";
  });
}

function flash(msg, isError) {
  let el = document.getElementById("flashToast");
  if (!el) {
    el = document.createElement("div");
    el.id = "flashToast";
    document.body.appendChild(el);
  }
  el.textContent = msg;
  el.className = "flash" + (isError ? " flash--error" : "");
  el.classList.add("is-show");
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.remove("is-show"), 2200);
}

/* ---------------------------------------------------------
   ONBOARDING (first run) — pilih profil risiko
--------------------------------------------------------- */
function openOnboarding() {
  const modal = document.getElementById("onboardModal");
  if (!modal) return;
  modal.hidden = false;
  modal.querySelector("#onboardGo").addEventListener("click", () => {
    STATE.student.groups = ["kip", "organisasi", "kerja"].filter((g) => modal.querySelector("#ob-" + g).checked);
    persistAndRerender();
    modal.hidden = true;
  });
  modal.querySelector("#onboardSkip").addEventListener("click", () => (modal.hidden = true));
}

/* ---------------------------------------------------------
   CHAT — Kalika (rule-based + konteks data & profil live)
--------------------------------------------------------- */
let lastFallbackIndex = -1;

function buildKalikaContext() {
  const sorted = [...STATE.classes].sort((a, b) => a.assessment.score - b.assessment.score);
  const s = STATE.student;
  const beban = s.bebanMingguan;
  const bebanLabel =
    beban.organisasi && beban.kerja ? "organisasi & kerja" : beban.organisasi ? "organisasi" : beban.kerja ? "kerja" : "";
  return {
    classes: STATE.classes,
    worst: sorted[0],
    riskClasses: STATE.classes.filter((c) => c.status === "risk"),
    warnClasses: STATE.classes.filter((c) => c.status === "warn"),
    avgAttendance: computeAverageAttendance(),
    ip: computeIP(STATE.classes),
    ipTrend: STATE.ipHistory,
    groups: s.groups,
    kipMinIP: s.kipMinIP,
    beban,
    totalBeban: beban.organisasi + beban.kerja,
    bebanLabel,
  };
}

function initChat() {
  const windowEl = document.getElementById("chatWindow");
  const form = document.getElementById("chatForm");
  const input = document.getElementById("chatInput");
  const quickRepliesEl = document.getElementById("chatQuickReplies");

  let introShown = false;

  const timeNow = () => new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });

  function addMessage(text, from, action) {
    const row = document.createElement("div");
    row.className = `msg-row msg-row--${from}`;

    const bubble = document.createElement("div");
    bubble.className = `msg msg--${from}`;
    bubble.textContent = text;
    row.appendChild(bubble);

    if (action) {
      const btn = document.createElement("button");
      btn.className = "msg-action";
      btn.textContent = action.label;
      btn.addEventListener("click", () => goToView(action.target));
      row.appendChild(btn);
    }

    const time = document.createElement("span");
    time.className = "msg-time";
    time.textContent = timeNow();
    row.appendChild(time);

    windowEl.appendChild(row);
    windowEl.scrollTop = windowEl.scrollHeight;
  }

  function showTypingThenReply(text, action) {
    const typingRow = document.createElement("div");
    typingRow.className = "msg-row msg-row--ai";
    typingRow.innerHTML = `<div class="typing-bubble"><span></span><span></span><span></span></div>`;
    windowEl.appendChild(typingRow);
    windowEl.scrollTop = windowEl.scrollHeight;

    const delay = 500 + Math.min(900, text.length * 6);
    setTimeout(() => {
      typingRow.remove();
      addMessage(text, "ai", action);
    }, delay);
  }

  function findReply(userText) {
    const lower = ` ${userText.toLowerCase()} `;
    const ctx = buildKalikaContext();
    for (const rule of KALIKA_RULES) {
      if (rule.keywords.some((k) => lower.includes(k))) {
        const text = typeof rule.reply === "function" ? rule.reply(ctx) : rule.reply;
        return { text, action: rule.action };
      }
    }
    let idx = Math.floor(Math.random() * KALIKA_FALLBACK.length);
    if (KALIKA_FALLBACK.length > 1) {
      while (idx === lastFallbackIndex) idx = Math.floor(Math.random() * KALIKA_FALLBACK.length);
    }
    lastFallbackIndex = idx;
    return { text: KALIKA_FALLBACK[idx] };
  }

  function handleUserText(text) {
    if (!text.trim()) return;
    addMessage(text, "user");
    const { text: reply, action } = findReply(text);
    showTypingThenReply(reply, action);
  }

  function renderQuickReplies() {
    quickRepliesEl.innerHTML = "";
    KALIKA_QUICK_REPLIES.forEach((qr) => {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "qr-chip";
      chip.textContent = qr;
      chip.addEventListener("click", () => handleUserText(qr));
      quickRepliesEl.appendChild(chip);
    });
  }

  function showIntroOnce() {
    if (introShown) return;
    introShown = true;
    KALIKA_INTRO.forEach((line, i) => {
      setTimeout(() => addMessage(line, "ai"), i * 500);
    });
    renderQuickReplies();
  }

  document.querySelectorAll('[data-target="chat"]').forEach((btn) => {
    btn.addEventListener("click", showIntroOnce);
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const text = input.value;
    input.value = "";
    handleUserText(text);
  });

  askKalikaAbout = function (course) {
    const introWasShown = introShown;
    showIntroOnce();
    const introDelay = introWasShown ? 0 : KALIKA_INTRO.length * 500 + 200;

    setTimeout(() => {
      const a = course.assessment;
      addMessage(`Kenapa ${course.nama} statusnya ${STATUS_LABEL[course.status].toLowerCase()}?`, "user");

      const faktorTeks = a.factors
        .map((f) => `${f.label.toLowerCase()} ${Math.round(f.value)}${f.satuan} (kontribusi ${f.kontribusi})`)
        .join(", ");
      const proyeksi =
        a.slope < 0 ? ` Kalau pola berlanjut, kehadiranmu diproyeksikan ${a.projectedAttendance}% dalam 3 minggu.` : "";
      const reply =
        `${course.nama} mendapat skor komposit ${a.score}/100, jadi statusnya '${STATUS_LABEL[course.status]}'. ` +
        `Rinciannya: ${faktorTeks}. Faktor terlemahmu di kelas ini adalah ${a.weakest.label.toLowerCase()}.${proyeksi} ${course.catatan || ""}`;

      showTypingThenReply(reply, { label: "Lihat semua kelas →", target: "kelas" });
    }, introDelay);
  };
}
