/* =========================================================
   Kawal Studi — db.js (Database Lokal)
   Lapisan penyimpanan berbasis localStorage:
   - Persisten antar sesi di browser pengguna
   - Privacy by design: data tidak meninggalkan perangkat
   - Ekspor/impor JSON untuk backup & demo
   Roadmap produksi: integrasi SIAKAD / Supabase / MySQL.
   ========================================================= */

const DB = (() => {
  const KEY = "kawalstudi_db_v1";

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      console.warn("DB load gagal:", e);
      return null;
    }
  }

  function save(state) {
    try {
      state.updatedAt = new Date().toISOString();
      localStorage.setItem(KEY, JSON.stringify(state));
      return true;
    } catch (e) {
      console.warn("DB save gagal:", e);
      return false;
    }
  }

  // init: pakai data tersimpan; kalau belum ada, tanam seed.
  // Mengembalikan { state, isFirstRun }
  function init(seed) {
    const existing = load();
    if (existing && existing.classes && existing.student) {
      return { state: existing, isFirstRun: false };
    }
    const fresh = JSON.parse(JSON.stringify(seed));
    save(fresh);
    return { state: fresh, isFirstRun: true };
  }

  function reset(seed) {
    const fresh = JSON.parse(JSON.stringify(seed));
    save(fresh);
    return fresh;
  }

  function exportJSON(state) {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "kawalstudi-data.json";
    a.click();
    URL.revokeObjectURL(a.href);
  }

  function importJSON(file, onDone) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(reader.result);
        if (!data.classes || !data.student) throw new Error("Struktur data tidak dikenali");
        save(data);
        onDone(null, data);
      } catch (e) {
        onDone(e, null);
      }
    };
    reader.onerror = () => onDone(new Error("Gagal membaca file"), null);
    reader.readAsText(file);
  }

  return { load, save, init, reset, exportJSON, importJSON };
})();
