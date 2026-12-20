/* Shared carousel slide: fixed, normal slideshow speed (~550ms, ease-in-out)
   instead of the browser's native smooth-scroll, which crawls over long
   distances and fights scroll-snap. Snap + native smooth are switched off
   only while the slide runs, then restored so touch-swipe still snaps. */
(function () {
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function ease(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  window.arSlideBy = function (track, delta) {
    var max = track.scrollWidth - track.clientWidth;
    var from = track.scrollLeft;
    var to = Math.max(0, Math.min(max, from + delta));
    if (track._arRaf) cancelAnimationFrame(track._arRaf);
    if (reduce || Math.abs(to - from) < 2) { track.scrollLeft = to; return; }
    var dur = Math.max(450, Math.min(650, 380 + Math.abs(to - from) * 0.14));
    var snap = track.style.scrollSnapType, beh = track.style.scrollBehavior;
    track.style.scrollSnapType = "none";
    track.style.scrollBehavior = "auto";
    var t0 = null;
    function stop() {
      track._arRaf = null;
      track.style.scrollSnapType = snap;
      track.style.scrollBehavior = beh;
      track.removeEventListener("touchstart", cancel);
      track.removeEventListener("wheel", cancel);
    }
    function cancel() { if (track._arRaf) { cancelAnimationFrame(track._arRaf); stop(); } }
    track.addEventListener("touchstart", cancel, { passive: true });
    track.addEventListener("wheel", cancel, { passive: true });
    function frame(now) {
      if (t0 === null) t0 = now;
      var p = Math.min(1, (now - t0) / dur);
      track.scrollLeft = from + (to - from) * ease(p);
      if (p < 1) track._arRaf = requestAnimationFrame(frame);
      else stop();
    }
    track._arRaf = requestAnimationFrame(frame);
  };
})();

/* Dhaankolhu Rasdhoo — Activity Rates (single source of truth for both index.html and offers.html)
   Edit prices/details ONLY in the DATA array below. */
(function () {
  // The full "Activity Rates" grid lives on offers.html (#ar-root). On the
  // homepage that section is gone, but the Experience carousel + details
  // modal below still need this script, so fall back to a detached node
  // instead of bailing out.
  var root = document.getElementById("ar-root") || document.createElement("div");

  // false = empty frames (no photos yet). Set to true when photos are ready: img/experience/<slug>.webp (falls back to the site photo in f, else empty frame).
  var SHOW_IMAGES = false;

  var ICO = {
    all: '<rect x="3.5" y="3.5" width="7" height="7" rx="1"/><rect x="13.5" y="3.5" width="7" height="7" rx="1"/><rect x="3.5" y="13.5" width="7" height="7" rx="1"/><rect x="13.5" y="13.5" width="7" height="7" rx="1"/>',
    snorkel: '<path d="M3 9.5A2.5 2.5 0 015.5 7h13A2.5 2.5 0 0121 9.5V12a4.5 4.5 0 01-4.5 4.5h-1.2L14 14h-4l-1.300 2.500H7.500A4.500 4.500 0 013 12z"/><path d="M8 11.500h8"/><path d="M19 7V3.500"/>',
    fishing: '<path d="M2.500 12C5 8 9 6.500 13 8c1.800.700 3.200 1.800 4.200 3.200L21.500 8v8l-4.300-3.200C16.200 14.200 14.800 15.300 13 16c-4 1.500-8 0-10.500-4z"/><circle cx="7.500" cy="11" r=".7" fill="currentColor"/>',
    evening: '<path d="M7.500 3h9v5.500a4.500 4.500 0 01-9 0z"/><path d="M12 13v7.500M8 21h8"/><path d="M7.500 8h9"/>',
    trips: '<circle cx="12" cy="12" r="9"/><path d="M15.700 8.300l-2 5.400-5.400 2 2-5.400z"/>'
  };
  var CATS = window.DHK_ACTIVITY_CATS || [];
  function catIcon(id) { return '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICO[id] + "</svg>"; }
  var CAT_NAME = { snorkel: "Snorkeling", fishing: "Fishing", evening: "Cruise & Dining", trips: "Day Trips" };

  var DATA = window.DHK_ACTIVITIES || [];

  var clock = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';
  var group = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><path d="M16 5.2a3.2 3.2 0 010 5.6M18 14.4c1.8.8 3 2.6 3 5.6"/></svg>';

  var pin = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.2A7 7 0 0112 3a7 7 0 017 6.8C19 14.8 12 21 12 21z"/><circle cx="12" cy="10" r="2.4"/></svg>';
  var PAL = { snorkel: ["#0b8c92", "#073d4a"], fishing: ["#1c5d8a", "#0c2a44"], evening: ["#e58b5a", "#4b2a5c"], trips: ["#2f9c7a", "#0f3f4a"] };

  function slug(n) { return n.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); }

  // Temporary placeholder (shown only until img/experience/<slug>.webp exists)
  function placeholder(a) {
    var p = PAL[a.c], f = "img/experience/" + slug(a.n) + ".webp";
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + p[0] + '"/><stop offset="1" stop-color="' + p[1] + '"/></linearGradient></defs><rect width="800" height="600" fill="url(#g)"/><g fill="none" stroke="#fff" stroke-opacity=".22" stroke-width="3"><path d="M0 330q100-40 200 0t200 0 200 0 200 0"/><path d="M0 380q100-40 200 0t200 0 200 0 200 0"/><path d="M0 430q100-40 200 0t200 0 200 0 200 0"/></g><text x="400" y="190" text-anchor="middle" font-family="Georgia,serif" font-size="46" fill="#fff" fill-opacity=".9">' + a.n.replace(/&/g, "&amp;") + '</text><text x="400" y="235" text-anchor="middle" font-family="Arial,sans-serif" font-size="22" fill="#fff" fill-opacity=".6">' + f + '</text></svg>';
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  }

  function price(v) { return '<strong class="ar-price"><sup>$</sup><span data-count="' + v + '">' + v + "</span></strong>"; }

  function tiersHtml(a) {
    if (a.t) {
      var labels = ["1 pax", "2 pax", "3+ pax"];
      return '<div class="ar-tiers">' + a.t.map(function (v, k) {
        return '<div class="ar-tier' + (k === 2 ? " is-best" : "") + '"><small>' + labels[k] + "</small><b>$" + v + "</b></div>";
      }).join("") + "</div>";
    }
    return '<div class="ar-tiers ar-tiers-solo"><div class="ar-tier is-best"><small>' + (/Min/i.test(a.note || "") ? "Group rate" : "Rate") + (a.gl ? " · per hour" : " · per person") + "</small><b>$" + a.g + "</b></div></div>";
  }

  // Split card: photo on the left, title + text + button on the right
  function card(a) {
    var from = a.t ? Math.min.apply(null, a.t) : a.g;
    var unit = a.gl ? "per hour" : "per person";
    return '<article class="xp-card" data-cat="' + a.c + '" data-slug="' + slug(a.n) + '">' +
      '<div class="xp-media"><img loading="lazy" decoding="async" src="' + (a.f || "img/experience/" + slug(a.n) + ".webp") + '" alt="' + a.n + '" /></div>' +
      '<div class="xp-body"><h3>' + a.n + '</h3><p>' + a.x + '</p>' +
      '<span class="xp-meta">' + (a.t ? "From " : "") + '<strong>$' + from + '</strong> ' + unit + '</span>' +
      '<span class="xp-time">' + clock + (a.d === "Per hour" ? "Hourly" : a.d) + (a.note ? " · " + a.note : "") + '</span>' +
      '<a class="xp-btn" href="activity.html?a=' + slug(a.n) + '" aria-label="More details: ' + a.n + '">More Details</a></div></article>';
  }

  // Compact "package card" — just the photo with a category badge and a
  // title/price overlay, no tiers or included-items panel below. Used only
  // for the homepage Experience teaser carousel; tapping it still opens the
  // same full-detail modal as the grid.
  function previewCard(a) {
    var from = a.t ? Math.min.apply(null, a.t) : a.g;
    var fromLabel = a.t ? "From" : (a.gl ? "Per hour" : "Per person");
    var imgSrc = a.f || ("img/experience/" + slug(a.n) + ".webp");
    return '<article class="ar-card ar-card-preview" role="link" tabindex="0" aria-label="View details: ' + a.n + '" data-cat="' + a.c + '" data-slug="' + slug(a.n) + '">' +
      '<div class="ar-media">' + (a.f ? '<img loading="lazy" decoding="async" src="' + imgSrc + '" alt="' + a.n + '" />' : "") +
      '<div class="ar-cap"><div class="ar-cap-l"><h3>' + a.n + '</h3>' +
      '<div class="ar-cap-price"><em>' + fromLabel + '</em>' + price(from) + '<span class="ar-per">' + (a.gl ? "/hr" : "/person") + '</span></div>' +
      '<span class="ar-sub">' + clock + a.d + '</span></div></div></div>' +
      "</article>";
  }

  root.innerHTML =
    '<div class="ar-grid xp-grid">' + DATA.map(card).join("") + "</div>" +
    '<p class="ar-note">All rates are in US dollars, per person, and subject to a 10% service charge.</p>';

  // temporary placeholder if the real photo is not uploaded yet
  var byName = {}; DATA.forEach(function (a) { byName[slug(a.n)] = a; });
  root.querySelectorAll(".xp-card img").forEach(function (im) {
    // 1) same photo as the homepage (f), or img/experience/<slug>.webp if no f  ->  2) img/experience/<slug>.webp  ->  3) empty frame
    // lazy images stay at opacity:0 until they get .is-loaded (style.css);
    // these cards are built after the page scripts that normally add it
    im.addEventListener("load", function () { im.classList.add("is-loaded"); });
    var stage = 0;
    im.addEventListener("error", function () {
      var a = byName[im.closest(".xp-card").getAttribute("data-slug")];
      stage++;
      if (stage === 1 && a.f) im.src = "img/experience/" + slug(a.n) + ".webp";
      else im.remove(); // no photo yet: leave the empty frame
    });
  });

  var cards = [].slice.call(root.querySelectorAll(".xp-card"));
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function count(el) {
    var end = +el.getAttribute("data-count");
    if (reduce) { el.textContent = end; return; }
    var t0 = null, dur = 900;
    (function step(t) {
      if (t0 === null) t0 = t;
      var p = Math.min((t - t0) / dur, 1), e = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(end * e);
      if (p < 1) requestAnimationFrame(step);
    })(performance.now());
  }

  function show(card, delay) {
    card.style.setProperty("--d", delay + "ms");
    card.classList.add("is-in");
    card.querySelectorAll("[data-count]").forEach(function (el) { setTimeout(function () { count(el); }, delay + 250); });
  }

  var io = "IntersectionObserver" in window ? new IntersectionObserver(function (es) {
    var n = 0;
    es.forEach(function (e) { if (e.isIntersecting && !e.target.hidden) { show(e.target, (n++) * 90); io.unobserve(e.target); } });
  }, { threshold: 0.15, rootMargin: "0px 0px -40px 0px" }) : null;

  function observeAll() { cards.forEach(function (c) { if (io) io.observe(c); else show(c, 0); }); }
  observeAll();

  /* ---------- Details open on their own page (activity.html) ---------- */
  function openFromCard(c) {
    document.body.classList.add("is-leaving");
    setTimeout(function () { window.location.href = "activity.html?a=" + c.getAttribute("data-slug"); }, 260);
  }

  /* ---------- Homepage "Experience" teaser: a horizontal, scroll-snap
     carousel of a curated set of activity-rate cards (DATA items flagged
     feat: true), reusing the exact same card markup/styling and the same
     details page as the full Activity Rates grid above — single source
     of truth, no separate content to keep in sync. ---------- */
  var expTrack = document.getElementById("experience-rates-track");
  if (expTrack) {
    // Only activities with a real photo (a.f) — items without one yet
    // (Beach Dinner, Sandbank Dinner, Island Hopping, Madivaru Camping,
    // Hanifaru Bay Manta) still show below in the full Activity Rates grid,
    // just not here where a blank/imageless card would look broken.
    expTrack.innerHTML = DATA.filter(function (a) { return a.f; }).map(previewCard).join("");

    var expPrev = document.getElementById("experience-rates-prev");
    var expNext = document.getElementById("experience-rates-next");

    // Page-style step like the sample: move (visible cards - 1) at a time,
    // so the row always lands on whole cards.
    function expCardStep() {
      var first = expTrack.querySelector(".ar-card");
      if (!first) return 320;
      var style = window.getComputedStyle(expTrack);
      var gap = parseFloat(style.columnGap || style.gap || "0") || 0;
      var w = first.getBoundingClientRect().width + gap;
      var visible = Math.max(1, Math.round((expTrack.clientWidth + gap) / w));
      return w * Math.max(1, visible - 1);
    }
    function expUpdateArrows() {
      var max = expTrack.scrollWidth - expTrack.clientWidth - 2;
      expPrev.disabled = expTrack.scrollLeft <= 2;
      expNext.disabled = expTrack.scrollLeft >= max;
    }
    if (expPrev && expNext) {
      expPrev.addEventListener("click", function () { window.arSlideBy(expTrack, -expCardStep()); });
      expNext.addEventListener("click", function () { window.arSlideBy(expTrack, expCardStep()); });
      expTrack.addEventListener("scroll", function () {
        window.clearTimeout(expTrack._t);
        expTrack._t = window.setTimeout(expUpdateArrows, 80);
      });
      window.addEventListener("resize", expUpdateArrows);
      expUpdateArrows();
    }

    expTrack.addEventListener("click", function (e) {
      var c = e.target.closest(".ar-card"); if (c) openFromCard(c);
    });
    expTrack.addEventListener("keydown", function (e) {
      if (e.key !== "Enter" && e.key !== " ") return;
      var c = e.target.closest(".ar-card"); if (!c) return;
      e.preventDefault(); openFromCard(c);
    });

    // Reveal + count-up: same fade/rise + price count-up treatment as the
    // main grid, but on a per-track basis (no tab filtering here).
    // Reveal ONCE when the carousel first scrolls into view (blur -> sharp,
    // staggered). All cards are revealed together so nothing pops in
    // later while sliding left/right.
    var expCards = [].slice.call(expTrack.querySelectorAll(".ar-card"));
    function expRevealAll() {
      expCards.forEach(function (c, k) { show(c, 150 + Math.min(k, 3) * 240); });
    }
    var expIo = "IntersectionObserver" in window ? new IntersectionObserver(function (es) {
      if (es.some(function (e) { return e.isIntersecting; })) { expRevealAll(); expIo.disconnect(); }
    }, { threshold: 0.15, rootMargin: "0px 0px -40px 0px" }) : null;
    if (expIo) expCards.forEach(function (c) { expIo.observe(c); }); else expRevealAll();
  }
})();


/* ---------- Island-categories grid entrance (sample-style, GPU-friendly) ----------
   Independent of the Activity Rates code above; only runs on pages that
   have .activity-theme-grid (the homepage). Animates opacity/transform only:
   the grid keeps its final layout the whole time. */
(function () {
  var grid = document.querySelector(".activity-theme-grid");
  if (!grid) return;
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var feat = grid.querySelector(".activity-theme-featured");
  var cells = [].slice.call(grid.querySelectorAll(".activity-theme-cell"));
  if (!feat || cells.length < 4 || !("IntersectionObserver" in window)) return;

  var wide = window.matchMedia("(min-width: 901px)");
  var first = cells[0], last = cells[3];
  first.classList.add("atg-first");

  // featured copy: eyebrow, each title word, CTA blur in one after another
  var words = [];
  var eyebrow = feat.querySelector(".eyebrow");
  var title = feat.querySelector(".activity-theme-featured-title");
  var cta = feat.querySelector(".activity-theme-cta");
  if (eyebrow) words.push(eyebrow);
  if (title) {
    var parts = title.textContent.trim().split(/\s+/);
    title.textContent = "";
    parts.forEach(function (w, k) {
      var sp = document.createElement("span");
      sp.textContent = w;
      title.appendChild(sp);
      if (k < parts.length - 1) title.appendChild(document.createTextNode(" "));
      words.push(sp);
    });
  }
  if (cta) words.push(cta);
  words.forEach(function (el, i) { el.classList.add("atg-w"); el.style.setProperty("--wd", (260 + i * 110) + "ms"); });

  // The first tile starts scaled up (top-left anchored) to cover the whole
  // right-hand block (its cell + the 3 others). Cell and block have almost
  // the same aspect ratio, so a plain scale() looks undistorted.
  function measure() {
    if (!wide.matches) return;
    var w = first.offsetWidth, h = first.offsetHeight;
    if (!w || !h) return;
    var bw = (last.offsetLeft + last.offsetWidth) - first.offsetLeft;
    var bh = (last.offsetTop + last.offsetHeight) - first.offsetTop;
    grid.style.setProperty("--atg-sx", (bw / w).toFixed(4));
    grid.style.setProperty("--atg-sy", (bh / h).toFixed(4));
  }
  function reveal(el, delay) { setTimeout(function () { el.classList.add("is-in"); }, delay); }

  var started = false;
  function run() {
    if (started) return; started = true;
    measure();
    grid.classList.add("atg-go");
    feat.classList.add("is-in");
    first.classList.add("is-in");
    if (!wide.matches) {               // phones/tablets: simple staggered fade-in
      cells.slice(1).forEach(function (c, i) { reveal(c, 300 + i * 160); });
      setTimeout(finish, 2000);
      return;
    }
    setTimeout(function () {
      measure();
      first.classList.add("is-morph");
      reveal(cells[1], 560); reveal(cells[2], 790); reveal(cells[3], 1020);
      setTimeout(finish, 2100);
    }, 1300);
  }
  // drop the helper classes so the grid is back to plain CSS (free layers)
  function finish() {
    grid.classList.remove("atg-js", "atg-wide", "atg-go");
    first.classList.remove("atg-first", "is-morph");
    first.style.willChange = "auto";
  }

  /* Phones/tablets: each piece animates the moment IT scrolls into view
     (the old single trigger fired when only the top edge was visible, so
     the tiles below had already finished animating before the visitor ever
     saw them). Featured card rises in, tiles slide in from alternating
     sides, pieces entering together are staggered. */
  if (!wide.matches) {
    started = true;
    cells.forEach(function (c, i) { c.style.setProperty("--atg-x", i % 2 === 0 ? "-46px" : "46px"); });
    grid.classList.add("atg-js");
    var pending = 1 + cells.length;
    var mIO = new IntersectionObserver(function (es) {
      var batch = es.filter(function (e) { return e.isIntersecting; }).sort(function (a, b) {
        return (a.boundingClientRect.top - b.boundingClientRect.top) || (a.boundingClientRect.left - b.boundingClientRect.left);
      });
      batch.forEach(function (e, i) {
        var el = e.target;
        mIO.unobserve(el);
        setTimeout(function () {
          el.classList.add("is-in");
          if (el === feat) grid.classList.add("atg-go");
        }, i * 180);
        pending--;
      });
      if (pending <= 0) setTimeout(finish, 2200);
    }, { threshold: 0.3, rootMargin: "0px 0px -8% 0px" });
    mIO.observe(feat);
    cells.forEach(function (c) { mIO.observe(c); });
    return;
  }

  if (wide.matches) grid.classList.add("atg-wide");
  measure();
  grid.classList.add("atg-js");
  window.addEventListener("resize", function () { if (!started) { grid.classList.toggle("atg-wide", wide.matches); measure(); } });
  var io = new IntersectionObserver(function (es) {
    if (es.some(function (e) { return e.isIntersecting; })) { io.disconnect(); run(); }
  }, { threshold: 0.2 });
  io.observe(grid);
})();


/* ---------- Accommodation carousel (homepage #rooms-track) ----------
   Same behaviour as the Experience carousel: whole-card page steps, native
   smooth scroll-snap, one-time fade/scale reveal. Only runs where present. */
(function () {
  var track = document.getElementById("rooms-track");
  if (!track) return;
  var wrap = document.getElementById("rooms-carousel");
  var prev = document.getElementById("rooms-prev");
  var next = document.getElementById("rooms-next");
  var cards = [].slice.call(track.querySelectorAll(".ar-card"));

  function step() {
    var first = track.querySelector(".ar-card");
    if (!first) return 320;
    var cs = getComputedStyle(track);
    var gap = parseFloat(cs.columnGap || cs.gap || "0") || 0;
    var w = first.getBoundingClientRect().width + gap;
    var visible = Math.max(1, Math.round((track.clientWidth + gap) / w));
    return w * Math.max(1, visible - 1);
  }
  function update() {
    var max = track.scrollWidth - track.clientWidth - 2;
    if (wrap) wrap.classList.toggle("is-static", max <= 0);
    if (prev) prev.disabled = track.scrollLeft <= 2;
    if (next) next.disabled = track.scrollLeft >= max;
  }
  if (prev && next) {
    prev.addEventListener("click", function () { window.arSlideBy(track, -step()); });
    next.addEventListener("click", function () { window.arSlideBy(track, step()); });
    track.addEventListener("scroll", function () {
      window.clearTimeout(track._t);
      track._t = window.setTimeout(update, 80);
    }, { passive: true });
    window.addEventListener("resize", update);
    update();
  }

  function revealAll() { cards.forEach(function (c, k) { c.style.setProperty("--d", 150 + Math.min(k, 3) * 240 + "ms"); c.classList.add("is-in"); }); }
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (es) {
      if (es.some(function (e) { return e.isIntersecting; })) { revealAll(); io.disconnect(); }
    }, { threshold: 0.15, rootMargin: "0px 0px -40px 0px" });
    cards.forEach(function (c) { io.observe(c); });
  } else { revealAll(); }
})();


/* ---------- Mobile auto-play for the homepage carousels ----------
   Experience (#experience-rates-track) and Accommodation (#rooms-track):
   on phones/tablets (<= 900px) the carousel advances one card every few
   seconds and loops back to the first card after the last. It pauses while
   the visitor is touching/swiping or pressing the arrows (and for a few
   seconds afterwards), while the carousel is off-screen, and while the tab
   is hidden. Skipped entirely for "reduce motion". Desktop is unchanged. */
(function () {
  var INTERVAL = 4000;      // ms between slides
  var RESUME_AFTER = 6000;  // ms of calm after the visitor interacts
  var mobile = window.matchMedia("(max-width: 900px)");
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce) return;

  function autoPlay(track) {
    if (!track || !window.arSlideBy) return;
    var inView = false, resumeAt = 0;
    function hold(ms) { resumeAt = Date.now() + (ms || RESUME_AFTER); }

    ["touchstart", "pointerdown", "wheel", "focusin"].forEach(function (ev) {
      track.addEventListener(ev, function () { hold(); }, { passive: true });
    });
    var wrap = track.closest(".ar-carousel-wrap") || track.parentNode;
    [].forEach.call(wrap.querySelectorAll(".ar-carousel-arrow"), function (b) {
      b.addEventListener("click", function () { hold(); });
    });

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (es) {
        inView = es.some(function (e) { return e.isIntersecting; });
      }, { threshold: 0.4 }).observe(track);
    } else { inView = true; }

    function stepSize() {
      var first = track.querySelector(".ar-card");
      if (!first) return 0;
      var cs = getComputedStyle(track);
      var gap = parseFloat(cs.columnGap || cs.gap || "0") || 0;
      return first.getBoundingClientRect().width + gap;   // exactly one card
    }

    window.setInterval(function () {
      if (!mobile.matches || !inView || document.hidden) return;
      if (Date.now() < resumeAt) return;
      var max = track.scrollWidth - track.clientWidth;
      if (max <= 2) return;                                  // nothing to scroll
      var w = stepSize();
      if (!w) return;
      if (track.scrollLeft >= max - 4) {
        window.arSlideBy(track, -max);                        // loop back to the first card
      } else {
        window.arSlideBy(track, w);                           // next card
      }
    }, INTERVAL);
  }

  autoPlay(document.getElementById("experience-rates-track"));
  autoPlay(document.getElementById("rooms-track"));
})();
