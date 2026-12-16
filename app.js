(function () {
  "use strict";

  const DATA = window.ICPC_ARCHIVE_DATA;
  if (!DATA) {
    document.body.innerHTML = "<p style='padding:24px;color:red'>Failed to load data.js</p>";
    return;
  }

  // Storage keys (existing keys preserved for backward compatibility)
  const STORAGE_KEY_SOLVED = "icpc_india_upsolved_v1";
  const STORAGE_KEY_THEME = "icpc_india_theme_v1";
  const STORAGE_KEY_BOOKMARKS = "icpc_india_bookmarks_v1";
  const STORAGE_KEY_NOTES = "icpc_india_notes_v1";
  const STORAGE_KEY_PRESETS = "icpc_india_presets_v1";
  const STORAGE_KEY_UI = "icpc_india_ui_v1";
  const STORAGE_KEY_STUDY = "icpc_india_study_v1";

  const $ = (id) => document.getElementById(id);

  function readJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function writeJson(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch {
      showToast("Could not save to browser storage.");
    }
  }

  function escapeHtml(s) {
    return String(s ?? "").replace(/[&<>"']/g, (m) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    }[m]));
  }

  function safeUrl(u) {
    const s = String(u || "").trim();
    return /^https?:\/\//i.test(s) ? s : "#";
  }

  function getHost(u) {
    try {
      return new URL(u).hostname.replace(/^www\./, "");
    } catch {
      return "";
    }
  }

  const RATING_MIN = 800;
  const RATING_MAX = 3500;

  function classifyRatingSource(src) {
    const s = String(src || "").toLowerCase();
    if (s.includes("cc ")) return "CODECHEF";
    if (s.includes("cf irt") || s.includes("ranklist") || s.includes("solve-calibrated") || s.includes("mirror solves") || s.includes("ac count")) {
      return "RANKLIST";
    }
    return "STATEMENT";
  }

  function classifyCutoffType(t) {
    const s = String(t || "").toLowerCase();
    if (s.startsWith("exact")) return "EXACT";
    if (s.includes("official")) return "PARTIAL";
    return "EXPECTED";
  }

  function cfClass(r) {
    if (r < 1200) return "cf-gray";
    if (r < 1400) return "cf-green";
    if (r < 1600) return "cf-cyan";
    if (r < 1900) return "cf-blue";
    if (r < 2100) return "cf-violet";
    if (r < 2400) return "cf-orange";
    return "cf-red";
  }

  function parseDurationHours(d) {
    const n = parseFloat(String(d || ""));
    return Number.isFinite(n) ? n : 0;
  }

  // Enrich problems with precomputed host & ratingSource category
  const problemById = new Map();
  DATA.problems.forEach((p) => {
    p._host = getHost(p.url);
    p._ratingCat = classifyRatingSource(p.ratingSource);
    problemById.set(p.id, p);
  });

  const years = [...new Set(DATA.problems.map((p) => p.year))].sort((a, b) => a - b);
  const MIN_YEAR = years[0] ?? 2014;
  const MAX_YEAR = years[years.length - 1] ?? 2026;
  const allIndices = [...new Set(DATA.problems.map((p) => p.index))].sort((a, b) => a.localeCompare(b));
  const allHosts = [...new Set(DATA.problems.map((p) => p._host).filter(Boolean))].sort();
  const contestMap = new Map();
  DATA.problems.forEach((p) => {
    if (!contestMap.has(p.contestCode)) {
      contestMap.set(p.contestCode, {
        code: p.contestCode,
        title: p.contestTitle,
        season: p.season,
        year: p.year,
        region: p.region,
        siteDetail: p.siteDetail,
        roundType: p.roundType,
        problems: [],
        minCf: Infinity,
        maxCf: 0,
        avgCf: 0,
        topTopics: [],
        cutoff: null,
      });
    }
    const g = contestMap.get(p.contestCode);
    g.problems.push(p);
    if (p.cfRating < g.minCf) g.minCf = p.cfRating;
    if (p.cfRating > g.maxCf) g.maxCf = p.cfRating;
  });
  contestMap.forEach((g) => {
    g.problems.sort((a, b) => a.index.localeCompare(b.index));
    g.avgCf = Math.round(g.problems.reduce((s, p) => s + p.cfRating, 0) / g.problems.length);
    const tCounts = {};
    g.problems.forEach((p) => p.topics.forEach((t) => { tCounts[t] = (tCounts[t] || 0) + 1; }));
    g.topTopics = Object.keys(tCounts).sort((a, b) => tCounts[b] - tCounts[a] || a.localeCompare(b)).slice(0, 4);
    g.cutoff =
      DATA.cutoffs.find((c) => c.season === g.season && c.region === g.region) ||
      DATA.cutoffs.find((c) => c.season === g.season && g.region.startsWith(c.region)) ||
      DATA.cutoffs.find((c) => c.season === g.season && c.roundType === g.roundType) ||
      null;
  });
  const allContests = [...contestMap.values()].sort((a, b) => b.year - a.year || a.roundType.localeCompare(b.roundType) || a.region.localeCompare(b.region) || a.code.localeCompare(b.code));

  // Persistent State
  let solvedSet = new Set(readJson(STORAGE_KEY_SOLVED, []).filter((x) => Number.isFinite(Number(x))).map(Number));
  let bookmarkedSet = new Set(readJson(STORAGE_KEY_BOOKMARKS, []).filter((x) => Number.isFinite(Number(x))).map(Number));
  let personalNotes = readJson(STORAGE_KEY_NOTES, {});
  if (!personalNotes || typeof personalNotes !== "object") personalNotes = {};
  let savedPresets = readJson(STORAGE_KEY_PRESETS, []);
  if (!Array.isArray(savedPresets)) savedPresets = [];

  const savedUI = readJson(STORAGE_KEY_UI, {});
  let uiState = {
    viewMode: ["table", "cards", "grouped"].includes(savedUI.viewMode) ? savedUI.viewMode : "table",
    compact: Boolean(savedUI.compact),
    hiddenCols: Array.isArray(savedUI.hiddenCols) ? savedUI.hiddenCols : [],
    cutoffView: savedUI.cutoffView === "table" ? "table" : "cards",
    contestLayout: ["split", "grid", "table"].includes(savedUI.contestLayout) ? savedUI.contestLayout : "split",
    progView: savedUI.progView === "table" ? "table" : "cards",
  };

  function saveUI() {
    writeJson(STORAGE_KEY_UI, uiState);
  }

  // Asia West Continent & World Finals Qualification Dataset (13 seasons)
  // Carefully sourced from official ICPC Global standings, CPHOF rosters, and regional rules.
  const PROGRESSION_DATA = [
    {
      season: "2026-27",
      year: 2026,
      stage: "AWF",
      status: "UPCOMING",
      statusLabel: "Upcoming / TBD",
      awcTitle: "Asia West Continent Championship 2026–27 (Mar 2027)",
      awcField: "TBD (upcoming Mar 2027)",
      awcFieldNum: 0,
      awcCutoff: "Top teams from Amritapuri, Chennai, Kanpur & Mathura regionals (+ Dhaka, Tehran, Topi, Kabul, Peradeniya). Per-site quotas set post-regionals.",
      awcHighlights: ["4 Indian regional tracks feed AWC", "Prelims selection pool: 3,883 teams"],
      wfTitle: "51st ICPC World Finals (2027 Cycle)",
      wfTeams: "TBD",
      wfTeamsNum: 0,
      wfCutoff: "Direct eligibility for official regional site champions + top eligible AWC teams (max 1 team per university).",
      wfTeamsList: [],
      notes: "2026–27 cycle in progress; exact counts and cutoffs will be finalized after the March 2027 Asia West Continent Championship.",
      sourceUrl: "https://indiaicpc.in/selection_pool_2026.html",
      wfSourceUrl: "https://icpc.global/",
    },
    {
      season: "2025-26",
      year: 2025,
      stage: "AWF",
      status: "VERIFIED",
      statusLabel: "Verified (Standings) + Partial WF",
      awcTitle: "2025 ICPC Asia West Continent Championship",
      awcField: "101 teams (60 schools across Asia West)",
      awcFieldNum: 101,
      awcCutoff: "Top teams from Amritapuri, Chennai, Kanpur, Mathura + Dhaka, Tehran, Topi, Kabul, Peradeniya (exact per-site cutoff ranks not fixed publicly).",
      awcHighlights: ["#1 IIT Varanasi (not qualified) — 7 probs", "#2 IIT Delhi (TOURISTS) — 7 probs", "#3 IIT Kharagpur (Div4Maxxer) — 7 probs", "#4 IIT Varanasi (godeaters)", "#5 IIT Hyderabad (Slendermen)"],
      wfTitle: "50th ICPC World Finals — Dubai, UAE (Nov 2026)",
      wfTeams: "TBD / Multiple confirmed",
      wfTeamsNum: 3,
      wfCutoff: "Regional site champions + top AWC teams (7+ solved led AWCC scoreboard; 1 team per institute cap applied, so #4 IIT Varanasi deferred to #1).",
      wfTeamsList: ["IIIT-Delhi (Weak Testcase)", "IIT (BHU) Varanasi", "IIT Hyderabad"],
      notes: "Largest AWCC field size on record (101 teams from 60 schools). Final full Dubai WF Indian roster still consolidating publicly.",
      sourceUrl: "https://icpc.global/",
      wfSourceUrl: "https://cphof.org/",
    },
    {
      season: "2024-25",
      year: 2024,
      stage: "AWF",
      status: "VERIFIED",
      statusLabel: "Verified (AWF & CPHOF)",
      awcTitle: "2024 ICPC Asia West Continent Final",
      awcField: "65 teams (47 schools across Asia West)",
      awcFieldNum: 65,
      awcCutoff: "Top teams from Indian regionals (Amritapuri, Chennai, Kanpur) + other Asia West sites (exact per-site cutoff varies yearly).",
      awcHighlights: ["#1 Sharif Univ (Ballmer Peak) — 10 probs", "#2 IIT Delhi (on_the_spectrum) — 9 probs", "#3 IIIT Hyderabad (SubtasksWhere) — 8 probs", "#4 CMI (Ice shard) — 8 probs", "#10 IIT Kanpur (segment_trACk) — 7 probs"],
      wfTitle: "49th ICPC World Finals — Baku, Azerbaijan (Sep 2025)",
      wfTeams: "7 verified on CPHOF (~9 reported)",
      wfTeamsNum: 9,
      wfCutoff: "Top ~7–9 Indian universities via site winners + AWF standings (Rank 10 solved 7 probs at AWF; 1 team per university cap).",
      wfTeamsList: ["CMI (Ice Shard)", "IIIT Hyderabad (SubtasksWhere)", "IIT Delhi (on_the_spectrum)", "IIT Indore (404_solution_not_found)", "IIT Kanpur (Code_Dawgs)", "IIT Kharagpur (HeheKyaHua)", "IIT Varanasi (poocha kya)"],
      notes: "One of India's largest World Finals contingents (9 Indian teams reported by Tribune India; 7 explicitly verified in CPHOF snippet).",
      sourceUrl: "https://icpc.global/",
      wfSourceUrl: "https://cphof.org/",
    },
    {
      season: "2023-24",
      year: 2023,
      stage: "AWF",
      status: "VERIFIED",
      statusLabel: "Verified (AWF & CPHOF)",
      awcTitle: "2023 ICPC Asia West Continent Final",
      awcField: "77 teams (57 schools; 72+ ranked)",
      awcFieldNum: 77,
      awcCutoff: "Top teams from Indian regionals (Amritapuri, Kanpur) + Dhaka, Tehran, Topi, etc. (exact per-site counts not published uniformly).",
      awcHighlights: ["#1 IIT Delhi (SkillIssue) — 5 probs", "#2 IIT Guwahati (cns_lena_chahiye_tha) — 5 probs", "#3 SUST (Bangladesh)", "#4 IIT Bhubaneswar (Three Musketeers) — 5 probs", "#5 IIT Roorkee (Buriburizaemon)"],
      wfTitle: "48th ICPC World Finals — Astana, Kazakhstan (Sep 2024)",
      wfTeams: "6 Indian teams (verified CPHOF)",
      wfTeamsNum: 6,
      wfCutoff: "Hard AWF set: top 4+ teams solved 5 problems. Site winners + top AWF institutes advanced (1 per university cap).",
      wfTeamsList: ["IIT Delhi (SkillIssue)", "IIT Guwahati (cns_lena_chahiye_tha)", "IIT Kanpur (FacelessMen3.1)", "IIT Kharagpur (DunderMifflin)", "IIT Madras (Yorozuya Forever)", "IIT Varanasi (PerfecTerror)"],
      notes: "India led the 2023 Asia West Continent Final with #1 and #2 overall.",
      sourceUrl: "https://icpc.global/",
      wfSourceUrl: "https://cphof.org/",
    },
    {
      season: "2022-23",
      year: 2022,
      stage: "AWF",
      status: "VERIFIED",
      statusLabel: "Verified (AWF & CPHOF)",
      awcTitle: "2022 ICPC Asia West Continent Final (May 2023)",
      awcField: "61 teams (India, Bangladesh & Pakistan)",
      awcFieldNum: 61,
      awcCutoff: "Multi-site AWF (Mathura, Dhaka, Topi) selecting top performers from 2022–23 regionals (Amritapuri, Kanpur, etc.).",
      awcHighlights: ["#1 IIT Kanpur (facelessmen3.0) — 8 probs", "#2 IIT Kharagpur (Ab_Ki_Baar) — 7 probs", "#3 IIT Madras (Yorozuya Forever) — 7 probs", "#4 IIT Indore (Paradigm Shift)", "#5 IIT Patna (Maanzar)"],
      wfTitle: "47th ICPC World Finals — Luxor, Egypt (Apr 2024)",
      wfTeams: "4 Indian teams (verified CPHOF)",
      wfTeamsNum: 4,
      wfCutoff: "Top Indian teams solved 7–8 problems at AWF; direct winners + top AWF ranks under 1-team-per-university rule.",
      wfTeamsList: ["IIT Delhi (AuditPass — AWC Champ)", "IIT Indore (Paradigm Shift)", "IIT Kanpur (facelessmen3.0)", "IIT Kharagpur (Ab_Ki_Baar)"],
      notes: "46th (2022) and 47th (2023) World Finals ran concurrently in Luxor in April 2024 to realign post-pandemic schedules.",
      sourceUrl: "https://icpc.global/",
      wfSourceUrl: "https://cphof.org/",
    },
    {
      season: "2021-22",
      year: 2021,
      stage: "AWF",
      status: "PARTIAL",
      statusLabel: "Partial (Pandemic Cycle)",
      awcTitle: "2021 ICPC Asia West Continent Final",
      awcField: "Not recorded publicly (pandemic disruption)",
      awcFieldNum: 0,
      awcCutoff: "No standardized public AWF scoreboard published on ICPC Global due to pandemic rescheduling.",
      awcHighlights: ["Selected onsite/hybrid regional tracks fed WF Luxor slots"],
      wfTitle: "46th ICPC World Finals — Luxor, Egypt (Apr 2024)",
      wfTeams: "3 Indian teams (verified CPHOF)",
      wfTeamsNum: 3,
      wfCutoff: "Allocated via pandemic-adjusted regional/continent standings (1 team per university cap).",
      wfTeamsList: ["IIT Madras (Three of a Kind)", "IIT (ISM) Dhanbad (Convex Chull)", "IIT Varanasi (rng(weed))"],
      notes: "Paired alongside the 47th World Finals in Luxor (Apr 14–19, 2024).",
      sourceUrl: "https://icpc.global/",
      wfSourceUrl: "https://cphof.org/",
    },
    {
      season: "2020-21",
      year: 2020,
      stage: "AWF",
      status: "PARTIAL",
      statusLabel: "Partial (Pandemic Cycle)",
      awcTitle: "2020 ICPC Asia West Continent Final",
      awcField: "Not recorded publicly (pandemic disruption)",
      awcFieldNum: 0,
      awcCutoff: "Standings unrecorded publicly due to pandemic shifts; slots fed from Gwalior-Pune, Amritapuri & Kanpur regionals.",
      awcHighlights: ["IIT Kanpur (ACassins) earned Asia West Champions title"],
      wfTitle: "45th ICPC World Finals — Dhaka, Bangladesh (Nov 2022)",
      wfTeams: "3 Indian teams (verified CPHOF)",
      wfTeamsNum: 3,
      wfCutoff: "Regional site winners + adjusted Asia West allocation (1 team per university).",
      wfTeamsList: ["IIT Guwahati (Cheese_Maggi)", "IIT Kanpur (ACassins)", "IIT Varanasi (rng(weed))"],
      notes: "Hosted in South Asia (Dhaka) in November 2022.",
      sourceUrl: "https://icpc.global/",
      wfSourceUrl: "https://cphof.org/",
    },
    {
      season: "2019-20",
      year: 2019,
      stage: "AWF",
      status: "VERIFIED",
      statusLabel: "Verified (AWF & CPHOF)",
      awcTitle: "2019 ICPC Asia West Continent Final",
      awcField: "Exact total unverified (top 9+ ranked on ICPC Global)",
      awcFieldNum: 0,
      awcCutoff: "Inaugural Asia West Continent Final pulling top teams from Amritapuri, Kanpur, Gwalior-Pune & Kharagpur (+ Dhaka, Tehran).",
      awcHighlights: ["#1 IIT Kanpur (FacelessMen2.0) — 10 probs", "#2 BUET (BUET HellBent) — 10 probs", "#3 IIT Varanasi (Minimum Spanking Tree) — 9 probs", "#4 IIIT-Delhi (Cogito Ergo Error) — 9 probs", "#9 IIT Delhi (AlwaysReadyToOverkill) — 8 probs"],
      wfTitle: "44th ICPC World Finals — Moscow, Russia (Oct 2021)",
      wfTeams: "6 Indian teams (verified CPHOF)",
      wfTeamsNum: 6,
      wfCutoff: "Top Indian teams solved 8–10 problems at 2019 AWF (Rank 9 solved 8 problems; 1 team per university cap).",
      wfTeamsList: ["IIT Delhi (AlwaysReadyToOverkill)", "IIT Guwahati (I_See_AC)", "IIT Kanpur (FacelessMen2.0)", "IIT Kharagpur (Fast_Code_Transform)", "IIT (ISM) Dhanbad (Astralix)", "IIT Varanasi (Minimum Spanking Tree)"],
      notes: "First major Asia West Continent Final season; 6 Indian universities competed at Moscow WF (delayed to Oct 2021).",
      sourceUrl: "https://icpc.global/",
      wfSourceUrl: "https://cphof.org/",
    },
    {
      season: "2018-19",
      year: 2018,
      stage: "DIRECT",
      status: "PARTIAL",
      statusLabel: "Pre-AWF (Direct Regionals)",
      awcTitle: "No Asia West Continent Final",
      awcField: "N/A (pre-AWF direct regional system)",
      awcFieldNum: 0,
      awcCutoff: "Teams qualified directly from onsite regionals (Amritapuri, Gwalior-Pune, Kharagpur, Kolkata-Kanpur).",
      awcHighlights: ["Typically top 1–2 eligible teams per site / top overall regionals"],
      wfTitle: "43rd ICPC World Finals — Porto, Portugal (Apr 2019)",
      wfTeams: "3+ Indian teams (verified CPHOF)",
      wfTeamsNum: 3,
      wfCutoff: "Onsite regional winners & high-ranked runner-ups (~6–9 problems solved depending on site; 1 team per university).",
      wfTeamsList: ["IIT Kanpur (bits please)", "IIT Kharagpur (Persistent Matroid)", "IIT Madras (GeometryIsLove)"],
      notes: "Pre-Asia-West format: each Indian regional directly fed World Finals selection.",
      sourceUrl: "https://cphof.org/",
      wfSourceUrl: "https://cphof.org/",
    },
    {
      season: "2017-18",
      year: 2017,
      stage: "DIRECT",
      status: "PARTIAL",
      statusLabel: "Pre-AWF (Direct Regionals)",
      awcTitle: "No Asia West Continent Final",
      awcField: "N/A (pre-AWF direct regional system)",
      awcFieldNum: 0,
      awcCutoff: "Teams qualified directly from 5 Indian onsite sites (Amritapuri, Chennai, Gwalior-Pune, Kharagpur, Kolkata-Kanpur).",
      awcHighlights: ["Direct onsite champion / top-rank allocation"],
      wfTitle: "42nd ICPC World Finals — Beijing, China (Apr 2018)",
      wfTeams: "4+ Indian teams (verified CPHOF)",
      wfTeamsNum: 4,
      wfCutoff: "Top eligible teams across Indian regionals (exact per-site cutoffs not fixed publicly; ~6–8 problems expected).",
      wfTeamsList: ["IIT Delhi (Know_no_algo)", "IIT Kanpur (LongTimeNoC)", "IIT Kharagpur (TheVindicators)", "IIT Madras (Supercalifragilistic)"],
      notes: "Strong 4-IIT contingent verified in CPHOF roster highlights for Beijing 2018.",
      sourceUrl: "https://cphof.org/",
      wfSourceUrl: "https://cphof.org/",
    },
    {
      season: "2016-17",
      year: 2016,
      stage: "INDIA_FINAL",
      status: "PARTIAL",
      statusLabel: "India Final + CPHOF",
      awcTitle: "ICPC India Finals 2016 (INF16MOS)",
      awcField: "90+ shortlisted Indian teams (from 4 regionals)",
      awcFieldNum: 90,
      awcCutoff: "Shortlisted from top teams at Amritapuri, Chennai, Kharagpur & Kolkata onsite regionals (expected ~5–8 problems solved).",
      awcHighlights: ["Precursor to Asia West Continent Final (India-only national final)"],
      wfTitle: "41st ICPC World Finals — Rapid City, USA (May 2017)",
      wfTeams: "1+ verified snippet (exact total varies)",
      wfTeamsNum: 1,
      wfCutoff: "Expected ~6–8 problems at India Final INF16MOS (1 team per university cap).",
      wfTeamsList: ["IIT Kanpur (FacelessMen)"],
      notes: "2016–17 used a dedicated India Finals contest (INF16MOS) before the unified Asia West Continent Final began in 2019.",
      sourceUrl: "https://www.codechef.com/INF16MOS",
      wfSourceUrl: "https://cphof.org/",
    },
    {
      season: "2015-16",
      year: 2015,
      stage: "DIRECT",
      status: "PARTIAL",
      statusLabel: "Pre-AWF (Direct Regionals)",
      awcTitle: "No Asia West Continent Final",
      awcField: "N/A (separate online prelims & onsites per site)",
      awcFieldNum: 0,
      awcCutoff: "Separate online qualifiers & onsite regionals (Amritapuri, Chennai, Kolkata).",
      awcHighlights: ["Direct onsite champion / top-rank allocation"],
      wfTitle: "40th ICPC World Finals — Phuket, Thailand (May 2016)",
      wfTeams: "2+ Indian teams (verified CPHOF)",
      wfTeamsNum: 2,
      wfCutoff: "Site winners & top eligible onsite teams (expected ~5–7 problems depending on site set).",
      wfTeamsList: ["IIT Delhi (angle)", "IIT Kanpur (FacelessMen)"],
      notes: "Pre-common-prelims era; each regional site ran its own online contest.",
      sourceUrl: "https://cphof.org/",
      wfSourceUrl: "https://cphof.org/",
    },
    {
      season: "2014-15",
      year: 2014,
      stage: "DIRECT",
      status: "PARTIAL",
      statusLabel: "Pre-AWF (Direct Regionals)",
      awcTitle: "No Asia West Continent Final",
      awcField: "N/A (separate online prelims & onsites per site)",
      awcFieldNum: 0,
      awcCutoff: "Separate online qualifiers & onsite regionals (Amritapuri, Kanpur, Kharagpur).",
      awcHighlights: ["Direct onsite champion / top-rank allocation"],
      wfTitle: "39th ICPC World Finals — Marrakech, Morocco (May 2015)",
      wfTeams: "3+ Indian teams (verified CPHOF)",
      wfTeamsNum: 3,
      wfCutoff: "Site winners & top eligible onsite teams (exact per-site cutoff ranks not publicly archived).",
      wfTeamsList: ["IIT Delhi (angle)", "IIT Kharagpur (BitBees)", "IIT Madras (Shockers)"],
      notes: "Earliest season covered in this archive.",
      sourceUrl: "https://cphof.org/",
      wfSourceUrl: "https://cphof.org/",
    },
  ];
  const progBySeason = new Map(PROGRESSION_DATA.map((d) => [d.season, d]));
  let currentProgFiltered = [];
  let selectedTopics = new Set();
  let excludedTopics = new Set();
  let selectedIndices = new Set();
  let topicClickMode = "include"; // "include" | "exclude"
  let topicLogic = "OR"; // "OR" | "AND"
  let topicsExpanded = false;
  let analyticsScope = "all"; // "all" | "filtered"
  let contestCategory = "ALL"; // "ALL" | "Online Prelims" | "Onsite Regional" | "Continent / India Final"
  let activeContestCode = null;
  let currentContestsFiltered = [];
  let currentPage = 1;
  let currentFiltered = [];
  let currentPageSlice = [];
  let currentCutoffsFiltered = [];
  let collapsedGroups = new Set();
  let activeDrawerPid = null;
  let highlightPid = null;

  // Topic frequencies
  const topicFreq = {};
  DATA.problems.forEach((p) => p.topics.forEach((t) => { topicFreq[t] = (topicFreq[t] || 0) + 1; }));
  const allTopicsFreq = Object.keys(topicFreq).sort((a, b) => topicFreq[b] - topicFreq[a] || a.localeCompare(b));
  const allTopicsAlpha = Object.keys(topicFreq).sort((a, b) => a.localeCompare(b));

  // Column definitions
  const TABLE_COLS = [
    { key: "done", label: "Done" },
    { key: "star", label: "Bookmark (★)" },
    { key: "season", label: "Season" },
    { key: "region", label: "Region / Round" },
    { key: "index", label: "Index (#)" },
    { key: "title", label: "Problem Name" },
    { key: "cf", label: "Expected CF Rating" },
    { key: "topics", label: "Topics" },
    { key: "solves", label: "Solves" },
    { key: "accuracy", label: "Accuracy %" },
    { key: "notes", label: "Link / Notes" },
  ];

  // ---------------------------------------------------------------------------
  // Toasts
  // ---------------------------------------------------------------------------
  function showToast(msg) {
    const container = $("toastContainer");
    const el = document.createElement("div");
    el.className = "toast";
    el.textContent = msg;
    container.appendChild(el);
    setTimeout(() => {
      el.style.opacity = "0";
      el.style.transition = "opacity 0.2s";
      setTimeout(() => el.remove(), 220);
    }, 2200);
  }

  // ---------------------------------------------------------------------------
  // Theme & Header Counters
  // ---------------------------------------------------------------------------
  const savedTheme = localStorage.getItem(STORAGE_KEY_THEME) || "dark";
  document.documentElement.setAttribute("data-theme", savedTheme);
  $("themeToggle").textContent = savedTheme === "dark" ? "☀️ Light" : "🌙 Dark";
  $("themeToggle").addEventListener("click", () => {
    const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    try { localStorage.setItem(STORAGE_KEY_THEME, next); } catch {}
    $("themeToggle").textContent = next === "dark" ? "☀️ Light" : "🌙 Dark";
  });

  $("kpiTotalProblems").textContent = DATA.totalProblems;
  $("kpiTotalCutoffs").textContent = DATA.totalCutoffs;
  $("kpiTotalRegions").textContent = DATA.regions.length;
  $("kpiTotalTopics").textContent = DATA.topics.length;
  $("badgeProblems").textContent = DATA.totalProblems;
  $("badgeContests").textContent = allContests.length;
  $("badgeCutoffs").textContent = DATA.totalCutoffs;

  function updateProgressUI() {
    const count = solvedSet.size;
    const total = DATA.totalProblems;
    $("upsolvedCount").textContent = `${count} / ${total}`;
    $("upsolvedBar").style.width = `${total ? (count * 100) / total : 0}%`;
    $("bookmarkedCount").textContent = bookmarkedSet.size;
    const pct = total ? Math.round((count * 100) / total) : 0;
    $("kpiSubProblems").textContent = `2014–15 to 2026–27 · ${pct}% upsolved`;
  }
  updateProgressUI();

  $("bookmarksQuickBtn").addEventListener("click", () => {
    switchTab("problems");
    $("upsolveFilter").value = $("upsolveFilter").value === "BOOKMARKED" ? "ALL" : "BOOKMARKED";
    currentPage = 1;
    renderProblems();
    showToast($("upsolveFilter").value === "BOOKMARKED" ? "Showing bookmarked problems" : "Showing all problems");
  });

  // ---------------------------------------------------------------------------
  // Tabs
  // ---------------------------------------------------------------------------
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab));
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
    if (tabName === "contests") {
      if (activeContestCode) renderContestDetail(activeContestCode);
      else renderContests();
    }
    if (tabName === "progression") renderProgression();
    if (tabName === "analytics") renderAnalytics();
    if (tabName === "study") renderStudyMaterial();
  }

  // ---------------------------------------------------------------------------
  // Populate Dropdowns & Filter Controls
  // ---------------------------------------------------------------------------
  function fillSelect(sel, items, formatLabel) {
    items.forEach((v) => {
      const opt = document.createElement("option");
      opt.value = v;
      opt.textContent = formatLabel ? formatLabel(v) : v;
      sel.appendChild(opt);
    });
  }

  fillSelect($("seasonSelect"), DATA.seasons);
  fillSelect($("regionSelect"), DATA.regions);
  fillSelect($("contestSeasonSelect"), DATA.seasons);
  fillSelect($("contestRegionSelect"), [...new Set(allContests.map((c) => c.region))].sort());
  fillSelect($("cutoffSeasonSelect"), DATA.seasons);
  fillSelect($("cutoffRegionSelect"), [...new Set(DATA.cutoffs.map((c) => c.region))].sort());
  fillSelect(
    $("cutoffDurationSelect"),
    [...new Set(DATA.cutoffs.map((c) => c.duration))].sort((a, b) => parseDurationHours(a) - parseDurationHours(b))
  );
  fillSelect($("platformSelect"), allHosts);
  fillSelect($("yearFromSelect"), years);
  fillSelect($("yearToSelect"), years);
  $("yearFromSelect").value = String(MIN_YEAR);
  $("yearToSelect").value = String(MAX_YEAR);

  function refreshContestOptions() {
    const season = $("seasonSelect").value;
    const region = $("regionSelect").value;
    const roundType = $("roundSelect").value;
    const prev = $("contestSelect").value;
    const sel = $("contestSelect");
    sel.innerHTML = `<option value="ALL">All Contests</option>`;
    const valid = allContests.filter((c) => {
      if (season !== "ALL" && c.season !== season) return false;
      if (region !== "ALL" && c.region !== region) return false;
      if (roundType !== "ALL" && c.roundType !== roundType) return false;
      return true;
    });
    valid.forEach((c) => {
      const opt = document.createElement("option");
      opt.value = c.code;
      opt.textContent = `${c.season} · ${c.region} (${c.code})`;
      sel.appendChild(opt);
    });
    if (prev !== "ALL" && valid.some((c) => c.code === prev)) sel.value = prev;
    else sel.value = "ALL";
  }
  refreshContestOptions();

  // Index chips
  const indexChipsEl = $("indexChips");
  allIndices.forEach((idx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "index-chip";
    btn.dataset.idx = idx;
    btn.textContent = idx;
    btn.addEventListener("click", () => {
      if (selectedIndices.has(idx)) selectedIndices.delete(idx);
      else selectedIndices.add(idx);
      syncIndexChipsUI();
      currentPage = 1;
      renderProblems();
    });
    indexChipsEl.appendChild(btn);
  });

  function syncIndexChipsUI() {
    indexChipsEl.querySelectorAll(".index-chip").forEach((b) => {
      b.classList.toggle("active", selectedIndices.has(b.dataset.idx));
    });
    document.querySelectorAll(".index-preset").forEach((btn) => {
      const arr = btn.dataset.indices.split(",");
      const active = arr.length === selectedIndices.size && arr.every((i) => selectedIndices.has(i));
      btn.classList.toggle("active", active);
    });
  }

  document.querySelectorAll(".index-preset").forEach((btn) => {
    btn.addEventListener("click", () => {
      const arr = btn.dataset.indices.split(",").filter((i) => allIndices.includes(i));
      const same = arr.length === selectedIndices.size && arr.every((i) => selectedIndices.has(i));
      selectedIndices.clear();
      if (!same) arr.forEach((i) => selectedIndices.add(i));
      syncIndexChipsUI();
      currentPage = 1;
      renderProblems();
    });
  });

  $("clearIndexBtn").addEventListener("click", () => {
    selectedIndices.clear();
    syncIndexChipsUI();
    currentPage = 1;
    renderProblems();
  });

  // ---------------------------------------------------------------------------
  // Topic Pills (search, sort, include/exclude, OR/AND, expand)
  // ---------------------------------------------------------------------------
  function renderTopicPills() {
    const filterText = $("topicSearchInput").value.trim().toLowerCase();
    const order = $("topicSortSelect").value === "alpha" ? allTopicsAlpha : allTopicsFreq;
    const el = $("topicPills");
    el.classList.toggle("expanded", topicsExpanded);

    const visible = order.filter((t) => !filterText || t.toLowerCase().includes(filterText));
    if (!visible.length) {
      el.innerHTML = `<span class="preset-empty">No matching topics.</span>`;
      return;
    }

    el.innerHTML = visible.map((t) => {
      const cls = selectedTopics.has(t) ? "topic-pill active" : excludedTopics.has(t) ? "topic-pill excluded" : "topic-pill";
      const prefix = excludedTopics.has(t) ? "− " : selectedTopics.has(t) ? "+ " : "";
      return `<button type="button" class="${cls}" data-topic="${escapeHtml(t)}">${prefix}${escapeHtml(t)} (${topicFreq[t]})</button>`;
    }).join("");

    el.querySelectorAll(".topic-pill").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        const t = btn.dataset.topic;
        const asExclude = e.shiftKey || topicClickMode === "exclude";
        if (asExclude) {
          selectedTopics.delete(t);
          if (excludedTopics.has(t)) excludedTopics.delete(t);
          else excludedTopics.add(t);
        } else {
          excludedTopics.delete(t);
          if (selectedTopics.has(t)) selectedTopics.delete(t);
          else selectedTopics.add(t);
        }
        renderTopicPills();
        currentPage = 1;
        renderProblems();
      });
    });

    const parts = [];
    if (selectedTopics.size) parts.push(`${selectedTopics.size} included (${topicLogic === "AND" ? "match ALL" : "match ANY"})`);
    if (excludedTopics.size) parts.push(`${excludedTopics.size} excluded`);
    $("topicMatchInfo").textContent = parts.length
      ? `(${parts.join(" · ")})`
      : "(Click to include · Shift-click or Exclude mode to exclude)";
  }

  $("topicSearchInput").addEventListener("input", renderTopicPills);
  $("topicSortSelect").addEventListener("change", renderTopicPills);

  document.querySelectorAll("[data-topic-click-mode]").forEach((btn) => {
    btn.addEventListener("click", () => {
      topicClickMode = btn.dataset.topicClickMode;
      document.querySelectorAll("[data-topic-click-mode]").forEach((b) => b.classList.toggle("active", b === btn));
    });
  });

  document.querySelectorAll("[data-topic-logic]").forEach((btn) => {
    btn.addEventListener("click", () => {
      topicLogic = btn.dataset.topicLogic;
      document.querySelectorAll("[data-topic-logic]").forEach((b) => b.classList.toggle("active", b === btn));
      renderTopicPills();
      currentPage = 1;
      renderProblems();
    });
  });

  $("toggleTopicsExpandBtn").addEventListener("click", () => {
    topicsExpanded = !topicsExpanded;
    $("toggleTopicsExpandBtn").textContent = topicsExpanded ? "Collapse" : "Expand all";
    renderTopicPills();
  });

  $("clearTopicsBtn").addEventListener("click", () => {
    selectedTopics.clear();
    excludedTopics.clear();
    renderTopicPills();
    currentPage = 1;
    renderProblems();
  });

  // ---------------------------------------------------------------------------
  // Dual-Range Rating Slider + Numeric Inputs + Presets
  // ---------------------------------------------------------------------------
  function getRatingBounds() {
    let lo = Number($("minRating").value);
    let hi = Number($("maxRating").value);
    if (lo > hi) [lo, hi] = [hi, lo];
    lo = Math.max(RATING_MIN, Math.min(RATING_MAX, lo));
    hi = Math.max(RATING_MIN, Math.min(RATING_MAX, hi));
    return [lo, hi];
  }

  function syncRatingUI(updateNums = true) {
    const [lo, hi] = getRatingBounds();
    $("ratingRangeLabel").textContent = `${lo} – ${hi}`;
    const min = RATING_MIN;
    const max = RATING_MAX;
    const leftPct = ((lo - min) / (max - min)) * 100;
    const rightPct = ((hi - min) / (max - min)) * 100;
    $("dualRangeFill").style.left = `${leftPct}%`;
    $("dualRangeFill").style.width = `${rightPct - leftPct}%`;
    if (updateNums) {
      $("minRatingNum").value = lo;
      $("maxRatingNum").value = hi;
    }
    document.querySelectorAll(".preset-pills .pill-btn[data-min]").forEach((btn) => {
      btn.classList.toggle("active", Number(btn.dataset.min) === lo && Number(btn.dataset.max) === hi);
    });
    return [lo, hi];
  }

  $("minRating").addEventListener("input", () => {
    syncRatingUI(true);
    currentPage = 1;
    renderProblems();
  });
  $("maxRating").addEventListener("input", () => {
    syncRatingUI(true);
    currentPage = 1;
    renderProblems();
  });

  function applyNumericRating() {
    const rawLo = Number($("minRatingNum").value);
    const rawHi = Number($("maxRatingNum").value);
    const lo = Number.isFinite(rawLo) ? Math.max(RATING_MIN, Math.min(RATING_MAX, Math.round(rawLo / 100) * 100)) : RATING_MIN;
    const hi = Number.isFinite(rawHi) ? Math.max(RATING_MIN, Math.min(RATING_MAX, Math.round(rawHi / 100) * 100)) : RATING_MAX;
    $("minRating").value = Math.min(lo, hi);
    $("maxRating").value = Math.max(lo, hi);
    syncRatingUI(true);
    currentPage = 1;
    renderProblems();
  }
  $("minRatingNum").addEventListener("change", applyNumericRating);
  $("maxRatingNum").addEventListener("change", applyNumericRating);

  document.querySelectorAll(".preset-pills .pill-btn[data-min]").forEach((btn) => {
    btn.addEventListener("click", () => {
      $("minRating").value = btn.dataset.min;
      $("maxRating").value = btn.dataset.max;
      syncRatingUI(true);
      currentPage = 1;
      renderProblems();
    });
  });

  // ---------------------------------------------------------------------------
  // Advanced Filters Toggle & Input Listeners
  // ---------------------------------------------------------------------------
  function setAdvancedOpen(open) {
    $("advancedFiltersPanel").hidden = !open;
    $("toggleAdvancedBtn").setAttribute("aria-expanded", String(open));
  }

  $("toggleAdvancedBtn").addEventListener("click", () => {
    setAdvancedOpen($("advancedFiltersPanel").hidden);
  });

  function countAdvancedActive() {
    let n = 0;
    if ($("searchScopeSelect").value !== "ALL") n++;
    if ($("contestSelect").value !== "ALL") n++;
    if ($("platformSelect").value !== "ALL") n++;
    if ($("ratingSourceSelect").value !== "ALL") n++;
    if (Number($("yearFromSelect").value) !== MIN_YEAR || Number($("yearToSelect").value) !== MAX_YEAR) n++;
    if ($("minSolvesInput").value !== "" || $("maxSolvesInput").value !== "" || $("hasSolvesOnly").checked) n++;
    if ($("minAccuracyInput").value !== "" || $("maxAccuracyInput").value !== "" || $("hasAccuracyOnly").checked) n++;
    if (selectedIndices.size > 0) n++;
    return n;
  }

  $("clearSearchBtn").addEventListener("click", () => {
    $("searchInput").value = "";
    $("clearSearchBtn").hidden = true;
    currentPage = 1;
    renderProblems();
  });

  [
    "searchInput", "seasonSelect", "regionSelect", "roundSelect", "sortSelect",
    "upsolveFilter", "searchScopeSelect", "contestSelect", "platformSelect",
    "ratingSourceSelect", "yearFromSelect", "yearToSelect",
    "minSolvesInput", "maxSolvesInput", "hasSolvesOnly",
    "minAccuracyInput", "maxAccuracyInput", "hasAccuracyOnly",
  ].forEach((id) => {
    const evt = ["searchInput", "minSolvesInput", "maxSolvesInput", "minAccuracyInput", "maxAccuracyInput"].includes(id)
      ? "input"
      : "change";
    $(id).addEventListener(evt, () => {
      if (id === "searchInput") $("clearSearchBtn").hidden = !$(id).value;
      if (["seasonSelect", "regionSelect", "roundSelect"].includes(id)) refreshContestOptions();
      currentPage = 1;
      renderProblems();
    });
  });

  $("pageSizeSelect").addEventListener("change", () => {
    currentPage = 1;
    renderProblems();
  });

  // ---------------------------------------------------------------------------
  // Saved Filter Presets & URL Hash Sharing
  // ---------------------------------------------------------------------------
  function getFilterSnapshot() {
    const [lo, hi] = getRatingBounds();
    return {
      q: $("searchInput").value.trim(),
      scope: $("searchScopeSelect").value,
      season: $("seasonSelect").value,
      region: $("regionSelect").value,
      round: $("roundSelect").value,
      contest: $("contestSelect").value,
      platform: $("platformSelect").value,
      rsrc: $("ratingSourceSelect").value,
      yfrom: Number($("yearFromSelect").value),
      yto: Number($("yearToSelect").value),
      sort: $("sortSelect").value,
      status: $("upsolveFilter").value,
      minR: lo,
      maxR: hi,
      minS: $("minSolvesInput").value,
      maxS: $("maxSolvesInput").value,
      hasS: $("hasSolvesOnly").checked,
      minA: $("minAccuracyInput").value,
      maxA: $("maxAccuracyInput").value,
      hasA: $("hasAccuracyOnly").checked,
      idx: [...selectedIndices],
      tinc: [...selectedTopics],
      texc: [...excludedTopics],
      tlogic: topicLogic,
    };
  }

  function applyFilterSnapshot(s) {
    if (!s || typeof s !== "object") return;
    $("searchInput").value = s.q || "";
    $("clearSearchBtn").hidden = !$("searchInput").value;
    $("searchScopeSelect").value = s.scope || "ALL";
    $("seasonSelect").value = s.season && DATA.seasons.includes(s.season) ? s.season : "ALL";
    $("regionSelect").value = s.region && DATA.regions.includes(s.region) ? s.region : "ALL";
    $("roundSelect").value = s.round || "ALL";
    refreshContestOptions();
    $("contestSelect").value = s.contest && contestMap.has(s.contest) ? s.contest : "ALL";
    $("platformSelect").value = s.platform && allHosts.includes(s.platform) ? s.platform : "ALL";
    $("ratingSourceSelect").value = s.rsrc || "ALL";
    $("yearFromSelect").value = String(s.yfrom && years.includes(Number(s.yfrom)) ? Number(s.yfrom) : MIN_YEAR);
    $("yearToSelect").value = String(s.yto && years.includes(Number(s.yto)) ? Number(s.yto) : MAX_YEAR);
    $("sortSelect").value = s.sort || "year_desc";
    $("upsolveFilter").value = s.status || "ALL";
    $("minRating").value = Number.isFinite(Number(s.minR)) ? Number(s.minR) : RATING_MIN;
    $("maxRating").value = Number.isFinite(Number(s.maxR)) ? Number(s.maxR) : RATING_MAX;
    $("minSolvesInput").value = s.minS ?? "";
    $("maxSolvesInput").value = s.maxS ?? "";
    $("hasSolvesOnly").checked = Boolean(s.hasS);
    $("minAccuracyInput").value = s.minA ?? "";
    $("maxAccuracyInput").value = s.maxA ?? "";
    $("hasAccuracyOnly").checked = Boolean(s.hasA);

    selectedIndices = new Set(Array.isArray(s.idx) ? s.idx.filter((i) => allIndices.includes(i)) : []);
    selectedTopics = new Set(Array.isArray(s.tinc) ? s.tinc.filter((t) => topicFreq[t]) : []);
    excludedTopics = new Set(Array.isArray(s.texc) ? s.texc.filter((t) => topicFreq[t]) : []);
    topicLogic = s.tlogic === "AND" ? "AND" : "OR";
    document.querySelectorAll("[data-topic-logic]").forEach((b) => b.classList.toggle("active", b.dataset.topicLogic === topicLogic));

    syncIndexChipsUI();
    syncRatingUI(true);
    renderTopicPills();
    if (countAdvancedActive() > 0) setAdvancedOpen(true);
    currentPage = 1;
    renderProblems();
  }

  function renderSavedPresets() {
    const el = $("savedPresetsList");
    if (!savedPresets.length) {
      el.innerHTML = `<span class="preset-empty">No saved presets yet. Configure filters and click "+ Save Current".</span>`;
      return;
    }
    el.innerHTML = savedPresets.map((p, i) => `
      <span class="preset-tag">
        <button type="button" class="preset-tag-apply" data-pidx="${i}">${escapeHtml(p.name)}</button>
        <button type="button" class="preset-tag-del" data-pdel="${i}" title="Delete preset" aria-label="Delete preset">×</button>
      </span>
    `).join("");

    el.querySelectorAll(".preset-tag-apply").forEach((btn) => {
      btn.addEventListener("click", () => {
        const preset = savedPresets[Number(btn.dataset.pidx)];
        if (preset) {
          applyFilterSnapshot(preset.state);
          showToast(`Applied preset "${preset.name}"`);
        }
      });
    });
    el.querySelectorAll(".preset-tag-del").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.pdel);
        const removed = savedPresets.splice(idx, 1)[0];
        writeJson(STORAGE_KEY_PRESETS, savedPresets);
        renderSavedPresets();
        if (removed) showToast(`Deleted preset "${removed.name}"`);
      });
    });
  }

  $("savePresetBtn").addEventListener("click", () => {
    const name = prompt("Name this filter preset (e.g., 'DP Onsite 1600–2000'):");
    if (!name || !name.trim()) return;
    savedPresets.push({ name: name.trim().slice(0, 40), state: getFilterSnapshot() });
    writeJson(STORAGE_KEY_PRESETS, savedPresets);
    renderSavedPresets();
    showToast(`Saved preset "${name.trim()}"`);
  });

  function buildShareUrl() {
    const s = getFilterSnapshot();
    const params = new URLSearchParams();
    if (s.q) params.set("q", s.q);
    if (s.scope !== "ALL") params.set("scope", s.scope);
    if (s.season !== "ALL") params.set("season", s.season);
    if (s.region !== "ALL") params.set("region", s.region);
    if (s.round !== "ALL") params.set("round", s.round);
    if (s.contest !== "ALL") params.set("contest", s.contest);
    if (s.platform !== "ALL") params.set("platform", s.platform);
    if (s.rsrc !== "ALL") params.set("rsrc", s.rsrc);
    if (s.yfrom !== MIN_YEAR) params.set("yfrom", String(s.yfrom));
    if (s.yto !== MAX_YEAR) params.set("yto", String(s.yto));
    if (s.sort !== "year_desc") params.set("sort", s.sort);
    if (s.status !== "ALL") params.set("status", s.status);
    if (s.minR !== RATING_MIN) params.set("minR", String(s.minR));
    if (s.maxR !== RATING_MAX) params.set("maxR", String(s.maxR));
    if (s.minS !== "") params.set("minS", s.minS);
    if (s.maxS !== "") params.set("maxS", s.maxS);
    if (s.hasS) params.set("hasS", "1");
    if (s.minA !== "") params.set("minA", s.minA);
    if (s.maxA !== "") params.set("maxA", s.maxA);
    if (s.hasA) params.set("hasA", "1");
    if (s.idx.length) params.set("idx", s.idx.join(","));
    if (s.tinc.length) params.set("tinc", s.tinc.join(","));
    if (s.texc.length) params.set("texc", s.texc.join(","));
    if (s.tlogic !== "OR") params.set("tlogic", s.tlogic);
    const qs = params.toString();
    return qs ? `${location.href.split("#")[0]}#f=${qs}` : location.href.split("#")[0];
  }

  function hydrateFromHash() {
    if (!location.hash.startsWith("#f=")) return false;
    try {
      const params = new URLSearchParams(location.hash.slice(3));
      applyFilterSnapshot({
        q: params.get("q") || "",
        scope: params.get("scope") || "ALL",
        season: params.get("season") || "ALL",
        region: params.get("region") || "ALL",
        round: params.get("round") || "ALL",
        contest: params.get("contest") || "ALL",
        platform: params.get("platform") || "ALL",
        rsrc: params.get("rsrc") || "ALL",
        yfrom: params.get("yfrom") ? Number(params.get("yfrom")) : MIN_YEAR,
        yto: params.get("yto") ? Number(params.get("yto")) : MAX_YEAR,
        sort: params.get("sort") || "year_desc",
        status: params.get("status") || "ALL",
        minR: params.get("minR") ? Number(params.get("minR")) : RATING_MIN,
        maxR: params.get("maxR") ? Number(params.get("maxR")) : RATING_MAX,
        minS: params.get("minS") || "",
        maxS: params.get("maxS") || "",
        hasS: params.get("hasS") === "1",
        minA: params.get("minA") || "",
        maxA: params.get("maxA") || "",
        hasA: params.get("hasA") === "1",
        idx: params.get("idx") ? params.get("idx").split(",") : [],
        tinc: params.get("tinc") ? params.get("tinc").split(",") : [],
        texc: params.get("texc") ? params.get("texc").split(",") : [],
        tlogic: params.get("tlogic") || "OR",
      });
      return true;
    } catch {
      return false;
    }
  }

  // ---------------------------------------------------------------------------
  // Reset Filters
  // ---------------------------------------------------------------------------
  function resetAllFilters() {
    $("searchInput").value = "";
    $("clearSearchBtn").hidden = true;
    $("searchScopeSelect").value = "ALL";
    $("seasonSelect").value = "ALL";
    $("regionSelect").value = "ALL";
    $("roundSelect").value = "ALL";
    refreshContestOptions();
    $("contestSelect").value = "ALL";
    $("platformSelect").value = "ALL";
    $("ratingSourceSelect").value = "ALL";
    $("yearFromSelect").value = String(MIN_YEAR);
    $("yearToSelect").value = String(MAX_YEAR);
    $("sortSelect").value = "year_desc";
    $("upsolveFilter").value = "ALL";
    $("minRating").value = RATING_MIN;
    $("maxRating").value = RATING_MAX;
    $("minSolvesInput").value = "";
    $("maxSolvesInput").value = "";
    $("hasSolvesOnly").checked = false;
    $("minAccuracyInput").value = "";
    $("maxAccuracyInput").value = "";
    $("hasAccuracyOnly").checked = false;
    $("topicSearchInput").value = "";
    selectedIndices.clear();
    selectedTopics.clear();
    excludedTopics.clear();
    topicLogic = "OR";
    document.querySelectorAll("[data-topic-logic]").forEach((b) => b.classList.toggle("active", b.dataset.topicLogic === "OR"));
    syncIndexChipsUI();
    syncRatingUI(true);
    renderTopicPills();
    if (location.hash.startsWith("#f=")) history.replaceState(null, "", location.href.split("#")[0]);
    currentPage = 1;
    renderProblems();
    showToast("Filters reset");
  }

  $("resetFiltersBtn").addEventListener("click", resetAllFilters);
  $("clearAllChipsBtn").addEventListener("click", resetAllFilters);

  // ---------------------------------------------------------------------------
  // Table Sorting (all sortable columns toggle asc/desc with arrows)
  // ---------------------------------------------------------------------------
  const SORT_MAP = {
    year: ["year_desc", "year_asc"],
    region: ["region_asc", "region_desc"],
    index: ["index_asc", "index_desc"],
    title: ["title_asc", "title_desc"],
    cf: ["cf_asc", "cf_desc"],
    solves: ["solves_desc", "solves_asc"],
    accuracy: ["accuracy_desc", "accuracy_asc"],
  };

  function syncSortIndicators() {
    const cur = $("sortSelect").value;
    document.querySelectorAll("#problemsTable th.sortable").forEach((th) => {
      const key = th.dataset.sort;
      const pair = SORT_MAP[key];
      const ind = th.querySelector(".sort-ind");
      if (!pair) return;
      if (cur === pair[0] || cur === pair[1]) {
        th.classList.add("sort-active");
        const isAsc = cur.endsWith("_asc");
        if (ind) ind.textContent = isAsc ? "▲" : "▼";
      } else {
        th.classList.remove("sort-active");
        if (ind) ind.textContent = "";
      }
    });
  }

  document.querySelectorAll("#problemsTable th.sortable").forEach((th) => {
    th.addEventListener("click", () => {
      const pair = SORT_MAP[th.dataset.sort];
      if (!pair) return;
      const cur = $("sortSelect").value;
      $("sortSelect").value = cur === pair[0] ? pair[1] : pair[0];
      currentPage = 1;
      renderProblems();
    });
  });

  // ---------------------------------------------------------------------------
  // View Mode, Density, Column Visibility & Popover Menus
  // ---------------------------------------------------------------------------
  function syncViewButtons() {
    document.querySelectorAll("[data-view]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.view === uiState.viewMode);
    });
    $("tableViewWrap").hidden = uiState.viewMode !== "table";
    $("cardsViewWrap").hidden = uiState.viewMode !== "cards";
    $("groupedViewWrap").hidden = uiState.viewMode !== "grouped";
    $("columnsDropdownWrap").hidden = uiState.viewMode !== "table";
    $("densityToggleBtn").hidden = uiState.viewMode !== "table";
    $("groupedControls").hidden = uiState.viewMode !== "grouped";
    $("pagerControls").hidden = uiState.viewMode === "grouped";
    $("paginationBottom").hidden = uiState.viewMode === "grouped";
    $("pageSizeSelect").closest(".pagination-controls").hidden = uiState.viewMode === "grouped";
    $("problemsTable").classList.toggle("compact", uiState.compact);
    $("densityToggleBtn").textContent = uiState.compact ? "Comfortable" : "Compact";
  }

  document.querySelectorAll("[data-view]").forEach((btn) => {
    btn.addEventListener("click", () => {
      uiState.viewMode = btn.dataset.view;
      saveUI();
      syncViewButtons();
      renderProblems();
    });
  });

  $("densityToggleBtn").addEventListener("click", () => {
    uiState.compact = !uiState.compact;
    saveUI();
    syncViewButtons();
  });

  function renderColumnsChecklist() {
    const el = $("columnsChecklist");
    el.innerHTML = TABLE_COLS.map((c) => {
      const checked = !uiState.hiddenCols.includes(c.key);
      return `<label><input type="checkbox" data-col-toggle="${c.key}" ${checked ? "checked" : ""} /> ${escapeHtml(c.label)}</label>`;
    }).join("");
    el.querySelectorAll("[data-col-toggle]").forEach((cb) => {
      cb.addEventListener("change", () => {
        const key = cb.dataset.colToggle;
        const set = new Set(uiState.hiddenCols);
        if (cb.checked) set.delete(key);
        else {
          if (TABLE_COLS.length - set.size <= 2) {
            cb.checked = true;
            showToast("Keep at least 2 columns visible.");
            return;
          }
          set.add(key);
        }
        uiState.hiddenCols = [...set];
        saveUI();
        applyColumnVisibility();
      });
    });
  }

  function applyColumnVisibility() {
    const hidden = new Set(uiState.hiddenCols);
    document.querySelectorAll("#problemsTable [data-col]").forEach((el) => {
      el.style.display = hidden.has(el.dataset.col) ? "none" : "";
    });
  }

  $("expandAllGroupsBtn").addEventListener("click", () => {
    collapsedGroups.clear();
    renderProblems();
  });
  $("collapseAllGroupsBtn").addEventListener("click", () => {
    currentFiltered.forEach((p) => collapsedGroups.add(p.contestCode));
    renderProblems();
  });

  // Popover toggles
  const popoverPairs = [
    ["exportMenuBtn", "exportMenu"],
    ["columnsBtn", "columnsMenu"],
    ["batchBtn", "batchMenu"],
  ];

  function closeAllPopovers(exceptMenuId) {
    popoverPairs.forEach(([btnId, menuId]) => {
      if (menuId === exceptMenuId) return;
      $(menuId).hidden = true;
      $(btnId).setAttribute("aria-expanded", "false");
    });
  }

  popoverPairs.forEach(([btnId, menuId]) => {
    $(btnId).addEventListener("click", (e) => {
      e.stopPropagation();
      const willOpen = $(menuId).hidden;
      closeAllPopovers(willOpen ? menuId : null);
      $(menuId).hidden = !willOpen;
      $(btnId).setAttribute("aria-expanded", String(willOpen));
    });
    $(menuId).addEventListener("click", (e) => e.stopPropagation());
  });

  document.addEventListener("click", () => closeAllPopovers(null));

  // Batch actions (on visible page slice)
  function applyBatchAction(action) {
    if (!currentPageSlice.length) return;
    closeAllPopovers(null);
    if (action === "done") {
      currentPageSlice.forEach((p) => solvedSet.add(p.id));
      writeJson(STORAGE_KEY_SOLVED, [...solvedSet]);
      showToast(`Marked ${currentPageSlice.length} visible problems upsolved`);
    } else if (action === "todo") {
      currentPageSlice.forEach((p) => solvedSet.delete(p.id));
      writeJson(STORAGE_KEY_SOLVED, [...solvedSet]);
      showToast(`Marked ${currentPageSlice.length} visible problems unsolved`);
    } else if (action === "bookmark") {
      currentPageSlice.forEach((p) => bookmarkedSet.add(p.id));
      writeJson(STORAGE_KEY_BOOKMARKS, [...bookmarkedSet]);
      showToast(`Bookmarked ${currentPageSlice.length} visible problems`);
    } else if (action === "unbookmark") {
      currentPageSlice.forEach((p) => bookmarkedSet.delete(p.id));
      writeJson(STORAGE_KEY_BOOKMARKS, [...bookmarkedSet]);
      showToast(`Removed bookmarks on ${currentPageSlice.length} visible problems`);
    }
    updateProgressUI();
    renderProblems();
  }
  $("batchMarkDoneBtn").addEventListener("click", () => applyBatchAction("done"));
  $("batchMarkTodoBtn").addEventListener("click", () => applyBatchAction("todo"));
  $("batchBookmarkBtn").addEventListener("click", () => applyBatchAction("bookmark"));
  $("batchUnbookmarkBtn").addEventListener("click", () => applyBatchAction("unbookmark"));

  // Pagination
  function goToPage(p) {
    const pageSize = Number($("pageSizeSelect").value);
    const totalPages = Math.max(1, Math.ceil(currentFiltered.length / pageSize));
    currentPage = Math.max(1, Math.min(totalPages, p));
    renderProblems();
  }
  $("firstPageBtn").addEventListener("click", () => goToPage(1));
  $("prevPageBtn").addEventListener("click", () => goToPage(currentPage - 1));
  $("nextPageBtn").addEventListener("click", () => goToPage(currentPage + 1));
  $("lastPageBtn").addEventListener("click", () => goToPage(999999));
  $("prevPageBottomBtn").addEventListener("click", () => goToPage(currentPage - 1));
  $("nextPageBottomBtn").addEventListener("click", () => goToPage(currentPage + 1));
  $("pageJumpInput").addEventListener("change", () => goToPage(Number($("pageJumpInput").value) || 1));

  // ---------------------------------------------------------------------------
  // Active Filter Chips
  // ---------------------------------------------------------------------------
  function renderActiveChips() {
    const chips = [];
    const add = (label, onRemove, cls = "") => chips.push({ label, onRemove, cls });

    const q = $("searchInput").value.trim();
    if (q) add(`Search: "${q}"`, () => { $("searchInput").value = ""; $("clearSearchBtn").hidden = true; });
    if ($("searchScopeSelect").value !== "ALL") add(`Scope: ${$("searchScopeSelect").value}`, () => { $("searchScopeSelect").value = "ALL"; });
    if ($("seasonSelect").value !== "ALL") add(`Season: ${$("seasonSelect").value}`, () => { $("seasonSelect").value = "ALL"; refreshContestOptions(); });
    if ($("regionSelect").value !== "ALL") add(`Site: ${$("regionSelect").value}`, () => { $("regionSelect").value = "ALL"; refreshContestOptions(); });
    if ($("roundSelect").value !== "ALL") add(`Round: ${$("roundSelect").value}`, () => { $("roundSelect").value = "ALL"; refreshContestOptions(); });
    if ($("contestSelect").value !== "ALL") add(`Contest: ${$("contestSelect").value}`, () => { $("contestSelect").value = "ALL"; });
    if ($("platformSelect").value !== "ALL") add(`Host: ${$("platformSelect").value}`, () => { $("platformSelect").value = "ALL"; });
    if ($("ratingSourceSelect").value !== "ALL") {
      const lbl = $("ratingSourceSelect").selectedOptions[0].textContent;
      add(`Source: ${lbl}`, () => { $("ratingSourceSelect").value = "ALL"; });
    }
    const yFrom = Number($("yearFromSelect").value);
    const yTo = Number($("yearToSelect").value);
    if (yFrom !== MIN_YEAR || yTo !== MAX_YEAR) {
      add(`Years: ${Math.min(yFrom, yTo)}–${Math.max(yFrom, yTo)}`, () => {
        $("yearFromSelect").value = String(MIN_YEAR);
        $("yearToSelect").value = String(MAX_YEAR);
      });
    }
    const [lo, hi] = getRatingBounds();
    if (lo !== RATING_MIN || hi !== RATING_MAX) {
      add(`CF: ${lo}–${hi}`, () => { $("minRating").value = RATING_MIN; $("maxRating").value = RATING_MAX; syncRatingUI(true); });
    }
    if ($("upsolveFilter").value !== "ALL") {
      add(`Status: ${$("upsolveFilter").selectedOptions[0].textContent}`, () => { $("upsolveFilter").value = "ALL"; });
    }
    if ($("minSolvesInput").value !== "" || $("maxSolvesInput").value !== "" || $("hasSolvesOnly").checked) {
      const s = `Solves: ${$("minSolvesInput").value || 0}–${$("maxSolvesInput").value || "∞"}${$("hasSolvesOnly").checked ? " (present)" : ""}`;
      add(s, () => { $("minSolvesInput").value = ""; $("maxSolvesInput").value = ""; $("hasSolvesOnly").checked = false; });
    }
    if ($("minAccuracyInput").value !== "" || $("maxAccuracyInput").value !== "" || $("hasAccuracyOnly").checked) {
      const s = `AC%: ${$("minAccuracyInput").value || 0}–${$("maxAccuracyInput").value || 100}%${$("hasAccuracyOnly").checked ? " (present)" : ""}`;
      add(s, () => { $("minAccuracyInput").value = ""; $("maxAccuracyInput").value = ""; $("hasAccuracyOnly").checked = false; });
    }
    if (selectedIndices.size > 0) {
      add(`Index: ${[...selectedIndices].sort().join(", ")}`, () => { selectedIndices.clear(); syncIndexChipsUI(); });
    }
    selectedTopics.forEach((t) => {
      add(`+ ${t}`, () => { selectedTopics.delete(t); renderTopicPills(); });
    });
    excludedTopics.forEach((t) => {
      add(`− ${t}`, () => { excludedTopics.delete(t); renderTopicPills(); }, "chip-exclude");
    });

    const advCount = countAdvancedActive();
    $("advFilterBadge").hidden = advCount === 0;
    $("advFilterBadge").textContent = String(advCount);

    const bar = $("activeFiltersBar");
    bar.hidden = chips.length === 0;
    const container = $("activeChips");
    container.innerHTML = "";
    chips.forEach((c) => {
      const span = document.createElement("span");
      span.className = `filter-chip ${c.cls}`;
      span.textContent = c.label;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = "×";
      btn.setAttribute("aria-label", `Remove ${c.label}`);
      btn.addEventListener("click", () => {
        c.onRemove();
        currentPage = 1;
        renderProblems();
      });
      span.appendChild(btn);
      container.appendChild(span);
    });
  }

  // ---------------------------------------------------------------------------
  // Problem Filtering, Sorting & Rendering
  // ---------------------------------------------------------------------------
  function getFilteredProblems() {
    const q = $("searchInput").value.trim().toLowerCase();
    const scope = $("searchScopeSelect").value;
    const season = $("seasonSelect").value;
    const region = $("regionSelect").value;
    const roundType = $("roundSelect").value;
    const contestCode = $("contestSelect").value;
    const platform = $("platformSelect").value;
    const ratingCat = $("ratingSourceSelect").value;
    const statusF = $("upsolveFilter").value;
    const [minR, maxR] = getRatingBounds();
    let yFrom = Number($("yearFromSelect").value);
    let yTo = Number($("yearToSelect").value);
    if (yFrom > yTo) [yFrom, yTo] = [yTo, yFrom];

    const minS = $("minSolvesInput").value === "" ? null : Number($("minSolvesInput").value);
    const maxS = $("maxSolvesInput").value === "" ? null : Number($("maxSolvesInput").value);
    const hasS = $("hasSolvesOnly").checked;
    const minA = $("minAccuracyInput").value === "" ? null : Number($("minAccuracyInput").value);
    const maxA = $("maxAccuracyInput").value === "" ? null : Number($("maxAccuracyInput").value);
    const hasA = $("hasAccuracyOnly").checked;

    const list = DATA.problems.filter((p) => {
      if (season !== "ALL" && p.season !== season) return false;
      if (region !== "ALL" && p.region !== region) return false;
      if (roundType !== "ALL" && p.roundType !== roundType) return false;
      if (contestCode !== "ALL" && p.contestCode !== contestCode) return false;
      if (platform !== "ALL" && p._host !== platform) return false;
      if (ratingCat !== "ALL" && p._ratingCat !== ratingCat) return false;
      if (p.year < yFrom || p.year > yTo) return false;
      if (p.cfRating < minR || p.cfRating > maxR) return false;

      if (selectedIndices.size > 0 && !selectedIndices.has(p.index)) return false;

      const hasSolvesVal = p.solves !== null && p.solves !== undefined;
      if (hasS && !hasSolvesVal) return false;
      if (minS !== null && (!hasSolvesVal || p.solves < minS)) return false;
      if (maxS !== null && (!hasSolvesVal || p.solves > maxS)) return false;

      const hasAccVal = p.accuracy !== null && p.accuracy !== undefined;
      if (hasA && !hasAccVal) return false;
      if (minA !== null && (!hasAccVal || p.accuracy < minA)) return false;
      if (maxA !== null && (!hasAccVal || p.accuracy > maxA)) return false;

      const isDone = solvedSet.has(p.id);
      const isBookmarked = bookmarkedSet.has(p.id);
      const hasNote = Boolean((personalNotes[p.id] || "").trim());
      if (statusF === "DONE" && !isDone) return false;
      if (statusF === "TODO" && isDone) return false;
      if (statusF === "BOOKMARKED" && !isBookmarked) return false;
      if (statusF === "NOTED" && !hasNote) return false;

      if (excludedTopics.size > 0 && p.topics.some((t) => excludedTopics.has(t))) return false;
      if (selectedTopics.size > 0) {
        const req = [...selectedTopics];
        if (topicLogic === "AND") {
          if (!req.every((t) => p.topics.includes(t))) return false;
        } else {
          if (!req.some((t) => p.topics.includes(t))) return false;
        }
      }

      if (q) {
        const myNote = personalNotes[p.id] || "";
        let hay = "";
        if (scope === "TITLE") hay = `${p.title} ${p.contestCode} ${p.index}`;
        else if (scope === "CONTEST") hay = `${p.contestTitle} ${p.contestCode} ${p.region} ${p.siteDetail} ${p.season}`;
        else if (scope === "NOTES") hay = `${p.notes} ${myNote}`;
        else hay = `${p.title} ${p.contestCode} ${p.contestTitle} ${p.region} ${p.siteDetail} ${p.season} ${p.topics.join(" ")} ${p.notes} ${myNote} ${p.ratingSource}`;
        if (!hay.toLowerCase().includes(q)) return false;
      }
      return true;
    });

    const sortBy = $("sortSelect").value;
    list.sort((a, b) => {
      switch (sortBy) {
        case "year_asc": return a.year - b.year || a.roundType.localeCompare(b.roundType) || a.region.localeCompare(b.region) || a.index.localeCompare(b.index);
        case "cf_asc": return a.cfRating - b.cfRating || b.year - a.year;
        case "cf_desc": return b.cfRating - a.cfRating || b.year - a.year;
        case "solves_desc": return (b.solves ?? -1) - (a.solves ?? -1) || a.cfRating - b.cfRating;
        case "solves_asc": return (a.solves ?? Number.POSITIVE_INFINITY) - (b.solves ?? Number.POSITIVE_INFINITY) || a.cfRating - b.cfRating;
        case "accuracy_desc": return (b.accuracy ?? -1) - (a.accuracy ?? -1) || a.cfRating - b.cfRating;
        case "accuracy_asc": return (a.accuracy ?? Number.POSITIVE_INFINITY) - (b.accuracy ?? Number.POSITIVE_INFINITY) || a.cfRating - b.cfRating;
        case "index_asc": return a.index.localeCompare(b.index) || b.year - a.year;
        case "index_desc": return b.index.localeCompare(a.index) || b.year - a.year;
        case "region_asc": return a.region.localeCompare(b.region) || b.year - a.year || a.index.localeCompare(b.index);
        case "region_desc": return b.region.localeCompare(a.region) || b.year - a.year || a.index.localeCompare(b.index);
        case "title_asc": return a.title.localeCompare(b.title);
        case "title_desc": return b.title.localeCompare(a.title);
        case "bookmarked_first": return Number(bookmarkedSet.has(b.id)) - Number(bookmarkedSet.has(a.id)) || b.year - a.year;
        case "todo_first": return Number(solvedSet.has(a.id)) - Number(solvedSet.has(b.id)) || b.year - a.year;
        default: // year_desc
          return b.year - a.year || a.roundType.localeCompare(b.roundType) || a.region.localeCompare(b.region) || a.index.localeCompare(b.index);
      }
    });

    return list;
  }

  function renderProblems() {
    syncRatingUI(true);
    syncSortIndicators();
    renderActiveChips();

    const list = getFilteredProblems();
    currentFiltered = list;
    $("analyticsFilteredCount").textContent = String(list.length);

    // Filtered inline stats
    if (list.length) {
      const avgCf = Math.round(list.reduce((sum, p) => sum + p.cfRating, 0) / list.length);
      const solvedInList = list.filter((p) => solvedSet.has(p.id)).length;
      const pct = Math.round((solvedInList * 100) / list.length);
      $("filteredStatsPill").textContent = `Avg CF: ~${avgCf} · Upsolved: ${solvedInList}/${list.length} (${pct}%)`;
    } else {
      $("filteredStatsPill").textContent = "Avg CF: —";
    }

    const pageSize = Number($("pageSizeSelect").value);
    const totalPages = Math.max(1, Math.ceil(list.length / pageSize));
    if (currentPage > totalPages) currentPage = totalPages;
    const start = (currentPage - 1) * pageSize;
    const slice = uiState.viewMode === "grouped" ? list : list.slice(start, start + pageSize);
    currentPageSlice = slice;

    if (uiState.viewMode === "grouped") {
      const contestCount = new Set(list.map((p) => p.contestCode)).size;
      $("resultsSummary").textContent = `Showing ${list.length} problems across ${contestCount} contests`;
    } else {
      const summary = `Showing ${list.length ? start + 1 : 0}–${start + slice.length} of ${list.length} matching problems`;
      $("resultsSummary").textContent = summary;
      $("bottomResultsInfo").textContent = summary;
      $("pageJumpInput").value = String(currentPage);
      $("pageJumpInput").max = String(totalPages);
      $("totalPagesLabel").textContent = String(totalPages);
      $("pageIndicatorBottom").textContent = `Page ${currentPage} / ${totalPages}`;
      $("firstPageBtn").disabled = currentPage <= 1;
      $("prevPageBtn").disabled = currentPage <= 1;
      $("prevPageBottomBtn").disabled = currentPage <= 1;
      $("nextPageBtn").disabled = currentPage >= totalPages;
      $("lastPageBtn").disabled = currentPage >= totalPages;
      $("nextPageBottomBtn").disabled = currentPage >= totalPages;
    }

    if (uiState.viewMode === "table") renderProblemsTable(slice);
    else if (uiState.viewMode === "cards") renderProblemsCards(slice);
    else renderProblemsGrouped(list);

    if ($("tab-analytics").classList.contains("active") && analyticsScope === "filtered") {
      renderAnalytics();
    }
  }

  function rowHtml(p) {
    const done = solvedSet.has(p.id);
    const starred = bookmarkedSet.has(p.id);
    const hasNote = Boolean((personalNotes[p.id] || "").trim());
    const solvesStr = p.solves !== null && p.solves !== undefined ? String(p.solves) : `<span class="round-sub">—</span>`;
    const accStr = p.accuracy !== null && p.accuracy !== undefined ? `${p.accuracy}%` : `<span class="round-sub">—</span>`;
    const topicsHtml = p.topics.map((t) =>
      `<button type="button" class="topic-chip ${selectedTopics.has(t) ? "chip-active" : ""}" data-quick-topic="${escapeHtml(t)}" title="Filter by ${escapeHtml(t)}">${escapeHtml(t)}</button>`
    ).join("");
    const hiCls = highlightPid === p.id ? "row-highlight" : "";
    return `
      <tr class="${done ? "row-solved" : ""} ${hiCls}" data-pid-row="${p.id}">
        <td class="col-done" data-col="done">
          <input type="checkbox" class="done-checkbox" data-pid="${p.id}" ${done ? "checked" : ""} aria-label="Mark solved" />
        </td>
        <td class="col-star" data-col="star">
          <button type="button" class="star-btn ${starred ? "active" : ""}" data-star-pid="${p.id}" title="${starred ? "Remove bookmark" : "Bookmark problem"}" aria-label="Bookmark problem">${starred ? "★" : "☆"}</button>
        </td>
        <td data-col="season">
          <span class="season-tag" data-quick-season="${escapeHtml(p.season)}" title="Filter by ${escapeHtml(p.season)}">${escapeHtml(p.season)}</span>
          <span class="round-sub quick-filter-link" data-quick-contest="${escapeHtml(p.contestCode)}" title="Filter by contest ${escapeHtml(p.contestCode)}">${escapeHtml(p.contestCode)}</span>
        </td>
        <td data-col="region">
          <span class="quick-filter-link" data-quick-region="${escapeHtml(p.region)}" title="Filter by ${escapeHtml(p.region)}">${escapeHtml(p.region)}</span>
          <span class="round-sub">${escapeHtml(p.roundType)}</span>
        </td>
        <td data-col="index"><strong>${escapeHtml(p.index)}</strong></td>
        <td data-col="title">
          <div class="prob-title-row">
            <a class="prob-link" href="${escapeHtml(safeUrl(p.url))}" target="_blank" rel="noopener noreferrer">${escapeHtml(p.title)}</a>
            ${hasNote ? `<span class="note-dot" title="Has personal note">note</span>` : ""}
          </div>
          <span class="prob-code">${escapeHtml(p.contestTitle)}</span>
        </td>
        <td data-col="cf">
          <span class="cf-badge ${cfClass(p.cfRating)}">~${p.cfRating}</span>
          <span class="rating-src">${escapeHtml(p.ratingSource)}</span>
        </td>
        <td data-col="topics"><div class="topic-chips">${topicsHtml}</div></td>
        <td data-col="solves">${solvesStr}</td>
        <td data-col="accuracy">${accStr}</td>
        <td class="notes-cell" data-col="notes">
          ${p.notes ? `<div>${escapeHtml(p.notes)}</div>` : ""}
          <div class="row-actions">
            <a class="ext-link" href="${escapeHtml(safeUrl(p.url))}" target="_blank" rel="noopener noreferrer">Open ↗</a>
            <button type="button" class="ext-link" data-open-detail="${p.id}">Details</button>
          </div>
        </td>
      </tr>
    `;
  }

  function bindProblemRowEvents(root) {
    root.querySelectorAll(".done-checkbox").forEach((cb) => {
      cb.addEventListener("change", () => {
        const id = Number(cb.dataset.pid);
        if (cb.checked) solvedSet.add(id);
        else solvedSet.delete(id);
        writeJson(STORAGE_KEY_SOLVED, [...solvedSet]);
        const host = cb.closest("tr, .prob-card");
        if (host) host.classList.toggle("row-solved", cb.checked);
        updateProgressUI();
      });
    });

    root.querySelectorAll("[data-star-pid]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = Number(btn.dataset.starPid);
        const nowStarred = !bookmarkedSet.has(id);
        if (nowStarred) bookmarkedSet.add(id);
        else bookmarkedSet.delete(id);
        writeJson(STORAGE_KEY_BOOKMARKS, [...bookmarkedSet]);
        btn.classList.toggle("active", nowStarred);
        btn.textContent = nowStarred ? "★" : "☆";
        btn.title = nowStarred ? "Remove bookmark" : "Bookmark problem";
        updateProgressUI();
      });
    });

    root.querySelectorAll("[data-open-detail]").forEach((btn) => {
      btn.addEventListener("click", () => openProblemDrawer(Number(btn.dataset.openDetail)));
    });

    root.querySelectorAll("[data-quick-topic]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const t = btn.dataset.quickTopic;
        excludedTopics.delete(t);
        if (selectedTopics.has(t)) selectedTopics.delete(t);
        else selectedTopics.add(t);
        renderTopicPills();
        switchTab("problems");
        currentPage = 1;
        renderProblems();
      });
    });

    root.querySelectorAll("[data-quick-season]").forEach((el) => {
      el.addEventListener("click", () => {
        $("seasonSelect").value = el.dataset.quickSeason;
        refreshContestOptions();
        switchTab("problems");
        currentPage = 1;
        renderProblems();
      });
    });

    root.querySelectorAll("[data-quick-region]").forEach((el) => {
      el.addEventListener("click", () => {
        $("regionSelect").value = el.dataset.quickRegion;
        refreshContestOptions();
        switchTab("problems");
        currentPage = 1;
        renderProblems();
      });
    });

    root.querySelectorAll("[data-quick-contest]").forEach((el) => {
      el.addEventListener("click", () => {
        $("contestSelect").value = el.dataset.quickContest;
        setAdvancedOpen(true);
        switchTab("problems");
        currentPage = 1;
        renderProblems();
      });
    });
  }

  function renderProblemsTable(slice) {
    const tbody = $("problemsTbody");
    if (!slice.length) {
      tbody.innerHTML = `<tr><td colspan="11" style="text-align:center;padding:30px;color:var(--text-muted)">No problems match your current filters. Try clearing some filters.</td></tr>`;
      applyColumnVisibility();
      return;
    }
    tbody.innerHTML = slice.map(rowHtml).join("");
    applyColumnVisibility();
    bindProblemRowEvents(tbody);
  }

  function renderProblemsCards(slice) {
    const wrap = $("cardsViewWrap");
    if (!slice.length) {
      wrap.innerHTML = `<p style="color:var(--text-muted);text-align:center;padding:24px;grid-column:1/-1">No problems match your current filters.</p>`;
      return;
    }
    wrap.innerHTML = slice.map((p) => {
      const done = solvedSet.has(p.id);
      const starred = bookmarkedSet.has(p.id);
      const hasNote = Boolean((personalNotes[p.id] || "").trim());
      const topicsHtml = p.topics.slice(0, 5).map((t) =>
        `<button type="button" class="topic-chip ${selectedTopics.has(t) ? "chip-active" : ""}" data-quick-topic="${escapeHtml(t)}">${escapeHtml(t)}</button>`
      ).join("");
      return `
        <article class="prob-card ${done ? "row-solved" : ""}">
          <div class="prob-card-top">
            <div>
              <div class="prob-card-meta">${escapeHtml(p.season)} · ${escapeHtml(p.region)} · <strong>${escapeHtml(p.index)}</strong></div>
              <div class="prob-card-title">
                <a class="prob-link" href="${escapeHtml(safeUrl(p.url))}" target="_blank" rel="noopener noreferrer">${escapeHtml(p.title)}</a>
                ${hasNote ? `<span class="note-dot">note</span>` : ""}
              </div>
              <div class="prob-card-meta">${escapeHtml(p.roundType)} · ${escapeHtml(p.contestCode)}</div>
            </div>
            <div class="prob-card-actions">
              <button type="button" class="star-btn ${starred ? "active" : ""}" data-star-pid="${p.id}" aria-label="Bookmark">${starred ? "★" : "☆"}</button>
              <input type="checkbox" class="done-checkbox" data-pid="${p.id}" ${done ? "checked" : ""} aria-label="Mark solved" />
            </div>
          </div>
          <div class="prob-card-stats">
            <span class="cf-badge ${cfClass(p.cfRating)}">~${p.cfRating}</span>
            <span>${p.solves !== null && p.solves !== undefined ? `${p.solves} solves` : "Solves —"}</span>
            <span>${p.accuracy !== null && p.accuracy !== undefined ? `${p.accuracy}% AC` : "AC —"}</span>
          </div>
          <div class="topic-chips">${topicsHtml}</div>
          ${p.notes ? `<p class="prob-card-note">${escapeHtml(p.notes)}</p>` : ""}
          <div class="prob-card-foot">
            <button type="button" class="ext-link" data-open-detail="${p.id}">Details &amp; Notes</button>
            <a class="ext-link" href="${escapeHtml(safeUrl(p.url))}" target="_blank" rel="noopener noreferrer">Open ↗</a>
          </div>
        </article>
      `;
    }).join("");
    bindProblemRowEvents(wrap);
  }

  function renderProblemsGrouped(list) {
    const wrap = $("groupedViewWrap");
    if (!list.length) {
      wrap.innerHTML = `<p style="color:var(--text-muted);text-align:center;padding:24px">No problems match your current filters.</p>`;
      return;
    }
    const groups = new Map();
    list.forEach((p) => {
      if (!groups.has(p.contestCode)) {
        groups.set(p.contestCode, { meta: contestMap.get(p.contestCode), items: [] });
      }
      groups.get(p.contestCode).items.push(p);
    });

    wrap.innerHTML = [...groups.values()].map(({ meta, items }) => {
      const solvedCnt = items.filter((p) => solvedSet.has(p.id)).length;
      const pct = Math.round((solvedCnt * 100) / items.length);
      const avgCf = Math.round(items.reduce((s, p) => s + p.cfRating, 0) / items.length);
      const isCollapsed = collapsedGroups.has(meta.code);
      return `
        <div class="contest-group">
          <button type="button" class="contest-group-header" data-toggle-group="${escapeHtml(meta.code)}">
            <div>
              <div class="contest-group-title">${isCollapsed ? "▸" : "▾"} ${escapeHtml(meta.season)} · ${escapeHtml(meta.region)} — ${escapeHtml(meta.title)}</div>
              <div class="contest-group-sub">${escapeHtml(meta.roundType)} · ${escapeHtml(meta.code)} · Avg CF ~${avgCf}</div>
            </div>
            <div class="contest-group-right">
              <span>${solvedCnt} / ${items.length} solved</span>
              <div class="mini-progress"><div style="width:${pct}%"></div></div>
            </div>
          </button>
          <div class="contest-group-body" ${isCollapsed ? "hidden" : ""}>
            <table class="data-table compact">
              <thead>
                <tr>
                  <th class="col-done">Done</th>
                  <th class="col-star">★</th>
                  <th>Season</th>
                  <th>Region / Round</th>
                  <th>#</th>
                  <th>Problem Name</th>
                  <th>CF</th>
                  <th>Topics</th>
                  <th>Solves</th>
                  <th>AC %</th>
                  <th>Link / Notes</th>
                </tr>
              </thead>
              <tbody>${items.map(rowHtml).join("")}</tbody>
            </table>
          </div>
        </div>
      `;
    }).join("");

    wrap.querySelectorAll("[data-toggle-group]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const code = btn.dataset.toggleGroup;
        if (collapsedGroups.has(code)) collapsedGroups.delete(code);
        else collapsedGroups.add(code);
        renderProblemsGrouped(currentFiltered);
      });
    });
    bindProblemRowEvents(wrap);
  }

  // Random Problem Picker
  function pickRandomProblem() {
    const pool = currentFiltered.filter((p) => !solvedSet.has(p.id));
    const finalPool = pool.length ? pool : currentFiltered;
    if (!finalPool.length) {
      showToast("No problems match current filters.");
      return;
    }
    const chosen = finalPool[Math.floor(Math.random() * finalPool.length)];
    highlightPid = chosen.id;
    openProblemDrawer(chosen.id);
    if (pool.length === 0) showToast("All matching problems solved — picked any match.");
  }
  $("randomProblemBtn").addEventListener("click", pickRandomProblem);

  // Exports & Share Link
  function downloadBlob(content, filename, type) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  $("exportCsvBtn").addEventListener("click", () => {
    closeAllPopovers(null);
    const headers = ["Season", "Region", "Site Detail", "Round Type", "Contest Code", "Index", "Title", "Expected CF Rating", "Rating Source", "Topics", "Solves", "Accuracy %", "Upsolved", "Bookmarked", "URL", "Notes", "Personal Notes"];
    const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const rows = [headers.map(esc).join(",")].concat(
      currentFiltered.map((p) => [
        p.season, p.region, p.siteDetail, p.roundType, p.contestCode, p.index, p.title,
        p.cfRating, p.ratingSource, p.topics.join("; "), p.solves ?? "", p.accuracy ?? "",
        solvedSet.has(p.id) ? "Yes" : "No", bookmarkedSet.has(p.id) ? "Yes" : "No",
        p.url, p.notes, personalNotes[p.id] || "",
      ].map(esc).join(","))
    );
    downloadBlob(rows.join("\n"), "icpc-india-filtered-problems.csv", "text/csv;charset=utf-8;");
    showToast(`Exported ${currentFiltered.length} problems to CSV`);
  });

  $("exportJsonBtn").addEventListener("click", () => {
    closeAllPopovers(null);
    const payload = currentFiltered.map((p) => ({
      id: p.id, season: p.season, year: p.year, region: p.region, siteDetail: p.siteDetail,
      roundType: p.roundType, contestCode: p.contestCode, contestTitle: p.contestTitle,
      index: p.index, title: p.title, cfRating: p.cfRating, ratingSource: p.ratingSource,
      topics: p.topics, solves: p.solves, accuracy: p.accuracy, url: p.url, notes: p.notes,
      upsolved: solvedSet.has(p.id), bookmarked: bookmarkedSet.has(p.id),
      personalNote: personalNotes[p.id] || "",
    }));
    downloadBlob(JSON.stringify(payload, null, 2), "icpc-india-filtered-problems.json", "application/json;charset=utf-8;");
    showToast(`Exported ${payload.length} problems to JSON`);
  });

  $("copyLinkBtn").addEventListener("click", async () => {
    closeAllPopovers(null);
    const url = buildShareUrl();
    try {
      await navigator.clipboard.writeText(url);
      showToast("Shareable filter link copied!");
    } catch {
      prompt("Copy this filter link:", url);
    }
  });

  // ---------------------------------------------------------------------------
  // Problem Detail Slide-Over Drawer
  // ---------------------------------------------------------------------------
  function findMatchingCutoff(p) {
    return (
      DATA.cutoffs.find((c) => c.season === p.season && c.region === p.region) ||
      DATA.cutoffs.find((c) => c.season === p.season && p.region.startsWith(c.region)) ||
      DATA.cutoffs.find((c) => c.season === p.season && c.roundType === p.roundType) ||
      null
    );
  }

  function closeAllOverlays() {
    $("drawerBackdrop").hidden = true;
    $("problemDrawer").hidden = true;
    $("dataModal").hidden = true;
    $("shortcutsModal").hidden = true;
    activeDrawerPid = null;
    closeAllPopovers(null);
  }

  function openProblemDrawer(pid) {
    const p = problemById.get(pid);
    if (!p) return;
    activeDrawerPid = pid;
    const done = solvedSet.has(pid);
    const starred = bookmarkedSet.has(pid);
    const cutoff = findMatchingCutoff(p);
    const curIdx = currentFiltered.findIndex((x) => x.id === pid);

    $("drawerMetaTop").textContent = `${p.season} · ${p.siteDetail || p.region} · ${p.roundType} · #${p.index}`;
    $("drawerTitle").textContent = p.title;

    $("drawerBody").innerHTML = `
      <div class="drawer-actions-row">
        <a class="btn btn-primary btn-sm" href="${escapeHtml(safeUrl(p.url))}" target="_blank" rel="noopener noreferrer">Open Problem ↗</a>
        <button type="button" id="drawerOpenContestBtn" class="btn btn-sm btn-ghost">View Contest (${escapeHtml(p.contestCode)})</button>
        <button type="button" id="drawerDoneBtn" class="btn btn-sm ${done ? "btn-primary" : ""}">${done ? "✓ Upsolved" : "Mark Upsolved"}</button>
        <button type="button" id="drawerStarBtn" class="btn btn-sm">${starred ? "★ Bookmarked" : "☆ Bookmark"}</button>
      </div>
      <div class="drawer-grid">
        <div class="drawer-stat">
          <div class="drawer-stat-label">Expected CF Rating</div>
          <div class="drawer-stat-value"><span class="cf-badge ${cfClass(p.cfRating)}">~${p.cfRating}</span></div>
        </div>
        <div class="drawer-stat">
          <div class="drawer-stat-label">Solves / Accuracy</div>
          <div class="drawer-stat-value">${p.solves ?? "—"} ${p.accuracy !== null && p.accuracy !== undefined ? `(${p.accuracy}% AC)` : ""}</div>
        </div>
        <div class="drawer-stat">
          <div class="drawer-stat-label">Contest Code</div>
          <div class="drawer-stat-value">${escapeHtml(p.contestCode)}</div>
        </div>
        <div class="drawer-stat">
          <div class="drawer-stat-label">Platform</div>
          <div class="drawer-stat-value">${escapeHtml(p._host || "—")}</div>
        </div>
      </div>
      <div class="drawer-section">
        <h4>Contest &amp; Rating Calibration</h4>
        <div class="drawer-stat">
          <div style="font-size:0.84rem;font-weight:600">${escapeHtml(p.contestTitle)}</div>
          <div class="round-sub" style="margin-top:3px">${escapeHtml(p.ratingSource)}</div>
        </div>
      </div>
      <div class="drawer-section">
        <h4>Topics (click to filter)</h4>
        <div class="topic-chips">
          ${p.topics.map((t) => `<button type="button" class="topic-chip" data-drawer-topic="${escapeHtml(t)}">${escapeHtml(t)}</button>`).join("")}
        </div>
      </div>
      ${p.notes ? `<div class="drawer-section"><h4>Archive Notes</h4><div class="drawer-stat" style="font-size:0.83rem">${escapeHtml(p.notes)}</div></div>` : ""}
      <div class="drawer-section">
        <h4>Personal Notes (auto-saved locally)</h4>
        <textarea id="drawerPersonalNote" class="drawer-note-input" placeholder="Jot down key observations, WA traps, complexity, or editorial link…">${escapeHtml(personalNotes[pid] || "")}</textarea>
      </div>
      ${cutoff ? `
        <div class="drawer-section">
          <h4>Related Cutoff Reference (${escapeHtml(cutoff.season)} · ${escapeHtml(cutoff.region)})</h4>
          <div class="drawer-cutoff-box">
            <div><strong>Cutoff Solved:</strong> ${escapeHtml(cutoff.cutoffQuestions)}</div>
            <div><strong>Time:</strong> ${escapeHtml(cutoff.cutoffTime)}</div>
            <div><strong>Winner:</strong> ${escapeHtml(cutoff.winnerSummary)}</div>
            <div><a class="ext-link" href="${escapeHtml(safeUrl(cutoff.sourceUrl))}" target="_blank" rel="noopener noreferrer">Cutoff Source ↗</a></div>
          </div>
        </div>
      ` : ""}
    `;

    $("drawerOpenContestBtn").addEventListener("click", () => {
      closeAllOverlays();
      openContestViewer(p.contestCode);
    });

    $("drawerDoneBtn").addEventListener("click", () => {
      const now = !solvedSet.has(pid);
      if (now) solvedSet.add(pid);
      else solvedSet.delete(pid);
      writeJson(STORAGE_KEY_SOLVED, [...solvedSet]);
      updateProgressUI();
      $("drawerDoneBtn").textContent = now ? "✓ Upsolved" : "Mark Upsolved";
      $("drawerDoneBtn").classList.toggle("btn-primary", now);
      renderProblems();
      if (activeContestCode && !$("contestDetailView").hidden) renderContestDetail(activeContestCode);
    });

    $("drawerStarBtn").addEventListener("click", () => {
      const now = !bookmarkedSet.has(pid);
      if (now) bookmarkedSet.add(pid);
      else bookmarkedSet.delete(pid);
      writeJson(STORAGE_KEY_BOOKMARKS, [...bookmarkedSet]);
      updateProgressUI();
      $("drawerStarBtn").textContent = now ? "★ Bookmarked" : "☆ Bookmark";
      renderProblems();
      if (activeContestCode && !$("contestDetailView").hidden) renderContestDetail(activeContestCode);
    });

    $("drawerPersonalNote").addEventListener("input", (e) => {
      const val = e.target.value;
      if (val.trim()) personalNotes[pid] = val;
      else delete personalNotes[pid];
      writeJson(STORAGE_KEY_NOTES, personalNotes);
    });

    $("drawerBody").querySelectorAll("[data-drawer-topic]").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectedTopics.clear();
        excludedTopics.clear();
        selectedTopics.add(btn.dataset.drawerTopic);
        renderTopicPills();
        closeAllOverlays();
        switchTab("problems");
        currentPage = 1;
        renderProblems();
      });
    });

    $("drawerPrevBtn").disabled = curIdx <= 0;
    $("drawerNextBtn").disabled = curIdx < 0 || curIdx >= currentFiltered.length - 1;

    $("dataModal").hidden = true;
    $("shortcutsModal").hidden = true;
    $("drawerBackdrop").hidden = false;
    $("problemDrawer").hidden = false;
  }

  $("drawerCloseBtn").addEventListener("click", () => {
    closeAllOverlays();
    renderProblems();
  });
  $("drawerBackdrop").addEventListener("click", () => {
    const wasDrawer = !$("problemDrawer").hidden;
    closeAllOverlays();
    if (wasDrawer) renderProblems();
  });
  $("drawerPrevBtn").addEventListener("click", () => {
    const idx = currentFiltered.findIndex((p) => p.id === activeDrawerPid);
    if (idx > 0) openProblemDrawer(currentFiltered[idx - 1].id);
  });
  $("drawerNextBtn").addEventListener("click", () => {
    const idx = currentFiltered.findIndex((p) => p.id === activeDrawerPid);
    if (idx >= 0 && idx < currentFiltered.length - 1) openProblemDrawer(currentFiltered[idx + 1].id);
  });
  $("drawerRandomBtn").addEventListener("click", pickRandomProblem);

  // ---------------------------------------------------------------------------
  // Progress Backup / Import / Reset Modal & Shortcuts Modal
  // ---------------------------------------------------------------------------
  function openDataModal() {
    closeAllOverlays();
    $("progressStatsBox").innerHTML = `
      <div class="drawer-stat"><div class="drawer-stat-label">Upsolved</div><div class="drawer-stat-value">${solvedSet.size} / ${DATA.totalProblems}</div></div>
      <div class="drawer-stat"><div class="drawer-stat-label">Bookmarked</div><div class="drawer-stat-value">${bookmarkedSet.size}</div></div>
      <div class="drawer-stat"><div class="drawer-stat-label">Personal Notes</div><div class="drawer-stat-value">${Object.keys(personalNotes).length}</div></div>
      <div class="drawer-stat"><div class="drawer-stat-label">Saved Presets</div><div class="drawer-stat-value">${savedPresets.length}</div></div>
    `;
    $("drawerBackdrop").hidden = false;
    $("dataModal").hidden = false;
  }
  $("dataMenuBtn").addEventListener("click", openDataModal);
  $("dataModalCloseBtn").addEventListener("click", closeAllOverlays);

  $("exportProgressBtn").addEventListener("click", () => {
    const backup = {
      version: 1,
      exportedAt: new Date().toISOString(),
      upsolved: [...solvedSet],
      bookmarks: [...bookmarkedSet],
      notes: personalNotes,
      presets: savedPresets,
      ui: uiState,
    };
    downloadBlob(JSON.stringify(backup, null, 2), "icpc-india-progress-backup.json", "application/json;charset=utf-8;");
    showToast("Progress backup exported!");
  });

  $("importProgressInput").addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(String(reader.result || "{}"));
        if (Array.isArray(data.upsolved)) {
          solvedSet = new Set(data.upsolved.map(Number).filter((id) => problemById.has(id)));
          writeJson(STORAGE_KEY_SOLVED, [...solvedSet]);
        }
        if (Array.isArray(data.bookmarks)) {
          bookmarkedSet = new Set(data.bookmarks.map(Number).filter((id) => problemById.has(id)));
          writeJson(STORAGE_KEY_BOOKMARKS, [...bookmarkedSet]);
        }
        if (data.notes && typeof data.notes === "object") {
          personalNotes = data.notes;
          writeJson(STORAGE_KEY_NOTES, personalNotes);
        }
        if (Array.isArray(data.presets)) {
          savedPresets = data.presets;
          writeJson(STORAGE_KEY_PRESETS, savedPresets);
          renderSavedPresets();
        }
        updateProgressUI();
        renderProblems();
        openDataModal();
        showToast("Progress backup imported!");
      } catch {
        showToast("Invalid backup JSON file.");
      }
      e.target.value = "";
    };
    reader.readAsText(file);
  });

  $("resetProgressBtn").addEventListener("click", () => {
    if (!confirm("Reset all upsolved marks, bookmarks, personal notes, and saved presets? This cannot be undone.")) return;
    solvedSet.clear();
    bookmarkedSet.clear();
    personalNotes = {};
    savedPresets = [];
    writeJson(STORAGE_KEY_SOLVED, []);
    writeJson(STORAGE_KEY_BOOKMARKS, []);
    writeJson(STORAGE_KEY_NOTES, {});
    writeJson(STORAGE_KEY_PRESETS, []);
    updateProgressUI();
    renderSavedPresets();
    renderProblems();
    closeAllOverlays();
    showToast("Local progress cleared");
  });

  function toggleShortcutsModal() {
    const isOpen = !$("shortcutsModal").hidden;
    closeAllOverlays();
    if (!isOpen) {
      $("drawerBackdrop").hidden = false;
      $("shortcutsModal").hidden = false;
    }
  }
  $("shortcutsBtn").addEventListener("click", toggleShortcutsModal);
  $("shortcutsCloseBtn").addEventListener("click", closeAllOverlays);

  // ---------------------------------------------------------------------------
  // TAB 2: CONTESTS DIRECTORY (Online Qualifiers vs Offline Regionals)
  // ---------------------------------------------------------------------------
  const CONTEST_SECTIONS = [
    { key: "Online Prelims", title: "Online Qualifiers", badge: "Online Qualifier", badgeCls: "badge-online", secCls: "sec-online", desc: "Preliminary online selection rounds across India" },
    { key: "Onsite Regional", title: "Offline Regionals", badge: "Offline Regional", badgeCls: "badge-onsite", secCls: "sec-onsite", desc: "Onsite Indian regional contests & official replays/mirrors" },
    { key: "Continent / India Final", title: "Continent / India Finals", badge: "Final", badgeCls: "badge-final", secCls: "sec-final", desc: "Asia West Continent & India Finals" },
  ];

  function contestMetaForRound(rt) {
    return CONTEST_SECTIONS.find((s) => s.key === rt) || CONTEST_SECTIONS[1];
  }

  function ratingStripHtml(problems) {
    if (!problems.length) return "";
    const counts = { gray: 0, green: 0, cyan: 0, blue: 0, violet: 0, orange: 0, red: 0 };
    problems.forEach((p) => {
      const k = cfClass(p.cfRating).replace("cf-", "");
      if (k in counts) counts[k]++;
    });
    const labels = {
      gray: "Newbie (<1200)",
      green: "Pupil (1200–1300)",
      cyan: "Specialist (1400–1500)",
      blue: "Expert (1600–1800)",
      violet: "CM (1900–2000)",
      orange: "Master (2100–2300)",
      red: "GM (2400+)",
    };
    const segs = Object.entries(counts)
      .filter(([, n]) => n > 0)
      .map(([k, n]) => `<span class="rating-strip-seg seg-${k}" style="flex:${n}" title="${labels[k]}: ${n} problem${n === 1 ? "" : "s"}"></span>`)
      .join("");
    return `<div class="rating-strip" aria-label="Difficulty distribution">${segs}</div>`;
  }

  function updateContestSplitKpis() {
    const fill = (key, cId, sId) => {
      const arr = key === "ALL" ? allContests : allContests.filter((c) => c.roundType === key);
      const probs = arr.reduce((s, c) => s + c.problems.length, 0);
      const solved = arr.reduce((s, c) => s + c.problems.filter((p) => solvedSet.has(p.id)).length, 0);
      const avg = probs ? Math.round(arr.reduce((s, c) => s + c.problems.reduce((a, p) => a + p.cfRating, 0), 0) / probs) : 0;
      $(cId).textContent = String(arr.length);
      $(sId).textContent = `${probs} probs · ${solved} solved · ~${avg} avg CF`;
    };
    fill("ALL", "ckpiAllCount", "ckpiAllSub");
    fill("Online Prelims", "ckpiOnlineCount", "ckpiOnlineSub");
    fill("Onsite Regional", "ckpiOnsiteCount", "ckpiOnsiteSub");
    fill("Continent / India Final", "ckpiFinalCount", "ckpiFinalSub");

    document.querySelectorAll("[data-contest-cat]").forEach((el) => {
      el.classList.toggle("active", el.dataset.contestCat === contestCategory);
    });
    document.querySelectorAll("[data-contest-cat-btn]").forEach((el) => {
      el.classList.toggle("active", el.dataset.contestCatBtn === contestCategory);
    });
  }

  function syncContestLayoutBtns() {
    document.querySelectorAll("[data-contest-layout]").forEach((b) => {
      b.classList.toggle("active", b.dataset.contestLayout === uiState.contestLayout);
    });
  }

  function setContestCategory(cat) {
    contestCategory = cat;
    activeContestCode = null;
    $("contestDetailView").hidden = true;
    $("contestsDirectoryView").hidden = false;
    updateContestSplitKpis();
    renderContests();
  }

  document.querySelectorAll("[data-contest-cat]").forEach((btn) => {
    btn.addEventListener("click", () => setContestCategory(btn.dataset.contestCat));
  });
  document.querySelectorAll("[data-contest-cat-btn]").forEach((btn) => {
    btn.addEventListener("click", () => setContestCategory(btn.dataset.contestCatBtn));
  });
  document.querySelectorAll("[data-contest-layout]").forEach((btn) => {
    btn.addEventListener("click", () => {
      uiState.contestLayout = btn.dataset.contestLayout;
      saveUI();
      syncContestLayoutBtns();
      renderContests();
    });
  });

  ["contestSearchInput", "contestSeasonSelect", "contestRegionSelect", "contestSortSelect"].forEach((id) => {
    $(id).addEventListener(id === "contestSearchInput" ? "input" : "change", () => {
      if (id === "contestSearchInput") $("clearContestSearchBtn").hidden = !$(id).value;
      renderContests();
    });
  });

  $("clearContestSearchBtn").addEventListener("click", () => {
    $("contestSearchInput").value = "";
    $("clearContestSearchBtn").hidden = true;
    renderContests();
  });

  $("resetContestsBtn").addEventListener("click", () => {
    $("contestSearchInput").value = "";
    $("clearContestSearchBtn").hidden = true;
    $("contestSeasonSelect").value = "ALL";
    $("contestRegionSelect").value = "ALL";
    $("contestSortSelect").value = "year_desc";
    contestCategory = "ALL";
    updateContestSplitKpis();
    renderContests();
    showToast("Contest filters reset");
  });

  function contestSolvedCount(c) {
    return c.problems.filter((p) => solvedSet.has(p.id)).length;
  }

  function contestCardHtml(c) {
    const meta = contestMetaForRound(c.roundType);
    const solved = contestSolvedCount(c);
    const total = c.problems.length;
    const pct = total ? Math.round((solved * 100) / total) : 0;
    const cutoff = c.cutoff;
    const cKind = cutoff ? classifyCutoffType(cutoff.cutoffType) : null;
    const topicsHtml = c.topTopics.map((t) =>
      `<button type="button" class="topic-chip" data-ct-topic="${escapeHtml(t)}" title="Filter Problems Explorer by ${escapeHtml(t)}">${escapeHtml(t)}</button>`
    ).join("");
    return `
      <article class="contest-card">
        <div class="contest-card-head">
          <div>
            <div class="contest-card-eyebrow">
              <strong>${escapeHtml(c.season)}</strong>
              <span>· ${escapeHtml(c.region)}</span>
              <span class="round-sub" style="display:inline">${escapeHtml(c.code)}</span>
            </div>
            <h4 class="contest-card-title">${escapeHtml(c.title)}</h4>
          </div>
          <span class="badge ${meta.badgeCls}">${meta.badge}</span>
        </div>
        <div class="contest-card-stats">
          <span><strong>${total}</strong> problems</span>
          <span>Avg <span class="cf-badge ${cfClass(c.avgCf)}">~${c.avgCf}</span></span>
          <span>Range ~${c.minCf}–~${c.maxCf}</span>
        </div>
        ${ratingStripHtml(c.problems)}
        <div class="contest-progress-row">
          <span>${solved} / ${total} solved (${pct}%)</span>
          <div class="contest-progress-track"><div class="contest-progress-fill" style="width:${pct}%"></div></div>
        </div>
        <div class="topic-chips">${topicsHtml}</div>
        ${cutoff ? `
          <div class="contest-cutoff-mini">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
              <strong>Cutoff · ${escapeHtml(cutoff.duration)}</strong>
              <span class="badge ${badgeClassForCutoff(cKind)}">${cKind === "EXACT" ? "Exact" : cKind === "PARTIAL" ? "Partial" : "Expected"}</span>
            </div>
            <span>${escapeHtml(cutoff.cutoffQuestions)}</span>
          </div>
        ` : ""}
        <div class="contest-card-foot">
          <button type="button" class="btn btn-primary btn-sm" data-open-contest="${escapeHtml(c.code)}">Open Contest (${total})</button>
          <button type="button" class="btn btn-ghost btn-sm" data-explore-contest="${escapeHtml(c.code)}">In Explorer ↗</button>
        </div>
      </article>
    `;
  }

  function contestTableHtml(items) {
    return `
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Season</th>
              <th>Category</th>
              <th>Site</th>
              <th>Contest</th>
              <th>Problems</th>
              <th>Avg CF</th>
              <th>Range</th>
              <th>Progress</th>
              <th>Duration</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            ${items.map((c) => {
              const meta = contestMetaForRound(c.roundType);
              const solved = contestSolvedCount(c);
              const pct = Math.round((solved * 100) / c.problems.length);
              return `
                <tr>
                  <td><strong>${escapeHtml(c.season)}</strong></td>
                  <td><span class="badge ${meta.badgeCls}">${meta.badge}</span></td>
                  <td>${escapeHtml(c.region)}</td>
                  <td>
                    <button type="button" class="ext-link" data-open-contest="${escapeHtml(c.code)}" style="font-size:0.84rem">${escapeHtml(c.title)}</button>
                    <span class="round-sub">${escapeHtml(c.code)}</span>
                  </td>
                  <td>${c.problems.length}</td>
                  <td><span class="cf-badge ${cfClass(c.avgCf)}">~${c.avgCf}</span></td>
                  <td style="white-space:nowrap;font-size:0.79rem;color:var(--text-muted)">~${c.minCf}–~${c.maxCf}</td>
                  <td style="white-space:nowrap;font-size:0.8rem">${solved}/${c.problems.length} (${pct}%)</td>
                  <td>${c.cutoff ? escapeHtml(c.cutoff.duration) : "—"}</td>
                  <td style="white-space:nowrap">
                    <button type="button" class="btn btn-primary btn-sm" data-open-contest="${escapeHtml(c.code)}">Open</button>
                    <button type="button" class="btn btn-ghost btn-sm" data-explore-contest="${escapeHtml(c.code)}">Explorer</button>
                  </td>
                </tr>
              `;
            }).join("")}
          </tbody>
        </table>
      </div>
    `;
  }

  function bindContestListEvents(root) {
    root.querySelectorAll("[data-open-contest]").forEach((btn) => {
      btn.addEventListener("click", () => openContestViewer(btn.dataset.openContest));
    });
    root.querySelectorAll("[data-explore-contest]").forEach((btn) => {
      btn.addEventListener("click", () => {
        resetAllFiltersQuiet();
        $("contestSelect").value = btn.dataset.exploreContest;
        setAdvancedOpen(true);
        switchTab("problems");
        currentPage = 1;
        renderProblems();
      });
    });
    root.querySelectorAll("[data-ct-topic]").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectedTopics.clear();
        excludedTopics.clear();
        selectedTopics.add(btn.dataset.ctTopic);
        renderTopicPills();
        switchTab("problems");
        currentPage = 1;
        renderProblems();
      });
    });
  }

  function resetAllFiltersQuiet() {
    $("searchInput").value = "";
    $("clearSearchBtn").hidden = true;
    $("searchScopeSelect").value = "ALL";
    $("seasonSelect").value = "ALL";
    $("regionSelect").value = "ALL";
    $("roundSelect").value = "ALL";
    refreshContestOptions();
    $("contestSelect").value = "ALL";
    $("platformSelect").value = "ALL";
    $("ratingSourceSelect").value = "ALL";
    $("yearFromSelect").value = String(MIN_YEAR);
    $("yearToSelect").value = String(MAX_YEAR);
    $("upsolveFilter").value = "ALL";
    $("minRating").value = RATING_MIN;
    $("maxRating").value = RATING_MAX;
    $("minSolvesInput").value = "";
    $("maxSolvesInput").value = "";
    $("hasSolvesOnly").checked = false;
    $("minAccuracyInput").value = "";
    $("maxAccuracyInput").value = "";
    $("hasAccuracyOnly").checked = false;
    selectedIndices.clear();
    selectedTopics.clear();
    excludedTopics.clear();
    syncIndexChipsUI();
    syncRatingUI(true);
    renderTopicPills();
  }

  function renderContests() {
    updateContestSplitKpis();
    syncContestLayoutBtns();

    const q = $("contestSearchInput").value.trim().toLowerCase();
    const season = $("contestSeasonSelect").value;
    const region = $("contestRegionSelect").value;
    const sortBy = $("contestSortSelect").value;

    const list = allContests.filter((c) => {
      if (contestCategory !== "ALL" && c.roundType !== contestCategory) return false;
      if (season !== "ALL" && c.season !== season) return false;
      if (region !== "ALL" && c.region !== region) return false;
      if (q) {
        const extra = c.cutoff ? `${c.cutoff.winnerSummary} ${c.cutoff.cutoffQuestions} ${c.cutoff.notes}` : "";
        const hay = `${c.title} ${c.code} ${c.season} ${c.region} ${c.siteDetail} ${c.roundType} ${c.topTopics.join(" ")} ${extra}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      switch (sortBy) {
        case "year_asc": return a.year - b.year || a.roundType.localeCompare(b.roundType) || a.region.localeCompare(b.region);
        case "problems_desc": return b.problems.length - a.problems.length || b.year - a.year;
        case "cf_asc": return a.avgCf - b.avgCf || b.year - a.year;
        case "cf_desc": return b.avgCf - a.avgCf || b.year - a.year;
        case "progress_desc": return (contestSolvedCount(b) / b.problems.length) - (contestSolvedCount(a) / a.problems.length) || b.year - a.year;
        case "progress_asc": return (contestSolvedCount(a) / a.problems.length) - (contestSolvedCount(b) / b.problems.length) || b.year - a.year;
        case "region_asc": return a.region.localeCompare(b.region) || b.year - a.year;
        default: return b.year - a.year || a.roundType.localeCompare(b.roundType) || a.region.localeCompare(b.region);
      }
    });

    currentContestsFiltered = list;
    const onlineCnt = list.filter((c) => c.roundType === "Online Prelims").length;
    const onsiteCnt = list.filter((c) => c.roundType === "Onsite Regional").length;
    const finalCnt = list.filter((c) => c.roundType === "Continent / India Final").length;
    $("contestsSummary").textContent = `Showing ${list.length} of ${allContests.length} contests`;
    $("contestsSplitStats").textContent = `Online Qualifiers: ${onlineCnt} · Offline Regionals: ${onsiteCnt} · Finals: ${finalCnt}`;

    const container = $("contestsListContainer");
    if (!list.length) {
      container.innerHTML = `<p style="color:var(--text-muted);text-align:center;padding:24px">No contests match your current filters.</p>`;
      return;
    }

    if (uiState.contestLayout === "table") {
      container.innerHTML = contestTableHtml(list);
    } else if (uiState.contestLayout === "grid") {
      container.innerHTML = `<div class="contests-cards-grid">${list.map(contestCardHtml).join("")}</div>`;
    } else {
      // Split Sections: Online Qualifiers vs Offline Regionals vs Finals
      const sectionsHtml = CONTEST_SECTIONS.map((sec) => {
        const items = list.filter((c) => c.roundType === sec.key);
        if (!items.length) return "";
        const probTotal = items.reduce((s, c) => s + c.problems.length, 0);
        const solvedTotal = items.reduce((s, c) => s + contestSolvedCount(c), 0);
        return `
          <div class="contest-section">
            <div class="contest-section-header ${sec.secCls}">
              <h3>${sec.title} <span class="tab-badge">${items.length}</span></h3>
              <span class="contest-section-meta">${sec.desc} · ${probTotal} problems · ${solvedTotal} upsolved</span>
            </div>
            <div class="contests-cards-grid">${items.map(contestCardHtml).join("")}</div>
          </div>
        `;
      }).join("");
      container.innerHTML = sectionsHtml;
    }

    bindContestListEvents(container);
  }

  $("exportContestsCsvBtn").addEventListener("click", () => {
    const headers = ["Season", "Category", "Round Type", "Region", "Contest Code", "Contest Title", "Problems", "Upsolved", "Avg CF", "Min CF", "Max CF", "Top Topics", "Duration", "Cutoff Solved", "Cutoff Time"];
    const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const rows = [headers.map(esc).join(",")].concat(
      currentContestsFiltered.map((c) => [
        c.season, contestMetaForRound(c.roundType).badge, c.roundType, c.region, c.code, c.title,
        c.problems.length, contestSolvedCount(c), c.avgCf, c.minCf, c.maxCf, c.topTopics.join("; "),
        c.cutoff ? c.cutoff.duration : "", c.cutoff ? c.cutoff.cutoffQuestions : "", c.cutoff ? c.cutoff.cutoffTime : "",
      ].map(esc).join(","))
    );
    downloadBlob(rows.join("\n"), "icpc-india-contests.csv", "text/csv;charset=utf-8;");
    showToast(`Exported ${currentContestsFiltered.length} contests to CSV`);
  });

  // Dedicated Single Contest Viewer
  function openContestViewer(code) {
    if (!contestMap.has(code)) return;
    activeContestCode = code;
    switchTab("contests");
    renderContestDetail(code);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function renderContestDetail(code) {
    const c = contestMap.get(code);
    if (!c) return;
    $("contestsDirectoryView").hidden = true;
    const view = $("contestDetailView");
    view.hidden = false;

    const meta = contestMetaForRound(c.roundType);
    const navPool = currentContestsFiltered.some((x) => x.code === code) ? currentContestsFiltered : allContests;
    const navIdx = navPool.findIndex((x) => x.code === code);
    const solved = contestSolvedCount(c);
    const total = c.problems.length;
    const pct = total ? Math.round((solved * 100) / total) : 0;
    const cutoff = c.cutoff;
    const cKind = cutoff ? classifyCutoffType(cutoff.cutoffType) : null;

    view.innerHTML = `
      <div class="contest-detail-topbar">
        <button type="button" id="backToContestsBtn" class="btn btn-sm">← Back to Contests</button>
        <div class="pagination-controls">
          <button type="button" id="prevContestBtn" class="btn btn-sm" ${navIdx <= 0 ? "disabled" : ""}>← Prev Contest</button>
          <span class="stats-inline">${navIdx + 1} / ${navPool.length}</span>
          <button type="button" id="nextContestBtn" class="btn btn-sm" ${navIdx < 0 || navIdx >= navPool.length - 1 ? "disabled" : ""}>Next Contest →</button>
        </div>
      </div>

      <div class="contest-detail-hero">
        <div class="contest-detail-hero-head">
          <div>
            <div class="contest-card-eyebrow">
              <span class="badge ${meta.badgeCls}">${meta.badge}</span>
              <strong>${escapeHtml(c.season)}</strong>
              <span>· ${escapeHtml(c.siteDetail || c.region)}</span>
              <span>· ${escapeHtml(c.code)}</span>
            </div>
            <h2>${escapeHtml(c.title)}</h2>
            <div class="contest-card-meta">${escapeHtml(c.roundType)} · Difficulty spread: ~${c.minCf} to ~${c.maxCf}</div>
          </div>
          <div class="contest-detail-actions">
            <button type="button" id="cdMarkAllDoneBtn" class="btn btn-sm btn-ghost">Mark All Solved</button>
            <button type="button" id="cdMarkAllTodoBtn" class="btn btn-sm btn-ghost">Mark All Unsolved</button>
            <button type="button" id="cdExportCsvBtn" class="btn btn-sm btn-primary">Export Contest CSV</button>
            <button type="button" id="cdOpenExplorerBtn" class="btn btn-sm btn-ghost">In Explorer ↗</button>
          </div>
        </div>

        <div class="contest-detail-kpis">
          <div class="drawer-stat">
            <div class="drawer-stat-label">Problems</div>
            <div class="drawer-stat-value">${total}</div>
          </div>
          <div class="drawer-stat">
            <div class="drawer-stat-label">Average CF Rating</div>
            <div class="drawer-stat-value"><span class="cf-badge ${cfClass(c.avgCf)}">~${c.avgCf}</span></div>
          </div>
          <div class="drawer-stat">
            <div class="drawer-stat-label">Your Progress</div>
            <div class="drawer-stat-value">${solved} / ${total} (${pct}%)</div>
          </div>
          <div class="drawer-stat">
            <div class="drawer-stat-label">Duration</div>
            <div class="drawer-stat-value">${cutoff ? escapeHtml(cutoff.duration) : "—"}</div>
          </div>
        </div>

        ${ratingStripHtml(c.problems)}

        ${progBySeason.has(c.season) ? (() => {
          const pr = progBySeason.get(c.season);
          return `
            <div class="contest-detail-prog">
              <div>
                <strong>${escapeHtml(c.season)} Qualification Pathway:</strong>
                Asia West: <strong>${escapeHtml(pr.awcField)}</strong> ·
                World Finals (India): <strong>${escapeHtml(pr.wfTeams)}</strong>
              </div>
              <button type="button" class="btn btn-sm btn-ghost" id="cdViewProgBtn">View WF &amp; Asia West Cutoff →</button>
            </div>
          `;
        })() : ""}

        ${cutoff ? `
          <div class="contest-detail-cutoff">
            <div>
              <strong>Cutoff Questions Solved</strong>
              ${escapeHtml(cutoff.cutoffQuestions)}
            </div>
            <div>
              <strong>Cutoff / Qualifying Time</strong>
              ${escapeHtml(cutoff.cutoffTime)}
            </div>
            <div>
              <strong>Winner / Top Performance</strong>
              ${escapeHtml(cutoff.winnerSummary)}
            </div>
            <div class="contest-detail-cutoff-notes">
              <span><span class="badge ${badgeClassForCutoff(cKind)}">${escapeHtml(cutoff.cutoffType)}</span> ${escapeHtml(cutoff.notes)}</span>
              <a class="ext-link" href="${escapeHtml(safeUrl(cutoff.sourceUrl))}" target="_blank" rel="noopener noreferrer">Official / Source ↗</a>
            </div>
          </div>
        ` : ""}
      </div>

      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th class="col-done">Done</th>
              <th class="col-star">★</th>
              <th>Season</th>
              <th>Region / Round</th>
              <th>#</th>
              <th>Problem Name</th>
              <th>Expected CF Rating</th>
              <th>Topics</th>
              <th>Solves</th>
              <th>AC %</th>
              <th>Link / Notes</th>
            </tr>
          </thead>
          <tbody id="contestDetailTbody">
            ${c.problems.map(rowHtml).join("")}
          </tbody>
        </table>
      </div>
    `;

    if ($("cdViewProgBtn")) {
      $("cdViewProgBtn").addEventListener("click", () => {
        $("progSearchInput").value = c.season;
        $("clearProgSearchBtn").hidden = false;
        switchTab("progression");
      });
    }
    $("backToContestsBtn").addEventListener("click", () => {
      activeContestCode = null;
      view.hidden = true;
      $("contestsDirectoryView").hidden = false;
      renderContests();
    });
    $("prevContestBtn").addEventListener("click", () => {
      if (navIdx > 0) openContestViewer(navPool[navIdx - 1].code);
    });
    $("nextContestBtn").addEventListener("click", () => {
      if (navIdx >= 0 && navIdx < navPool.length - 1) openContestViewer(navPool[navIdx + 1].code);
    });
    $("cdMarkAllDoneBtn").addEventListener("click", () => {
      c.problems.forEach((p) => solvedSet.add(p.id));
      writeJson(STORAGE_KEY_SOLVED, [...solvedSet]);
      updateProgressUI();
      renderContestDetail(code);
      showToast(`Marked all ${total} problems in ${code} upsolved`);
    });
    $("cdMarkAllTodoBtn").addEventListener("click", () => {
      c.problems.forEach((p) => solvedSet.delete(p.id));
      writeJson(STORAGE_KEY_SOLVED, [...solvedSet]);
      updateProgressUI();
      renderContestDetail(code);
      showToast(`Marked all ${total} problems in ${code} unsolved`);
    });
    $("cdExportCsvBtn").addEventListener("click", () => {
      const headers = ["Index", "Title", "Expected CF Rating", "Topics", "Solves", "Accuracy %", "Upsolved", "Bookmarked", "URL", "Notes"];
      const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
      const rows = [headers.map(esc).join(",")].concat(
        c.problems.map((p) => [
          p.index, p.title, p.cfRating, p.topics.join("; "), p.solves ?? "", p.accuracy ?? "",
          solvedSet.has(p.id) ? "Yes" : "No", bookmarkedSet.has(p.id) ? "Yes" : "No", p.url, p.notes,
        ].map(esc).join(","))
      );
      downloadBlob(rows.join("\n"), `icpc-${code.toLowerCase()}.csv`, "text/csv;charset=utf-8;");
      showToast(`Exported ${code} (${total} problems)`);
    });
    $("cdOpenExplorerBtn").addEventListener("click", () => {
      resetAllFiltersQuiet();
      $("contestSelect").value = code;
      setAdvancedOpen(true);
      switchTab("problems");
      currentPage = 1;
      renderProblems();
    });

    const tbody = $("contestDetailTbody");
    bindProblemRowEvents(tbody);
    // Keep hero KPIs/progress in sync when toggling solved inside contest viewer
    tbody.querySelectorAll(".done-checkbox").forEach((cb) => {
      cb.addEventListener("change", () => renderContestDetail(code));
    });
  }

  // ---------------------------------------------------------------------------
  // TAB 3: CUTOFFS & TIMINGS
  // ---------------------------------------------------------------------------
  ["cutoffSearch", "cutoffSeasonSelect", "cutoffRegionSelect", "cutoffRoundSelect", "cutoffTypeSelect", "cutoffDurationSelect", "cutoffSortSelect"].forEach((id) => {
    $(id).addEventListener(id === "cutoffSearch" ? "input" : "change", () => {
      if (id === "cutoffSearch") $("clearCutoffSearchBtn").hidden = !$(id).value;
      renderCutoffs();
    });
  });

  $("clearCutoffSearchBtn").addEventListener("click", () => {
    $("cutoffSearch").value = "";
    $("clearCutoffSearchBtn").hidden = true;
    renderCutoffs();
  });

  $("resetCutoffsBtn").addEventListener("click", () => {
    $("cutoffSearch").value = "";
    $("clearCutoffSearchBtn").hidden = true;
    $("cutoffSeasonSelect").value = "ALL";
    $("cutoffRegionSelect").value = "ALL";
    $("cutoffRoundSelect").value = "ALL";
    $("cutoffTypeSelect").value = "ALL";
    $("cutoffDurationSelect").value = "ALL";
    $("cutoffSortSelect").value = "year_desc";
    renderCutoffs();
    showToast("Cutoff filters reset");
  });

  function syncCutoffViewButtons() {
    document.querySelectorAll("[data-cutoff-view]").forEach((b) => {
      b.classList.toggle("active", b.dataset.cutoffView === uiState.cutoffView);
    });
    $("cutoffsGrid").hidden = uiState.cutoffView !== "cards";
    $("cutoffsTableWrap").hidden = uiState.cutoffView !== "table";
  }

  document.querySelectorAll("[data-cutoff-view]").forEach((btn) => {
    btn.addEventListener("click", () => {
      uiState.cutoffView = btn.dataset.cutoffView;
      saveUI();
      syncCutoffViewButtons();
      renderCutoffs();
    });
  });

  $("exportCutoffsCsvBtn").addEventListener("click", () => {
    const headers = ["Season", "Region", "Round Type", "Verification", "Type Detail", "Total Problems", "Duration", "Cutoff Solved", "Cutoff Time", "Winner Summary", "Notes", "Source URL"];
    const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const rows = [headers.map(esc).join(",")].concat(
      currentCutoffsFiltered.map((c) => [
        c.season, c.region, c.roundType, classifyCutoffType(c.cutoffType), c.cutoffType,
        c.totalProblems, c.duration, c.cutoffQuestions, c.cutoffTime, c.winnerSummary, c.notes, c.sourceUrl,
      ].map(esc).join(","))
    );
    downloadBlob(rows.join("\n"), "icpc-india-cutoffs.csv", "text/csv;charset=utf-8;");
    showToast(`Exported ${currentCutoffsFiltered.length} cutoff records`);
  });

  function badgeClassForCutoff(kind) {
    if (kind === "EXACT") return "badge-exact";
    if (kind === "PARTIAL") return "badge-partial";
    return "badge-expected";
  }

  function renderCutoffs() {
    const q = $("cutoffSearch").value.trim().toLowerCase();
    const season = $("cutoffSeasonSelect").value;
    const region = $("cutoffRegionSelect").value;
    const roundType = $("cutoffRoundSelect").value;
    const typeF = $("cutoffTypeSelect").value;
    const durF = $("cutoffDurationSelect").value;
    const sortBy = $("cutoffSortSelect").value;

    const list = DATA.cutoffs.filter((c) => {
      if (season !== "ALL" && c.season !== season) return false;
      if (region !== "ALL" && c.region !== region) return false;
      if (roundType !== "ALL" && c.roundType !== roundType) return false;
      if (typeF !== "ALL" && classifyCutoffType(c.cutoffType) !== typeF) return false;
      if (durF !== "ALL" && c.duration !== durF) return false;
      if (q) {
        const hay = `${c.season} ${c.region} ${c.roundType} ${c.cutoffType} ${c.cutoffQuestions} ${c.cutoffTime} ${c.winnerSummary} ${c.notes}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      switch (sortBy) {
        case "year_asc": return a.year - b.year || a.region.localeCompare(b.region);
        case "problems_desc": return b.totalProblems - a.totalProblems || b.year - a.year;
        case "problems_asc": return a.totalProblems - b.totalProblems || b.year - a.year;
        case "region_asc": return a.region.localeCompare(b.region) || b.year - a.year;
        case "duration_desc": return parseDurationHours(b.duration) - parseDurationHours(a.duration) || b.year - a.year;
        default: return b.year - a.year || a.roundType.localeCompare(b.roundType) || a.region.localeCompare(b.region);
      }
    });

    currentCutoffsFiltered = list;
    const exactCnt = list.filter((c) => classifyCutoffType(c.cutoffType) === "EXACT").length;
    const partialCnt = list.filter((c) => classifyCutoffType(c.cutoffType) === "PARTIAL").length;
    const expCnt = list.length - exactCnt - partialCnt;
    $("cutoffsSummary").textContent = `Showing ${list.length} of ${DATA.cutoffs.length} cutoff records`;
    $("cutoffsBreakdown").textContent = `Exact: ${exactCnt} · Partial/Official: ${partialCnt} · Expected: ${expCnt}`;

    if (uiState.cutoffView === "table") {
      const tbody = $("cutoffsTbody");
      if (!list.length) {
        tbody.innerHTML = `<tr><td colspan="9" style="text-align:center;padding:24px;color:var(--text-muted)">No cutoff records match your filters.</td></tr>`;
        return;
      }
      tbody.innerHTML = list.map((c) => {
        const kind = classifyCutoffType(c.cutoffType);
        return `
          <tr>
            <td><strong>${escapeHtml(c.season)}</strong></td>
            <td><strong>${escapeHtml(c.region)}</strong><span class="round-sub">${escapeHtml(c.roundType)}</span></td>
            <td><span class="badge ${badgeClassForCutoff(kind)}" title="${escapeHtml(c.cutoffType)}">${kind === "EXACT" ? "Exact" : kind === "PARTIAL" ? "Partial" : "Expected"}</span></td>
            <td>${c.totalProblems}</td>
            <td>${escapeHtml(c.duration)}</td>
            <td class="notes-cell">${escapeHtml(c.cutoffQuestions)}</td>
            <td class="notes-cell">${escapeHtml(c.cutoffTime)}</td>
            <td class="notes-cell">${escapeHtml(c.winnerSummary)}</td>
            <td><a class="ext-link" href="${escapeHtml(safeUrl(c.sourceUrl))}" target="_blank" rel="noopener noreferrer">Source ↗</a></td>
          </tr>
        `;
      }).join("");
      return;
    }

    const grid = $("cutoffsGrid");
    if (!list.length) {
      grid.innerHTML = `<p style="color:var(--text-muted)">No cutoff records match your filters.</p>`;
      return;
    }
    grid.innerHTML = list.map((c) => {
      const kind = classifyCutoffType(c.cutoffType);
      return `
        <article class="cutoff-card">
          <div class="cutoff-head">
            <div>
              <h3 class="cutoff-title">${escapeHtml(c.season)} · ${escapeHtml(c.region)}</h3>
              <div class="cutoff-meta">${escapeHtml(c.roundType)} · ${c.totalProblems} Problems · Duration: <strong>${escapeHtml(c.duration)}</strong></div>
            </div>
            <span class="badge ${badgeClassForCutoff(kind)}">${escapeHtml(c.cutoffType)}</span>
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
            <a class="ext-link" href="${escapeHtml(safeUrl(c.sourceUrl))}" target="_blank" rel="noopener noreferrer" style="white-space:nowrap">Source ↗</a>
          </div>
        </article>
      `;
    }).join("");
  }

  // ---------------------------------------------------------------------------
  // TAB 4: WORLD FINALS & ASIA WEST QUALIFICATION
  // ---------------------------------------------------------------------------
  $("jumpToProgressionBtn").addEventListener("click", () => switchTab("progression"));

  ["progSearchInput", "progStageSelect", "progStatusSelect", "progSortSelect"].forEach((id) => {
    $(id).addEventListener(id === "progSearchInput" ? "input" : "change", () => {
      if (id === "progSearchInput") $("clearProgSearchBtn").hidden = !$(id).value;
      renderProgression();
    });
  });

  $("clearProgSearchBtn").addEventListener("click", () => {
    $("progSearchInput").value = "";
    $("clearProgSearchBtn").hidden = true;
    renderProgression();
  });

  function syncProgViewBtns() {
    document.querySelectorAll("[data-prog-view]").forEach((b) => {
      b.classList.toggle("active", b.dataset.progView === uiState.progView);
    });
    $("progCardsGrid").hidden = uiState.progView !== "cards";
    $("progTableWrap").hidden = uiState.progView !== "table";
  }

  document.querySelectorAll("[data-prog-view]").forEach((btn) => {
    btn.addEventListener("click", () => {
      uiState.progView = btn.dataset.progView;
      saveUI();
      syncProgViewBtns();
      renderProgression();
    });
  });

  function badgeClassForProgStatus(status) {
    if (status === "VERIFIED") return "badge-exact";
    if (status === "PARTIAL") return "badge-partial";
    return "badge-expected";
  }

  function renderProgression() {
    syncProgViewBtns();
    const q = $("progSearchInput").value.trim().toLowerCase();
    const stage = $("progStageSelect").value;
    const status = $("progStatusSelect").value;
    const sortBy = $("progSortSelect").value;

    const list = PROGRESSION_DATA.filter((d) => {
      if (stage !== "ALL" && d.stage !== stage) return false;
      if (status !== "ALL" && d.status !== status) return false;
      if (q) {
        const hay = `${d.season} ${d.awcTitle} ${d.awcField} ${d.awcCutoff} ${d.awcHighlights.join(" ")} ${d.wfTitle} ${d.wfTeams} ${d.wfCutoff} ${d.wfTeamsList.join(" ")} ${d.notes}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      if (sortBy === "year_asc") return a.year - b.year;
      if (sortBy === "wf_desc") return b.wfTeamsNum - a.wfTeamsNum || b.year - a.year;
      if (sortBy === "awc_desc") return b.awcFieldNum - a.awcFieldNum || b.year - a.year;
      return b.year - a.year;
    });

    currentProgFiltered = list;
    $("progSummary").textContent = `Showing ${list.length} of ${PROGRESSION_DATA.length} seasons`;

    if (uiState.progView === "table") {
      const tbody = $("progTbody");
      if (!list.length) {
        tbody.innerHTML = `<tr><td colspan="8" style="text-align:center;padding:24px;color:var(--text-muted)">No qualification records match your filters.</td></tr>`;
        return;
      }
      tbody.innerHTML = list.map((d) => `
        <tr>
          <td><strong>${escapeHtml(d.season)}</strong></td>
          <td><span class="badge ${badgeClassForProgStatus(d.status)}">${escapeHtml(d.statusLabel)}</span></td>
          <td class="notes-cell"><strong>${escapeHtml(d.awcField)}</strong><span class="round-sub">${escapeHtml(d.awcTitle)}</span></td>
          <td class="notes-cell">${escapeHtml(d.awcCutoff)}</td>
          <td class="notes-cell">${escapeHtml(d.wfTitle)}</td>
          <td><strong>${escapeHtml(d.wfTeams)}</strong></td>
          <td class="notes-cell">${escapeHtml(d.wfCutoff)}</td>
          <td style="white-space:nowrap">
            <a class="ext-link" href="${escapeHtml(safeUrl(d.sourceUrl))}" target="_blank" rel="noopener noreferrer">AWF ↗</a>
            · <a class="ext-link" href="${escapeHtml(safeUrl(d.wfSourceUrl))}" target="_blank" rel="noopener noreferrer">WF ↗</a>
          </td>
        </tr>
      `).join("");
      return;
    }

    const grid = $("progCardsGrid");
    if (!list.length) {
      grid.innerHTML = `<p style="color:var(--text-muted)">No qualification records match your filters.</p>`;
      return;
    }
    grid.innerHTML = list.map((d) => `
      <article class="prog-card">
        <div class="prog-card-head">
          <div>
            <h3 class="prog-card-title">${escapeHtml(d.season)} Season</h3>
            <div class="prog-card-sub">${escapeHtml(d.wfTitle)}</div>
          </div>
          <span class="badge ${badgeClassForProgStatus(d.status)}">${escapeHtml(d.statusLabel)}</span>
        </div>

        <div class="prog-split">
          <div class="prog-box box-awc">
            <span class="prog-box-title">Asia West / India Final</span>
            <span class="prog-box-num">${escapeHtml(d.awcField)}</span>
            <div><strong>Event:</strong> ${escapeHtml(d.awcTitle)}</div>
            <div><strong>Cutoff / Entry:</strong> ${escapeHtml(d.awcCutoff)}</div>
            ${d.awcHighlights.length ? `<div><strong>Highlights:</strong> ${escapeHtml(d.awcHighlights.join(" · "))}</div>` : ""}
          </div>

          <div class="prog-box box-wf">
            <span class="prog-box-title">ICPC World Finals (India)</span>
            <span class="prog-box-num">${escapeHtml(d.wfTeams)}</span>
            <div><strong>Cutoff / Rule:</strong> ${escapeHtml(d.wfCutoff)}</div>
            ${d.wfTeamsList.length ? `
              <div class="prog-teams-chips">
                ${d.wfTeamsList.map((t) => `<span class="prog-team-chip">${escapeHtml(t)}</span>`).join("")}
              </div>
            ` : ""}
          </div>
        </div>

        <div class="prog-card-foot">
          <span>${escapeHtml(d.notes)}</span>
          <div class="prog-links">
            <button type="button" class="ext-link" data-prog-open-season="${escapeHtml(d.season)}">View Season Contests</button>
            <a class="ext-link" href="${escapeHtml(safeUrl(d.sourceUrl))}" target="_blank" rel="noopener noreferrer">AWF Source ↗</a>
            <a class="ext-link" href="${escapeHtml(safeUrl(d.wfSourceUrl))}" target="_blank" rel="noopener noreferrer">WF Roster ↗</a>
          </div>
        </div>
      </article>
    `).join("");

    grid.querySelectorAll("[data-prog-open-season]").forEach((btn) => {
      btn.addEventListener("click", () => {
        $("contestSeasonSelect").value = btn.dataset.progOpenSeason;
        activeContestCode = null;
        $("contestDetailView").hidden = true;
        $("contestsDirectoryView").hidden = false;
        switchTab("contests");
      });
    });
  }

  $("exportProgCsvBtn").addEventListener("click", () => {
    const headers = ["Season", "Status", "AWC Event", "AWC Field Size", "AWC Qualification Cutoff", "AWC Highlights", "World Finals Event", "India WF Teams", "WF Cutoff / Rule", "Verified Indian WF Teams", "Notes"];
    const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const rows = [headers.map(esc).join(",")].concat(
      currentProgFiltered.map((d) => [
        d.season, d.statusLabel, d.awcTitle, d.awcField, d.awcCutoff, d.awcHighlights.join("; "),
        d.wfTitle, d.wfTeams, d.wfCutoff, d.wfTeamsList.join("; "), d.notes,
      ].map(esc).join(","))
    );
    downloadBlob(rows.join("\n"), "icpc-india-wf-asia-west-qualification.csv", "text/csv;charset=utf-8;");
    showToast(`Exported ${currentProgFiltered.length} qualification seasons`);
  });

  // ---------------------------------------------------------------------------
  // TAB 5: ANALYTICS
  // ---------------------------------------------------------------------------
  document.querySelectorAll("[data-analytics-scope]").forEach((btn) => {
    btn.addEventListener("click", () => {
      analyticsScope = btn.dataset.analyticsScope;
      document.querySelectorAll("[data-analytics-scope]").forEach((b) => b.classList.toggle("active", b === btn));
      renderAnalytics();
    });
  });

  ["analyticsRoundSelect", "analyticsTopicMetric", "analyticsTopicLimit", "analyticsMatrixMode"].forEach((id) => {
    $(id).addEventListener("change", renderAnalytics);
  });

  function renderAnalytics() {
    const base = analyticsScope === "filtered" ? currentFiltered : DATA.problems;
    const roundF = $("analyticsRoundSelect").value;
    const dataset = roundF === "ALL" ? base : base.filter((p) => p.roundType === roundF);
    const topicMetric = $("analyticsTopicMetric").value;
    const topicLimit = Number($("analyticsTopicLimit").value);
    const matrixMode = $("analyticsMatrixMode").value;

    // Summary strip
    const summaryEl = $("analyticsSummaryStrip");
    if (!dataset.length) {
      summaryEl.innerHTML = `<span>No problems in the selected analytics scope.</span>`;
      $("topicChart").innerHTML = `<p class="preset-empty">No data</p>`;
      $("ratingChart").innerHTML = `<p class="preset-empty">No data</p>`;
      $("seasonChart").innerHTML = `<p class="preset-empty">No data</p>`;
      $("matrixContainer").innerHTML = `<p class="preset-empty">No data</p>`;
      return;
    }

    const sortedRatings = dataset.map((p) => p.cfRating).sort((a, b) => a - b);
    const avgCf = Math.round(sortedRatings.reduce((a, b) => a + b, 0) / sortedRatings.length);
    const medCf = sortedRatings[Math.floor(sortedRatings.length / 2)];
    const solvedInScope = dataset.filter((p) => solvedSet.has(p.id)).length;
    const tStatsMap = {};
    dataset.forEach((p) => {
      const done = solvedSet.has(p.id) ? 1 : 0;
      p.topics.forEach((t) => {
        if (!tStatsMap[t]) tStatsMap[t] = { count: 0, ratingSum: 0, solved: 0 };
        tStatsMap[t].count++;
        tStatsMap[t].ratingSum += p.cfRating;
        tStatsMap[t].solved += done;
      });
    });
    const topicRows = Object.entries(tStatsMap).map(([topic, s]) => ({
      topic,
      count: s.count,
      avgRating: Math.round(s.ratingSum / s.count),
      solvedPct: Math.round((s.solved * 100) / s.count),
    }));
    const topTopicByCount = [...topicRows].sort((a, b) => b.count - a.count)[0];

    summaryEl.innerHTML = `
      <span>Problems: <strong>${dataset.length}</strong></span>
      <span>Avg CF: <strong>~${avgCf}</strong></span>
      <span>Median CF: <strong>~${medCf}</strong></span>
      <span>Upsolved: <strong>${solvedInScope} / ${dataset.length} (${Math.round((solvedInScope * 100) / dataset.length)}%)</strong></span>
      ${topTopicByCount ? `<span>Top Topic: <strong>${escapeHtml(topTopicByCount.topic)} (${topTopicByCount.count})</strong></span>` : ""}
    `;

    // 1. Topic Chart
    if (topicMetric === "avgRating") {
      topicRows.sort((a, b) => b.avgRating - a.avgRating || b.count - a.count);
    } else if (topicMetric === "solvedPct") {
      topicRows.sort((a, b) => b.solvedPct - a.solvedPct || b.count - a.count);
    } else {
      topicRows.sort((a, b) => b.count - a.count || a.topic.localeCompare(b.topic));
    }
    const slicedTopics = topicRows.slice(0, topicLimit);
    const maxVal = topicMetric === "avgRating"
      ? RATING_MAX
      : topicMetric === "solvedPct"
        ? 100
        : Math.max(...slicedTopics.map((x) => x.count), 1);

    $("topicChart").innerHTML = slicedTopics.map((r) => {
      const val = topicMetric === "avgRating" ? r.avgRating : topicMetric === "solvedPct" ? r.solvedPct : r.count;
      const pct = Math.max(2, Math.round((val / maxVal) * 100));
      const label = topicMetric === "avgRating" ? `~${r.avgRating}` : topicMetric === "solvedPct" ? `${r.solvedPct}%` : `${r.count}`;
      return `
        <div class="bar-row" data-jump-topic="${escapeHtml(r.topic)}">
          <span class="bar-label" title="${escapeHtml(r.topic)} (${r.count} problems)">${escapeHtml(r.topic)}</span>
          <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div>
          <span class="bar-count">${label}</span>
        </div>
      `;
    }).join("");

    $("topicChart").querySelectorAll("[data-jump-topic]").forEach((el) => {
      el.addEventListener("click", () => {
        selectedTopics.clear();
        excludedTopics.clear();
        selectedTopics.add(el.dataset.jumpTopic);
        renderTopicPills();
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
      { label: "2400–2500 (GM)", lo: 2400, hi: 2500 },
      { label: "2600–2900 (IGM)", lo: 2600, hi: 2900 },
      { label: "3000–3500 (LGM)", lo: 3000, hi: 3500 },
    ];
    const bCounts = buckets.map((b) => dataset.filter((p) => p.cfRating >= b.lo && p.cfRating <= b.hi).length);
    const maxB = Math.max(...bCounts, 1);

    $("ratingChart").innerHTML = buckets.map((b, i) => {
      const cnt = bCounts[i];
      const pct = cnt ? Math.max(2, Math.round((cnt / maxB) * 100)) : 0;
      const share = Math.round((cnt * 100) / dataset.length);
      return `
        <div class="bar-row" data-jump-min="${b.lo}" data-jump-max="${b.hi}">
          <span class="bar-label">${escapeHtml(b.label)}</span>
          <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div>
          <span class="bar-count">${cnt} (${share}%)</span>
        </div>
      `;
    }).join("");

    $("ratingChart").querySelectorAll("[data-jump-min]").forEach((el) => {
      el.addEventListener("click", () => {
        $("minRating").value = el.dataset.jumpMin;
        $("maxRating").value = el.dataset.jumpMax;
        syncRatingUI(true);
        switchTab("problems");
        currentPage = 1;
        renderProblems();
      });
    });

    // 3. Season Trend Chart
    const seasonStats = DATA.seasons.map((s) => {
      const probs = dataset.filter((p) => p.season === s);
      const avg = probs.length ? Math.round(probs.reduce((acc, p) => acc + p.cfRating, 0) / probs.length) : 0;
      return { season: s, count: probs.length, avg };
    });
    const maxSC = Math.max(...seasonStats.map((x) => x.count), 1);

    $("seasonChart").innerHTML = seasonStats.map((st) => {
      const pct = st.count ? Math.max(2, Math.round((st.count / maxSC) * 100)) : 0;
      return `
        <div class="bar-row" data-jump-season="${escapeHtml(st.season)}">
          <span class="bar-label"><strong>${escapeHtml(st.season)}</strong></span>
          <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div>
          <span class="bar-count">${st.count}${st.count ? ` · ~${st.avg}` : ""}</span>
        </div>
      `;
    }).join("");

    $("seasonChart").querySelectorAll("[data-jump-season]").forEach((el) => {
      el.addEventListener("click", () => {
        $("seasonSelect").value = el.dataset.jumpSeason;
        refreshContestOptions();
        switchTab("problems");
        currentPage = 1;
        renderProblems();
      });
    });

    // 4. Season x Region Heatmap Matrix
    const coreRegions = ["Online Prelims", "Amritapuri", "Kanpur", "Chennai", "Kharagpur", "Gwalior-Pune", "Kolkata", "Kolkata-Kanpur", "Asia West / India Final"];
    let maxCellCount = 1;
    const gridData = DATA.seasons.map((s) => {
      const rowProbs = dataset.filter((p) => p.season === s);
      const cells = coreRegions.map((r) => {
        const matches = rowProbs.filter((p) => r === "Online Prelims" ? p.roundType === "Online Prelims" : p.region === r);
        if (matches.length > maxCellCount) maxCellCount = matches.length;
        return { r, matches };
      });
      return { s, rowProbs, cells };
    });

    const headerHtml = `<tr><th>Season</th>${coreRegions.map((r) => `<th>${escapeHtml(r)}</th>`).join("")}<th>Total</th></tr>`;
    const bodyHtml = gridData.map(({ s, rowProbs, cells }) => {
      const tds = cells.map(({ r, matches }) => {
        if (!matches.length) return `<td style="color:var(--text-muted)">—</td>`;
        let label = String(matches.length);
        let alpha = 0.14 + (matches.length / maxCellCount) * 0.42;
        if (matrixMode === "avgRating") {
          const avg = Math.round(matches.reduce((sum, p) => sum + p.cfRating, 0) / matches.length);
          label = `~${avg}`;
          alpha = 0.12 + Math.max(0, Math.min(1, (avg - 800) / 1800)) * 0.45;
        } else if (matrixMode === "upsolved") {
          const done = matches.filter((p) => solvedSet.has(p.id)).length;
          label = `${done}/${matches.length}`;
          alpha = done ? 0.18 + (done / matches.length) * 0.48 : 0.08;
        }
        const bgStyle = matrixMode === "upsolved"
          ? `rgba(16, 185, 129, ${alpha.toFixed(2)})`
          : `rgba(59, 130, 246, ${alpha.toFixed(2)})`;
        return `<td><button class="matrix-cell-btn" style="background:${bgStyle}" data-ms="${escapeHtml(s)}" data-mr="${escapeHtml(r)}">${label}</button></td>`;
      }).join("");
      return `<tr><th>${escapeHtml(s)}</th>${tds}<td><strong>${rowProbs.length}</strong></td></tr>`;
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
        refreshContestOptions();
        switchTab("problems");
        currentPage = 1;
        renderProblems();
      });
    });
  }

  // ---------------------------------------------------------------------------
  // Back to Top & Global Keyboard Shortcuts
  // ---------------------------------------------------------------------------
  window.addEventListener("scroll", () => {
    $("backToTopBtn").hidden = window.scrollY < 420;
  }, { passive: true });
  $("backToTopBtn").addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      const wasDrawer = !$("problemDrawer").hidden;
      closeAllOverlays();
      if (wasDrawer) renderProblems();
      return;
    }

    const tag = (e.target && e.target.tagName) || "";
    const inField = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || e.target?.isContentEditable;

    if (!$("problemDrawer").hidden && !inField) {
      if (e.key === "ArrowLeft") { $("drawerPrevBtn").click(); return; }
      if (e.key === "ArrowRight") { $("drawerNextBtn").click(); return; }
    }

    if (inField || e.ctrlKey || e.metaKey || e.altKey) return;

    if (e.key === "/") {
      e.preventDefault();
      switchTab("problems");
      $("searchInput").focus();
      $("searchInput").select();
    } else if (e.key === "r" || e.key === "R") {
      switchTab("problems");
      pickRandomProblem();
    } else if (e.key === "a" || e.key === "A") {
      switchTab("problems");
      setAdvancedOpen($("advancedFiltersPanel").hidden);
    } else if (e.key === "1") {
      switchTab("problems");
    } else if (e.key === "2") {
      switchTab("contests");
    } else if (e.key === "3") {
      switchTab("cutoffs");
    } else if (e.key === "4") {
      switchTab("progression");
    } else if (e.key === "5") {
      switchTab("analytics");
    } else if (e.key === "6") {
      switchTab("study");
    } else if (e.key === "?") {
      toggleShortcutsModal();
    }
  });

  // ---------------------------------------------------------------------------
  // Tab 6: Study Material & Interactive Number Theory Labs
  // ---------------------------------------------------------------------------
  const STUDY_DATA = window.ICPC_STUDY_DATA || { topics: [] };
  let studyState = readJson(STORAGE_KEY_STUDY, {
    activeTopicId: "basic-number-theory",
    activeModule: "ALL",
    completedLectures: [],
    quizAnswers: {},
  });
  let studySearchQuery = "";
  let studyExpandedSet = new Set([1]);
  let activeLabName = "modexp";
  let sieveLabState = null;

  function saveStudyState() {
    writeJson(STORAGE_KEY_STUDY, studyState);
  }

  function getActiveStudyTopic() {
    const topics = STUDY_DATA.topics || [];
    return topics.find((t) => t.id === studyState.activeTopicId) || topics[0] || null;
  }

  function renderStudyMaterial() {
    const topic = getActiveStudyTopic();
    if (!topic) return;
    $("badgeStudy").textContent = String((STUDY_DATA.topics || []).length);

    // 1. Topic Library Selector Pills
    $("studyTopicsGrid").innerHTML = (STUDY_DATA.topics || []).map((t) => {
      const done = t.lectures.filter((l) => (studyState.completedLectures || []).includes(`${t.id}:${l.order}`)).length;
      const active = t.id === topic.id;
      return `
        <button type="button" class="study-topic-pill ${active ? "active" : ""}" data-study-topic="${escapeHtml(t.id)}">
          <span class="study-topic-name">${escapeHtml(t.title)}</span>
          <span class="study-topic-meta">${done}/${t.lectures.length} lectures · ${escapeHtml(t.totalDuration)}</span>
        </button>`;
    }).join("");
    $("studyTopicsGrid").querySelectorAll("[data-study-topic]").forEach((btn) => {
      btn.addEventListener("click", () => {
        studyState.activeTopicId = btn.dataset.studyTopic;
        studyState.activeModule = "ALL";
        saveStudyState();
        renderStudyMaterial();
      });
    });

    // 2. Hero Card with Progress & Practice Archive CTA
    const completedSet = new Set(studyState.completedLectures || []);
    const doneCount = topic.lectures.filter((l) => completedSet.has(`${topic.id}:${l.order}`)).length;
    const pct = topic.lectures.length ? Math.round((doneCount / topic.lectures.length) * 100) : 0;
    const archiveCount = DATA.problems.filter((p) => p.topics.some((t) => topic.relatedArchiveTopics.includes(t))).length;

    $("studyHeroCard").innerHTML = `
      <div class="study-hero-main">
        <div class="study-hero-badges">
          <span class="badge badge-regional">${escapeHtml(topic.instructor)} CP Course</span>
          <span class="badge">${topic.lectureCount} Lectures</span>
          <span class="badge">${escapeHtml(topic.totalDuration)} Total</span>
        </div>
        <h3>${escapeHtml(topic.title)} — ${escapeHtml(topic.subtitle)}</h3>
        <p>${escapeHtml(topic.overview)}</p>
        <div class="study-hero-actions">
          <a class="btn btn-primary btn-sm" href="${safeUrl(topic.playlistUrl)}" target="_blank" rel="noopener noreferrer">Watch Full YouTube Playlist ↗</a>
          <button type="button" class="btn btn-sm" id="studyPracticeArchiveBtn">Practice ${archiveCount} Matching Archive Problems →</button>
        </div>
      </div>
      <div class="study-hero-progress">
        <div class="study-progress-head">
          <span>Course Mastery</span>
          <strong>${doneCount} / ${topic.lectures.length} (${pct}%)</strong>
        </div>
        <div class="study-progress-bar"><div style="width:${pct}%"></div></div>
        <div class="study-hero-tags">
          ${topic.relatedArchiveTopics.map((t) => `<button type="button" class="topic-chip" data-study-jump-topic="${escapeHtml(t)}">${escapeHtml(t)}</button>`).join("")}
        </div>
      </div>
    `;

    $("studyPracticeArchiveBtn").addEventListener("click", () => {
      selectedTopics = new Set(topic.relatedArchiveTopics.filter((t) => topicFreq[t]));
      excludedTopics.clear();
      topicLogic = "OR";
      document.querySelectorAll("[data-topic-logic]").forEach((b) => b.classList.toggle("active", b.dataset.topicLogic === "OR"));
      renderTopicPills();
      switchTab("problems");
      currentPage = 1;
      renderProblems();
    });

    $("studyHeroCard").querySelectorAll("[data-study-jump-topic]").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectedTopics.clear();
        excludedTopics.clear();
        if (topicFreq[btn.dataset.studyJumpTopic]) selectedTopics.add(btn.dataset.studyJumpTopic);
        renderTopicPills();
        switchTab("problems");
        currentPage = 1;
        renderProblems();
      });
    });

    // 3. Module Filter Pills
    $("studyModulePills").innerHTML = topic.modules.map((m) => {
      const cnt = m.id === "ALL" ? topic.lectures.length : topic.lectures.filter((l) => l.module === m.id).length;
      const active = (studyState.activeModule || "ALL") === m.id;
      return `<button type="button" class="pill-btn ${active ? "active" : ""}" data-study-mod="${escapeHtml(m.id)}">${escapeHtml(m.label)} (${cnt})</button>`;
    }).join("");
    $("studyModulePills").querySelectorAll("[data-study-mod]").forEach((btn) => {
      btn.addEventListener("click", () => {
        studyState.activeModule = btn.dataset.studyMod;
        saveStudyState();
        renderStudyMaterial();
      });
    });

    // 4. Filter Lectures & Render Cards
    const q = studySearchQuery.trim().toLowerCase();
    const filteredLectures = topic.lectures.filter((l) => {
      if ((studyState.activeModule || "ALL") !== "ALL" && l.module !== studyState.activeModule) return false;
      if (!q) return true;
      const hay = [
        l.ep, l.title, l.summary, l.pitfalls, l.complexity,
        ...l.keyPoints, ...l.formulas, ...(l.practice || []).map((x) => x.label),
      ].join(" ").toLowerCase();
      return hay.includes(q);
    });

    if (!filteredLectures.length) {
      $("studyLecturesContainer").innerHTML = `<div class="empty-state">No lectures match "${escapeHtml(studySearchQuery)}". Clear the search or switch modules.</div>`;
    } else {
      const modTitleMap = Object.fromEntries(topic.modules.map((m) => [m.id, m.label]));
      $("studyLecturesContainer").innerHTML = filteredLectures.map((l) => {
        const key = `${topic.id}:${l.order}`;
        const isDone = completedSet.has(key);
        const isExpanded = studyExpandedSet.has(l.order);
        const watchUrl = `https://www.youtube.com/watch?v=${encodeURIComponent(l.videoId)}&list=${encodeURIComponent(topic.playlistId)}`;
        return `
          <article class="lecture-card ${isDone ? "lecture-done" : ""} ${isExpanded ? "lecture-open" : ""}" data-lec-order="${l.order}">
            <div class="lecture-header">
              <label class="lecture-check-wrap" title="Mark lecture as mastered">
                <input type="checkbox" class="lecture-check" data-lec-check="${l.order}" ${isDone ? "checked" : ""} />
              </label>
              <button type="button" class="lecture-toggle-btn" data-lec-toggle="${l.order}" aria-expanded="${isExpanded}">
                <span class="lecture-order">#${l.order}</span>
                <span class="badge lecture-ep">${escapeHtml(l.ep)}</span>
                <span class="lecture-title-main">${escapeHtml(l.title)}</span>
                <span class="lecture-meta-right">
                  <span class="lecture-mod-tag">${escapeHtml(modTitleMap[l.module] || l.module)}</span>
                  <span class="lecture-dur">${escapeHtml(l.duration)}</span>
                  <span class="lecture-chevron">${isExpanded ? "▾" : "▸"}</span>
                </span>
              </button>
              <a class="btn btn-sm btn-ghost lecture-yt-link" href="${safeUrl(watchUrl)}" target="_blank" rel="noopener noreferrer" title="Open video on YouTube">YT ↗</a>
            </div>
            <p class="lecture-summary">${escapeHtml(l.summary)}</p>
            <div class="lecture-body" ${isExpanded ? "" : "hidden"}>
              <div class="lecture-grid">
                <div class="lecture-block">
                  <h4>Key Takeaways &amp; Derivations</h4>
                  <ul class="lecture-points">
                    ${l.keyPoints.map((pt) => `<li>${escapeHtml(pt)}</li>`).join("")}
                  </ul>
                  <div class="lecture-pitfall">
                    <strong>Common Pitfall:</strong> ${escapeHtml(l.pitfalls)}
                  </div>
                </div>
                <div class="lecture-block">
                  <h4>Core Formulas &amp; Complexity</h4>
                  <div class="formula-stack">
                    ${l.formulas.map((f) => `<div class="formula-box"><code>${escapeHtml(f)}</code></div>`).join("")}
                  </div>
                  <div class="lecture-complexity">
                    <span>Complexity:</span> <strong>${escapeHtml(l.complexity)}</strong>
                  </div>
                </div>
              </div>
              <div class="lecture-code-wrap">
                <div class="lecture-code-head">
                  <span>C++ Reference Template (${escapeHtml(l.ep)})</span>
                  <button type="button" class="btn btn-sm btn-ghost copy-code-btn" data-copy-lec="${l.order}">Copy Code</button>
                </div>
                <pre class="lecture-code"><code>${escapeHtml(l.code)}</code></pre>
              </div>
              ${(l.practice && l.practice.length) ? `
                <div class="lecture-practice-row">
                  <span>Practice Problem(s):</span>
                  ${l.practice.map((pr) => `<a class="pill-btn lecture-practice-link" href="${safeUrl(pr.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(pr.label)} ↗</a>`).join("")}
                </div>
              ` : ""}
            </div>
          </article>`;
      }).join("");

      $("studyLecturesContainer").querySelectorAll("[data-lec-toggle]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const ord = Number(btn.dataset.lecToggle);
          if (studyExpandedSet.has(ord)) studyExpandedSet.delete(ord);
          else studyExpandedSet.add(ord);
          renderStudyMaterial();
        });
      });

      $("studyLecturesContainer").querySelectorAll("[data-lec-check]").forEach((chk) => {
        chk.addEventListener("change", () => {
          const key = `${topic.id}:${chk.dataset.lecCheck}`;
          const set = new Set(studyState.completedLectures || []);
          if (chk.checked) set.add(key);
          else set.delete(key);
          studyState.completedLectures = [...set];
          saveStudyState();
          renderStudyMaterial();
        });
      });

      $("studyLecturesContainer").querySelectorAll("[data-copy-lec]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const ord = Number(btn.dataset.copyLec);
          const lec = topic.lectures.find((x) => x.order === ord);
          if (!lec) return;
          navigator.clipboard?.writeText(lec.code).then(() => {
            showToast(`Copied C++ snippet for ${lec.ep}`);
          }).catch(() => {
            showToast("Copy unavailable in this context.");
          });
        });
      });
    }

    renderStudyQuiz(topic);
  }

  function renderStudyQuiz(topic) {
    const box = $("studyQuizSection");
    if (!box || box.hidden) return;
    const answers = studyState.quizAnswers || {};
    let correct = 0;
    let answered = 0;
    topic.quiz.forEach((q) => {
      if (answers[q.id] !== undefined) {
        answered++;
        if (answers[q.id] === q.answer) correct++;
      }
    });
    box.innerHTML = `
      <div class="study-quiz-head">
        <div>
          <h3>Self-Check Concept Quiz</h3>
          <p class="lab-hint">Verify edge cases from EP 11 &amp; EP 47–66 (${answered}/${topic.quiz.length} answered · ${correct} correct).</p>
        </div>
        <button type="button" class="btn btn-sm btn-ghost" id="studyQuizResetBtn">Reset Quiz</button>
      </div>
      <div class="study-quiz-grid">
        ${topic.quiz.map((q, qi) => {
          const picked = answers[q.id];
          const hasPicked = picked !== undefined;
          return `
            <div class="quiz-item">
              <div class="quiz-q-top">
                <span class="badge">${escapeHtml(q.ep)}</span>
                <strong>Q${qi + 1}. ${escapeHtml(q.question)}</strong>
              </div>
              <div class="quiz-options">
                ${q.options.map((opt, oi) => {
                  let cls = "quiz-opt";
                  if (hasPicked) {
                    if (oi === q.answer) cls += " quiz-opt-correct";
                    else if (oi === picked) cls += " quiz-opt-wrong";
                  }
                  return `<button type="button" class="${cls}" data-quiz-id="${escapeHtml(q.id)}" data-quiz-opt="${oi}">${escapeHtml(opt)}</button>`;
                }).join("")}
              </div>
              ${hasPicked ? `<div class="quiz-expl ${picked === q.answer ? "ok" : "bad"}">${escapeHtml(q.explanation)}</div>` : ""}
            </div>`;
        }).join("")}
      </div>
    `;
    box.querySelector("#studyQuizResetBtn")?.addEventListener("click", () => {
      studyState.quizAnswers = {};
      saveStudyState();
      renderStudyQuiz(topic);
    });
    box.querySelectorAll("[data-quiz-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        studyState.quizAnswers = { ...(studyState.quizAnswers || {}), [btn.dataset.quizId]: Number(btn.dataset.quizOpt) };
        saveStudyState();
        renderStudyQuiz(topic);
      });
    });
  }

  // ---- Interactive Number Theory Labs Helpers ----
  function bigGcd(a, b) {
    a = a < 0n ? -a : a;
    b = b < 0n ? -b : b;
    while (b !== 0n) {
      const t = a % b;
      a = b;
      b = t;
    }
    return a;
  }

  function bigExtGcd(a, b) {
    if (b === 0n) return { g: a, x: 1n, y: 0n };
    const sub = bigExtGcd(b, a % b);
    return { g: sub.g, x: sub.y, y: sub.x - (a / b) * sub.y };
  }

  function bigModPow(base, exp, mod) {
    if (mod <= 1n) return 0n;
    let res = 1n;
    let a = ((base % mod) + mod) % mod;
    let b = exp;
    while (b > 0n) {
      if (b & 1n) res = (res * a) % mod;
      a = (a * a) % mod;
      b >>= 1n;
    }
    return res;
  }

  function bigIsPrime(n) {
    if (n < 2n) return false;
    if (n === 2n || n === 3n) return true;
    if (n % 2n === 0n || n % 3n === 0n) return false;
    for (let i = 5n; i * i <= n; i += 6n) {
      if (n % i === 0n || n % (i + 2n) === 0n) return false;
    }
    return true;
  }

  function bigTotient(n) {
    if (n <= 0n) return 0n;
    let res = n;
    let temp = n;
    for (let i = 2n; i * i <= temp; i++) {
      if (temp % i === 0n) {
        while (temp % i === 0n) temp /= i;
        res -= res / i;
      }
    }
    if (temp > 1n) res -= res / temp;
    return res;
  }

  function updateLabModExp() {
    let a = BigInt(Math.max(0, Math.floor(Number($("labModA").value) || 0)));
    let b = BigInt(Math.max(0, Math.floor(Number($("labModB").value) || 0)));
    let m = BigInt(Math.max(2, Math.floor(Number($("labModM").value) || 2)));
    const powVal = bigModPow(a, b, m);
    const g = bigGcd(a, m);
    const phi = m <= 1000000000000n ? bigTotient(m) : null;
    const isP = m <= 1000000000000n ? bigIsPrime(m) : false;

    let invText = "Does not exist (gcd ≠ 1)";
    if (g === 1n) {
      const eg = bigExtGcd(((a % m) + m) % m, m);
      const inv = ((eg.x % m) + m) % m;
      invText = `${inv} (${isP ? "Fermat a^(M−2) & ExtGCD" : "ExtGCD"})`;
    }

    $("labModSummary").innerHTML = `
      <div class="lab-stat"><span>aᵇ mod M</span><strong>${powVal}</strong></div>
      <div class="lab-stat"><span>gcd(a, M)</span><strong>${g}</strong></div>
      <div class="lab-stat"><span>φ(M) (ETF)</span><strong>${phi !== null ? phi : "Large M"} ${isP ? "(Prime)" : ""}</strong></div>
      <div class="lab-stat"><span>a⁻¹ mod M (MMI)</span><strong>${invText}</strong></div>
    `;

    // Trace loop up to 54 bits
    const rows = [];
    let curA = ((a % m) + m) % m;
    let remB = b;
    let ans = 1n % m;
    let bitIdx = 0;
    if (remB === 0n) {
      rows.push({ bitIdx: 0, bit: 0, curA, used: false, ans });
    } else {
      while (remB > 0n && bitIdx < 60) {
        const bit = Number(remB & 1n);
        if (bit) ans = (ans * curA) % m;
        rows.push({ bitIdx, bit, curA, used: bit === 1, ans });
        curA = (curA * curA) % m;
        remB >>= 1n;
        bitIdx++;
      }
    }
    $("labModTrace").innerHTML = `
      <table class="lab-trace-table">
        <thead><tr><th>Bit k (2ᵏ)</th><th>(b &gt;&gt; k) &amp; 1</th><th>a^(2ᵏ) mod M</th><th>Action</th><th>Running ans</th></tr></thead>
        <tbody>
          ${rows.map((r) => `
            <tr class="${r.used ? "trace-hit" : ""}">
              <td>2^${r.bitIdx}</td>
              <td><code>${r.bit}</code></td>
              <td><code>${r.curA}</code></td>
              <td>${r.used ? "Multiply ans" : "Skip"}</td>
              <td><strong>${r.ans}</strong></td>
            </tr>`).join("")}
        </tbody>
      </table>
    `;
  }

  function updateLabNcr() {
    const n = Math.max(0, Math.min(1000, Math.floor(Number($("labNcrN").value) || 0)));
    const r = Math.max(0, Math.min(1000, Math.floor(Number($("labNcrR").value) || 0)));
    const p = BigInt(Math.max(2, Math.floor(Number($("labNcrP").value) || 2)));
    const out = $("labNcrOutput");
    if (r > n) {
      out.innerHTML = `<div class="lab-stat"><span>C(${n}, ${r}) mod ${p}</span><strong>0 (since r &gt; n)</strong></div>`;
      return;
    }
    let num = 1n, denR = 1n, denNR = 1n;
    for (let i = 1; i <= n; i++) {
      num = (num * BigInt(i)) % p;
      if (i === r) denR = num;
      if (i === n - r) denNR = num;
    }
    const den = (denR * denNR) % p;
    const g = bigGcd(den, p);
    if (g !== 1n) {
      out.innerHTML = `<div class="lab-stat"><span>Error</span><strong>den = ${den} is not coprime to M = ${p} (use prime M or Lucas/CRT)</strong></div>`;
      return;
    }
    const isP = bigIsPrime(p);
    const invDen = isP ? bigModPow(den, p - 2n, p) : ((bigExtGcd(den, p).x % p) + p) % p;
    const ans = (num * invDen) % p;
    out.innerHTML = `
      <div class="lab-result-grid">
        <div class="lab-stat"><span>${n}! mod ${p}</span><strong>${num}</strong></div>
        <div class="lab-stat"><span>den = (${r}!·${n - r}!) mod ${p}</span><strong>${den}</strong></div>
        <div class="lab-stat"><span>den⁻¹ mod ${p}</span><strong>${invDen}</strong></div>
        <div class="lab-stat"><span>C(${n}, ${r}) mod ${p}</span><strong>${ans}</strong></div>
      </div>
      <div class="formula-box"><code>C(${n}, ${r}) = ${num} × ${invDen} ≡ ${ans} (mod ${p})</code></div>
    `;
  }

  function updateLabBits() {
    let x = Math.max(0, Math.min(65535, Math.floor(Number($("labBitX").value) || 0)));
    let y = Math.max(0, Math.min(65535, Math.floor(Number($("labBitY").value) || 0)));
    let bi = Math.max(0, Math.min(15, Math.floor(Number($("labBitI").value) || 0)));
    $("labBitX").value = x;

    const strip = [];
    let pop = 0;
    for (let pos = 15; pos >= 0; pos--) {
      const bit = (x >> pos) & 1;
      if (bit) pop++;
      strip.push(`
        <button type="button" class="bit-cell ${bit ? "bit-on" : ""} ${pos === bi ? "bit-target" : ""}" data-bit-pos="${pos}" title="Bit ${pos} (2^${pos} = ${1 << pos})">
          <span class="bit-idx">${pos}</span>
          <strong class="bit-val">${bit}</strong>
        </button>`);
    }
    $("labBitStrip").innerHTML = strip.join("");
    $("labBitStrip").querySelectorAll("[data-bit-pos]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const pos = Number(btn.dataset.bitPos);
        $("labBitX").value = x ^ (1 << pos);
        $("labBitI").value = pos;
        updateLabBits();
      });
    });

    const isPow2 = x > 0 && (x & (x - 1)) === 0;
    const binStr = x.toString(2).padStart(16, "0").replace(/(.{4})/g, "$1 ").trim();
    $("labBitStats").innerHTML = `
      <div class="lab-stat"><span>Binary (16-bit)</span><strong><code>${binStr}</code></strong></div>
      <div class="lab-stat"><span>Hex / Popcount</span><strong>0x${x.toString(16).toUpperCase().padStart(4, "0")} · ${pop} set bits</strong></div>
      <div class="lab-stat"><span>Parity / Power of 2</span><strong>${(x & 1) ? "Odd" : "Even"} · ${isPow2 ? "Yes (2^k)" : "No"}</strong></div>
      <div class="lab-stat"><span>X &amp; Y / X | Y / X ^ Y</span><strong>${x & y} / ${x | y} / ${x ^ y}</strong></div>
    `;

    // ASCII Case Flipper
    const rawCh = ($("labAsciiChar").value || "A").charAt(0);
    const code = rawCh.charCodeAt(0);
    const lowerCh = String.fromCharCode(code | 32);
    const upperCh = String.fromCharCode(code & ~32);
    const togCh = String.fromCharCode(code ^ 32);
    $("labAsciiResult").innerHTML = `
      <code>'${escapeHtml(rawCh)}' (${code} = ${code.toString(2).padStart(8, "0")})</code> →
      Lower: <strong>'${escapeHtml(lowerCh)}'</strong> (<code>c | ' '</code>) ·
      Upper: <strong>'${escapeHtml(upperCh)}'</strong> (<code>c &amp; '_'</code>) ·
      Toggle: <strong>'${escapeHtml(togCh)}'</strong> (<code>c ^ 32</code>)
    `;

    // Subset Bitmask Grid {A, B, C, D}
    const items = ["A", "B", "C", "D"];
    const selMask = Number($("labSubMask").value) || 0;
    $("labSubMaskVal").textContent = `${selMask} (${selMask.toString(2).padStart(4, "0")}₂)`;
    const cards = [];
    for (let mask = 0; mask < 16; mask++) {
      const sub = items.filter((_, idx) => (mask >> idx) & 1);
      cards.push(`
        <button type="button" class="subset-card ${mask === selMask ? "active" : ""}" data-sub-mask="${mask}">
          <code>${mask.toString(2).padStart(4, "0")}</code>
          <span>{${sub.length ? sub.join(", ") : "∅"}}</span>
        </button>`);
    }
    $("labSubsetGrid").innerHTML = cards.join("");
    $("labSubsetGrid").querySelectorAll("[data-sub-mask]").forEach((btn) => {
      btn.addEventListener("click", () => {
        $("labSubMask").value = btn.dataset.subMask;
        updateLabBits();
      });
    });
  }

  function initSieveState(limit) {
    const N = Math.max(10, Math.min(100, limit));
    sieveLabState = {
      limit: N,
      isPrime: Array(N + 1).fill(true),
      lpf: Array(N + 1).fill(0),
      hpf: Array(N + 1).fill(0),
      nextCand: 2,
      lastPrime: null,
      lastCrossed: new Set(),
      done: false,
    };
    sieveLabState.isPrime[0] = false;
    sieveLabState.isPrime[1] = false;
    sieveLabState.lpf[1] = 1;
    sieveLabState.hpf[1] = 1;
  }

  function stepSievePrime() {
    if (!sieveLabState) initSieveState(Number($("labSieveN").value) || 60);
    const st = sieveLabState;
    if (st.done) return false;
    while (st.nextCand <= st.limit && !st.isPrime[st.nextCand]) st.nextCand++;
    if (st.nextCand > st.limit) {
      st.done = true;
      return false;
    }
    const p = st.nextCand;
    st.lastPrime = p;
    st.lastCrossed = new Set();
    for (let j = p; j <= st.limit; j += p) {
      if (st.lpf[j] === 0) st.lpf[j] = p;
      st.hpf[j] = p;
      if (j !== p && st.isPrime[j]) {
        st.isPrime[j] = false;
        st.lastCrossed.add(j);
      }
    }
    st.nextCand++;
    // Check if any unmarked prime > p has p'*p' <= limit or remains unmarked
    let rem = false;
    for (let k = st.nextCand; k <= st.limit; k++) {
      if (st.isPrime[k] && k * k <= st.limit) { rem = true; break; }
    }
    if (!rem) {
      for (let k = st.nextCand; k <= st.limit; k++) {
        if (st.isPrime[k]) {
          for (let j = k; j <= st.limit; j += k) {
            if (st.lpf[j] === 0) st.lpf[j] = k;
            st.hpf[j] = k;
          }
        }
      }
      st.done = true;
    }
    return true;
  }

  function renderSieveGrid() {
    if (!sieveLabState) initSieveState(Number($("labSieveN").value) || 60);
    const st = sieveLabState;
    const primes = [];
    for (let i = 2; i <= st.limit; i++) if (st.isPrime[i]) primes.push(i);
    $("labSieveStatus").innerHTML = st.done
      ? `Sieve complete up to <strong>${st.limit}</strong>: <strong>${primes.length}</strong> primes found.`
      : (st.lastPrime
        ? `Processed prime <strong>${st.lastPrime}</strong> (crossed ${st.lastCrossed.size} multiples, updated LPF/HPF). Click "Step Next Prime" to continue.`
        : `Ready to sieve up to <strong>${st.limit}</strong>. Click "Step Next Prime" or "Run Full Sieve".`);

    const cells = [];
    for (let i = 2; i <= st.limit; i++) {
      let cls = "sieve-cell";
      if (!st.isPrime[i]) cls += " sieve-comp";
      else if (st.done || (st.lastPrime && i <= st.lastPrime)) cls += " sieve-prime";
      if (i === st.lastPrime) cls += " sieve-active-p";
      if (st.lastCrossed.has(i)) cls += " sieve-just-crossed";
      const sub = st.lpf[i] ? `${st.lpf[i]}/${st.hpf[i]}` : "·";
      cells.push(`
        <button type="button" class="${cls}" data-sieve-num="${i}" title="Num ${i} | LPF=${st.lpf[i] || '?'} | HPF=${st.hpf[i] || '?'} (click to factorize)">
          <strong>${i}</strong>
          <span>${sub}</span>
        </button>`);
    }
    $("labSieveGrid").innerHTML = cells.join("");
    $("labSieveGrid").querySelectorAll("[data-sieve-num]").forEach((btn) => {
      btn.addEventListener("click", () => {
        $("labFactX").value = btn.dataset.sieveNum;
        updateLabFactorizer();
      });
    });
  }

  function updateLabFactorizer() {
    let x = Math.max(1, Math.min(1000000000, Math.floor(Number($("labFactX").value) || 1)));
    $("labFactX").value = x;
    if (x === 1) {
      $("labFactOutput").innerHTML = `
        <div class="lab-result-grid">
          <div class="lab-stat"><span>Classification</span><strong>Unit (Neither prime nor composite)</strong></div>
          <div class="lab-stat"><span>τ(1) / σ(1) / φ(1)</span><strong>1 / 1 / 1</strong></div>
        </div>`;
      return;
    }
    let tmp = x;
    const factors = [];
    for (let i = 2; i * i <= tmp; i++) {
      if (tmp % i === 0) {
        let e = 0;
        while (tmp % i === 0) { e++; tmp /= i; }
        factors.push({ p: i, e });
      }
    }
    if (tmp > 1) factors.push({ p: tmp, e: 1 });

    let tau = 1;
    let sigma = 1n;
    let phi = BigInt(x);
    for (const { p, e } of factors) {
      tau *= (e + 1);
      const bp = BigInt(p);
      sigma *= (bp ** BigInt(e + 1) - 1n) / (bp - 1n);
      phi -= phi / bp;
    }
    const isP = factors.length === 1 && factors[0].e === 1;
    const pfStr = factors.map(({ p, e }) => (e > 1 ? `${p}^${e}` : `${p}`)).join(" × ");

    // Enumerate divisors up to sqrt(x)
    const small = [], large = [];
    for (let i = 1; i * i <= x; i++) {
      if (x % i === 0) {
        small.push(i);
        if (x / i !== i) large.push(x / i);
      }
    }
    const divs = [...small, ...large.reverse()];
    const divPreview = divs.length <= 48
      ? divs.join(", ")
      : `${divs.slice(0, 24).join(", ")} … ${divs.slice(-12).join(", ")}`;

    $("labFactOutput").innerHTML = `
      <div class="lab-result-grid">
        <div class="lab-stat"><span>Prime Factorization</span><strong><code>${pfStr}</code> ${isP ? "(PRIME)" : ""}</strong></div>
        <div class="lab-stat"><span>Divisor Count τ(${x})</span><strong>${tau}</strong></div>
        <div class="lab-stat"><span>Sum of Divisors σ(${x})</span><strong>${sigma}</strong></div>
        <div class="lab-stat"><span>Euler Totient φ(${x})</span><strong>${phi}</strong></div>
      </div>
      <div class="lab-divs-box">
        <span>All ${divs.length} Divisors:</span>
        <code>${divPreview}</code>
      </div>
    `;
  }

  function updateLabGcdPie() {
    // Part A: Euclid GCD
    const a0 = BigInt(Math.max(0, Math.floor(Number($("labGcdA").value) || 0)));
    const b0 = BigInt(Math.max(0, Math.floor(Number($("labGcdB").value) || 0)));
    const steps = [];
    let a = a0, b = b0;
    while (b !== 0n && steps.length < 40) {
      steps.push({ a, b, q: a / b, r: a % b });
      const nxt = a % b;
      a = b;
      b = nxt;
    }
    const g = a;
    const lcm = (a0 === 0n || b0 === 0n) ? 0n : (a0 / g) * b0;
    const eg = bigExtGcd(a0, b0);

    $("labGcdOutput").innerHTML = `
      <div class="lab-result-grid">
        <div class="lab-stat"><span>gcd(${a0}, ${b0})</span><strong>${g}</strong></div>
        <div class="lab-stat"><span>lcm(${a0}, ${b0})</span><strong>${lcm}</strong></div>
        <div class="lab-stat"><span>Reduced Fraction</span><strong>${g > 0n ? `${a0 / g} / ${b0 / g}` : "N/A"}</strong></div>
        <div class="lab-stat"><span>Bézout Identity</span><strong>${a0}·(${eg.x}) + ${b0}·(${eg.y}) = ${eg.g}</strong></div>
      </div>
      <div class="lab-trace-table-wrap">
        <table class="lab-trace-table">
          <thead><tr><th>Step</th><th>State gcd(a, b)</th><th>Division a = q·b + r</th><th>Next Call</th></tr></thead>
          <tbody>
            ${steps.map((s, idx) => `
              <tr>
                <td>#${idx + 1}</td>
                <td><code>gcd(${s.a}, ${s.b})</code></td>
                <td><code>${s.a} = ${s.q} × ${s.b} + ${s.r}</code></td>
                <td><code>gcd(${s.b}, ${s.r})</code></td>
              </tr>`).join("")}
            <tr class="trace-hit"><td>Base</td><td><code>gcd(${g}, 0)</code></td><td colspan="2"><strong>Returns ${g}</strong></td></tr>
          </tbody>
        </table>
      </div>
    `;

    // Part B: Inclusion-Exclusion (PIE)
    const N = BigInt(Math.max(1, Math.floor(Number($("labPieN").value) || 1)));
    const rawDivs = ($("labPieDivs").value || "2,3,5")
      .split(",")
      .map((s) => Math.floor(Number(s.trim())))
      .filter((n) => Number.isFinite(n) && n >= 1);
    const divs = [...new Set(rawDivs)].slice(0, 4).map((d) => BigInt(d));
    if (!divs.length) {
      $("labPieOutput").innerHTML = `<div class="empty-state">Enter 1 to 4 positive integers separated by commas.</div>`;
      return;
    }
    const k = divs.length;
    const totalMasks = 1 << k;
    let total = 0n;
    const termRows = [];
    for (let mask = 1; mask < totalMasks; mask++) {
      const sub = [];
      let subLcm = 1n;
      let bits = 0;
      for (let i = 0; i < k; i++) {
        if ((mask >> i) & 1) {
          bits++;
          sub.push(divs[i]);
          subLcm = (subLcm / bigGcd(subLcm, divs[i])) * divs[i];
        }
      }
      const cnt = N / subLcm;
      const sign = (bits % 2 === 1) ? 1n : -1n;
      total += sign * cnt;
      termRows.push({ sign: bits % 2 === 1 ? "+" : "−", sub: sub.join(", "), subLcm, cnt, signed: sign * cnt });
    }
    $("labPieOutput").innerHTML = `
      <div class="lab-result-grid">
        <div class="lab-stat"><span>Multiples in [1, ${N}]</span><strong>${total}</strong></div>
        <div class="lab-stat"><span>Coprime / Not Divisible</span><strong>${N - total}</strong></div>
      </div>
      <div class="lab-trace-table-wrap">
        <table class="lab-trace-table">
          <thead><tr><th>Sign</th><th>Subset</th><th>LCM(Subset)</th><th>⌊N / LCM⌋</th></tr></thead>
          <tbody>
            ${termRows.map((t) => `
              <tr class="${t.sign === "+" ? "trace-hit" : ""}">
                <td><strong>${t.sign}</strong></td>
                <td><code>{${t.sub}}</code></td>
                <td><code>${t.subLcm}</code></td>
                <td><strong>${t.signed}</strong></td>
              </tr>`).join("")}
          </tbody>
        </table>
      </div>
    `;
  }

  function wireStudyMaterialControls() {
    // Lab tabs
    document.querySelectorAll(".lab-tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeLabName = btn.dataset.lab;
        document.querySelectorAll(".lab-tab-btn").forEach((b) => b.classList.toggle("active", b.dataset.lab === activeLabName));
        document.querySelectorAll(".lab-panel").forEach((p) => p.classList.toggle("active", p.id === `lab-${activeLabName}`));
      });
    });

    // Lab 1 bindings
    ["labModA", "labModB", "labModM"].forEach((id) => $(id).addEventListener("input", updateLabModExp));
    document.querySelectorAll(".lab-mod-preset").forEach((btn) => {
      btn.addEventListener("click", () => {
        $("labModM").value = btn.dataset.m;
        updateLabModExp();
      });
    });
    ["labNcrN", "labNcrR", "labNcrP"].forEach((id) => $(id).addEventListener("input", updateLabNcr));

    // Lab 2 bindings
    ["labBitX", "labBitY", "labBitI", "labAsciiChar", "labSubMask"].forEach((id) => $(id).addEventListener("input", updateLabBits));
    $("labBitSetBtn").addEventListener("click", () => {
      const x = Number($("labBitX").value) || 0;
      const i = Math.max(0, Math.min(15, Number($("labBitI").value) || 0));
      $("labBitX").value = x | (1 << i);
      updateLabBits();
    });
    $("labBitUnsetBtn").addEventListener("click", () => {
      const x = Number($("labBitX").value) || 0;
      const i = Math.max(0, Math.min(15, Number($("labBitI").value) || 0));
      $("labBitX").value = x & ~(1 << i);
      updateLabBits();
    });
    $("labBitToggleBtn").addEventListener("click", () => {
      const x = Number($("labBitX").value) || 0;
      const i = Math.max(0, Math.min(15, Number($("labBitI").value) || 0));
      $("labBitX").value = x ^ (1 << i);
      updateLabBits();
    });
    $("labBitClearLsbBtn").addEventListener("click", () => {
      const x = Number($("labBitX").value) || 0;
      const i = Math.max(0, Math.min(15, Number($("labBitI").value) || 0));
      $("labBitX").value = x & ~((1 << (i + 1)) - 1);
      updateLabBits();
    });
    $("labBitClearMsbBtn").addEventListener("click", () => {
      const x = Number($("labBitX").value) || 0;
      const i = Math.max(0, Math.min(15, Number($("labBitI").value) || 0));
      $("labBitX").value = x & ((1 << (i + 1)) - 1);
      updateLabBits();
    });

    // Lab 3 bindings
    $("labSieveN").addEventListener("change", () => {
      initSieveState(Number($("labSieveN").value) || 60);
      renderSieveGrid();
    });
    $("labSieveStepBtn").addEventListener("click", () => {
      stepSievePrime();
      renderSieveGrid();
    });
    $("labSieveAllBtn").addEventListener("click", () => {
      while (stepSievePrime()) {}
      renderSieveGrid();
    });
    $("labSieveResetBtn").addEventListener("click", () => {
      initSieveState(Number($("labSieveN").value) || 60);
      renderSieveGrid();
    });
    $("labFactX").addEventListener("input", updateLabFactorizer);

    // Lab 4 bindings
    ["labGcdA", "labGcdB", "labPieN", "labPieDivs"].forEach((id) => $(id).addEventListener("input", updateLabGcdPie));

    // Lecture Search & Expand/Collapse & Quiz
    $("studySearchInput").addEventListener("input", (e) => {
      studySearchQuery = e.target.value;
      $("clearStudySearchBtn").hidden = !studySearchQuery;
      renderStudyMaterial();
    });
    $("clearStudySearchBtn").addEventListener("click", () => {
      studySearchQuery = "";
      $("studySearchInput").value = "";
      $("clearStudySearchBtn").hidden = true;
      renderStudyMaterial();
    });
    $("studyExpandAllBtn").addEventListener("click", () => {
      const topic = getActiveStudyTopic();
      if (topic) topic.lectures.forEach((l) => studyExpandedSet.add(l.order));
      renderStudyMaterial();
    });
    $("studyCollapseAllBtn").addEventListener("click", () => {
      studyExpandedSet.clear();
      renderStudyMaterial();
    });
    $("studyQuizToggleBtn").addEventListener("click", () => {
      const box = $("studyQuizSection");
      box.hidden = !box.hidden;
      $("studyQuizToggleBtn").textContent = box.hidden ? "Self-Check Quiz (6)" : "Hide Quiz";
      if (!box.hidden) {
        const topic = getActiveStudyTopic();
        if (topic) renderStudyQuiz(topic);
      }
    });

    // Initial render of interactive lab widgets
    updateLabModExp();
    updateLabNcr();
    updateLabBits();
    initSieveState(Number($("labSieveN").value) || 60);
    while (stepSievePrime()) {}
    renderSieveGrid();
    updateLabFactorizer();
    updateLabGcdPie();
  }

  // ---------------------------------------------------------------------------
  // Initial Boot
  // ---------------------------------------------------------------------------
  renderColumnsChecklist();
  renderSavedPresets();
  syncViewButtons();
  syncCutoffViewButtons();
  renderTopicPills();
  const hydrated = hydrateFromHash();
  if (!hydrated) renderProblems();
  renderContests();
  renderCutoffs();
  renderProgression();
  renderAnalytics();
  wireStudyMaterialControls();
  renderStudyMaterial();
})();
