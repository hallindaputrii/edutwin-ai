/* =========================================================
   EduTwin AI — Student Dashboard Logic
   Semua interaksi di sini bekerja di sisi klien (tanpa server),
   memakai data dummy dari data.js.
   ========================================================= */

let classFilter = "semua";
let classSearch = "";
let goToView = () => {}; // di-assign oleh initNavigation, dipakai lintas fungsi

document.addEventListener("DOMContentLoaded", () => {
  initNavigation();
  renderHero();
  renderCompare();
  renderClassPreview();
  initClassToolbar();
  renderClassFull();
  renderRecommendations();
  drawLineChart(document.getElementById("ipChartMini"), IP_TREND, {
    compact: true,
  });
  drawLineChart(document.getElementById("ipChartFull"), IP_TREND, {
    compact: false,
  });
  initSimulator();
  initChat();
});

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
    chat: "Ngobrol dengan Kalika",
    tentang: "Kenapa EduTwin AI?",
  };

  function goTo(target) {
    views.forEach((v) =>
      v.classList.toggle("is-active", v.id === `view-${target}`),
    );
    document.querySelectorAll(".nav__item").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.target === target);
    });
    topbarTitle.textContent = titleMap[target] || "";
    sidebar.classList.remove("is-open");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  goToView = goTo;

  navItems.forEach((btn) =>
    btn.addEventListener("click", () => goTo(btn.dataset.target)),
  );
  openChatBtn.addEventListener("click", () => goTo("chat"));
  menuToggle.addEventListener("click", () =>
    sidebar.classList.toggle("is-open"),
  );
}

/* ---------------------------------------------------------
   HERO CARD
--------------------------------------------------------- */
function computeAverageAttendance() {
  const total = CLASSES.reduce((sum, c) => sum + c.kehadiran, 0);
  return Math.round(total / CLASSES.length);
}

function computeIP(classes) {
  const totalSKS = classes.reduce((sum, c) => sum + c.sks, 0);
  const weighted = classes.reduce((sum, c) => sum + c.sks * c.nilaiMutu, 0);
  return weighted / totalSKS;
}

function computeHealthScore(avgAttendance, ip) {
  const ipScaled = (ip / 4) * 100;
  const goodRatio =
    CLASSES.filter((c) => c.status === "good").length / CLASSES.length;
  const score = 0.4 * avgAttendance + 0.4 * ipScaled + 0.2 * (goodRatio * 100);
  return Math.round(score);
}

function statusFromScore(score) {
  if (score >= 85)
    return { label: "Kondisimu solid, terus pertahankan!", cls: "good" };
  if (score >= 60)
    return { label: "Perlu perhatian di beberapa mata kuliah.", cls: "warn" };
  return { label: "Risiko tinggi — yuk cari bantuan lebih awal.", cls: "risk" };
}

function renderHero() {
  const avgAttendance = computeAverageAttendance();
  const currentIP = computeIP(CLASSES);
  const prevIP = IP_TREND[IP_TREND.length - 2].ip;
  const score = computeHealthScore(avgAttendance, currentIP);
  const status = statusFromScore(score);
  const riskCount = CLASSES.filter((c) => c.status !== "good").length;

  const ring = document.getElementById("heroRing");
  ring.style.setProperty("--self-pct", avgAttendance);
  ring.style.setProperty("--twin-pct", score);

  animateNumber(document.getElementById("heroScore"), score);
  document.getElementById("heroStatus").textContent = status.label;

  const now = new Date();
  document.getElementById("heroUpdated").textContent =
    "Diperbarui hari ini, " +
    now.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });

  document.getElementById("statAttendance").textContent = `${avgAttendance}%`;
  document.getElementById("statIP").textContent = currentIP.toFixed(2);

  const delta = (currentIP - prevIP).toFixed(2);
  const deltaText =
    delta < 0
      ? `turun ${Math.abs(delta)} dari semester lalu`
      : delta > 0
        ? `naik ${delta} dari semester lalu`
        : "sama seperti semester lalu";
  document.getElementById("statIPDelta").textContent = deltaText;

  document.getElementById("statRiskCount").textContent = riskCount;
}

function animateNumber(el, target) {
  let current = 0;
  const step = Math.max(1, Math.round(target / 30));
  const timer = setInterval(() => {
    current += step;
    if (current >= target) {
      current = target;
      clearInterval(timer);
    }
    el.textContent = current;
  }, 20);
}

/* ---------------------------------------------------------
   COMPARE — "Kamu vs Rata-rata Angkatan"
--------------------------------------------------------- */
function renderCompare() {
  const grid = document.getElementById("compareGrid");
  if (!grid) return;

  const currentIP = computeIP(CLASSES);
  const avgAttendance = computeAverageAttendance();

  const ipMax = 4.0;
  const attMax = 100;

  grid.innerHTML = `
    <div class="compare-item">
      <p class="compare-item__label">IP Semester Ini</p>
      <div class="compare-bars">
        <div class="compare-bar-row">
          <span class="compare-bar-row__tag">Kamu</span>
          <div class="compare-bar-track"><div class="compare-bar-fill compare-bar-fill--you" style="width:0%" data-final="${(currentIP / ipMax) * 100}"></div></div>
          <span class="compare-bar-row__value">${currentIP.toFixed(2)}</span>
        </div>
        <div class="compare-bar-row">
          <span class="compare-bar-row__tag">Angkatan</span>
          <div class="compare-bar-track"><div class="compare-bar-fill compare-bar-fill--cohort" style="width:0%" data-final="${(COHORT_AVERAGE.ip / ipMax) * 100}"></div></div>
          <span class="compare-bar-row__value">${COHORT_AVERAGE.ip.toFixed(2)}</span>
        </div>
      </div>
    </div>
    <div class="compare-item">
      <p class="compare-item__label">Rata-rata Kehadiran</p>
      <div class="compare-bars">
        <div class="compare-bar-row">
          <span class="compare-bar-row__tag">Kamu</span>
          <div class="compare-bar-track"><div class="compare-bar-fill compare-bar-fill--you" style="width:0%" data-final="${(avgAttendance / attMax) * 100}"></div></div>
          <span class="compare-bar-row__value">${avgAttendance}%</span>
        </div>
        <div class="compare-bar-row">
          <span class="compare-bar-row__tag">Angkatan</span>
          <div class="compare-bar-track"><div class="compare-bar-fill compare-bar-fill--cohort" style="width:0%" data-final="${(COHORT_AVERAGE.kehadiran / attMax) * 100}"></div></div>
          <span class="compare-bar-row__value">${COHORT_AVERAGE.kehadiran}%</span>
        </div>
      </div>
    </div>
  `;

  requestAnimationFrame(() => {
    grid.querySelectorAll(".compare-bar-fill").forEach((el) => {
      el.style.width = `${el.dataset.final}%`;
    });
  });
}

/* ---------------------------------------------------------
   CLASS CARDS
--------------------------------------------------------- */
const STATUS_LABEL = {
  good: "Aman",
  warn: "Perlu Perhatian",
  risk: "Risiko Tinggi",
};

function classCardHTML(c, gridPrefix) {
  const maxTren = Math.max(...c.tren);
  const sparkBars = c.tren
    .map((v, i) => {
      const h = Math.max(14, Math.round((v / maxTren) * 44));
      return `<div class="sparkline__bar" style="height:${h}px; background:${i === c.tren.length - 1 ? c.color : "var(--twin-tint)"}">
        <span>${v}%</span>
      </div>`;
    })
    .join("");

  return `
    <article class="class-card" id="card-${gridPrefix}-${c.id}" data-course="${c.id}" style="--accent-color:${c.color}">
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

      <span class="chip chip--${c.status}">${STATUS_LABEL[c.status]}</span>
      <p class="class-card__note">${c.catatan}</p>

      <button class="class-card__toggle" data-toggle>
        <span class="chevron">▾</span> Lihat tren 4 minggu terakhir
      </button>
      <div class="class-card__detail">
        <p class="sparkline__label">Tren kehadiran mingguan</p>
        <div class="sparkline">${sparkBars}</div>
        <button class="class-card__cta" data-ask="${c.id}">💬 Tanya Kalika soal kelas ini →</button>
      </div>
    </article>
  `;
}

function renderClassPreview() {
  const preview = document.getElementById("classGridPreview");
  const sorted = [...CLASSES].sort((a, b) => {
    const order = { risk: 0, warn: 1, good: 2 };
    return order[a.status] - order[b.status];
  });
  preview.innerHTML = sorted
    .slice(0, 3)
    .map((c) => classCardHTML(c, "preview"))
    .join("");
  attachClassCardEvents(preview);
}

function renderClassFull() {
  const full = document.getElementById("classGridFull");
  const emptyState = document.getElementById("classEmptyState");

  const filtered = CLASSES.filter((c) => {
    const matchesFilter = classFilter === "semua" || c.status === classFilter;
    const matchesSearch = c.nama
      .toLowerCase()
      .includes(classSearch.toLowerCase());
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
      btn.innerHTML = `<span class="chevron">▾</span> ${expanded ? "Sembunyikan tren" : "Lihat tren 4 minggu terakhir"}`;
    });
  });

  container.querySelectorAll("[data-ask]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const c = CLASSES.find((x) => x.id === btn.dataset.ask);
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
   RECOMMENDATIONS
--------------------------------------------------------- */
function renderRecommendations() {
  const list = document.getElementById("recoList");
  list.innerHTML = RECOMMENDATIONS.map(
    (r) => `
    <li class="reco-item">
      <span class="reco-item__dot"></span>
      <div class="reco-item__text"><b>${r.title}</b>${r.text}</div>
    </li>`,
  ).join("");
}

/* ---------------------------------------------------------
   IP LINE CHART
--------------------------------------------------------- */
function drawLineChart(svg, data, { compact }) {
  const width = compact ? 480 : 700;
  const height = compact ? 200 : 260;
  const padX = compact ? 30 : 46;
  const padY = compact ? 26 : 32;

  const values = data.map((d) => d.ip);
  const min = Math.min(...values) - 0.15;
  const max = Math.max(...values) + 0.15;

  const stepX = (width - padX * 2) / (data.length - 1);
  const scaleY = (v) =>
    height - padY - ((v - min) / (max - min)) * (height - padY * 2);
  const points = data.map((d, i) => [padX + i * stepX, scaleY(d.ip)]);

  const linePath = points
    .map((p, i) => (i === 0 ? `M${p[0]},${p[1]}` : `L${p[0]},${p[1]}`))
    .join(" ");
  const areaPath =
    linePath +
    ` L${points[points.length - 1][0]},${height - padY} L${points[0][0]},${height - padY} Z`;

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
   WHAT-IF SIMULATOR
--------------------------------------------------------- */
function initSimulator() {
  const select = document.getElementById("gradeSelect");
  const currentEl = document.getElementById("simCurrent");
  const projectedEl = document.getElementById("simProjected");
  const hintEl = document.getElementById("simHint");

  const baseline = computeIP(CLASSES);
  currentEl.textContent = baseline.toFixed(2);

  function update() {
    const newGrade = parseFloat(select.value);
    const target = CLASSES.find((c) => c.id === "struktur-data");
    const totalSKS = CLASSES.reduce((sum, c) => sum + c.sks, 0);
    const weightedWithout = CLASSES.reduce(
      (sum, c) => (c.id === target.id ? sum : sum + c.sks * c.nilaiMutu),
      0,
    );
    const projected = (weightedWithout + target.sks * newGrade) / totalSKS;

    projectedEl.textContent = projected.toFixed(2);
    const diff = projected - baseline;
    if (diff > 0.001)
      hintEl.textContent = `Kalau nilainya jadi segini, proyeksi IP kamu naik ${diff.toFixed(2)} poin dari sekarang. Lumayan, kan?`;
    else if (diff < -0.001)
      hintEl.textContent = `Proyeksi IP kamu turun ${Math.abs(diff).toFixed(2)} poin dari sekarang.`;
    else
      hintEl.textContent = "Ini nilai yang sama dengan kondisi kamu saat ini.";
  }

  select.addEventListener("change", update);
  update();
}

/* ---------------------------------------------------------
   CHAT — Kalika (rule-based, dengan tombol aksi & anti-dobel)
--------------------------------------------------------- */
let lastFallbackIndex = -1;
let askKalikaAbout = () => {};

function initChat() {
  const windowEl = document.getElementById("chatWindow");
  const form = document.getElementById("chatForm");
  const input = document.getElementById("chatInput");
  const quickRepliesEl = document.getElementById("chatQuickReplies");

  let introShown = false;

  function timeNow() {
    return new Date().toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
    });
  }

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
    for (const rule of KALIKA_RULES) {
      if (rule.keywords.some((k) => lower.includes(k))) {
        return { text: rule.reply, action: rule.action };
      }
    }
    let idx = Math.floor(Math.random() * KALIKA_FALLBACK.length);
    if (KALIKA_FALLBACK.length > 1) {
      while (idx === lastFallbackIndex)
        idx = Math.floor(Math.random() * KALIKA_FALLBACK.length);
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

  // dipanggil dari tombol "Tanya Kalika soal kelas ini" di Kelas Saya
  askKalikaAbout = function (course) {
    const introWasShown = introShown;
    showIntroOnce();
    const introDelay = introWasShown ? 0 : KALIKA_INTRO.length * 500 + 200;

    setTimeout(() => {
      const question = `Kenapa ${course.nama} statusnya ${STATUS_LABEL[course.status].toLowerCase()}?`;
      addMessage(question, "user");
      const reasonMap = {
        risk: `${course.nama} berisiko tinggi karena kehadiranmu baru ${course.kehadiran}%, tugas baru ${course.tugas.terkumpul} dari ${course.tugas.total} yang terkumpul, dan rata-rata kuis ${course.kuis}. ${course.catatan}`,
        warn: `${course.nama} perlu perhatian karena kehadiran ${course.kehadiran}% dan rata-rata kuis ${course.kuis} mulai menurun. ${course.catatan}`,
        good: `${course.nama} kondisinya aman kok — kehadiran ${course.kehadiran}%, tugas ${course.tugas.terkumpul}/${course.tugas.total} lengkap, rata-rata kuis ${course.kuis}. ${course.catatan}`,
      };
      showTypingThenReply(reasonMap[course.status], {
        label: "Lihat semua kelas →",
        target: "kelas",
      });
    }, introDelay);
  };
}
