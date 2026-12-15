(function () {
  "use strict";

  const DATA = window.ICPC_ARCHIVE_DATA;
  if (!DATA) {
    document.body.innerHTML = "<p style='padding:24px;color:red'>Failed to load data.js</p>";
    return;
  }

  const STORAGE_KEY_SOLVED = "icpc_india_upsolved_v1";
  const STORAGE_KEY_THEME = "icpc_india_theme_v1";

  let solvedSet = new Set(JSON.parse(localStorage.getItem(STORAGE_KEY_SOLVED) || "[]"));
  let selectedTopics = new Set();
  let currentPage = 1;
  let currentFiltered = [];

  // Elements
  const $ = (id) => document.getElementById(id);

  // Theme toggle
  const savedTheme = localStorage.getItem(STORAGE_KEY_THEME) || "dark";
  document.documentElement.setAttribute("data-theme", savedTheme);
  $("themeToggle").textContent = savedTheme === "dark" ? "☀️ Light" : "🌙 Dark";
  $("themeToggle").addEventListener("click", () => {
    const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem(STORAGE_KEY_THEME, next);
    $("themeToggle").textContent = next === "dark" ? "☀️ Light" : "🌙 Dark";
  });

  // KPIs & Badges
  $("kpiTotalProblems").textContent = DATA.totalProblems;
  $("kpiTotalCutoffs").textContent = DATA.totalCutoffs;
  $("kpiTotalRegions").textContent = DATA.regions.length;
  $("kpiTotalTopics").textContent = DATA.topics.length;
  $("badgeProblems").textContent = DATA.totalProblems;
  $("badgeCutoffs").textContent = DATA.totalCutoffs;

  function updateUpsolveUI() {
    const count = solvedSet.size;
    const total = DATA.totalProblems;
    $("upsolvedCount").textContent = `${count} / ${total}`;
    $("upsolvedBar").style.width = `${total ? (count * 100) / total : 0}%`;
  }
  updateUpsolveUI();

  // Tabs
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      switchTab(btn.dataset.tab);
    });
  });

  function switchTab(tabName) {
    document.querySelectorAll(".tab-btn").forEach((b) => {
      const active = b.dataset.tab === tabName;
      b.classList.toggle("active", active);
      b.setAttribute("aria-selected", String(active));
    });
    document.querySelectorAll(".tab-panel").forEach((p) => {
      p.classList.toggle("active", p.id === `tab-${tabName}`);
    });
  }

  // Populate Selectors
  function fillSelect(sel, items) {
    items.forEach((v) => {
      const opt = document.createElement("option");
      opt.value = v;
      opt.textContent = v;
      sel.appendChild(opt);
    });
  }
  fillSelect($("seasonSelect"), DATA.seasons);
  fillSelect($("regionSelect"), DATA.regions);
  fillSelect($("cutoffSeasonSelect"), DATA.seasons);
  fillSelect($("cutoffRegionSelect"), [...new Set(DATA.cutoffs.map((c) => c.region))].sort());

  // Topic Pills (sorted by frequency desc)
  const topicFreq = {};
  DATA.problems.forEach((p) => p.topics.forEach((t) => { topicFreq[t] = (topicFreq[t] || 0) + 1; }));
  const sortedTopics = Object.keys(topicFreq).sort((a, b) => topicFreq[b] - topicFreq[a] || a.localeCompare(b));

  const topicPillsEl = $("topicPills");
  sortedTopics.forEach((t) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "topic-pill";
    btn.dataset.topic = t;
    btn.textContent = `${t} (${topicFreq[t]})`;
    btn.addEventListener("click", () => {
      if (selectedTopics.has(t)) selectedTopics.delete(t);
      else selectedTopics.add(t);
      btn.classList.toggle("active", selectedTopics.has(t));
      currentPage = 1;
      renderProblems();
    });
    topicPillsEl.appendChild(btn);
  });

  $("clearTopicsBtn").addEventListener("click", () => {
    selectedTopics.clear();
    document.querySelectorAll(".topic-pill").forEach((b) => b.classList.remove("active"));
    currentPage = 1;
    renderProblems();
  });

  // Rating sliders & presets
  function syncRatingLabels() {
    let lo = Number($("minRating").value);
    let hi = Number($("maxRating").value);
    if (lo > hi) {
      [lo, hi] = [hi, lo];
    }
    $("ratingRangeLabel").textContent = `${lo} – ${hi >= 2800 ? "3000+" : hi}`;
    return [lo, hi >= 2800 ? 3500 : hi];
  }

  document.querySelectorAll(".pill-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      $("minRating").value = btn.dataset.min;
      $("maxRating").value = btn.dataset.max;
      document.querySelectorAll(".pill-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      currentPage = 1;
      renderProblems();
    });
  });

  ["searchInput", "seasonSelect", "regionSelect", "roundSelect", "sortSelect", "minRating", "maxRating", "upsolveFilter", "topicMatchAll", "pageSizeSelect"].forEach((id) => {
    $(id).addEventListener("input", () => {
      if (id !== "pageSizeSelect") currentPage = 1;
      renderProblems();
    });
    $(id).addEventListener("change", () => {
      if (id !== "pageSizeSelect") currentPage = 1;
      renderProblems();
    });
  });

  // Table header sorting shortcuts
  document.querySelectorAll("#problemsTable th.sortable").forEach((th) => {
    th.addEventListener("click", () => {
      const key = th.dataset.sort;
      const cur = $("sortSelect").value;
      if (key === "cf") $("sortSelect").value = cur === "cf_asc" ? "cf_desc" : "cf_asc";
      else if (key === "year") $("sortSelect").value = "year_desc";
      else if (key === "solves") $("sortSelect").value = "solves_desc";
      else if (key === "region") $("sortSelect").value = "region_asc";
      else if (key === "title") $("sortSelect").value = "title_asc";
      currentPage = 1;
      renderProblems();
    });
  });

  $("resetFiltersBtn").addEventListener("click", () => {
    $("searchInput").value = "";
    $("seasonSelect").value = "ALL";
    $("regionSelect").value = "ALL";
    $("roundSelect").value = "ALL";
    $("sortSelect").value = "year_desc";
    $("upsolveFilter").value = "ALL";
    $("minRating").value = 800;
    $("maxRating").value = 2800;
    $("topicMatchAll").checked = false;
    selectedTopics.clear();
    document.querySelectorAll(".topic-pill, .pill-btn").forEach((b) => b.classList.remove("active"));
    currentPage = 1;
    renderProblems();
  });

  $("prevPageBtn").addEventListener("click", () => {
    if (currentPage > 1) { currentPage--; renderProblems(); }
  });
  $("nextPageBtn").addEventListener("click", () => {
    const pageSize = Number($("pageSizeSelect").value);
    const totalPages = Math.max(1, Math.ceil(currentFiltered.length / pageSize));
    if (currentPage < totalPages) { currentPage++; renderProblems(); }
  });

  // CF Color Helper
  function cfClass(r) {
    if (r < 1200) return "cf-gray";
    if (r < 1400) return "cf-green";
    if (r < 1600) return "cf-cyan";
    if (r < 1900) return "cf-blue";
    if (r < 2100) return "cf-violet";
    if (r < 2400) return "cf-orange";
    return "cf-red";
  }

  function escapeHtml(s) {
    return String(s || "").replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
  }

  function renderProblems() {
    const q = $("searchInput").value.trim().toLowerCase();
    const season = $("seasonSelect").value;
    const region = $("regionSelect").value;
    const roundType = $("roundSelect").value;
    const sortBy = $("sortSelect").value;
    const upsolveF = $("upsolveFilter").value;
    const matchAllTopics = $("topicMatchAll").checked;
    const [minR, maxR] = syncRatingLabels();

    let list = DATA.problems.filter((p) => {
      if (season !== "ALL" && p.season !== season) return false;
      if (region !== "ALL" && p.region !== region) return false;
      if (roundType !== "ALL" && p.roundType !== roundType) return false;
      if (p.cfRating < minR || p.cfRating > maxR) return false;

      const isDone = solvedSet.has(p.id);
      if (upsolveF === "DONE" && !isDone) return false;
      if (upsolveF === "TODO" && isDone) return false;

      if (selectedTopics.size > 0) {
        const req = [...selectedTopics];
        if (matchAllTopics) {
          if (!req.every((t) => p.topics.includes(t))) return false;
        } else {
          if (!req.some((t) => p.topics.includes(t))) return false;
        }
      }

      if (q) {
        const hay = `${p.title} ${p.contestCode} ${p.contestTitle} ${p.region} ${p.season} ${p.topics.join(" ")} ${p.notes}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      if (sortBy === "cf_asc") return a.cfRating - b.cfRating || b.year - a.year;
      if (sortBy === "cf_desc") return b.cfRating - a.cfRating || b.year - a.year;
      if (sortBy === "solves_desc") return (b.solves ?? -1) - (a.solves ?? -1) || a.cfRating - b.cfRating;
      if (sortBy === "region_asc") return a.region.localeCompare(b.region) || b.year - a.year || a.index.localeCompare(b.index);
      if (sortBy === "title_asc") return a.title.localeCompare(b.title);
      // default year_desc
      return b.year - a.year || a.roundType.localeCompare(b.roundType) || a.region.localeCompare(b.region) || a.index.localeCompare(b.index);
    });

    currentFiltered = list;
    const pageSize = Number($("pageSizeSelect").value);
    const totalPages = Math.max(1, Math.ceil(list.length / pageSize));
    if (currentPage > totalPages) currentPage = totalPages;

    const start = (currentPage - 1) * pageSize;
    const slice = list.slice(start, start + pageSize);

    $("resultsSummary").textContent = `Showing ${list.length ? start + 1 : 0}–${start + slice.length} of ${list.length} matching problems`;
    $("pageIndicator").textContent = `Page ${currentPage} / ${totalPages}`;
    $("prevPageBtn").disabled = currentPage <= 1;
    $("nextPageBtn").disabled = currentPage >= totalPages;

    const tbody = $("problemsTbody");
    if (!slice.length) {
      tbody.innerHTML = `<tr><td colspan="9" style="text-align:center;padding:30px;color:var(--text-muted)">No problems match your current filters. Try clearing some filters.</td></tr>`;
      return;
    }

    tbody.innerHTML = slice.map((p) => {
      const done = solvedSet.has(p.id);
      const solvesStr = p.solves !== null && p.solves !== undefined
        ? `${p.solves}${p.accuracy !== null ? ` <span class="round-sub">(${p.accuracy}% AC)</span>` : ""}`
        : `<span class="round-sub">—</span>`;
      const topicsHtml = p.topics.map((t) => `<span class="topic-chip">${escapeHtml(t)}</span>`).join("");
      return `
        <tr class="${done ? "row-solved" : ""}">
          <td class="col-done">
            <input type="checkbox" class="done-checkbox" data-pid="${p.id}" ${done ? "checked" : ""} aria-label="Mark solved" />
          </td>
          <td>
            <span class="season-tag">${escapeHtml(p.season)}</span>
            <span class="round-sub">${escapeHtml(p.contestCode)}</span>
          </td>
          <td>
            <strong>${escapeHtml(p.region)}</strong>
            <span class="round-sub">${escapeHtml(p.roundType)}</span>
          </td>
          <td><strong>${escapeHtml(p.index)}</strong></td>
          <td>
            <a class="prob-link" href="${escapeHtml(p.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(p.title)}</a>
            <span class="prob-code">${escapeHtml(p.contestTitle)}</span>
          </td>
          <td>
            <span class="cf-badge ${cfClass(p.cfRating)}">~${p.cfRating}</span>
            <span class="rating-src">${escapeHtml(p.ratingSource)}</span>
          </td>
          <td><div class="topic-chips">${topicsHtml}</div></td>
          <td>${solvesStr}</td>
          <td class="notes-cell">
            ${p.notes ? `<div>${escapeHtml(p.notes)}</div>` : ""}
            <a class="ext-link" href="${escapeHtml(p.url)}" target="_blank" rel="noopener noreferrer">Open Problem ↗</a>
          </td>
        </tr>
      `;
    }).join("");

    tbody.querySelectorAll(".done-checkbox").forEach((cb) => {
      cb.addEventListener("change", () => {
        const id = Number(cb.dataset.pid);
        if (cb.checked) solvedSet.add(id);
        else solvedSet.delete(id);
        localStorage.setItem(STORAGE_KEY_SOLVED, JSON.stringify([...solvedSet]));
        cb.closest("tr").classList.toggle("row-solved", cb.checked);
        updateUpsolveUI();
      });
    });
  }

  // Export CSV
  $("exportCsvBtn").addEventListener("click", () => {
    const headers = ["Season", "Region", "Round Type", "Contest Code", "Index", "Title", "Expected CF Rating", "Topics", "Solves", "Accuracy %", "URL", "Notes"];
    const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const rows = [headers.map(esc).join(",")].concat(
      currentFiltered.map((p) => [
        p.season, p.region, p.roundType, p.contestCode, p.index, p.title,
        p.cfRating, p.topics.join("; "), p.solves ?? "", p.accuracy ?? "", p.url, p.notes
      ].map(esc).join(","))
    );
    const blob = new Blob([rows.join("\n")], { type: "text/csv;charset=utf-8;" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "icpc-india-filtered-problems.csv";
    a.click();
  });

  // ---------------------------------------------------------------------------
  // TAB 2: CUTOFFS & TIMINGS
  // ---------------------------------------------------------------------------
  ["cutoffSearch", "cutoffSeasonSelect", "cutoffRegionSelect", "cutoffRoundSelect"].forEach((id) => {
    $(id).addEventListener("input", renderCutoffs);
    $(id).addEventListener("change", renderCutoffs);
  });

  function renderCutoffs() {
    const q = $("cutoffSearch").value.trim().toLowerCase();
    const season = $("cutoffSeasonSelect").value;
    const region = $("cutoffRegionSelect").value;
    const roundType = $("cutoffRoundSelect").value;

    const list = DATA.cutoffs.filter((c) => {
      if (season !== "ALL" && c.season !== season) return false;
      if (region !== "ALL" && c.region !== region) return false;
      if (roundType !== "ALL" && c.roundType !== roundType) return false;
      if (q) {
        const hay = `${c.season} ${c.region} ${c.roundType} ${c.cutoffQuestions} ${c.cutoffTime} ${c.winnerSummary} ${c.notes}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const grid = $("cutoffsGrid");
    if (!list.length) {
      grid.innerHTML = `<p style="color:var(--text-muted)">No cutoff records match your filters.</p>`;
      return;
    }

    grid.innerHTML = list.map((c) => {
      const isExact = c.cutoffType.toLowerCase().startsWith("exact") || c.cutoffType.toLowerCase().includes("official");
      const badgeCls = isExact ? "badge-exact" : "badge-expected";
      return `
        <article class="cutoff-card">
          <div class="cutoff-head">
            <div>
              <h3 class="cutoff-title">${escapeHtml(c.season)} · ${escapeHtml(c.region)}</h3>
              <div class="cutoff-meta">${escapeHtml(c.roundType)} · ${c.totalProblems} Problems · Duration: <strong>${escapeHtml(c.duration)}</strong></div>
            </div>
            <span class="badge ${badgeCls}">${escapeHtml(c.cutoffType)}</span>
          </div>
          <div class="cutoff-row">
            <strong>Cutoff Questions Solved</strong>
            ${escapeHtml(c.cutoffQuestions)}
          </div>
          <div class="cutoff-row">
            <strong>Cutoff / Qualifying Time (Penalty)</strong>
            ${escapeHtml(c.cutoffTime)}
          </div>
          <div class="cutoff-row">
            <strong>Winner / Top Performance</strong>
            ${escapeHtml(c.winnerSummary)}
          </div>
          <div class="cutoff-foot">
            <span>${escapeHtml(c.notes)}</span>
            <a class="ext-link" href="${escapeHtml(c.sourceUrl)}" target="_blank" rel="noopener noreferrer" style="white-space:nowrap">Source ↗</a>
          </div>
        </article>
      `;
    }).join("");
  }

  // ---------------------------------------------------------------------------
  // TAB 3: ANALYTICS
  // ---------------------------------------------------------------------------
  function renderAnalytics() {
    // 1. Top 16 Topics
    const top16 = sortedTopics.slice(0, 16);
    const maxTopicCount = topicFreq[top16[0]] || 1;
    $("topicChart").innerHTML = top16.map((t) => {
      const cnt = topicFreq[t];
      const pct = Math.round((cnt / maxTopicCount) * 100);
      return `
        <div class="bar-row" data-jump-topic="${escapeHtml(t)}">
          <span class="bar-label" title="${escapeHtml(t)}">${escapeHtml(t)}</span>
          <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div>
          <span class="bar-count">${cnt}</span>
        </div>
      `;
    }).join("");

    $("topicChart").querySelectorAll("[data-jump-topic]").forEach((el) => {
      el.addEventListener("click", () => {
        const t = el.dataset.jumpTopic;
        selectedTopics.clear();
        selectedTopics.add(t);
        document.querySelectorAll(".topic-pill").forEach((b) => b.classList.toggle("active", b.dataset.topic === t));
        switchTab("problems");
        currentPage = 1;
        renderProblems();
      });
    });

    // 2. CF Rating Buckets
    const buckets = [
      { label: "800–1100 (Newbie)", lo: 800, hi: 1100 },
      { label: "1200–1300 (Pupil)", lo: 1200, hi: 1300 },
      { label: "1400–1500 (Specialist)", lo: 1400, hi: 1500 },
      { label: "1600–1800 (Expert)", lo: 1600, hi: 1800 },
      { label: "1900–2000 (CM)", lo: 1900, hi: 2000 },
      { label: "2100–2300 (Master)", lo: 2100, hi: 2300 },
      { label: "2400+ (GM)", lo: 2400, hi: 3500 },
    ];
    const bCounts = buckets.map((b) => DATA.problems.filter((p) => p.cfRating >= b.lo && p.cfRating <= b.hi).length);
    const maxB = Math.max(...bCounts, 1);

    $("ratingChart").innerHTML = buckets.map((b, i) => {
      const cnt = bCounts[i];
      const pct = Math.round((cnt / maxB) * 100);
      return `
        <div class="bar-row" data-jump-min="${b.lo}" data-jump-max="${Math.min(2800, b.hi)}">
          <span class="bar-label">${escapeHtml(b.label)}</span>
          <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div>
          <span class="bar-count">${cnt}</span>
        </div>
      `;
    }).join("");

    $("ratingChart").querySelectorAll("[data-jump-min]").forEach((el) => {
      el.addEventListener("click", () => {
        $("minRating").value = el.dataset.jumpMin;
        $("maxRating").value = el.dataset.jumpMax;
        switchTab("problems");
        currentPage = 1;
        renderProblems();
      });
    });

    // 3. Season x Region Matrix
    const coreRegions = ["Online Prelims", "Amritapuri", "Kanpur", "Chennai", "Kharagpur", "Gwalior-Pune", "Kolkata", "Kolkata-Kanpur", "Asia West / India Final"];
    const headerHtml = `<tr><th>Season</th>${coreRegions.map((r) => `<th>${escapeHtml(r)}</th>`).join("")}<th>Total</th></tr>`;
    const bodyHtml = DATA.seasons.map((s) => {
      const rowProbs = DATA.problems.filter((p) => p.season === s);
      const cells = coreRegions.map((r) => {
        const cnt = rowProbs.filter((p) => p.region === r || (r === "Online Prelims" && p.roundType === "Online Prelims")).length;
        if (!cnt) return `<td style="color:var(--text-muted)">—</td>`;
        return `<td><button class="matrix-cell-btn" data-ms="${escapeHtml(s)}" data-mr="${escapeHtml(r)}">${cnt}</button></td>`;
      }).join("");
      return `<tr><th>${escapeHtml(s)}</th>${cells}<td><strong>${rowProbs.length}</strong></td></tr>`;
    }).join("");

    $("matrixContainer").innerHTML = `<table class="matrix-table"><thead>${headerHtml}</thead><tbody>${bodyHtml}</tbody></table>`;
    $("matrixContainer").querySelectorAll(".matrix-cell-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        $("seasonSelect").value = btn.dataset.ms;
        if (btn.dataset.mr === "Online Prelims") {
          $("regionSelect").value = "ALL";
          $("roundSelect").value = "Online Prelims";
        } else {
          $("regionSelect").value = btn.dataset.mr;
          $("roundSelect").value = "ALL";
        }
        switchTab("problems");
        currentPage = 1;
        renderProblems();
      });
    });
  }

  // Initial Render
  renderProblems();
  renderCutoffs();
  renderAnalytics();
})();
