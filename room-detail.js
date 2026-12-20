/* Room Detail pages (double-room.html / triple-room.html / family-room.html)
   — header/menu/transitions match script.js on the main site; adds a small
   gallery rotator for the 3-photo strip. */

/* Declared here (file scope, not inside either IIFE below) because both the
   click-intercept IIFE right below and the "Other Rooms" clickable-card
   IIFE near the bottom of this file need it. It used to be declared only
   inside the first IIFE, so the second IIFE's use of it threw
   "PAGE_TRANSITION_MS is not defined" the moment anyone clicked (or
   Enter-keyed) an "Other Rooms" card. */
var PAGE_TRANSITION_MS = 260;

(function () {
  "use strict";

  /* ---------- smooth cross-page transitions (same as script.js) ---------- */
  window.requestAnimationFrame(function () {
    window.requestAnimationFrame(function () {
      document.documentElement.classList.remove("is-preload");
    });
  });

  document.addEventListener("click", function (event) {
    var link = event.target.closest("a[href]");
    if (!link) return;
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (link.target && link.target !== "_self") return;
    if (link.hasAttribute("download") || link.protocol === "blob:") return; /* file saves are not page switches */

    var href = link.getAttribute("href");
    if (!href || href.charAt(0) === "#") return;

    var url;
    try { url = new URL(href, window.location.href); } catch (err) { return; }
    if (url.origin !== window.location.origin) return;
    if (url.pathname === window.location.pathname && url.hash) return;

    event.preventDefault();
    document.body.classList.add("is-leaving");
    window.setTimeout(function () { window.location.href = url.href; }, PAGE_TRANSITION_MS);
  });

  window.addEventListener("pageshow", function () {
    document.body.classList.remove("is-leaving");
  });

  /* ---------- lazy image fade-in (same as script.js) ---------- */
  (function () {
    var lazyImgs = Array.prototype.slice.call(document.querySelectorAll('img[loading="lazy"]'));
    lazyImgs.forEach(function (img) {
      if (img.complete && img.naturalWidth > 0) {
        img.classList.add("is-loaded");
        return;
      }
      img.addEventListener("load", function () { img.classList.add("is-loaded"); }, { once: true });
      img.addEventListener("error", function () { img.classList.add("is-loaded"); }, { once: true });
    });
  })();

  /* ---------- scroll reveal for .reveal elements (matches script.js) ----------
     Without this, every element with class="reveal" (intro copy, tagline,
     features heading, island photo, and the ENTIRE footer since
     .footer-v2-center carries "reveal") stays at opacity:0 forever, because
     .reveal only becomes visible via the .is-visible class added here. This
     was the cause of large blank gaps and the "missing" footer. */
  (function () {
    var revealEls = document.querySelectorAll(".reveal");
    if (!revealEls.length) return;
    if (!("IntersectionObserver" in window)) {
      revealEls.forEach(function (el) { el.classList.add("is-visible"); });
      return;
    }
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    revealEls.forEach(function (el) { revealObserver.observe(el); });
  })();

  /* ---------- header + mobile menu: transparent-over-hero, solid on scroll (matches index.html) ---------- */
  var header = document.getElementById("site-header");
  var menu = document.getElementById("mobile-menu");
  var menuTrigger = document.getElementById("menu-trigger");
  if (!header || !menu || !menuTrigger) return;

  function setMenu(open) {
    menu.classList.toggle("is-open", open);
    menu.setAttribute("aria-hidden", String(!open));
    menuTrigger.setAttribute("aria-expanded", String(open));
    menuTrigger.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    /* explicit class toggle (backup for the CSS :has() selector, which
       some browsers/webviews don't support) so the logo reliably flips
       to black against the mobile menu's light background */
    if (header) header.classList.toggle("is-menu-open", open);
  }

  var scrollTicking = false;
  var lastScrollY = window.scrollY;
  var HIDE_AFTER = 120;

  function applyScrollState() {
    try {
      var currentY = window.scrollY;
      header.classList.toggle("is-scrolled", currentY > 56);

      var scrollingDown = currentY > lastScrollY;
      if (scrollingDown && currentY > HIDE_AFTER && !menu.classList.contains("is-open")) {
        header.classList.add("is-hidden");
      } else {
        header.classList.remove("is-hidden");
      }
      lastScrollY = currentY;
    } finally {
      scrollTicking = false;
    }
  }
  window.addEventListener("scroll", function () {
    if (!scrollTicking) {
      window.requestAnimationFrame(applyScrollState);
      scrollTicking = true;
    }
  }, { passive: true });
  applyScrollState();

  menuTrigger.addEventListener("click", function () {
    header.classList.remove("is-hidden");
    setMenu(!menu.classList.contains("is-open"));
  });
  document.querySelectorAll(".mobile-menu a").forEach(function (link) {
    link.addEventListener("click", function () { setMenu(false); });
  });
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") setMenu(false);
  });

  /* ---------- discover-rasdhoo full-page video: fade in once ready, keep
     it playing (same reliability treatment as the homepage hero video) ---------- */
  (function () {
    var video = document.getElementById("discover-video");
    if (!video) return;

    function markReady() { video.classList.add("is-ready"); }
    if (video.readyState >= 2) {
      markReady();
    } else {
      video.addEventListener("loadeddata", markReady, { once: true });
    }

    function resume() {
      if (video.paused && !document.hidden) {
        video.play().catch(function () {});
      }
    }
    video.addEventListener("pause", resume);
    video.addEventListener("stalled", resume);
    video.addEventListener("suspend", resume);
    document.addEventListener("visibilitychange", resume);
  })();

  /* ---------- header contact bubble (same as book-now.js) ---------- */
  (function () {
    var wrap = document.getElementById("header-contact-bubbles");
    var trigger = document.getElementById("header-contact-trigger");
    if (!wrap || !trigger) return;

    function setOpen(open) {
      wrap.classList.toggle("is-open", open);
      trigger.setAttribute("aria-expanded", open ? "true" : "false");
      var panel = document.getElementById("header-chat-widget-panel");
      if (panel) panel.setAttribute("aria-hidden", String(!open));
      if (open) {
        var input = document.getElementById("header-chat-widget-input");
        if (input) setTimeout(function () { input.focus(); }, 250);
      }
    }

    trigger.addEventListener("click", function () {
      setOpen(!wrap.classList.contains("is-open"));
    });
    document.addEventListener("click", function (event) {
      if (!wrap.contains(event.target)) setOpen(false);
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") setOpen(false);
    });

    var chatForm = document.getElementById("header-chat-widget-form");
    var chatInput = document.getElementById("header-chat-widget-input");
    if (chatForm && chatInput) {
      chatForm.addEventListener("submit", function (event) {
        event.preventDefault();
        var msg = chatInput.value.trim() || "Hi Dhaankolhu Rasdhoo, I'd like to ask about a booking.";
        var url = "https://wa.me/9609898130?text=" + encodeURIComponent(msg);
        window.open(url, "_blank", "noopener");
        chatInput.value = "";
      });
    }
  })();

})();

/* ---------- Nav dropdowns (Accommodation + Others) ----------
   The panel now opens purely on hover (see style.css ":hover"), plus
   ":focus-within" for keyboard/tab users — no click-to-toggle JS needed
   for opening/closing any more. Click behavior differs per trigger:
   - Accommodation: a real link (now points straight to
     family-room.html), so it's left alone and just navigates normally.
   - Others: has no page to go to, so its click is swallowed
     (event.preventDefault, no navigation) via [data-nav-noop] on the
     trigger in the HTML. */
(function () {
  var noopTriggers = document.querySelectorAll(".nav-dropdown-trigger[data-nav-noop]");
  noopTriggers.forEach(function (trigger) {
    trigger.setAttribute("aria-haspopup", "true");
    trigger.addEventListener("click", function (event) {
      event.preventDefault();
    });
  });
})();

/* ---------- Nav dropdown hover grace period (mirrors script.js) ----------
   Pure CSS ":hover" drops the panel the instant the pointer leaves
   ".nav-dropdown" by even a pixel — real mouse movement isn't perfectly
   straight, so tracking down to a lower row (e.g. Family Room) can nudge
   the cursor off the hoverable area for a frame and snap the panel shut
   before the click lands. Driving the open state from JS with a short
   close delay (cancelled if the pointer comes back before it fires)
   gives the panel some forgiveness, reusing the existing ".is-open" CSS
   hook — the ":hover"/":focus-within" CSS rules stay as a fallback. */
(function () {
  var dropdowns = document.querySelectorAll(".nav-dropdown");
  var CLOSE_DELAY_MS = 300;
  dropdowns.forEach(function (dropdown) {
    var closeTimer = null;
    dropdown.addEventListener("mouseenter", function () {
      if (closeTimer) { clearTimeout(closeTimer); closeTimer = null; }
      dropdown.classList.add("is-open");
    });
    dropdown.addEventListener("mouseleave", function () {
      if (closeTimer) clearTimeout(closeTimer);
      closeTimer = setTimeout(function () {
        dropdown.classList.remove("is-open");
        closeTimer = null;
      }, CLOSE_DELAY_MS);
    });
  });
})();

/* ==========================================================================
   Scroll-drift photo effect — reusable across every image on this page.
   Same "naiiwan" left-behind drift used on the homepage's
   Highlights/Gallery/Accommodation photos (see initImageDrift in
   script.js — duplicated here since these pages load room-detail.js, not
   script.js). Sets a --img-drift CSS custom property (composes with each
   image's own hover-zoom transform in style.css/room-detail.css instead
   of overwriting it). Honours reduced motion, only runs while each image
   is near the viewport.
   ========================================================================== */
function initRoomDetailImageDrift(selector, driftPx) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var wraps = Array.prototype.slice.call(document.querySelectorAll(selector));
  if (!wraps.length) return;

  var DRIFT_PX = driftPx;
  var SMOOTHING = 0.1;

  wraps.forEach(function (wrap) {
    var img = wrap.tagName === "IMG" ? wrap : wrap.querySelector("img");
    if (!img) return;
    var media = wrap.tagName === "IMG" ? wrap.parentElement : wrap;
    var nearViewport = false;
    var rafId = null;
    var currentShift = 0, targetShift = 0;

    function computeTarget() {
      var rect = media.getBoundingClientRect();
      var vh = window.innerHeight || document.documentElement.clientHeight;
      var progress = (vh - rect.top) / (vh + rect.height);
      progress = Math.max(0, Math.min(1, progress));
      targetShift = (progress - 0.5) * DRIFT_PX;
    }

    function tick() {
      rafId = null;
      computeTarget();
      currentShift += (targetShift - currentShift) * SMOOTHING;
      img.style.setProperty("--img-drift", currentShift.toFixed(2) + "px");
      if (nearViewport && Math.abs(targetShift - currentShift) > 0.05) {
        rafId = requestAnimationFrame(tick);
      }
    }

    function ensureLoopRunning() {
      if (rafId === null) rafId = requestAnimationFrame(tick);
    }

    function onScroll() {
      if (!nearViewport) return;
      ensureLoopRunning();
    }

    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          nearViewport = entry.isIntersecting;
          if (nearViewport) ensureLoopRunning();
        });
      }, { rootMargin: "25% 0px 25% 0px" });
      io.observe(media);
    } else {
      nearViewport = true;
      ensureLoopRunning();
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", function () { if (nearViewport) ensureLoopRunning(); });
  });
}

/* Parallax/scroll-drift on the Accommodation cards (Offers / Explore
   Rasdhoo) removed per request — the photos now stay static, no drift. */
/* Room hero photo (double/triple/family-room.html) — biggest drift range
   since it's the biggest, most prominent image on the page. Bumped from
   80 to 180 (±90px total swing) — paired with the wider 160%/-30% image
   buffer in room-detail.css above — for a proper, clearly visible
   parallax feel as the page scrolls past this hero, instead of the
   original barely-there ±40px shift. */
initRoomDetailImageDrift(".room-hero", 180);
/* 3-photo gallery strip. */
initRoomDetailImageDrift(".room-gallery-frame", 55);
/* "Other Rooms" cards at the bottom of each room-detail page. */
initRoomDetailImageDrift(".room-offers-grid .offer-card-media", 60);

/* ==========================================================================
   Make room offer-cards fully clickable — the "Other Rooms" cards at the
   bottom of each room-detail page (Double/Triple/Family), and the
   Accommodation cards on Offers / Explore Rasdhoo. Previously only the
   "More Details" text button itself was a link, so tapping the photo,
   room name, description, or price did nothing. Scoped to
   .room-offers-grid and #discover-accommodation only — Island Activities
   cards (Sharks, Snorkeling, ...) on Explore Rasdhoo are left alone since
   those don't link anywhere.

   Navigates with the exact same three lines the generic click handler
   above uses for every other link on the site (fade class, timeout, plain
   `window.location.href = ...` assignment) instead of dispatching a
   synthetic click on the hidden "More Details" link. Both approaches end
   up calling the same assignment, but doing it directly here removes any
   dependence on that click event correctly bubbling back up through this
   handler and into the generic document listener — this is a normal
   forward navigation exactly like clicking a real link, so the browser's
   own Back button already returns to whatever page was actually visited
   before this one (Double, Triple, Family, or wherever), never forced
   back to the homepage. Clicks that land on an actual link inside the
   card (More Details / Book Now) are left alone so they still fire
   through the generic handler normally and don't double-navigate. */
(function () {
  var cards = document.querySelectorAll(".room-offers-grid .offer-card, #discover-accommodation .offer-card");
  cards.forEach(function (card) {
    var detailsLink = card.querySelector(".offer-card-actions .offer-btn-outline");
    if (!detailsLink) return;
    var href = detailsLink.getAttribute("href");
    card.classList.add("offer-card-clickable");
    card.setAttribute("role", "link");
    card.setAttribute("tabindex", "0");
    card.setAttribute("aria-label", detailsLink.textContent.trim() + " — " + (card.querySelector("h3") ? card.querySelector("h3").textContent.trim() : ""));

    function go() {
      document.body.classList.add("is-leaving");
      window.setTimeout(function () { window.location.href = href; }, PAGE_TRANSITION_MS);
    }

    card.addEventListener("click", function (event) {
      if (event.target.closest("a")) return;
      go();
    });
    card.addEventListener("keydown", function (event) {
      if (event.key !== "Enter") return;
      if (event.target.closest("a")) return;
      event.preventDefault();
      go();
    });
  });
})();

/* ==========================================================================
   Room photo viewer — click any photo in the 3-photo strip to open it
   full-screen, same look and "grow from the photo" morph as the room viewer
   in book-now.html. Browses the room's own photos (data-photos) with the
   prev/next arrows, the thumbnail row, the keyboard (← → Esc) or a swipe.
   Reuses the .highlight-expand-* base classes from style.css; the room
   viewer-specific styling lives in room-detail.css.
   ========================================================================== */
(function () {
  "use strict";

  var gallery = document.querySelector(".room-gallery");
  var overlay = document.getElementById("room-expand-overlay");
  if (!gallery || !overlay) return;

  var frames = Array.prototype.slice.call(gallery.querySelectorAll(".room-gallery-frame"));
  if (!frames.length) return;

  var backdrop = document.getElementById("room-expand-backdrop");
  var panel = document.getElementById("room-expand-panel");
  var panelImg = document.getElementById("room-expand-img");
  var panelTitle = document.getElementById("room-expand-title");
  var panelDesc = document.getElementById("room-expand-desc");
  var panelThumbs = document.getElementById("room-expand-thumbs");
  var closeBtn = document.getElementById("room-expand-close");
  var prevBtn = document.getElementById("room-expand-prev");
  var nextBtn = document.getElementById("room-expand-next");

  var EXPAND_MS = 600;
  var COLLAPSE_MS = 480;
  var EASE_OPEN = "cubic-bezier(.16,1,.3,1)";
  var EASE_CLOSE = "cubic-bezier(.4,0,.2,1)";

  function abs(url) {
    try { return new URL(url, window.location.href).href; } catch (err) { return url; }
  }

  /* the room's photos, in order, without repeats */
  var firstImg = frames[0].querySelector("img");
  var raw = (firstImg.getAttribute("data-photos") || firstImg.getAttribute("src") || "").split("|").filter(Boolean);
  var photos = [];
  raw.forEach(function (url) {
    if (!photos.some(function (p) { return abs(p) === abs(url); })) photos.push(url);
  });
  if (!photos.length) return;

  var titleEl = document.querySelector(".room-intro h1");
  var title = titleEl ? titleEl.textContent.trim() : "";
  var desc = (gallery.getAttribute("data-room-desc") || "").trim();

  var activeFrame = null;
  var activeIndex = 0;
  var isAnimating = false;

  function setPanelRect(rect, radius) {
    panel.style.top = rect.top + "px";
    panel.style.left = rect.left + "px";
    panel.style.width = rect.width + "px";
    panel.style.height = rect.height + "px";
    panel.style.borderRadius = radius;
  }

  function getExpandedRect() {
    return {
      top: 0,
      left: 0,
      width: document.documentElement.clientWidth || window.innerWidth,
      height: document.documentElement.clientHeight || window.innerHeight
    };
  }

  function renderPanel() {
    panelImg.src = photos[activeIndex];
    panelImg.alt = title ? title + " — photo " + (activeIndex + 1) + " of " + photos.length : "";
    panelTitle.textContent = title;
    panelTitle.style.display = title ? "" : "none";
    panelDesc.textContent = desc;
    panelDesc.style.display = desc ? "" : "none";

    panelThumbs.innerHTML = "";
    if (photos.length > 1) {
      photos.forEach(function (url, i) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "room-expand-thumb" + (i === activeIndex ? " is-active" : "");
        btn.style.backgroundImage = "url('" + url + "')";
        btn.setAttribute("aria-label", "Photo " + (i + 1) + " of " + photos.length);
        btn.setAttribute("aria-pressed", i === activeIndex ? "true" : "false");
        btn.addEventListener("click", function (event) {
          event.stopPropagation();
          if (i !== activeIndex) showPhoto(i);
        });
        panelThumbs.appendChild(btn);
      });
      panelThumbs.style.display = "";
    } else {
      panelThumbs.style.display = "none";
    }
    var single = photos.length < 2;
    prevBtn.style.display = single ? "none" : "";
    nextBtn.style.display = single ? "none" : "";
  }

  function showPhoto(index) {
    activeIndex = (index + photos.length) % photos.length;
    panel.classList.add("is-swapping");
    window.setTimeout(function () {
      renderPanel();
      panel.classList.remove("is-swapping");
    }, 220);
  }

  function openViewer(frame) {
    if (isAnimating) return;
    isAnimating = true;
    activeFrame = frame;

    var img = frame.querySelector("img");
    var at = photos.map(abs).indexOf(abs(img.getAttribute("src")));
    activeIndex = at > -1 ? at : 0;
    renderPanel();

    var startRect = frame.getBoundingClientRect();

    overlay.classList.add("is-visible");
    document.body.classList.add("room-viewer-open", "highlight-expand-lock");

    panel.style.transition = "none";
    setPanelRect(startRect, "0px");
    panel.classList.add("is-active");
    void panel.offsetWidth; /* force reflow so the next change animates */

    requestAnimationFrame(function () {
      panel.style.transition = ["top", "left", "width", "height"].map(function (p) {
        return p + " " + EXPAND_MS + "ms " + EASE_OPEN;
      }).join(", ");
      backdrop.classList.add("is-visible");
      setPanelRect(getExpandedRect(), "0px");
    });

    window.setTimeout(function () {
      panel.classList.add("show-content");
      isAnimating = false;
      closeBtn.focus({ preventScroll: true });
    }, EXPAND_MS);
  }

  function closeViewer() {
    if (isAnimating || !activeFrame) return;
    isAnimating = true;
    panel.classList.remove("show-content");

    var frame = activeFrame;
    var endRect = frame.getBoundingClientRect();

    backdrop.classList.remove("is-visible");
    panel.style.transition = ["top", "left", "width", "height"].map(function (p) {
      return p + " " + COLLAPSE_MS + "ms " + EASE_CLOSE;
    }).join(", ");
    setPanelRect(endRect, "0px");

    window.setTimeout(function () {
      panel.classList.remove("is-active");
      overlay.classList.remove("is-visible");
      document.body.classList.remove("room-viewer-open", "highlight-expand-lock");
      isAnimating = false;
      activeFrame = null;
      frame.focus({ preventScroll: true });
    }, COLLAPSE_MS);
  }

  /* make each photo in the strip clickable (mouse, touch, Enter / Space) */
  frames.forEach(function (frame) {
    frame.setAttribute("role", "button");
    frame.setAttribute("tabindex", "0");
    frame.setAttribute("aria-haspopup", "dialog");
    frame.setAttribute("aria-label", "View " + (title || "room") + " photos");
    frame.addEventListener("click", function () { openViewer(frame); });
    frame.addEventListener("keydown", function (event) {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      openViewer(frame);
    });
  });

  closeBtn.addEventListener("click", closeViewer);
  backdrop.addEventListener("click", closeViewer);
  prevBtn.addEventListener("click", function () { showPhoto(activeIndex - 1); });
  nextBtn.addEventListener("click", function () { showPhoto(activeIndex + 1); });

  document.addEventListener("keydown", function (event) {
    if (!panel.classList.contains("is-active") || isAnimating) return;
    if (event.key === "Escape") closeViewer();
    else if (event.key === "ArrowRight") showPhoto(activeIndex + 1);
    else if (event.key === "ArrowLeft") showPhoto(activeIndex - 1);
  });

  /* swipe left / right on the photo (mobile) */
  var touchX = null;
  var touchY = null;
  panel.addEventListener("touchstart", function (event) {
    if (event.touches.length !== 1) { touchX = null; return; }
    touchX = event.touches[0].clientX;
    touchY = event.touches[0].clientY;
  }, { passive: true });
  panel.addEventListener("touchend", function (event) {
    if (touchX === null || photos.length < 2 || isAnimating) return;
    var dx = event.changedTouches[0].clientX - touchX;
    var dy = event.changedTouches[0].clientY - touchY;
    touchX = null;
    if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    showPhoto(activeIndex + (dx < 0 ? 1 : -1));
  }, { passive: true });
})();
