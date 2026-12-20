/* Booking drawer: intercepts every "Book now" link (href="book-now.html")
   and drops the booking form down from the top instead of navigating. */
(function () {
  "use strict";
  if (/[?&]embed=1/.test(location.search)) return;           /* never nest inside the embedded form itself */
  if (/book-now\.html$/i.test(location.pathname)) return;     /* the standalone page keeps its own form */

  var FORM_URL = "book-now.html?embed=1";
  var root, frame, closeBtn, lastTrigger = null, loadedUrl = "";
  var dirty = false, confirmEl = null, keepBtn = null, pushed = false, ignorePop = false;
  var DRAFT_KEY = "dhaankolhuBookingDraft";

  /* "Enquire Now" links on an excursion page point at
     book-now.html?type=activity&activity=<slug>; they open the same drawer
     with the form in activity mode. Anything else opens the normal stay form. */
  function embedUrl(href, trigger) {
    var q = (href || "").split("?")[1] || "";
    q = q.split("#")[0];
    if (/(^|&)type=activity(&|$)/.test(q)) return FORM_URL + "&" + q.replace(/(^|&)embed=1(&|$)/, "$2");
    var room = new URLSearchParams(q).get("room");
    if (!room && trigger) {
      var roomCard = trigger.closest(".ar-room, .offer-card");
      var roomTitle = roomCard && roomCard.querySelector("h3");
      if (roomTitle && /^(Double|Triple|Family) Room$/i.test(roomTitle.textContent.trim())) room = roomTitle.textContent.trim();
    }
    return room ? FORM_URL + "&room=" + encodeURIComponent(room) : FORM_URL;
  }

  function build() {
    if (root) return;
    root = document.createElement("div");
    root.className = "bd-root";
    root.setAttribute("aria-hidden", "true");
    root.innerHTML =
      '<div class="bd-backdrop"></div>' +
      '<section class="bd-sheet" role="dialog" aria-modal="true" aria-label="Book your stay">' +
        '<button type="button" class="bd-close" aria-label="Close booking">' +
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>' +
        '</button>' +
        '<iframe class="bd-frame" title="Booking inquiry" loading="eager"></iframe>' +
        '<div class="bd-waves" aria-hidden="true"><div class="bd-wave bd-wave-1"></div><div class="bd-wave bd-wave-2"></div><div class="bd-wave bd-wave-3"></div></div>' +
      '</section>';
    document.body.appendChild(root);
    frame = root.querySelector(".bd-frame");
    closeBtn = root.querySelector(".bd-close");
    root.querySelector(".bd-backdrop").addEventListener("click", requestClose);
    closeBtn.addEventListener("click", requestClose);
    buildConfirm();
    /* the form inside the iframe reports when its photo viewer opens/closes */
    window.addEventListener("message", function (e) {
      if (!e.data || !frame || e.source !== frame.contentWindow) return;
      if (e.data.type === "bk-room-viewer") {
        root.classList.toggle("viewer-open", !!e.data.open);
        return;
      }
      if (e.data.type === "bk-send-screen") {
        root.classList.toggle("send-screen", !!e.data.on);
        if (e.data.on) dirty = false;
        return;
      }
      if (e.data.type === "bk-dirty") { dirty = !!e.data.dirty; return; }
      /* booking summary PDF: save it from the parent page, never inside the iframe */
      if (e.data.type === "bk-download-pdf" && e.data.blob) {
        var url = URL.createObjectURL(e.data.blob);
        var a = document.createElement("a");
        a.href = url;
        a.download = e.data.filename || "Booking-Enquiry.pdf";
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      }
    });
  }

  function load(url) {
    build();
    url = url || FORM_URL;
    if (loadedUrl !== url) { frame.src = url; loadedUrl = url; }
  }

  function open(trigger, url) {
    load(url);
    lastTrigger = trigger || null;
    /* close the mobile menu if it is what the guest tapped from */
    var menu = document.getElementById("mobile-menu"), mt = document.getElementById("menu-trigger");
    if (menu && mt && menu.classList.contains("is-open")) mt.click();
    root.setAttribute("aria-hidden", "false");
    document.documentElement.classList.add("bd-lock");
    window.requestAnimationFrame(function () {
      window.requestAnimationFrame(function () { root.classList.add("is-open"); });
    });
    window.setTimeout(function () { try { closeBtn.focus({ preventScroll: true }); } catch (e) {} }, 500);
    /* one history entry so the browser Back button closes the drawer (with the same discard check) */
    if (!pushed) { try { history.pushState({ bd: 1 }, ""); pushed = true; } catch (e) {} }
  }

  /* ---- "Discard or continue?" popup, centred on screen ---- */
  function buildConfirm() {
    confirmEl = document.createElement("div");
    confirmEl.className = "bd-confirm";
    confirmEl.setAttribute("aria-hidden", "true");
    confirmEl.innerHTML =
      '<div class="bd-confirm-card" role="alertdialog" aria-modal="true" aria-labelledby="bd-confirm-title" aria-describedby="bd-confirm-text">' +
        '<h3 id="bd-confirm-title">Leave your inquiry?</h3>' +
        '<p id="bd-confirm-text">You\u2019ve already filled in some details. If you leave now, they will be discarded.</p>' +
        '<div class="bd-confirm-actions">' +
          '<button type="button" class="bd-confirm-discard">Discard</button>' +
          '<button type="button" class="bd-confirm-keep">Continue</button>' +
        '</div>' +
      '</div>';
    root.appendChild(confirmEl);
    keepBtn = confirmEl.querySelector(".bd-confirm-keep");
    keepBtn.addEventListener("click", hideConfirm);
    confirmEl.querySelector(".bd-confirm-discard").addEventListener("click", discard);
    confirmEl.addEventListener("click", function (e) { if (e.target === confirmEl) hideConfirm(); });
  }
  function showConfirm() {
    if (!confirmEl) return;
    confirmEl.classList.add("is-open");
    confirmEl.setAttribute("aria-hidden", "false");
    window.setTimeout(function () { try { keepBtn.focus({ preventScroll: true }); } catch (e) {} }, 60);
  }
  function hideConfirm() {
    if (!confirmEl) return;
    confirmEl.classList.remove("is-open");
    confirmEl.setAttribute("aria-hidden", "true");
  }
  function discard() {
    try { window.localStorage.removeItem(DRAFT_KEY); } catch (e) {}
    dirty = false;
    hideConfirm();
    close();
    /* fresh, empty form for next time (after the drawer has slid away) */
    window.setTimeout(function () { try { frame.contentWindow.location.reload(); } catch (e) { loadedUrl = ""; } }, 900);
  }
  function requestClose() {
    if (!root || !root.classList.contains("is-open")) return;
    if (dirty) { showConfirm(); return; }
    close();
  }
  window.addEventListener("popstate", function () {
    if (ignorePop) { ignorePop = false; return; }
    if (!root || !root.classList.contains("is-open")) { pushed = false; return; }
    if (dirty) {
      try { history.pushState({ bd: 1 }, ""); pushed = true; } catch (e) {}
      showConfirm();
    } else {
      pushed = false;
      close();
    }
  });

  function close() {
    if (!root || !root.classList.contains("is-open")) return;
    if (pushed) { pushed = false; ignorePop = true; try { history.back(); } catch (e) { ignorePop = false; } }
    hideConfirm();
    root.classList.remove("is-open");
    root.setAttribute("aria-hidden", "true");
    document.documentElement.classList.remove("bd-lock");
    if (lastTrigger && lastTrigger.focus) { try { lastTrigger.focus({ preventScroll: true }); } catch (e) {} }
  }

  /* capture phase: runs before the site's own page-fade link handler */
  document.addEventListener("click", function (event) {
    var link = event.target.closest && event.target.closest('a[href]');
    if (!link) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button) return;
    var href = link.getAttribute("href") || "";
    if (!/^(\.\/)?book-now\.html(\?|#|$)/i.test(href)) return;
    event.preventDefault();
    event.stopPropagation();
    open(link, embedUrl(href, link));
  }, true);

  document.addEventListener("keydown", function (event) {
    if (event.key !== "Escape") return;
    if (confirmEl && confirmEl.classList.contains("is-open")) { hideConfirm(); return; }
    requestClose();
  });
  window.addEventListener("message", function (event) {
    if (event.origin !== location.origin) return;
    if (event.data && event.data.type === "dhk-close-booking") requestClose();
  });

  /* warm the form up as soon as someone shows intent, so the drop is instant */
  function pageUrl() {
    var m = /activity\.html$/i.test(location.pathname) && /[?&]a=([^&#]+)/.exec(location.search);
    return m ? FORM_URL + "&type=activity&activity=" + m[1] : FORM_URL;
  }
  function warm(href, trigger) { load(typeof href === "string" ? embedUrl(href, trigger) : pageUrl()); }
  document.addEventListener("pointerover", function (event) {
    var a = event.target.closest && event.target.closest('a[href^="book-now.html"]');
    if (a) warm(a.getAttribute("href"), a);
  }, { passive: true, once: true });
  document.addEventListener("touchstart", function (event) {
    var a = event.target.closest && event.target.closest('a[href^="book-now.html"]');
    if (a) warm(a.getAttribute("href"), a);
  }, { passive: true, once: true });
  if ("requestIdleCallback" in window) window.requestIdleCallback(function () { warm(); }, { timeout: 4000 });
  else window.setTimeout(warm, 2500);
})();
