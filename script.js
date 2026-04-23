/* =============================================================================
   script.js — Cape Clash
   -----------------------------------------------------------------------------
   Single entry point for all app behavior:
     - Tab switching (Compare / How to Use / About)
     - Populating the two character dropdowns from window.CAPE_HEROES
     - Running the side-by-side comparison and drawing the bar chart
     - Random matchup, swap, save, clear-favorites actions
     - localStorage persistence for saved matchups

   Wrapped in an IIFE to keep our helpers out of the global namespace.
   ============================================================================= */

(function () {
  "use strict";

  // ---------------------------------------------------------------------------
  // Guard: the data file must be loaded first. If not, tell the user directly
  // rather than letting the page silently break.
  // ---------------------------------------------------------------------------
  if (!window.CAPE_HEROES || !Array.isArray(window.CAPE_HEROES) || window.CAPE_HEROES.length === 0) {
    console.error("[CapeClash] data/heroes.js did not populate window.CAPE_HEROES.");
    document.body.insertAdjacentHTML(
      "afterbegin",
      "<div style='background:#e63946;color:#fff;padding:14px;text-align:center;'>Character data failed to load. Make sure data/heroes.js is present.</div>"
    );
    return;
  }

  // ---------------------------------------------------------------------------
  // Stats config — the single source of truth for which stats to compare and
  // how to interpret them. Add a row here to add a new bar to every matchup.
  //   label           — shown on the row
  //   key             — matches a field on character.stats
  //   note            — friendly hint shown on the right
  //   lowerIsBetter   — if true, the bar-render flips so the winner reads long
  //   format          — optional custom value formatter (defaults to toString)
  // ---------------------------------------------------------------------------
  const STATS_CONFIG = [
    { label: "Strength",          key: "strength",          note: "Raw physical power (1–100)" },
    { label: "Speed",             key: "speed",             note: "Top speed + reaction (1–100)" },
    { label: "Intelligence",      key: "intelligence",      note: "Tactical + scientific IQ (1–100)" },
    { label: "Durability",        key: "durability",        note: "Damage resistance (1–100)" },
    { label: "Energy Projection", key: "energyProjection",  note: "Ranged / elemental output (1–100)" },
    { label: "Combat Skill",      key: "combatSkill",       note: "Martial training (1–100)" },
    { label: "Battles Won",       key: "battlesWon",        note: "Confirmed career wins" },
    { label: "Battles Lost",      key: "battlesLost",       note: "Career losses (lower is better)", lowerIsBetter: true },
    { label: "Team-Ups",          key: "teamUps",           note: "Distinct allies" },
  ];

  const FAVORITES_KEY = "capeclash_favorites_v1";

  // ---------------------------------------------------------------------------
  // DOM handles — resolved once, reused everywhere.
  // ---------------------------------------------------------------------------
  const $ = (id) => document.getElementById(id);
  const selA          = $("char-a");
  const selB          = $("char-b");
  const prevA         = $("char-a-preview");
  const prevB         = $("char-b-preview");
  const compareBtn    = $("compare-btn");
  const randomBtn     = $("random-btn");
  const swapBtn       = $("swap-btn");
  const saveBtn       = $("save-btn");
  const results       = $("results");
  const verdictEl     = $("verdict");
  const statGrid      = $("stat-grid");
  const emptyHint     = $("empty-hint");
  const favSection    = $("favorites-section");
  const favList       = $("favorites-list");
  const clearFavsBtn  = $("clear-favorites");

  // ---------------------------------------------------------------------------
  // Utility: find a character by its id.
  // ---------------------------------------------------------------------------
  function findCharacter(id) {
    return window.CAPE_HEROES.find((c) => c.id === id) || null;
  }

  // Friendly alignment label.
  function alignmentLabel(alignment) {
    if (alignment === "hero")      return "Hero";
    if (alignment === "anti-hero") return "Anti-Hero";
    if (alignment === "villain")   return "Villain";
    return alignment;
  }

  // ---------------------------------------------------------------------------
  // Populate a <select> with all characters, grouped by alignment. Keeping the
  // dropdown grouped makes it easier to skim a long list.
  // ---------------------------------------------------------------------------
  function populateSelect(selectEl, placeholder) {
    selectEl.innerHTML = "";
    const placeholderOpt = document.createElement("option");
    placeholderOpt.value = "";
    placeholderOpt.textContent = placeholder;
    selectEl.appendChild(placeholderOpt);

    const groups = {
      "hero":      { label: "Heroes",      items: [] },
      "anti-hero": { label: "Anti-Heroes", items: [] },
      "villain":   { label: "Villains",    items: [] },
    };
    window.CAPE_HEROES.forEach((c) => {
      if (!groups[c.alignment]) {
        // Unknown alignment — fall back to a generic group so nothing disappears.
        groups[c.alignment] = { label: c.alignment, items: [] };
      }
      groups[c.alignment].items.push(c);
    });

    Object.keys(groups).forEach((key) => {
      const group = groups[key];
      if (group.items.length === 0) return;
      const og = document.createElement("optgroup");
      og.label = group.label;
      // Sort alphabetically within each group.
      group.items
        .slice()
        .sort((x, y) => x.name.localeCompare(y.name))
        .forEach((c) => {
          const opt = document.createElement("option");
          opt.value = c.id;
          opt.textContent = `${c.emoji || ""}  ${c.name}`.trim();
          og.appendChild(opt);
        });
      selectEl.appendChild(og);
    });
  }

  // ---------------------------------------------------------------------------
  // Render the preview panel shown under a picker: emoji, name, alias,
  // alignment pill, color swatch, and tagline.
  // ---------------------------------------------------------------------------
  function renderPreview(previewEl, character) {
    if (!character) {
      previewEl.innerHTML = "";
      previewEl.style.background = "transparent";
      return;
    }
    previewEl.style.background = character.color + "1a"; // soft tint
    previewEl.innerHTML =
      `<div class="char-line">
        <span class="emoji">${character.emoji || ""}</span>
        <span class="swatch" style="background:${character.color}"></span>
        <span>${character.name}</span>
        <span class="alignment-pill ${character.alignment}">${alignmentLabel(character.alignment)}</span>
      </div>
      <div class="tag-line">${character.alias} · ${character.origin}</div>
      <div class="tag-line">"${character.tagline}"</div>`;
  }

  // ---------------------------------------------------------------------------
  // Render a single stat row: left value, bar chart, right value.
  // The bar widths encode who's ahead — the longer half is always the winner.
  // For lowerIsBetter stats we invert the weighting so the visual rule still
  // holds: longer bar = winner.
  // ---------------------------------------------------------------------------
  function renderStatRow(config, charA, charB) {
    const a = Number(charA.stats[config.key] ?? 0);
    const b = Number(charB.stats[config.key] ?? 0);

    let aWinning = config.lowerIsBetter ? a < b : a > b;
    let bWinning = config.lowerIsBetter ? b < a : b > a;
    // tie → neither winning

    // Compute bar widths. We want the winner's bar to be visibly longer. Scale
    // each side to a 0–50% width (since each fill starts from the midline).
    let aWeight, bWeight;
    if (config.lowerIsBetter) {
      // Flip: smaller value → longer bar. We add 1 to avoid /0.
      const aInv = 1 / (a + 1);
      const bInv = 1 / (b + 1);
      const total = aInv + bInv;
      aWeight = (aInv / total) * 100;
      bWeight = (bInv / total) * 100;
    } else {
      // Standard: larger value → longer bar. Handle negatives by shifting.
      const shift = Math.max(0, -Math.min(a, b)) + 1;
      const aShift = a + shift;
      const bShift = b + shift;
      const total = aShift + bShift;
      aWeight = total > 0 ? (aShift / total) * 100 : 50;
      bWeight = total > 0 ? (bShift / total) * 100 : 50;
    }

    // Each fill gets half the row — its width within that half is its weight.
    const aWidthPct = Math.max(0, Math.min(50, aWeight / 2));
    const bWidthPct = Math.max(0, Math.min(50, bWeight / 2));

    const valAClass = aWinning ? "winner" : (bWinning ? "loser" : "");
    const valBClass = bWinning ? "winner" : (aWinning ? "loser" : "");

    const row = document.createElement("div");
    row.className = "stat-row";
    row.innerHTML = `
      <div class="stat-name">
        <span class="category">${config.label}</span>
        <span class="note">${config.note}</span>
      </div>
      <div class="bars-row">
        <span class="val a ${valAClass}">${a}</span>
        <div class="bar-shell" aria-hidden="true">
          <div class="bar-fill a" style="width:${aWidthPct}%; background:${charA.color};"></div>
          <div class="bar-fill b" style="width:${bWidthPct}%; background:${charB.color};"></div>
          <div class="bar-midline"></div>
        </div>
        <span class="val b ${valBClass}">${b}</span>
      </div>
    `;
    return { row, aWinning, bWinning };
  }

  // ---------------------------------------------------------------------------
  // Run a full comparison: validate the picks, render the verdict banner and
  // all stat rows, then reveal the results panel.
  // ---------------------------------------------------------------------------
  function runComparison() {
    const a = findCharacter(selA.value);
    const b = findCharacter(selB.value);

    // Validation — block empty or identical picks with a friendly message.
    if (!a || !b) {
      alert("Pick two different fighters before you press Clash!");
      return;
    }
    if (a.id === b.id) {
      alert("Pick two DIFFERENT fighters — there's no showdown in fighting yourself.");
      return;
    }

    emptyHint.hidden = true;
    results.hidden = false;
    statGrid.innerHTML = "";

    let aWins = 0, bWins = 0;
    STATS_CONFIG.forEach((cfg) => {
      const { row, aWinning, bWinning } = renderStatRow(cfg, a, b);
      if (aWinning) aWins++;
      if (bWinning) bWins++;
      statGrid.appendChild(row);
    });

    // Verdict banner — call out who took more categories, or mark a tie.
    if (aWins > bWins) {
      verdictEl.innerHTML =
        `<strong>${a.emoji} ${a.name}</strong> takes the showdown
         <strong>${aWins}–${bWins}</strong> stat categories.`;
    } else if (bWins > aWins) {
      verdictEl.innerHTML =
        `<strong>${b.emoji} ${b.name}</strong> takes the showdown
         <strong>${bWins}–${aWins}</strong> stat categories.`;
    } else {
      verdictEl.innerHTML =
        `It's a dead heat — <strong>${a.name}</strong> and <strong>${b.name}</strong>
         split the categories <strong>${aWins}–${bWins}</strong>.`;
    }

    // Scroll the results into view so the user doesn't have to hunt for them.
    results.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  // ---------------------------------------------------------------------------
  // Swap, Random, Save, and Favorites-list behavior.
  // ---------------------------------------------------------------------------
  function swapTeams() {
    const a = selA.value, b = selB.value;
    selA.value = b;
    selB.value = a;
    onPickChange();
    // If results were already showing, re-run with the swapped sides.
    if (!results.hidden) runComparison();
  }

  function randomMatchup() {
    const pool = window.CAPE_HEROES.slice();
    if (pool.length < 2) return;
    const i = Math.floor(Math.random() * pool.length);
    let j = Math.floor(Math.random() * (pool.length - 1));
    if (j >= i) j++;
    selA.value = pool[i].id;
    selB.value = pool[j].id;
    onPickChange();
    runComparison();
  }

  function loadFavorites() {
    try {
      const raw = localStorage.getItem(FAVORITES_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (err) {
      console.warn("[CapeClash] Could not parse favorites from localStorage.", err);
      return [];
    }
  }
  function saveFavorites(list) {
    try {
      localStorage.setItem(FAVORITES_KEY, JSON.stringify(list));
    } catch (err) {
      console.warn("[CapeClash] Could not write favorites to localStorage.", err);
    }
  }

  function addFavorite() {
    const a = findCharacter(selA.value);
    const b = findCharacter(selB.value);
    if (!a || !b || a.id === b.id) {
      alert("Pick two different fighters first, then Save.");
      return;
    }
    const favs = loadFavorites();
    // Avoid duplicates (either ordering).
    const exists = favs.find(
      (f) => (f.a === a.id && f.b === b.id) || (f.a === b.id && f.b === a.id)
    );
    if (exists) {
      alert("That showdown is already saved.");
      return;
    }
    favs.unshift({ a: a.id, b: b.id, addedAt: Date.now() });
    saveFavorites(favs);
    renderFavorites();
  }

  function renderFavorites() {
    const favs = loadFavorites();
    if (favs.length === 0) {
      favSection.hidden = true;
      favList.innerHTML = "";
      return;
    }
    favSection.hidden = false;
    favList.innerHTML = "";
    favs.forEach((fav, index) => {
      const a = findCharacter(fav.a);
      const b = findCharacter(fav.b);
      if (!a || !b) return; // dataset may have changed
      const li = document.createElement("li");
      const btn = document.createElement("button");
      btn.className = "fav-link";
      btn.type = "button";
      btn.textContent = `${a.emoji} ${a.name}  vs  ${b.emoji} ${b.name}`;
      btn.addEventListener("click", () => {
        selA.value = a.id;
        selB.value = b.id;
        onPickChange();
        runComparison();
      });
      const del = document.createElement("button");
      del.className = "fav-del";
      del.type = "button";
      del.title = "Remove this saved showdown";
      del.textContent = "✕";
      del.addEventListener("click", () => {
        const next = loadFavorites();
        next.splice(index, 1);
        saveFavorites(next);
        renderFavorites();
      });
      li.appendChild(btn);
      li.appendChild(del);
      favList.appendChild(li);
    });
  }

  function clearFavorites() {
    if (!confirm("Remove all saved showdowns from this browser?")) return;
    saveFavorites([]);
    renderFavorites();
  }

  // ---------------------------------------------------------------------------
  // Called whenever a pick changes — updates both preview panels.
  // ---------------------------------------------------------------------------
  function onPickChange() {
    renderPreview(prevA, findCharacter(selA.value));
    renderPreview(prevB, findCharacter(selB.value));
  }

  // ---------------------------------------------------------------------------
  // Tab switching — matches the data-tab attribute to the section id.
  // ---------------------------------------------------------------------------
  function wireTabs() {
    const tabButtons = document.querySelectorAll(".tab-btn");
    const panels = document.querySelectorAll(".tab-panel");
    tabButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = btn.getAttribute("data-tab");
        tabButtons.forEach((b) => b.classList.toggle("active", b === btn));
        panels.forEach((p) => {
          const isTarget = p.id === `tab-${target}`;
          p.classList.toggle("active", isTarget);
          p.hidden = !isTarget;
        });
      });
    });
  }

  // ---------------------------------------------------------------------------
  // App bootstrap.
  // ---------------------------------------------------------------------------
  function init() {
    populateSelect(selA, "-- Choose a fighter --");
    populateSelect(selB, "-- Choose a fighter --");

    // Default to a fun opening matchup so the page doesn't look empty.
    // Grinlocke (the user-requested headline character) vs. Solaris Vance.
    if (findCharacter("grinlocke") && findCharacter("solaris-vance")) {
      selA.value = "grinlocke";
      selB.value = "solaris-vance";
    }

    onPickChange();
    wireTabs();
    renderFavorites();

    // Auto-run the default comparison once on page load so visitors immediately
    // see what the app does. Comment this out if you'd rather start blank.
    runComparison();

    selA.addEventListener("change", onPickChange);
    selB.addEventListener("change", onPickChange);
    compareBtn.addEventListener("click", runComparison);
    randomBtn.addEventListener("click", randomMatchup);
    swapBtn.addEventListener("click", swapTeams);
    saveBtn.addEventListener("click", addFavorite);
    clearFavsBtn.addEventListener("click", clearFavorites);
  }

  // Wait for DOM readiness before wiring everything up.
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
