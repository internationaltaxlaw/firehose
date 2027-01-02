(function(){
  const SECTION_PAGES = new Set(["1248", "1291", "1293", "1294", "1295", "1296", "1297", "1298", "1441", "1442", "1443", "1444", "1445", "1446", "1461", "1462", "1463", "1464", "1471", "1472", "1473", "1474", "2102", "2103", "2105", "2107", "245a", "250", "2501", "2511", "267a", "2801", "31-cfr-1010-306", "31-cfr-1010-350", "31-usc-5314", "31-usc-5321", "367", "482", "59a", "6038", "6038a", "6038b", "6038c", "6038d", "6039f", "6039g", "6046", "6046a", "6048", "6114", "643", "6501", "6677", "6679", "6689", "6712", "672", "679", "684", "7701", "78", "7874", "861", "862", "863", "864", "865", "871", "872", "873", "874", "875", "877", "877a", "879", "881", "882", "883", "884", "887", "892", "893", "894", "895", "897", "898", "901", "903", "904", "905", "906", "907", "908", "909", "911", "931", "932", "933", "934", "937", "951", "951a", "951b", "952", "953", "954", "956", "957", "958", "959", "960", "961", "962", "964", "965", "970", "971", "985", "986", "987", "988", "989", "992", "993", "994", "995", "996", "999"]);
  const PAGE_SIZE = 25;
  let allItems = [];
  let state = { q: "", section: "", types: new Set(), page: 1 };

  const $search = document.getElementById("f-search");
  const $checks = Array.from(document.querySelectorAll('input[name="doctype"]'));
  const $moreBtn = document.getElementById("more-types-btn");
  const $extraTypes = document.getElementById("extra-types");
  const $feed = document.getElementById("feed-list");
  const $count = document.getElementById("feed-count");
  const $clear = document.getElementById("clear-filters");
  const $activeBar = document.getElementById("active-bar");
  const $pager = document.getElementById("pager");
  const $mobileToggle = document.getElementById("mobile-filter-toggle");
  const $sidePanel = document.getElementById("side-panel");

  if ($mobileToggle && $sidePanel) {
    $mobileToggle.addEventListener("click", function(){
      const open = $sidePanel.classList.toggle("open");
      $mobileToggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
  }

  if ($moreBtn && $extraTypes) {
    $moreBtn.addEventListener("click", function(){
      const open = $extraTypes.classList.toggle("open");
      $moreBtn.textContent = open ? "Show fewer types" : "Show all types";
    });
  }

  function esc(s) {
    return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
  }

  function readParams() {
    const p = new URLSearchParams(window.location.search);
    state.q = (p.get("q") || "").trim();
    state.section = (p.get("section") || "").trim();
    state.types = new Set();
    const types = p.getAll("type");
    types.forEach(t => { if (t) state.types.add(t); });
    const pg = parseInt(p.get("page") || "1", 10);
    state.page = isNaN(pg) || pg < 1 ? 1 : pg;

    $search.value = state.q;
    let openedExtra = false;
    $checks.forEach(cb => {
      cb.checked = state.types.has(cb.value);
      if (cb.checked && cb.closest("#extra-types")) openedExtra = true;
    });
    if (openedExtra && $extraTypes && !$extraTypes.classList.contains("open")) {
      $extraTypes.classList.add("open");
      if ($moreBtn) $moreBtn.textContent = "Show fewer types";
    }
  }

  function writeParams() {
    const p = new URLSearchParams();
    if (state.q) p.set("q", state.q);
    if (state.section) p.set("section", state.section);
    state.types.forEach(t => p.append("type", t));
    if (state.page > 1) p.set("page", String(state.page));
    const qs = p.toString();
    const url = qs ? ("?" + qs) : window.location.pathname;
    try { window.history.replaceState(null, "", url); } catch(_) {}
  }

  function filterItems() {
    const ql = state.q.toLowerCase();
    const terms = ql ? ql.split(/\s+/).filter(Boolean) : [];
    return allItems.filter(it => {
      if (state.section && !it.slugs.includes(state.section)) return false;
      if (state.types.size > 0 && !state.types.has(it.group)) return false;
      if (terms.length) {
        for (let i = 0; i < terms.length; i++) {
          if (it.s.indexOf(terms[i]) === -1) return false;
        }
      }
      return true;
    });
  }

  function renderActiveBar() {
    const pills = [];
    if (state.q) {
      pills.push('<span class="pill">Search: ' + esc(state.q) + ' <button type="button" data-rm="q" aria-label="Remove search">×</button></span>');
    }
    if (state.section) {
      let lbl = "§ " + state.section;
      for (const it of allItems) {
        const hit = (it.tags || []).find(t => t[1] === state.section);
        if (hit) { lbl = hit[0]; break; }
      }
      pills.push('<span class="pill">Section: ' + esc(lbl) + ' <button type="button" data-rm="section" aria-label="Remove section">×</button></span>');
    }
    state.types.forEach(t => {
      pills.push('<span class="pill">' + esc(t) + ' <button type="button" data-rm-type="' + esc(t) + '" aria-label="Remove type">×</button></span>');
    });
    const hasFilter = pills.length > 0;
    $clear.classList.toggle("show", hasFilter);
    $activeBar.classList.toggle("show", hasFilter);
    $activeBar.innerHTML = pills.join("");
  }

  function renderItem(it) {
    const shown = it.tags.slice(0, 5);
    const rest = (typeof it.more === "number") ? it.more : (it.tags.length - shown.length);
    const tagCls = it.po ? "tag passing" : "tag";
    const tagTitle = it.po ? ' title="Mentioned in passing"' : '';
    let tagsHtml = shown.map(t => SECTION_PAGES.has(t[1]) ? '<a class="' + tagCls + '" href="/sections/' + encodeURIComponent(t[1]) + '/" data-sec="' + esc(t[1]) + '"' + tagTitle + '>' + esc(t[0]) + '</a>' : '<span class="' + tagCls + '"' + tagTitle + '>' + esc(t[0]) + '</span>').join("");
    if (rest > 0) tagsHtml += '<a class="tag more" href="/items/' + encodeURIComponent(it.id) + '/">+' + rest + ' more</a>';
    return '<article class="item">' +
      '<div class="meta"><time datetime="' + esc(it.date) + '">' + esc(it.date) + '</time><span class="sep">|</span><span class="kind">' + esc(it.kind) + '</span></div>' +
      '<h2 class="headline"><a href="/items/' + encodeURIComponent(it.id) + '/">' + esc(it.title) + '</a></h2>' +
      '<p class="blurb">' + esc(it.blurb) + '</p>' +
      (tagsHtml ? '<div class="tags tags-bottom">' + tagsHtml + '</div>' : '') +
      '</article>';
  }

  function render() {
    const matched = filterItems();
    const total = allItems.length;
    const totalPages = Math.max(1, Math.ceil(matched.length / PAGE_SIZE));
    if (state.page > totalPages) state.page = totalPages;

    const hasFilter = Boolean(state.q || state.section || state.types.size);
    $count.textContent = hasFilter
      ? ("Showing " + matched.length + " of " + total + " items")
      : ("Showing " + total + " items · Updated daily");

    renderActiveBar();

    if (matched.length === 0) {
      $feed.innerHTML = '<div class="empty"><p>No items match your current filters.</p><button type="button" id="empty-clear">Clear all filters</button></div>';
      const ec = document.getElementById("empty-clear");
      if (ec) ec.addEventListener("click", clearAll);
      $pager.style.display = "none";
      return;
    }

    const start = (state.page - 1) * PAGE_SIZE;
    const slice = matched.slice(start, start + PAGE_SIZE);
    $feed.innerHTML = slice.map(renderItem).join("");

    if (totalPages > 1) {
      $pager.style.display = "flex";
      const end = Math.min(start + PAGE_SIZE, matched.length);
      $pager.innerHTML =
        '<span class="pager-info">Showing ' + (start + 1) + '–' + end + ' of ' + matched.length + ' · Page ' + state.page + ' of ' + totalPages + '</span>' +
        '<div class="pager-btns">' +
          '<button type="button" class="pbtn" id="pg-prev"' + (state.page <= 1 ? ' disabled' : '') + '>← Previous</button>' +
          '<button type="button" class="pbtn" id="pg-next"' + (state.page >= totalPages ? ' disabled' : '') + '>Next →</button>' +
        '</div>';
      document.getElementById("pg-prev").addEventListener("click", function(){
        if (state.page > 1) { state.page--; writeParams(); render(); window.scrollTo({top:0, behavior:"smooth"}); }
      });
      document.getElementById("pg-next").addEventListener("click", function(){
        if (state.page < totalPages) { state.page++; writeParams(); render(); window.scrollTo({top:0, behavior:"smooth"}); }
      });
    } else {
      $pager.style.display = "none";
    }
  }

  function clearAll() {
    state.q = ""; state.section = ""; state.types.clear(); state.page = 1;
    $search.value = "";
    $checks.forEach(cb => cb.checked = false);
    writeParams(); render();
  }

  let debounceTimer = null;
  $search.addEventListener("input", function(){
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(function(){
      state.q = $search.value.trim();
      state.page = 1;
      writeParams(); render();
    }, 80);
  });

  $checks.forEach(cb => cb.addEventListener("change", function(){
    if (cb.checked) state.types.add(cb.value); else state.types.delete(cb.value);
    state.page = 1;
    writeParams(); render();
  }));

  $clear.addEventListener("click", clearAll);

  $activeBar.addEventListener("click", function(ev){
    const btn = ev.target.closest("button");
    if (!btn) return;
    if (btn.dataset.rm === "q") { state.q = ""; $search.value = ""; }
    if (btn.dataset.rm === "section") { state.section = ""; }
    if (btn.dataset.rmType) {
      state.types.delete(btn.dataset.rmType);
      $checks.forEach(cb => { if (cb.value === btn.dataset.rmType) cb.checked = false; });
    }
    state.page = 1; writeParams(); render();
  });

  $feed.addEventListener("click", function(ev){
    const tag = ev.target.closest("a.tag[data-sec]");
    if (!tag) return;
    ev.preventDefault();
    state.section = tag.dataset.sec;
    state.page = 1;
    writeParams(); render();
    window.scrollTo({top: 0, behavior: "smooth"});
  });

  fetch("/assets/feed-data.json")
    .then(r => r.json())
    .then(data => {
      allItems = data;
      readParams();
      render();
    })
    .catch(err => {
      console.error("Failed to load feed data:", err);
    });
})();
