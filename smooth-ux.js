/* smooth-ux.js — load with `defer` on every page, after the page's own scripts.
   Small, dependency-free helpers that make navigation and scrolling feel
   instant. Every block is independent and fails silently. */
(function () {
  "use strict";
  var root = document.documentElement;

  /* 1) Low-power / Data-Saver detection -> html.lite-fx (CSS drops blurs) */
  try {
    var conn = navigator.connection || {};
    var lowCpu = navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4;
    var lowMem = navigator.deviceMemory && navigator.deviceMemory <= 4;
    if (conn.saveData || (lowCpu && lowMem)) root.classList.add("lite-fx");
  } catch (e) {}

  /* 2) Instant page loads: prefetch an internal page the moment the visitor
        hovers / touches its link, so the click feels immediate. */
  (function () {
    var done = {};
    function prefetch(url) {
      if (done[url]) return;
      done[url] = true;
      var l = document.createElement("link");
      l.rel = "prefetch";
      l.href = url;
      l.as = "document";
      document.head.appendChild(l);
    }
    function handler(ev) {
      var a = ev.target && ev.target.closest && ev.target.closest("a[href]");
      if (!a || (a.target && a.target !== "_self")) return;
      var href = a.getAttribute("href");
      if (!href || href.charAt(0) === "#") return;
      var u;
      try { u = new URL(href, location.href); } catch (e) { return; }
      if (u.origin !== location.origin || u.pathname === location.pathname) return;
      if (/\.(pdf|zip|jpe?g|png|webp|mp4)$/i.test(u.pathname)) return;
      var c = navigator.connection;
      if (c && (c.saveData || /2g/.test(c.effectiveType || ""))) return;
      prefetch(u.pathname + u.search);
    }
    document.addEventListener("pointerenter", handler, { capture: true, passive: true });
    document.addEventListener("touchstart", handler, { capture: true, passive: true });
  })();

  /* 3) Videos: only play while visible and while the tab is active
        (saves CPU/battery -> smoother scrolling everywhere else). */
  (function () {
    var vids = Array.prototype.slice.call(document.querySelectorAll("video[autoplay]"));
    if (!vids.length || !("IntersectionObserver" in window)) return;
    var visible = new Map();
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        visible.set(en.target, en.isIntersecting);
        if (en.isIntersecting) {
          if (en.target.paused && !document.hidden) en.target.play().catch(function () {});
        } else if (!en.target.paused) {
          en.target.pause();
        }
      });
    }, { rootMargin: "80px 0px", threshold: 0.01 });
    vids.forEach(function (v) { io.observe(v); });
    document.addEventListener("visibilitychange", function () {
      vids.forEach(function (v) {
        if (document.hidden) { v.pause(); }
        else if (visible.get(v) !== false) { v.play().catch(function () {}); }
      });
    });
  })();

  /* 4) Back/forward button: restore the page cleanly if it was cached
        mid-transition (no blank/faded screen). */
  window.addEventListener("pageshow", function (e) {
    if (e.persisted) {
      if (document.body) document.body.classList.remove("is-leaving");
    }
  });

  /* 5) Keep long tasks off the main thread while scrolling: images decode
        asynchronously (never blocks a frame). */
  Array.prototype.forEach.call(document.images, function (img) {
    if (!img.hasAttribute("decoding")) img.decoding = "async";
  });
})();

/* ==========================================================================
   NAV — current page indicator + no-op on the page you're already on
   - the link for the current page gets aria-current="page" (underline in CSS)
   - clicking a nav link to the page you're on does nothing
   ========================================================================== */
(function () {
  function currentFile() {
    var f = (location.pathname || "").split("/").pop();
    return f || "index.html";
  }
  function fileOf(a) {
    try { return new URL(a.getAttribute("href"), location.href).pathname.split("/").pop() || "index.html"; }
    catch (e) { return ""; }
  }
  function hasHash(a) {
    var h = a.getAttribute("href") || "";
    return h.indexOf("#") !== -1 && h.replace(/^.*#/, "").length > 0;
  }
  function markCurrent() {
    var here = currentFile();
    document.querySelectorAll(".desktop-nav a[href], .mobile-menu nav a[href]").forEach(function (a) {
      if (fileOf(a) === here && !hasHash(a)) a.setAttribute("aria-current", "page");
    });
    /* a dropdown trigger is current when one of its room links is the open page */
    document.querySelectorAll(".nav-dropdown").forEach(function (dd) {
      var trigger = dd.querySelector(".nav-dropdown-trigger");
      var inner = dd.querySelectorAll(".nav-dropdown-panel a[href]");
      for (var i = 0; i < inner.length; i++) {
        /* anchor links (e.g. "#highlights") stay on the same page — they are
           sections, not pages, so they must not mark the trigger as current */
        if (!hasHash(inner[i]) && fileOf(inner[i]) === here) { if (trigger) trigger.setAttribute("aria-current", "page"); break; }
      }
    });
  }
  function blockSamePage(event) {
    var a = event.target.closest("a[href]");
    if (!a) return;
    if (fileOf(a) === currentFile() && !hasHash(a)) {
      event.preventDefault();
      event.stopPropagation();
    }
  }
  function init() {
    markCurrent();
    document.querySelectorAll(".desktop-nav, .mobile-menu nav").forEach(function (nav) {
      nav.addEventListener("click", blockSamePage, true);
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();

/* ---- Loading skeletons: gray placeholders for images + wireframe page shell ---- */
(function () {
  "use strict";

  function markImg(img) {
    if (img.complete && img.naturalWidth > 0) return;
    img.classList.add("sk-pending");
    var off = function () {
      img.classList.remove("sk-pending");
      img.removeEventListener("load", off);
      img.removeEventListener("error", off);
    };
    img.addEventListener("load", off);
    img.addEventListener("error", off);
  }

  function scanImgs(root) {
    var list = root.querySelectorAll("img");
    for (var i = 0; i < list.length; i++) markImg(list[i]);
  }

  /* Images that already exist, plus any added later by page scripts */
  scanImgs(document);
  if (window.MutationObserver) {
    new MutationObserver(function (muts) {
      muts.forEach(function (m) {
        m.addedNodes.forEach(function (n) {
          if (n.nodeType !== 1) return;
          if (n.tagName === "IMG") markImg(n);
          else if (n.querySelectorAll) scanImgs(n);
        });
      });
    }).observe(document.body, { childList: true, subtree: true });
  }
})();

/* show focus rings only while navigating with the keyboard */
(function () {
  var root = document.documentElement;
  document.addEventListener("keydown", function (e) { if (e.key === "Tab") root.classList.add("using-keyboard"); }, true);
  document.addEventListener("pointerdown", function () { root.classList.remove("using-keyboard"); }, true);
})();

/* ---- Back / Forward: return to the exact spot, through the white fade ---- */
(function () {
  "use strict";
  var root = document.documentElement;
  var KEY = "dhkReturn:" + location.pathname;
  var isBooking = /book-now/i.test(location.pathname);

  window.addEventListener("pagehide", function () {
    try {
      var story = window.dhkStory ? window.dhkStory() : {};
      var track = document.getElementById("experience-rates-track");
      sessionStorage.setItem(KEY, JSON.stringify({ y: window.scrollY, x: track ? track.scrollLeft : 0, locked: story.locked, step: story.step }));
    } catch (e) {}
    root.classList.add("is-preload"); /* a cached page comes back white, then fades in */
  });

  window.addEventListener("pageshow", function (e) {
    if (!e.persisted) return;
    root.classList.add("is-preload");
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { root.classList.remove("is-preload"); });
    });
  });

  var saved = null;
  try {
    var nav = performance.getEntriesByType("navigation")[0];
    if (!isBooking && nav && nav.type === "back_forward") saved = JSON.parse(sessionStorage.getItem(KEY));
  } catch (e) {}
  if (!saved) return;

  var touched = false;
  ["wheel", "touchstart", "keydown", "pointerdown"].forEach(function (t) {
    window.addEventListener(t, function () { touched = true; }, { once: true, passive: true });
  });
  function restore() {
    if (touched) return;
    var track = document.getElementById("experience-rates-track");
    if (track) track.scrollLeft = saved.x;
    window.scrollTo({ top: saved.y, behavior: "instant" });
  }
  document.addEventListener("DOMContentLoaded", restore);
  window.addEventListener("load", function () { restore(); setTimeout(restore, 80); });
})();
