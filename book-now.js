/* Book Now — Dhaankolhu Rasdhoo Island: step flow, live booking summary ticket, rise-up transitions. */
(function () {
  "use strict";

  /* ==========================================================================
     Smooth cross-page transitions (matches script.js on the main site) —
     fades this page IN on load, and fades OUT before navigating to another
     page (e.g. tapping the logo or a nav link back to index.html).
     ========================================================================== */
  var PAGE_TRANSITION_MS = 260;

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

  /* Same quick, smooth lazy-image fade-in as script.js (room photos, footer
     mark, chat icons, and the dynamically-sourced FLIP room-expand image) —
     300ms fade instead of an abrupt pop, skipped entirely for anything
     already cached so it never feels like an added delay. */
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


  /* ---------- embed mode (inside the booking drawer on every page) ---------- */
  if (document.documentElement.classList.contains("is-embed")) {
    document.querySelectorAll("a[href]").forEach(function (a) { if (!a.getAttribute("target")) a.setAttribute("target", "_top"); });
    document.addEventListener("keydown", function (event) {
      if (event.key !== "Escape") return;
      if (document.querySelector(".bk-cal.is-open, .bk-code-panel.is-open, .highlight-expand-overlay.is-visible")) return;
      try { window.parent.postMessage({ type: "dhk-close-booking" }, window.location.origin); } catch (e) {}
    });
  }

  /* tell the drawer when the "One step left" screen is showing, so it can hide its X */
  (function () {
    var done = document.getElementById("bk-success");
    if (!done || !window.ResizeObserver || window.parent === window) return;
    new ResizeObserver(function () {
      window.parent.postMessage({ type: "bk-send-screen", on: done.offsetHeight > 0 }, "*");
    }).observe(done);
  })();

  /* ---------- unsaved-input tracking: the drawer asks "Discard or continue?" before closing ---------- */
  (function () {
    var formEl = document.getElementById("bk-form");
    var doneEl = document.getElementById("bk-success");
    if (!formEl) return;
    var lastDirty = null;
    function val(id) { var el = document.getElementById(id); return el ? String(el.value || "").trim() : ""; }
    function isDirty() {
      if (doneEl && doneEl.offsetHeight > 0) return false;      /* inquiry already sent */
      return !!(val("bk-name") || val("bk-email") || val("bk-phone") || val("bk-arrival") || val("bk-departure") ||
        document.querySelector(".op-extra-row"));
    }
    function report() {
      var d = isDirty();
      if (d === lastDirty) return;
      lastDirty = d;
      if (window.parent !== window) { try { window.parent.postMessage({ type: "bk-dirty", dirty: d }, "*"); } catch (e) {} }
    }
    formEl.addEventListener("input", report);
    formEl.addEventListener("change", report);
    formEl.addEventListener("click", function () { window.setTimeout(report, 0); });
    window.setTimeout(report, 400);                              /* restored draft */
    window.setInterval(report, 1500);                            /* safety net (e.g. success screen) */
    if (window.parent === window) {
      /* standalone page: the browser's own "leave site?" prompt */
      window.addEventListener("beforeunload", function (e) {
        if (!isDirty()) return;
        e.preventDefault(); e.returnValue = "";
      });
    }
  })();

  /* ---------- header + mobile menu (matches script.js on the main site) ---------- */
  var header = document.getElementById("site-header");
  var menu = document.getElementById("mobile-menu");
  var menuTrigger = document.getElementById("menu-trigger");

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

  /* No hero image on this page anymore, so the header should always use its solid
     "scrolled" style (dark text on white) rather than the transparent variant meant
     to sit on top of a dark hero photo. */
  header.classList.add("is-scrolled");

  /* hide navbar when scrolling down, reveal it again on scroll up — matches
     the behavior in script.js on the main site.
     NOTE: the step-transition auto-close (hideHeaderForStep) stays disabled
     below — header only reacts to scroll direction now, not to step changes. */
  var scrollTicking = false;
  var lastScrollY = window.scrollY;
  var HIDE_AFTER = 120;
  function applyHeaderScrollState() {
    var currentY = window.scrollY;
    var scrollingUp = currentY < lastScrollY;
    var scrollingDown = currentY > lastScrollY;
    if (scrollingUp) {
      header.classList.remove("is-hidden");
      header.classList.remove("is-drawer-hidden");
    } else if (scrollingDown && currentY > HIDE_AFTER && !menu.classList.contains("is-open")) {
      header.classList.add("is-hidden");
    }
    lastScrollY = currentY;
    scrollTicking = false;
  }

  /* closes the header like a drawer — smooth 1.5s slide-up — the moment the
     person starts moving through the booking steps (Next button or tapping
     a rail tab), regardless of current scroll position. It only reopens on
     an explicit scroll-up (handled in applyHeaderScrollState above).
     NOTE: disabled per request — header stays visible through step changes. */
  function hideHeaderForStep() {
    header.classList.remove("is-drawer-hidden");
    header.classList.remove("is-hidden");
  }

  window.addEventListener("scroll", function () {
    if (menu.classList.contains("is-open")) setMenu(false);
    if (!scrollTicking) {
      window.requestAnimationFrame(applyHeaderScrollState);
      scrollTicking = true;
    }
  }, { passive: true });

  menuTrigger.addEventListener("click", function () {
    header.classList.remove("is-hidden");
    header.classList.remove("is-drawer-hidden");
    setMenu(!menu.classList.contains("is-open"));
  });
  document.querySelectorAll(".mobile-menu a").forEach(function (link) {
    link.addEventListener("click", function () { setMenu(false); });
  });
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") setMenu(false);
  });
  document.querySelectorAll(".js-scroll-top").forEach(function (button) {
    button.addEventListener("click", function () {
      setMenu(false);
      var target = document.getElementById("booking-flow");
      if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });

  /* ---------- scroll reveal (below-the-fold content) ---------- */
  var revealObserver = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });
  document.querySelectorAll(".reveal").forEach(function (node) { revealObserver.observe(node); });

  /* ---------- hero rise-in on load ---------- */
  document.querySelectorAll(".bk-hero-content .rise").forEach(function (node, index) {
    window.setTimeout(function () { node.classList.add("is-up"); }, 220 + index * 140);
  });

  /* ================================================================
     Booking flow
     ================================================================ */
  var form = document.getElementById("bk-form");
  var panel = document.querySelector(".op-panel");
  var bkGrid = document.querySelector(".bk-grid");
  var successView = document.getElementById("bk-success");
  var nextBtn = document.getElementById("bk-next");
  var actions = document.getElementById("bk-actions");

  /* keep the 5-step rail + top of the booking panel in view on every step
     change (Next, or a rail-tab click), so people always land back up top
     instead of wherever the previous step happened to be scrolled to */
  var bkRailOuter = document.querySelector(".bk-rail-outer");
  function scrollPanelIntoView() {
    var anchor = (bkRailOuter && bkRailOuter.offsetParent) ? bkRailOuter : panel;
    if (!anchor) return;
    /* the fixed site header is ~106px tall once scrolled — this offset has
       to clear that plus a bit of breathing room, or the rail lands
       partly hidden behind/flush against the navbar instead of just below it */
    var headerOffset = 130;
    var top = anchor.getBoundingClientRect().top + window.pageYOffset - headerOffset;
    window.scrollTo({ top: top, behavior: "smooth" });
  }
  var railSteps = document.querySelectorAll(".bk-rail-step");
  var railEl = document.getElementById("bk-rail");
  var railIndicator = document.getElementById("bk-rail") ? document.querySelector(".bk-rail-indicator") : null;
  var reviewList = document.getElementById("bk-review-list");
  var reviewDownloadLink = document.getElementById("bk-review-download-link");

  var arrivalInput = document.getElementById("bk-arrival");
  var departureInput = document.getElementById("bk-departure");
  var arrivalTrigger = document.getElementById("bk-arrival-trigger");
  var departureTrigger = document.getElementById("bk-departure-trigger");
  var arrivalTimeInput = document.getElementById("bk-arrival-time");
  var departureTimeInput = document.getElementById("bk-departure-time");
  var roomGrid = document.getElementById("bk-room-grid");
  var adultsInput = document.getElementById("bk-adults");
  var adultsMinus = document.getElementById("bk-adults-minus");
  var adultsPlus = document.getElementById("bk-adults-plus");
  var childrenInput = document.getElementById("bk-children");
  var childrenMinus = document.getElementById("bk-children-minus");
  var childrenPlus = document.getElementById("bk-children-plus");
  var occupancyNote = document.getElementById("bk-occupancy-note");
  var nameInput = document.getElementById("bk-name");
  var emailInput = document.getElementById("bk-email");
  var phoneInput = document.getElementById("bk-phone");

  var ticketTotalEl = document.getElementById("bk-ticket-total");
  var ticketCodeEl = document.getElementById("bk-ticket-code");

  var CHECKIN_TIME = "13:00";   /* check-in  1:00 PM */
  var CHECKOUT_TIME = "12:00";  /* check-out 12:00 PM */
  var state = { arrival: "", departure: "", arrivalTime: CHECKIN_TIME, departureTime: CHECKOUT_TIME, room: null, price: 0, adults: 2, children: 0, pax: 2, name: "", email: "", phone: "", country: "", mode: "stay", actSlug: "" };
  var currentStep = 1;   /* rooms only - the flow starts at Dates */
  var TOTAL_STEPS = 4;
  var pdfDownloaded = false;

  /* ---------- draft persistence (so filled-in info survives back/forward nav and reloads) ---------- */
  var DRAFT_KEY = "dhaankolhuBookingDraft";

  function saveDraft() {
    try {
      window.localStorage.setItem(DRAFT_KEY, JSON.stringify({
        state: state,
        currentStep: currentStep,
        maxStepReached: maxStepReached,
        selectedPhoneCode: selectedPhoneCode
      }));
    } catch (err) {
      /* storage unavailable (private mode, quota, etc.) — fail silently */
    }
  }

  function clearDraft() {
    try { window.localStorage.removeItem(DRAFT_KEY); } catch (err) { /* ignore */ }
  }

  function loadDraft() {
    try {
      var raw = window.localStorage.getItem(DRAFT_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (err) {
      return null;
    }
  }

  /* today as the earliest selectable date */
  var todayStr = (function () {
    var now = new Date();
    return toISO(now.getFullYear(), now.getMonth(), now.getDate());
  })();

  /* ---------- dates ---------- */
  arrivalInput.addEventListener("change", function () {
    state.arrival = arrivalInput.value;
    validateStep();
    updateTicket("dates");
    saveDraft();
  });
  departureInput.addEventListener("change", function () {
    state.departure = departureInput.value;
    validateStep();
    updateTicket("dates");
    saveDraft();
  });
  arrivalTimeInput.addEventListener("change", function () {
    state.arrivalTime = arrivalTimeInput.value;
    updateTicket("dates");
    saveDraft();
  });
  departureTimeInput.addEventListener("change", function () {
    state.departureTime = departureTimeInput.value;
    updateTicket("dates");
    saveDraft();
  });

  /* ---------- custom calendar dropdown ----------
     Was previously a native <input type="date">, which hands its popup
     entirely to the browser — but on mobile Chrome that popup's own
     positioning/hit-testing turned out to be fragile (see the
     .bk-step.is-current fix above: any ancestor transform threw it off,
     so dates painted fine but silently didn't register taps). This
     version is a plain, self-built panel: same look on every phone and
     desktop browser by construction, because we're the ones placing it
     and handling its clicks — no browser-specific popup behavior left to
     break. The two <input type="hidden"> fields (#bk-arrival /
     #bk-departure) stay the source of truth for the rest of this file —
     everything downstream (state.arrival/departure, syncDepartureMin,
     validation, the draft, the ticket) still just reads their ISO
     .value and reacts to their "change" event, unchanged. */

  function toISO(y, m, d) {
    var mm = String(m + 1).padStart(2, "0");
    var dd = String(d).padStart(2, "0");
    return y + "-" + mm + "-" + dd;
  }

  function parseISO(iso) {
    var parts = (iso || "").split("-");
    return { y: Number(parts[0]), m: Number(parts[1]) - 1, d: Number(parts[2]) };
  }

  var MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

  function formatDisplayDate(iso) {
    if (!iso) return "";
    var p = parseISO(iso);
    return p.d + " " + MONTH_NAMES[p.m].slice(0, 3) + " " + p.y;
  }

  /* date text shown inside the Arrival / Departure fields (times are shown beside the pax field) */
  function triggerText(iso, hhmm) {
    if (!iso) return "Select date";
    var pd = parseISO(iso);
    return String(pd.d).padStart(2, "0") + "-" + String(pd.m + 1).padStart(2, "0") + "-" + pd.y;
  }

  function to12Hour(hhmm) {
    var parts = (hhmm || "12:00").split(":");
    var h = Number(parts[0]);
    var m = parts[1] || "00";
    var period = h >= 12 ? "PM" : "AM";
    var h12 = h % 12;
    if (h12 === 0) h12 = 12;
    return { hour: String(h12), minute: m, period: period };
  }

  function formatTime(hhmm) {
    if (!hhmm) return "";
    var t = to12Hour(hhmm);
    return t.hour + ":" + t.minute + " " + t.period;
  }

  function syncDepartureMin() {
    departureInput.min = arrivalInput.value || todayStr;
    /* if departure is no longer after the (possibly new) arrival, clear it */
    if (departureInput.value && departureInput.value <= arrivalInput.value) {
      departureInput.value = "";
      departureInput.dispatchEvent(new Event("change", { bubbles: true }));
    }
    departureCal.setMin(departureInput.min);
  }

  /* ---- one shared panel, reused for whichever field is currently open ---- */
  var calPanel = document.createElement("div");
  calPanel.className = "bk-cal";
  calPanel.setAttribute("role", "dialog");
  calPanel.innerHTML =
    '<div class="bk-cal-head">' +
      '<button type="button" class="bk-cal-nav" data-cal-prev aria-label="Previous month"><svg viewBox="0 0 24 24" fill="none"><path d="M15 5L8 12L15 19" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>' +
      '<span class="bk-cal-title" data-cal-title></span>' +
      '<button type="button" class="bk-cal-nav" data-cal-next aria-label="Next month"><svg viewBox="0 0 24 24" fill="none"><path d="M9 5L16 12L9 19" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>' +
    '</div>' +
    '<div class="bk-cal-weekdays"><span>Sun</span><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span></div>' +
    '<div class="bk-cal-grid" data-cal-grid></div>' +
    '<div class="bk-cal-foot">' +
      '<span class="bk-cal-summary" data-cal-summary aria-live="polite"></span>' +
      '<span class="bk-cal-actions">' +
      '<button type="button" class="bk-cal-reset" data-cal-reset aria-label="Clear the selected dates"><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M3.5 4.5v4.6h4.6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>Reset</button>' +
      '<button type="button" class="bk-cal-done" data-cal-done>Done</button>' +
      '</span>' +
    '</div>';
  document.body.appendChild(calPanel);

  var calTitleEl = calPanel.querySelector("[data-cal-title]");
  var calGridEl = calPanel.querySelector("[data-cal-grid]");
  var calPrevBtn = calPanel.querySelector("[data-cal-prev]");
  var calNextBtn = calPanel.querySelector("[data-cal-next]");
  var calResetBtn = calPanel.querySelector("[data-cal-reset]");
  var calSummaryEl = calPanel.querySelector("[data-cal-summary]");

  /* short status line on the left of the footer: "3 nights", "Now pick your departure"… */
  function calSummaryText() {
    var a = arrivalInput.value, d = departureInput.value;
    if (isActivity()) { var v = activeCal ? activeCal.hiddenInput.value : a; return v ? formatDisplayDate(v) : "Select a date"; }
    if (!a) return "Select your dates";
    if (!d) return "Pick departure";
    var pa = parseISO(a), pd = parseISO(d);
    var nights = Math.round((Date.UTC(pd.y, pd.m, pd.d) - Date.UTC(pa.y, pa.m, pa.d)) / 86400000);
    return nights + (nights === 1 ? " night" : " nights");
  }

  var activeCal = null; /* the field-controller currently driving the shared panel */

  function positionCalPanel(triggerEl, allowScroll) {
    var rect = triggerEl.getBoundingClientRect();
    var gap = 8;
    var panelWidth = calPanel.offsetWidth || 296;
    calPanel.style.maxHeight = "";
    var panelHeight = calPanel.offsetHeight || 320;
    var spaceBelow = window.innerHeight - rect.bottom - gap - 8;
    /* always open directly under the date field: first nudge the page up so the
       whole calendar fits, otherwise let the calendar scroll inside itself */
    if (allowScroll && panelHeight > spaceBelow) {
      var delta = Math.min(panelHeight - spaceBelow, Math.max(0, rect.top - 72));
      if (delta > 0) {
        window.scrollTo({ top: (window.pageYOffset || document.documentElement.scrollTop) + delta, behavior: "instant" });
        rect = triggerEl.getBoundingClientRect();
        spaceBelow = window.innerHeight - rect.bottom - gap - 8;
      }
    }
    var top = rect.bottom + gap;
    var left = rect.left;
    var maxLeft = window.innerWidth - panelWidth - 8;
    if (left > maxLeft) left = Math.max(8, maxLeft);
    if (panelHeight > spaceBelow) {
      if (spaceBelow >= 200 || rect.top < panelHeight + 16) {
        calPanel.style.maxHeight = Math.max(200, spaceBelow) + "px";
      } else {
        top = rect.top - gap - panelHeight;       /* no room below at all */
      }
    }
    calPanel.style.top = top + "px";
    calPanel.style.left = left + "px";
  }

  function createCalendar(config) {
    /* config: { triggerEl, hiddenInput, min } */
    var controller = {
      min: config.min || todayStr,
      viewY: 0,
      viewM: 0,
      triggerEl: config.triggerEl,
      hiddenInput: config.hiddenInput
    };

    controller.render = function () {
      calTitleEl.textContent = MONTH_NAMES[controller.viewM] + " " + controller.viewY;
      var firstOfMonth = new Date(controller.viewY, controller.viewM, 1);
      var startWeekday = firstOfMonth.getDay();
      var daysInMonth = new Date(controller.viewY, controller.viewM + 1, 0).getDate();
      var daysInPrevMonth = new Date(controller.viewY, controller.viewM, 0).getDate();
      var selected = controller.hiddenInput.value;
      var min = controller.min;
      var rangeStart = arrivalInput.value, rangeEnd = departureInput.value;
      var showRange = !isActivity() && rangeStart && rangeEnd && rangeEnd > rangeStart;

      var cellsHtml = "";
      for (var i = 0; i < 42; i++) {
        var dayNum = i - startWeekday + 1;
        var cellY = controller.viewY, cellM = controller.viewM, isOutside = false;
        if (dayNum < 1) {
          cellM = controller.viewM - 1; cellY = cellM < 0 ? controller.viewY - 1 : controller.viewY; cellM = (cellM + 12) % 12;
          dayNum = daysInPrevMonth + dayNum;
          isOutside = true;
        } else if (dayNum > daysInMonth) {
          dayNum = dayNum - daysInMonth;
          cellM = controller.viewM + 1; cellY = cellM > 11 ? controller.viewY + 1 : controller.viewY; cellM = cellM % 12;
          isOutside = true;
        }
        var iso = toISO(cellY, cellM, dayNum);
        var disabled = iso < min;
        var classes = "bk-cal-day";
        if (isOutside) classes += " is-outside";
        if (iso === todayStr) classes += " is-today";
        if (showRange) {
          if (iso === rangeStart) classes += " is-selected is-range-start";
          else if (iso === rangeEnd) classes += " is-selected is-range-end";
          else if (iso > rangeStart && iso < rangeEnd) classes += " is-range";
        } else if (iso === selected || (!isActivity() && rangeStart && !rangeEnd && iso === rangeStart)) classes += " is-selected";
        cellsHtml += '<button type="button" class="' + classes + '" data-iso="' + iso + '"' + (disabled ? " disabled" : "") + '>' + dayNum + "</button>";
      }
      calGridEl.innerHTML = cellsHtml;

      var minParsed = parseISO(min);
      calPrevBtn.disabled = (controller.viewY < minParsed.y) || (controller.viewY === minParsed.y && controller.viewM <= minParsed.m);
      calResetBtn.disabled = isActivity() ? !controller.hiddenInput.value : (!arrivalInput.value && !departureInput.value);
      calSummaryEl.textContent = calSummaryText();
    };

    controller.gotoMonth = function (y, m) {
      if (m < 0) { m = 11; y -= 1; }
      if (m > 11) { m = 0; y += 1; }
      controller.viewY = y; controller.viewM = m;
      controller.render();
    };

    controller.open = function () {
      var base = controller.hiddenInput.value || controller.min;
      var p = parseISO(base);
      controller.viewY = p.y; controller.viewM = p.m;
      activeCal = controller;
      calPanel.classList.toggle("is-compact", isActivity());   /* smaller calendar on the activity form so no scrolling is needed */
      controller.render();
      calPanel.classList.add("is-open");
      controller.triggerEl.classList.add("is-open");
      controller.triggerEl.setAttribute("aria-expanded", "true");
      positionCalPanel(controller.triggerEl, true);
      /* recompute once real layout has settled (panel just became visible) */
      window.requestAnimationFrame(function () { positionCalPanel(controller.triggerEl); });
    };

    controller.close = function () {
      if (activeCal !== controller) return;
      calPanel.classList.remove("is-open");
      controller.triggerEl.classList.remove("is-open");
      controller.triggerEl.setAttribute("aria-expanded", "false");
      activeCal = null;
    };

    controller.setValue = function (iso) {
      controller.hiddenInput.value = iso;
      controller.triggerEl.textContent = triggerText(iso, controller.hiddenInput === arrivalInput ? CHECKIN_TIME : CHECKOUT_TIME);
      controller.triggerEl.setAttribute("data-empty", iso ? "false" : "true");
      controller.hiddenInput.dispatchEvent(new Event("change", { bubbles: true }));
    };

    controller.setMin = function (newMin) {
      controller.min = newMin || todayStr;
      if (activeCal === controller) controller.render();
    };

    return controller;
  }

  var arrivalCal = createCalendar({ triggerEl: arrivalTrigger, hiddenInput: arrivalInput, min: todayStr });
  var departureCal = createCalendar({ triggerEl: departureTrigger, hiddenInput: departureInput, min: todayStr });

  /* keep departure's own min (and its selected value, if it's no longer
     valid) in sync every time arrival changes — same rule as before */
  arrivalInput.addEventListener("change", syncDepartureMin);

  /* move the open calendar to another field without closing it (smooth slide) */
  function switchCal(target) {
    var prev = activeCal;
    if (prev && prev !== target) {
      prev.triggerEl.classList.remove("is-open");
      prev.triggerEl.setAttribute("aria-expanded", "false");
    }
    calPanel.classList.add("is-moving");
    target.open();
    window.setTimeout(function () { calPanel.classList.remove("is-moving"); }, 480);
  }

  arrivalTrigger.addEventListener("click", function (event) {
    event.stopPropagation();
    if (activeCal === arrivalCal) { arrivalCal.close(); return; }
    if (activeCal) switchCal(arrivalCal); else arrivalCal.open();
  });
  departureTrigger.addEventListener("click", function (event) {
    event.stopPropagation();
    if (activeCal === departureCal) { departureCal.close(); return; }
    if (activeCal) switchCal(departureCal); else departureCal.open();
  });

  /* picking a date keeps the calendar open so the choice stays visible;
     it closes with Done, Esc, or a click outside */
  calGridEl.addEventListener("click", function (event) {
    var btn = event.target.closest(".bk-cal-day");
    if (!btn || btn.disabled || !activeCal) return;
    var wasArrival = activeCal === arrivalCal;
    activeCal.setValue(btn.getAttribute("data-iso"));
    if (wasArrival && !isActivity()) {
      switchCal(departureCal);               /* straight on to the departure date */
    } else {
      activeCal.render();
    }
  });
  calPanel.querySelector("[data-cal-done]").addEventListener("click", function () {
    if (activeCal) activeCal.close();
  });
  calPrevBtn.addEventListener("click", function () {
    if (activeCal) activeCal.gotoMonth(activeCal.viewY, activeCal.viewM - 1);
  });
  calNextBtn.addEventListener("click", function () {
    if (activeCal) activeCal.gotoMonth(activeCal.viewY, activeCal.viewM + 1);
  });
  /* Reset — clears the chosen date(s) and starts over from Arrival */
  calResetBtn.addEventListener("click", function () {
    if (calResetBtn.disabled) return;
    if (isActivity() && activeCal) { activeCal.setValue(""); activeCal.render(); return; }
    departureCal.setValue("");
    arrivalCal.setValue("");
    switchCal(arrivalCal);
  });

  document.addEventListener("click", function (event) {
    if (!activeCal) return;
    /* composedPath: the clicked day button may already have been re-rendered (detached) by now */
    var path = event.composedPath ? event.composedPath() : [];
    if (path.indexOf(calPanel) !== -1 || calPanel.contains(event.target) || event.target === arrivalTrigger || event.target === departureTrigger) return;
    if (activeCal.triggerEl.contains && activeCal.triggerEl.contains(event.target)) return;
    activeCal.close();
  });
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && activeCal) activeCal.close();
  });
  window.addEventListener("scroll", function (event) {
    /* ignore the calendar's own inner scrolling (it would reset its height) */
    if (event.target === calPanel || (calPanel.contains && event.target instanceof Node && calPanel.contains(event.target))) return;
    if (activeCal) positionCalPanel(activeCal.triggerEl);
  }, { passive: true, capture: true });
  window.addEventListener("resize", function () {
    if (activeCal) positionCalPanel(activeCal.triggerEl);
  });

  syncDepartureMin();


  /* ---------- room selection ---------- */
  roomGrid.addEventListener("click", function (event) {
    if (event.target.closest("a")) return; /* "More Details" link — let it navigate instead of selecting the room */
    var card = event.target.closest(".op-room");
    if (!card) return;
    selectRoom(card);
  });
  roomGrid.addEventListener("keydown", function (event) {
    if (event.key !== "Enter" && event.key !== " ") return;
    if (event.target.closest("a")) return; /* let Enter on "More Details" follow the link normally */
    var card = event.target.closest(".op-room");
    if (!card) return;
    event.preventDefault();
    selectRoom(card);
  });
  function selectRoom(card) {
    var alreadySelected = card.classList.contains("is-selected");
    roomGrid.querySelectorAll(".op-room").forEach(function (r) {
      r.classList.remove("is-selected");
      r.setAttribute("aria-pressed", "false");
    });
    if (alreadySelected) {
      state.room = null;
      state.price = 0;
    } else {
      card.classList.add("is-selected");
      card.setAttribute("aria-pressed", "true");
      state.room = card.getAttribute("data-room");
      state.price = Number(card.getAttribute("data-price"));
    }
    validateStep();
    updateTicket("room");
    updateTicket("total");
    updateOccupancyNote();
    saveDraft();
  }

  /* ---------- number of pax + occupancy ----------
     Guests must state how many people are staying (required on Step 1). Some
     guests ask for a Double Room for single occupancy, so when a Double Room
     is chosen the request spells that out ("Single occupancy") instead of
     leaving the team to guess from the pax count. */
  /* stays are capped at 10 guests (largest room party); activity inquiries have no practical limit (only each activity's own Min/Max rule) */
  function paxMax() { return state.mode === "activity" ? 999 : 10; }

  function occupancyLabel() {
    /* Only the exception is worth flagging: a Double Room used by 1 guest.
       Normal double occupancy is already obvious from the room category. */
    if (state.room === "Double Room" && state.pax === 1) return "Single occupancy";
    return "";
  }

  function updateOccupancyNote() {
    if (!occupancyNote) return;
    if (isActivity()) { updateActNote(); return; }
    occupancyNote.classList.remove("is-error");
    var single = state.room === "Double Room" && state.pax === 1;
    occupancyNote.hidden = !single;
    occupancyNote.textContent = single
      ? "You're booking a Double Room for 1 guest \u2014 we'll send this as a single occupancy request."
      : "";
  }

  /* Guests are split into Adults (min 1) + Children (min 0). state.pax stays
     the TOTAL head-count, so activity limits / rates and the single-occupancy
     check keep working exactly as before. */
  function clampGuests(a, c) {
    a = Math.max(1, Math.min(paxMax(), Math.floor(Number(a)) || 1));
    c = Math.max(0, Math.min(paxMax() - a, Math.floor(Number(c)) || 0));
    return { a: a, c: c };
  }

  function paxText() {
    var a = state.adults || 0, c = state.children || 0;
    if (!a && !c) return "";
    var t = a + (a === 1 ? " Adult" : " Adults");
    if (c) t += ", " + c + (c === 1 ? " Child" : " Children");
    return t;
  }

  function updatePaxButtons() {
    var total = (state.adults || 0) + (state.children || 0);
    adultsMinus.disabled = !(state.adults > 1);
    adultsPlus.disabled = total >= paxMax();
    childrenMinus.disabled = !(state.children > 0);
    childrenPlus.disabled = total >= paxMax();
    childrenInput.max = String(paxMax() - (state.adults || 1));
    adultsInput.max = String(paxMax() - (state.children || 0));
  }

  function setGuests(a, c, fromInput) {
    var g = clampGuests(a, c);
    state.adults = g.a;
    state.children = g.c;
    state.pax = g.a + g.c;
    /* while typing, don't rewrite the field under the guest's fingers */
    if (!fromInput) {
      adultsInput.value = String(g.a);
      childrenInput.value = String(g.c);
    }
    updatePaxButtons();
    validateStep();
    updateTicket("pax");
    updateTicket("total");
    updateOccupancyNote();
    saveDraft();
  }

  adultsPlus.addEventListener("click", function () { setGuests(state.adults + 1, state.children); });
  adultsMinus.addEventListener("click", function () { setGuests(state.adults - 1, state.children); });
  childrenPlus.addEventListener("click", function () { setGuests(state.adults, state.children + 1); });
  childrenMinus.addEventListener("click", function () { setGuests(state.adults, state.children - 1); });
  adultsInput.addEventListener("input", function () {
    var v = parseInt(adultsInput.value, 10);
    if (isNaN(v)) return;                         /* empty while typing — wait for blur */
    setGuests(v, state.children, true);
  });
  childrenInput.addEventListener("input", function () {
    var v = parseInt(childrenInput.value, 10);
    if (isNaN(v)) return;
    setGuests(state.adults, v, true);
  });
  adultsInput.addEventListener("change", function () { setGuests(parseInt(adultsInput.value, 10), state.children); });
  childrenInput.addEventListener("change", function () { setGuests(state.adults, parseInt(childrenInput.value, 10) || 0); });
  adultsInput.value = String(state.adults);
  childrenInput.value = String(state.children);
  updatePaxButtons();

  /* ---------- contact number: searchable country-code dropdown ---------- */
  var COUNTRY_CODES = [
    { name: "Maldives", flag: "🇲🇻", code: "+960", len: [7, 7] },
    { name: "United States", flag: "🇺🇸", code: "+1", len: [10, 10] },
    { name: "United Kingdom", flag: "🇬🇧", code: "+44", len: [10, 10] },
    { name: "Australia", flag: "🇦🇺", code: "+61", len: [9, 9] },
    { name: "New Zealand", flag: "🇳🇿", code: "+64", len: [8, 9] },
    { name: "Singapore", flag: "🇸🇬", code: "+65", len: [8, 8] },
    { name: "Malaysia", flag: "🇲🇾", code: "+60", len: [9, 10] },
    { name: "Thailand", flag: "🇹🇭", code: "+66", len: [9, 9] },
    { name: "Indonesia", flag: "🇮🇩", code: "+62", len: [9, 12] },
    { name: "Philippines", flag: "🇵🇭", code: "+63", len: [10, 10] },
    { name: "Vietnam", flag: "🇻🇳", code: "+84", len: [9, 9] },
    { name: "India", flag: "🇮🇳", code: "+91", len: [10, 10] },
    { name: "Pakistan", flag: "🇵🇰", code: "+92", len: [10, 10] },
    { name: "Bangladesh", flag: "🇧🇩", code: "+880", len: [10, 10] },
    { name: "Sri Lanka", flag: "🇱🇰", code: "+94", len: [9, 9] },
    { name: "United Arab Emirates", flag: "🇦🇪", code: "+971", len: [9, 9] },
    { name: "Saudi Arabia", flag: "🇸🇦", code: "+966", len: [9, 9] },
    { name: "Qatar", flag: "🇶🇦", code: "+974", len: [8, 8] },
    { name: "Bahrain", flag: "🇧🇭", code: "+973", len: [8, 8] },
    { name: "Kuwait", flag: "🇰🇼", code: "+965", len: [8, 8] },
    { name: "Oman", flag: "🇴🇲", code: "+968", len: [8, 8] },
    { name: "Egypt", flag: "🇪🇬", code: "+20", len: [10, 10] },
    { name: "South Africa", flag: "🇿🇦", code: "+27", len: [9, 9] },
    { name: "Japan", flag: "🇯🇵", code: "+81", len: [10, 10] },
    { name: "South Korea", flag: "🇰🇷", code: "+82", len: [9, 10] },
    { name: "China", flag: "🇨🇳", code: "+86", len: [11, 11] },
    { name: "Hong Kong", flag: "🇭🇰", code: "+852", len: [8, 8] },
    { name: "Taiwan", flag: "🇹🇼", code: "+886", len: [9, 9] },
    { name: "France", flag: "🇫🇷", code: "+33", len: [9, 9] },
    { name: "Germany", flag: "🇩🇪", code: "+49", len: [10, 11] },
    { name: "Italy", flag: "🇮🇹", code: "+39", len: [9, 10] },
    { name: "Spain", flag: "🇪🇸", code: "+34", len: [9, 9] },
    { name: "Netherlands", flag: "🇳🇱", code: "+31", len: [9, 9] },
    { name: "Switzerland", flag: "🇨🇭", code: "+41", len: [9, 9] },
    { name: "Sweden", flag: "🇸🇪", code: "+46", len: [7, 9] },
    { name: "Norway", flag: "🇳🇴", code: "+47", len: [8, 8] },
    { name: "Denmark", flag: "🇩🇰", code: "+45", len: [8, 8] },
    { name: "Russia", flag: "🇷🇺", code: "+7", len: [10, 10] },
    { name: "Turkey", flag: "🇹🇷", code: "+90", len: [10, 10] },
    { name: "Brazil", flag: "🇧🇷", code: "+55", len: [10, 11] },
    { name: "Mexico", flag: "🇲🇽", code: "+52", len: [10, 10] },
    { name: "Canada", flag: "🇨🇦", code: "+1", len: [10, 10] }
  ];

  var codeSelect = document.getElementById("bk-code-select");
  var codeTrigger = document.getElementById("bk-code-trigger");
  var codeFlagEl = document.getElementById("bk-code-flag");
  var codeValueEl = document.getElementById("bk-code-value");
  var codePanel = document.getElementById("bk-code-panel");
  var codeSearch = document.getElementById("bk-code-search");
  var codeList = document.getElementById("bk-code-list");
  var selectedPhoneCode = COUNTRY_CODES[0].code;
  paintFlags(codeFlagEl);

  /* The list used to live inside the form panel, which clips anything that
     sticks out of it (overflow:hidden) — so on the Details step the dropdown
     was cut off at the panel's bottom edge. Like the date picker, it now sits
     directly under <body> and is placed from the trigger's position, opening
     upward when there isn't enough room below. */
  document.body.appendChild(codePanel);

  function positionCodePanel() {
    var rect = codeTrigger.getBoundingClientRect();
    var gap = 8, margin = 10;
    var width = Math.min(272, window.innerWidth - margin * 2);
    var left = Math.max(margin, Math.min(rect.left, window.innerWidth - width - margin));
    var searchH = codeSearch.offsetHeight || 42;
    var wantList = 248;                                   /* ~15.5rem, the list's natural max */
    var below = window.innerHeight - rect.bottom - gap - margin;
    var above = rect.top - gap - margin;
    var openUp = below < searchH + 150 && above > below;  /* too tight underneath -> flip */
    var room = Math.max(120, (openUp ? above : below) - searchH - 6);
    codeList.style.maxHeight = Math.min(wantList, room) + "px";
    codePanel.style.width = width + "px";
    codePanel.style.left = left + "px";
    var height = codePanel.offsetHeight || (searchH + Math.min(wantList, room) + 12);
    codePanel.style.top = (openUp ? Math.max(margin, rect.top - gap - height) : rect.bottom + gap) + "px";
  }

  /* Twemoji is fetched from a CDN, so on a slow connection it may not be ready
     yet when the line above runs — retry once everything has fully loaded so
     the default flag doesn't get stuck showing plain text (e.g. "MV"). */
  window.addEventListener("load", function () { paintFlags(codeFlagEl); });

  /* Windows doesn't render Unicode flag emoji as flags (shows plain letters like "PH"
     instead), so we use Twemoji to swap them for real flag icon images on every OS. */
  function paintFlags(root) {
    if (window.twemoji) window.twemoji.parse(root, { folder: "svg", ext: ".svg" });
  }

  function renderCodeList(query) {
    var q = (query || "").trim().toLowerCase();
    var matches = COUNTRY_CODES.filter(function (c) {
      return !q || c.name.toLowerCase().indexOf(q) !== -1 || c.code.indexOf(q) !== -1 || c.code.replace("+", "").indexOf(q) !== -1;
    });
    if (!matches.length) {
      codeList.innerHTML = '<div class="bk-code-empty">No matching country</div>';
      return;
    }
    codeList.innerHTML = matches.map(function (c) {
      return '<button type="button" class="bk-code-option" data-code="' + c.code + '" data-flag="' + c.flag + '">' +
        '<span class="bk-code-flag">' + c.flag + '</span>' +
        '<span class="bk-code-option-name">' + c.name + '</span>' +
        '<span class="bk-code-option-num">' + c.code + '</span>' +
        '</button>';
    }).join("");
    paintFlags(codeList);
  }

  function openCodePanel() {
    codeSelect.classList.add("is-open");
    codePanel.classList.add("is-open");
    codeTrigger.setAttribute("aria-expanded", "true");
    codeSearch.value = "";
    renderCodeList("");
    positionCodePanel();
    window.requestAnimationFrame(positionCodePanel);
    /* preventScroll: focusing must not jump the page while we position the list */
    window.setTimeout(function () { try { codeSearch.focus({ preventScroll: true }); } catch (e) { codeSearch.focus(); } }, 0);
  }

  function closeCodePanel() {
    codeSelect.classList.remove("is-open");
    codePanel.classList.remove("is-open");
    codeTrigger.setAttribute("aria-expanded", "false");
  }

  codeTrigger.addEventListener("click", function () {
    if (codeSelect.classList.contains("is-open")) closeCodePanel();
    else openCodePanel();
  });

  codeSearch.addEventListener("input", function () { renderCodeList(codeSearch.value); positionCodePanel(); });
  window.addEventListener("scroll", function () {
    if (codePanel.classList.contains("is-open")) positionCodePanel();
  }, { passive: true, capture: true });
  window.addEventListener("resize", function () {
    if (codePanel.classList.contains("is-open")) positionCodePanel();
  });

  codeList.addEventListener("click", function (event) {
    var option = event.target.closest(".bk-code-option");
    if (!option) return;
    selectedPhoneCode = option.getAttribute("data-code");
    codeFlagEl.textContent = option.getAttribute("data-flag");
    codeValueEl.textContent = selectedPhoneCode;
    paintFlags(codeFlagEl);
    closeCodePanel();
    updatePhone();
    updatePhoneValidity();
    validateStep();
    updateTicket("phone");
    saveDraft();
  });

  document.addEventListener("click", function (event) {
    if (!codeSelect.contains(event.target) && !codePanel.contains(event.target)) closeCodePanel();
  });
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") closeCodePanel();
  });

  /* ---------- details ---------- */
  function updatePhone() {
    var digits = phoneInput.value.trim();
    state.phone = digits ? selectedPhoneCode + " " + digits : "";
  }

  var phoneRow = document.querySelector(".op-phone-row");
  var phoneHintEl = document.getElementById("bk-phone-hint");
  var DEFAULT_PHONE_HINT = "Pick your country code, then type your number";

  function getSelectedCountry() {
    return COUNTRY_CODES.filter(function (c) { return c.code === selectedPhoneCode; })[0];
  }

  function isPhoneValid() {
    var digits = phoneInput.value.replace(/\D/g, "");
    if (!digits) return false;
    var country = getSelectedCountry();
    if (!country || !country.len) return digits.length >= 5;
    return digits.length >= country.len[0] && digits.length <= country.len[1];
  }

  function updatePhoneValidity() {
    var digits = phoneInput.value.replace(/\D/g, "");
    if (!digits) {
      if (phoneRow) phoneRow.classList.remove("is-invalid");
      if (phoneHintEl) { phoneHintEl.textContent = DEFAULT_PHONE_HINT; phoneHintEl.classList.remove("is-error"); }
      return;
    }
    var valid = isPhoneValid();
    if (phoneRow) phoneRow.classList.toggle("is-invalid", !valid);
    if (!phoneHintEl) return;
    if (valid) {
      phoneHintEl.textContent = DEFAULT_PHONE_HINT;
      phoneHintEl.classList.remove("is-error");
      return;
    }
    var country = getSelectedCountry();
    if (country && country.len) {
      var lo = country.len[0], hi = country.len[1];
      var expected = lo === hi ? (lo + " digits") : (lo + "\u2013" + hi + " digits");
      phoneHintEl.textContent = country.name + " numbers need " + expected + " after " + country.code + " \u2014 double-check the code and number match.";
    } else {
      phoneHintEl.textContent = "That doesn't look like a valid number for this country code.";
    }
    phoneHintEl.classList.add("is-error");
  }

  [nameInput, emailInput, phoneInput].forEach(function (input) {
    input.addEventListener("input", function () {
      state.name = nameInput.value.trim();
      state.email = emailInput.value.trim();
      updatePhone();
      updatePhoneValidity();
      validateStep();
      updateTicket("name");
      updateTicket("phone");
      saveDraft();
    });
  });

  /* ---------- ticket updates ---------- */
  function nights() {
    if (!state.arrival || !state.departure) return 0;
    var diff = (new Date(state.departure) - new Date(state.arrival)) / 86400000;
    return diff > 0 ? Math.round(diff) : 0;
  }
  function popValue(el) {
    el.classList.add("bk-value-pop");
    window.requestAnimationFrame(function () {
      window.requestAnimationFrame(function () { el.classList.remove("bk-value-pop"); });
    });
  }
  function setTicketRow(field, text, filled) {
    var row = document.querySelector('.bk-ticket-row[data-field="' + field + '"]');
    if (!row) return;
    row.classList.toggle("is-empty", !filled);
    var valueEl = row.querySelector("span:last-child");
    valueEl.textContent = text;
    popValue(valueEl);
  }
  function updateTicket(which) {
    if (!which || which === "dates") {
      var n = nights();
      if (state.arrival) {
        setTicketRow("checkin", isActivity() ? formatDate(state.arrival) : formatDateTime(state.arrival, state.arrivalTime), true);
      } else {
        setTicketRow("checkin", "Select above", false);
      }
      if (state.departure) {
        setTicketRow("checkout", formatDateTime(state.departure, state.departureTime), true);
      } else {
        setTicketRow("checkout", "Select above", false);
      }
      if (state.arrival && state.departure && n > 0) {
        setTicketRow("nights", n + (n === 1 ? " night" : " nights"), true);
      } else {
        setTicketRow("nights", "—", false);
      }
    }
    if (!which || which === "pax") {
      setTicketRow("pax", state.pax ? paxText() : "—", !!state.pax);
    }
    if (!which || which === "room") {
      setTicketRow("room", chosenName() || "Not chosen yet", !!chosenName());
    }
    if (!which || which === "name") {
      setTicketRow("name", state.name || "—", !!state.name);
    }
    if (!which || which === "phone") {
      setTicketRow("phone", state.phone || "—", !!state.phone);
    }
    if (!which || which === "total") {
      ticketTotalEl.textContent = totalText() || "—";
      popValue(ticketTotalEl);
    }
  }
  function formatDate(str) {
    var d = new Date(str + "T00:00:00");
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  }

  function formatDateTime(str, timeStr) {
    if (!str) return "";
    return formatDate(str) + ", " + formatTime(timeStr);
  }

  /* keep total in sync whenever dates or room change */
  [arrivalInput, departureInput].forEach(function (input) {
    input.addEventListener("change", function () { updateTicket("total"); });
  });

  /* ---------- step validation ---------- */
  var showErrors = false;
  function fieldChecks() {
    return {
      name: !!state.name,
      email: !!state.email && emailInput.checkValidity(),
      phone: isPhoneValid(),
      arrival: !!state.arrival,
      departure: isActivity() || nights() > 0,
      room: isActivity() || !!state.room,
      activity: !isActivity() || (!!curAct() && allActs().every(paxFitsAct) && extraActs().every(function (x) { return !!dateOf(x); }))
    };
  }
  function updateTotalNote() {
    var el = document.getElementById("bk-total-note");
    if (!el) return;
    var n = nights();
    if (isActivity()) {
      var ca = curAct();
      if (ca && state.pax && extraActs().length) { el.textContent = allActs().length + " activities for " + state.pax + " pax +10% service"; return; }
      el.textContent = ca && state.pax ? rateText(ca) + (ca.gl ? "" : " \u00d7 " + state.pax) + " +10% service" : "Pick your date and group size";
      return;
    }
    if (state.room && state.price && n) el.textContent = n + (n === 1 ? " night" : " nights") + " \u00d7 $" + state.price + " +tax";
    else el.textContent = "Pick your dates and a room";
  }
  function validateStep() {
    var checks = fieldChecks();
    var ok = true, first = null;
    Object.keys(checks).forEach(function (k) {
      if (!checks[k]) { ok = false; if (!first) first = k; }
      var wrap = document.querySelector('[data-op="' + k + '"]');
      if (wrap) wrap.classList.toggle("is-invalid", showErrors && !checks[k]);
    });
    /* extra excursion dates: only the empty ones turn red */
    document.querySelectorAll(".op-extra-date").forEach(function (w) {
      w.querySelector("button").classList.toggle("is-missing", showErrors && !w.querySelector("input").value);
    });
    var err = document.getElementById("bk-form-error");
    if (err && ok) err.hidden = true;
    updateTotalNote();
    validateStep.firstInvalid = first;
    return ok;
  }

  /* ---------- rail (top step indicator — tappable once a step has been reached) ---------- */
  var maxStepReached = 1;

  function moveRailIndicator(activeBtn) {
    if (!railIndicator || !activeBtn || !railEl) return;
    var railRect = railEl.getBoundingClientRect();
    var btnRect = activeBtn.getBoundingClientRect();
    var offset = btnRect.left - railRect.left + railEl.scrollLeft;
    railIndicator.style.width = btnRect.width + "px";
    railIndicator.style.transform = "translateX(" + offset + "px)";
  }

  function updateRail(step) {
    var activeBtn = null;
    railSteps.forEach(function (btn) {
      var n = Number(btn.getAttribute("data-step"));
      var active = n === step;
      btn.classList.toggle("is-active", active);
      btn.classList.toggle("is-done", n < step);
      btn.disabled = n === 5 ? false : n > maxStepReached;
      if (active) activeBtn = btn;
    });
    if (activeBtn) {
      /* scroll the rail itself (not scrollIntoView, which can drag the
         whole page horizontally along with it) so only the tab strip
         shifts to center the active step, never the page content below */
      if (railEl) {
        var targetScroll = activeBtn.offsetLeft - (railEl.clientWidth - activeBtn.offsetWidth) / 2;
        var maxScroll = railEl.scrollWidth - railEl.clientWidth;
        targetScroll = Math.max(0, Math.min(targetScroll, maxScroll));
        railEl.scrollTo({ left: targetScroll, behavior: "smooth" });
      }
      window.requestAnimationFrame(function () { moveRailIndicator(activeBtn); });
    }
    /* the Review step (04) has its own full summary list, so the sticky
       reservation-note sidebar would just repeat it — hide it there and
       on the final Send screen (05), which also repeats the same details. */
    if (bkGrid) bkGrid.classList.toggle("bk-review-active", step === TOTAL_STEPS || step === 5);
    if (flowEl) flowEl.classList.toggle("bk-choose-active", step === 0);
  }

  window.addEventListener("resize", function () {
    var current = document.querySelector(".bk-rail-step.is-active");
    if (current) moveRailIndicator(current);
  });

  (document.getElementById("bk-rail") || document.createElement("div")).addEventListener("click", function (event) {
    var btn = event.target.closest(".bk-rail-step");
    if (!btn || btn.disabled) return;
    var target = Number(btn.getAttribute("data-step"));
    if (target === 5 || target === currentStep) return;
    /* Block jumping ahead to a later step while the current one isn't
       filled out yet — without this, a step you'd already visited once
       (and which raised maxStepReached) stayed clickable forever, even
       after going back and clearing its required fields. */
    if (target > currentStep && !validateStep()) return;
    hideHeaderForStep();
    if (currentStep === 5) {
      successView.classList.remove("is-current", "bk-anim-in-start", "bk-anim-out");
      form.style.display = "";
      actions.style.display = "";
    }
    goToStep(target);
  });

  function buildReview() {}
  function refreshReviewDownload() {}

  /* ---------- step navigation with rise-up transition ----------
     Rail tab clicks, Next, and Back all use the same immediate swap now:
     the current step's fields fade out (~0.38s) while the rail pill moves,
     then the target step's fields fade in — everything happens together,
     no extra pause.

     `stepTransitioning` guards against overlapping transitions: without it,
     clicking a second tab while the first one's swap is still in flight
     would run two goToStep() calls at once, each grabbing its own stale
     "current" element and independently adding "is-current" to a different
     step — which caused two steps' fields to render stacked on each other. */
  var stepTransitioning = false;
  function goToStep(target) {
    if (stepTransitioning) return;
    var current = form.querySelector('.bk-step.is-current');
    var next = form.querySelector('.bk-step[data-step="' + target + '"]');
    if (!current || !next) return;
    stepTransitioning = true;

    var reveal = function () {
      current.classList.remove("is-current", "bk-anim-out");
      next.classList.add("is-current", "bk-anim-in-start");
      window.requestAnimationFrame(function () {
        window.requestAnimationFrame(function () { next.classList.remove("bk-anim-in-start"); });
      });
      currentStep = target;
      if (target > maxStepReached) maxStepReached = target;
      updateRail(target);
      nextBtn.textContent = target === TOTAL_STEPS ? "Send via WhatsApp" : "Next";
      if (target === TOTAL_STEPS) buildReview();
      else {
        var nextCursor = document.getElementById("bk-next-cursor");
        if (nextCursor) nextCursor.classList.remove("is-active");
      }
      validateStep();
      saveDraft();
      scrollPanelIntoView();
      stepTransitioning = false;
    };

    current.classList.add("bk-anim-out");
    window.setTimeout(reveal, 380);
  }

  var WHATSAPP_NUMBER_DISPLAY = "+960 989 8130";
  var WHATSAPP_NUMBER_RAW = "9609898130";
  var whatsappLink = document.getElementById("bk-whatsapp-link");

  function buildInquiryMessage() {
    var firstName = (state.name || "").trim().split(/\s+/)[0];
    if (isActivity()) {
      var act = curAct();
      var al = [
        "Hi! I'd like to inquire about " + (act ? act.n : "an activity") + " at Dhaankolhu Rasdhoo Island." + (firstName ? " This is " + firstName + "." : ""),
        "",
        "Name: " + (state.name || "\u2014"),
        "Email: " + (state.email || "\u2014"),
        "Contact: " + (state.phone || "\u2014"),
        "",
        "Activity: " + (act ? actNames() : "\u2014"),
        (extraActs().length ? "" : "Date: " + (state.arrival ? formatFullDate(state.arrival) : "\u2014") + "\n") +
        "Number of pax: " + (state.pax ? paxText() : "\u2014")
      ];
      if (act && state.pax) {
        if (extraActs().length) allActs().forEach(function (x, i) { al.push("Activity " + (i + 1) + ": " + actLine(x)); });
        else al.push("Rate: " + rateText(act));
      }
      if (totalText()) al.push("Estimated total: " + totalText());
      al.push("", "Please let me know if this is available. Thank you!");
      return al.join("\n");
    }
    var n = nights();
    var lines = [
      "Hi! I'd like to inquire about a stay at Dhaankolhu Rasdhoo Island." + (firstName ? " This is " + firstName + "." : ""),
      "",
      "Name: " + (state.name || "\u2014"),
      "Email: " + (state.email || "\u2014"),
      "Contact: " + (state.phone || "\u2014"),
      "",
      "Check-in: " + (state.arrival ? formatFullDate(state.arrival) + ", " + formatTime(CHECKIN_TIME) : "\u2014"),
      "Check-out: " + (state.departure ? formatFullDate(state.departure) + ", " + formatTime(CHECKOUT_TIME) : "\u2014"),
      "Nights: " + (n || "\u2014"),
      "Room category: " + (state.room || "\u2014")
    ];
    if (occupancyLabel()) lines.push("Occupancy: " + occupancyLabel());
    lines.push("Number of pax: " + (state.pax ? paxText() : "\u2014"));
    if (totalText()) lines.push("Estimated total: " + totalText());
    lines.push("", "Please let me know if this is available. Thank you!");
    return lines.join("\n");
  }

  /* short greeting for WhatsApp; the full details are in the booking summary PDF */
  function buildWhatsappGreeting() {
    var firstName = (state.name || "").trim().split(/\s+/)[0];
    var about = "a stay";
    if (isActivity()) about = extraActs().length ? "some excursions" : curAct() ? actNames() : "an excursion";
    return "Hi! " + (firstName ? "This is " + firstName + ". " : "") +
      "I'd like to inquire about " + about + " at Dhaankolhu Rasdhoo Island. Here's my booking summary.";
  }

  var formStepBeforeSuccess = 1;
  /* Back from the "One step left" screen: same restore the rail tab uses */
  function backToForm() {
    hideHeaderForStep();
    successView.classList.remove("is-current", "bk-anim-in-start", "bk-anim-out");
    form.style.display = "";
    actions.style.display = "";
    goToStep(formStepBeforeSuccess || 1);
  }
  var backFormBtn = document.getElementById("bk-back-form");
  if (backFormBtn) backFormBtn.addEventListener("click", backToForm);

  /* ---------- booking summary download (required before WhatsApp) ---------- */
  var summaryBtn = document.getElementById("bk-download-summary");
  var downloadHint = document.getElementById("bk-download-hint");
  var ICON_DOWNLOAD = '<path d="M12 3v12"/><path d="M7 10l5 5 5-5"/><path d="M5 21h14"/>';
  var ICON_VIEW = '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/>';
  var summaryBlob = null;
  function updateWhatsappLock() {
    if (!whatsappLink) return;
    whatsappLink.classList.toggle("is-locked", !pdfDownloaded);
    whatsappLink.setAttribute("aria-disabled", pdfDownloaded ? "false" : "true");
    if (downloadHint) {
      downloadHint.textContent = pdfDownloaded
        ? "Downloaded. Attach this file on WhatsApp."
        : "Download first, then send it on WhatsApp.";
    }
    /* once saved, the same button reviews the file */
    if (summaryBtn) {
      summaryBtn.querySelector("span").textContent = pdfDownloaded ? "View booking summary" : "Download booking summary";
      summaryBtn.querySelector("svg").innerHTML = pdfDownloaded ? ICON_VIEW : ICON_DOWNLOAD;
    }
  }
  /* ---------- Booking Inquiry PDF (matches the approved letterhead template) ---------- */
  /* the approved letterhead is embedded here so the PDF never depends on a
     separate image file being uploaded (logo, contact details and footer
     all come from this one image) */
  var LETTERHEAD_B64 = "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AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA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AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAH//Z";
  var letterheadPromise = null;

  function loadLetterhead() {
    if (letterheadPromise) return letterheadPromise;
    letterheadPromise = Promise.resolve().then(function () {
      var bin = atob(LETTERHEAD_B64);
      var bytes = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      var size = jpegSize(bytes);
      return size ? { bytes: bytes, w: size.w, h: size.h } : null;
    });
    return letterheadPromise;
  }

  function jpegSize(buf) {
    var i = 2;
    while (i < buf.length - 9) {
      if (buf[i] !== 0xFF) { i++; continue; }
      var m = buf[i + 1];
      if (m >= 0xC0 && m <= 0xCF && m !== 0xC4 && m !== 0xC8 && m !== 0xCC) {
        return { h: (buf[i + 5] << 8) | buf[i + 6], w: (buf[i + 7] << 8) | buf[i + 8] };
      }
      i += 2 + ((buf[i + 2] << 8) | buf[i + 3]);
    }
    return null;
  }

  function pdfText(str) {
    return String(str)
      .replace(/[\u2014\u2013]/g, "-")
      .replace(/[\u2018\u2019]/g, "'")
      .replace(/[\u201C\u201D]/g, "\"")
      .replace(/[^\x20-\x7E]/g, "?")
      .replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
  }
  function pdfColor(hex) {
    var n = parseInt(hex.slice(1), 16);
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
      .map(function (v) { return v.toFixed(3); }).join(" ");
  }
  function pdfRect(c, x, y, w, h, hex) { c.push(pdfColor(hex) + " rg " + x + " " + y + " " + w + " " + h + " re f"); }
  function pdfBox(c, x, y, w, h, hex, lw) { c.push(pdfColor(hex) + " RG " + (lw || 0.8) + " w " + x + " " + y + " " + w + " " + h + " re S"); }
  function pdfLine(c, x1, x2, y, hex, lw) { c.push(pdfColor(hex) + " RG " + (lw || 0.8) + " w " + x1 + " " + y + " m " + x2 + " " + y + " l S"); }
  function pdfFont(style) { return style === "bold" ? "F2" : style === "italic" ? "F3" : "F1"; }
  function pdfWrite(c, x, y, str, size, hex, style) {
    c.push("BT /" + pdfFont(style) + " " + size + " Tf " + pdfColor(hex) + " rg " + x + " " + y + " Td (" + pdfText(str) + ") Tj ET");
  }
  function pdfWidth(str, size, style) {
    return String(str).length * size * (style === "bold" ? 0.56 : 0.5);
  }

  /* builds the PDF as bytes so the letterhead JPEG can be embedded as binary */
  function buildSummaryPdf(content, img, H) {
    var enc = new TextEncoder();
    var chunks = [];
    var pos = 0;
    function push(part) {
      var b = typeof part === "string" ? enc.encode(part) : part;
      chunks.push(b);
      pos += b.length;
    }
    /* letterhead keeps its true proportions: fit to page height, centered with side margins */
    var imgW = img ? H * img.w / img.h : 595;
    var imgX = (595 - imgW) / 2;
    var streamBytes = enc.encode(img
      ? "q " + imgW.toFixed(2) + " 0 0 " + H + " " + imgX.toFixed(2) + " 0 cm /Im1 Do Q\n" + content
      : content);

    var objs = {};
    objs[1] = ["<< /Type /Catalog /Pages 2 0 R >>"];
    objs[2] = ["<< /Type /Pages /Kids [5 0 R] /Count 1 >>"];
    objs[3] = ["<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>"];
    objs[4] = ["<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>"];
    objs[8] = ["<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Oblique >>"];
    var xobj = img ? " /XObject << /Im1 7 0 R >>" : "";
    objs[5] = ["<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 " + H + "] /Resources << /Font << /F1 3 0 R /F2 4 0 R /F3 8 0 R >>" + xobj + " >> /Contents 6 0 R >>"];
    objs[6] = ["<< /Length " + streamBytes.length + " >>\nstream\n", streamBytes, "\nendstream"];
    if (img) {
      objs[7] = [
        "<< /Type /XObject /Subtype /Image /Width " + img.w + " /Height " + img.h +
        " /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length " + img.bytes.length + " >>\nstream\n",
        img.bytes, "\nendstream"
      ];
    }
    var order = img ? [1, 2, 3, 4, 5, 6, 7, 8] : [1, 2, 3, 4, 5, 6, 8];

    push("%PDF-1.4\n");
    var offsets = {};
    order.forEach(function (k) {
      offsets[k] = pos;
      push(k + " 0 obj\n");
      objs[k].forEach(push);
      push("\nendobj\n");
    });
    var xref = pos;
    var count = 9;
    var xrefText = "xref\n0 " + count + "\n0000000000 65535 f \n";
    for (var k2 = 1; k2 < count; k2++) {
      var off = offsets[k2];
      xrefText += (off === undefined ? "0000000000 65535 f " : ("0000000000" + off).slice(-10) + " 00000 n ") + "\n";
    }
    push(xrefText + "trailer\n<< /Size " + count + " /Root 1 0 R >>\nstartxref\n" + xref + "\n%%EOF");
    return new Blob(chunks, { type: "application/pdf" });
  }

  function summaryFields() {
    var map = {};
    buildInquiryMessage().split("\n").forEach(function (line) {
      var i = line.indexOf(": ");
      if (i > 0) map[line.slice(0, i).trim()] = line.slice(i + 2).trim();
    });
    return map;
  }

  function buildSummaryContent(H) {
    var f = summaryFields();
    var W = 595, L = 56, R = 540, c = [];
    /* positions as fractions of the A4 page, matched to the approved template */
    var fy = function (frac) { return Math.round(H * (1 - frac)); };

    var title = isActivity() ? "Activity Inquiry" : "Booking Inquiry";
    pdfWrite(c, (W - pdfWidth(title, 24, "bold")) / 2, fy(0.282), title, 24, "#1d2a33", "bold");
    pdfLine(c, L, R, fy(0.318), "#cfcfcf", 0.8);
    pdfWrite(c, L, fy(0.343), (isActivity() ? "ACTIVITY SUMMARY" : "BOOKING SUMMARY"), 10, "#6b7377", "bold");

    /* one row per chosen activity, each with its own rate */
    var chosen = isActivity() ? allActs() : [];
    var rows = isActivity() ? [
      ["NAME", f["Name"]]].concat(
      chosen.map(function (x, i) {
        return [chosen.length > 1 ? "ACTIVITY " + (i + 1) : "ACTIVITY", actLine(x)];
      }), [
      ["DATE", f["Date"]],
      ["NUMBER OF PAX", f["Number of pax"]],
      ["EMAIL", f["Email"]],
      ["CONTACT", f["Contact"]],
      ["ESTIMATED TOTAL", f["Estimated total"] || "To be confirmed"]
    ]) : [
      ["NAME", f["Name"]],
      ["CHECK-IN", f["Check-in"]],
      ["CHECK-OUT", f["Check-out"]],
      ["NIGHTS", f["Nights"]],
      ["NUMBER OF PAX", f["Number of pax"]],
      ["ROOM CATEGORY", f["Room category"]],
      ["EMAIL", f["Email"]],
      ["CONTACT", f["Contact"]],
      ["ESTIMATED TOTAL", f["Estimated total"] || "To be confirmed"]
    ];
    if (chosen.length > 1) rows = rows.filter(function (r) { return r[0] !== "DATE"; });   /* dates are on each activity row */
    var splitX = 222;
    var top = fy(0.364), rowH = Math.min(Math.round(H * 0.0455), Math.floor(H * 0.41 / rows.length));
    var bottom = top - rowH * rows.length;

    rows.forEach(function (row, i) {
      var y0 = top - rowH * (i + 1);
      var isTotal = i === rows.length - 1;
      var fill = isTotal ? "#ebece8" : (i % 2 === 1 ? "#f7f7f5" : "#ffffff");
      pdfRect(c, L, y0, R - L, rowH, fill);
    });
    pdfBox(c, L, bottom, R - L, top - bottom, "#cfcfcf", 0.8);
    rows.forEach(function (row, i) {
      var y0 = top - rowH * (i + 1);
      if (i > 0) pdfLine(c, L, R, y0 + rowH, "#cfcfcf", 0.8);
    });
    pdfLine(c, splitX, splitX, bottom, "#cfcfcf", 0.8);

    rows.forEach(function (row, i) {
      var yMid = top - rowH * i - rowH / 2 - 4;
      var isTotal = i === rows.length - 1;
      pdfWrite(c, L + 12, yMid, row[0], 8, "#6b7377", "bold");
      var text = row[1] || "-", size = isTotal ? 11 : 9.5, style = isTotal ? "bold" : "regular";
      /* shrink long values so they never cross the table border */
      while (size > 6 && pdfWidth(text, size, style) * 1.08 > R - splitX - 24) size -= 0.5;
      pdfWrite(c, splitX + 12, yMid, text, size, "#17232a", style);
    });

    var n1 = Math.min(fy(0.80), bottom - 24);
    pdfWrite(c, L, n1, "We'll confirm the details with you on WhatsApp.", 9.5, "#6b7377", "italic");
    pdfWrite(c, L, n1 - 22, "This is an inquiry, not a charge - our island team will follow up on WhatsApp to confirm availability", 9.5, "#6b7377", "italic");
    pdfWrite(c, L, n1 - 35, "before anything is booked.", 9.5, "#6b7377", "italic");

    return c.join("\n");
  }

  async function downloadSummary() {
    var img = await loadLetterhead();
    var H = 842;
    var blob = buildSummaryPdf(buildSummaryContent(H), img, H);
    var filename = isActivity() ? "Dhaankolhu-Activity-Inquiry.pdf" : "Dhaankolhu-Booking-Inquiry.pdf";
    if (window.parent && window.parent !== window) {
      /* inside the booking drawer iframe a blob link would open the PDF inside
         the iframe (and the drawer's X floats over it). Hand the file to the
         parent page instead, which saves it as a download. */
      window.parent.postMessage({ type: "bk-download-pdf", blob: blob, filename: filename }, "*");
    } else {
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    }
    pdfDownloaded = true;
    updateWhatsappLock();
    summaryBlob = blob;
  }

  /* ---------- review the saved summary on screen (pdf.js draws it, so it works on phones too) ---------- */
  var PDFJS = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/";
  var viewer = null;
  function loadPdfJs() {
    if (window.pdfjsLib) return Promise.resolve();
    return new Promise(function (res, rej) {
      var el = document.createElement("script");
      el.src = PDFJS + "pdf.min.js";
      el.onload = function () { window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS + "pdf.worker.min.js"; res(); };
      el.onerror = function () { el.remove(); rej(new Error("pdf.js")); };
      document.head.appendChild(el);
    });
  }
  function closeViewer() { if (viewer) viewer.classList.remove("is-open"); }
  function viewSummary() {
    if (!viewer) {
      viewer = document.createElement("div");
      viewer.className = "bk-pdfview";
      viewer.setAttribute("role", "dialog");
      viewer.setAttribute("aria-modal", "true");
      viewer.setAttribute("aria-label", "Booking summary");
      viewer.innerHTML = '<div class="bk-pdfview-bar"><strong>Booking summary</strong><button type="button" aria-label="Close">\u00d7</button></div><div class="bk-pdfview-body"></div>';
      viewer.querySelector("button").addEventListener("click", closeViewer);
      viewer.addEventListener("click", function (e) { if (e.target === viewer || e.target.className === "bk-pdfview-body") closeViewer(); });
      document.addEventListener("keydown", function (e) {
        if (e.key !== "Escape" || !viewer.classList.contains("is-open")) return;
        e.stopImmediatePropagation();   /* close the preview, not the whole drawer */
        closeViewer();
      }, true);
      document.body.appendChild(viewer);
    }
    var body = viewer.querySelector(".bk-pdfview-body");
    body.innerHTML = '<p>Loading\u2026</p>';
    viewer.classList.add("is-open");
    var blob = summaryBlob;
    loadPdfJs()
      .then(function () { return blob.arrayBuffer(); })
      .then(function (data) { return window.pdfjsLib.getDocument({ data: data, isEvalSupported: false }).promise; })
      .then(function (pdf) { return pdf.getPage(1); })
      .then(function (page) {
        var width = Math.min(body.clientWidth - 24, 640);
        var view = page.getViewport({ scale: width / page.getViewport({ scale: 1 }).width * Math.min(window.devicePixelRatio || 1, 2) });
        var canvas = document.createElement("canvas");
        canvas.width = view.width;
        canvas.height = view.height;
        canvas.style.width = width + "px";
        return page.render({ canvasContext: canvas.getContext("2d"), viewport: view }).promise.then(function () {
          body.innerHTML = "";
          body.appendChild(canvas);
        });
      })
      .catch(function () {
        /* offline / blocked library: let the browser open the file itself */
        var url = URL.createObjectURL(blob);
        body.innerHTML = '<p><a href="' + url + '" target="_blank" rel="noopener">Open the summary</a></p>';
      });
  }

  if (summaryBtn) summaryBtn.addEventListener("click", function () {
    if (pdfDownloaded && summaryBlob) viewSummary(); else downloadSummary();
  });
  if (whatsappLink) {
    whatsappLink.addEventListener("click", function (event) {
      if (pdfDownloaded) return;
      event.preventDefault();
      if (downloadHint) {
        downloadHint.classList.remove("is-nudge");
        void downloadHint.offsetWidth;
        downloadHint.classList.add("is-nudge");
      }
    });
  }

  function showSuccess() {
    clearDraft();
    var message = buildWhatsappGreeting();
    var encoded = encodeURIComponent(message);
    var deepLink = "https://wa.me/" + WHATSAPP_NUMBER_RAW + "?text=" + encoded;
    whatsappLink.href = deepLink;
    pdfDownloaded = false;
    updateWhatsappLock();

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(message).catch(function () {});
    }

    panel.querySelector("form").classList.add("bk-anim-out");
    window.setTimeout(function () {
      form.style.display = "none";
      actions.style.display = "none";
      successView.classList.add("is-current", "bk-anim-in-start");
      window.requestAnimationFrame(function () {
        window.requestAnimationFrame(function () { successView.classList.remove("bk-anim-in-start"); });
      });
      formStepBeforeSuccess = currentStep;
      currentStep = 5;
      if (5 > maxStepReached) maxStepReached = 5;
      updateRail(5);
      scrollPanelIntoView();
    }, 380);
  }

  function goNext() {
    showErrors = true;
    if (!validateStep()) {
      var err = document.getElementById("bk-form-error");
      if (err) err.hidden = false;
      var key = validateStep.firstInvalid;
      var wrap = key && document.querySelector('[data-op="' + key + '"]');
      if (wrap && key === "activity") wrap = wrap.querySelector(".op-date.is-missing") || wrap;
      if (wrap) {
        var top = wrap.getBoundingClientRect().top + window.pageYOffset - 120;
        window.scrollTo({ top: top, behavior: "smooth" });
      }
      return;
    }
    showSuccess();
  }

  nextBtn.addEventListener("click", goNext);

  form.addEventListener("submit", function (event) { event.preventDefault(); });

  /* safety net: also save right before the page is left, in case a change event
     didn't fire yet (e.g. typing then immediately clicking a nav link) */
  window.addEventListener("pagehide", saveDraft);
  window.addEventListener("beforeunload", saveDraft);

  /* ==========================================================================
     Booking type: "stay" (rooms) or "activity". Same 4 steps + Send for both;
     only the wording, the date fields and the Step 2 picker change.
     Activity rates come from activity-data.js (single source of truth).
     ========================================================================== */
  var resumed = false;
  var flowEl = document.getElementById("booking-flow");
  var ACTS = window.DHK_ACTIVITIES || [];
  var ACT_CATS = window.DHK_ACTIVITY_CATS || [];
  var CAT_LABEL = { snorkel: "Snorkeling", fishing: "Fishing", evening: "Cruise & Dining", trips: "Day Trips" };
  var CAT_PAL = { snorkel: ["#0b8c92", "#073d4a"], fishing: ["#1c5d8a", "#0c2a44"], evening: ["#e58b5a", "#4b2a5c"], trips: ["#2f9c7a", "#0f3f4a"] };
  var actGrid = document.getElementById("bk-act-grid");
  var actTabs = document.getElementById("bk-act-tabs");
  var actBySlug = {};

  function esc(t) { return String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;"); }
  function slugOf(n) { return n.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); }
  ACTS.forEach(function (a) { actBySlug[slugOf(a.n)] = a; });

  function isActivity() { return state.mode === "activity"; }
  function curAct() { return isActivity() ? (actBySlug[state.actSlug] || null) : null; }
  function actLimits(a) {
    var mn = /Min\s+(\d+)/i.exec(a.note || ""), mx = /Max\s+(\d+)/i.exec(a.note || "");
    return { min: mn ? +mn[1] : 1, max: mx ? +mx[1] : paxMax() };
  }
  function actRate(a, p) { return a.t ? a.t[p >= 3 ? 2 : (p === 2 ? 1 : 0)] : a.g; }
  function actTotal(a, p) { return a.gl ? a.g : actRate(a, p) * p; }   /* per-hour boats are priced per hour, not per head */
  function paxFitsAct(a) { var l = actLimits(a); return state.pax >= l.min && state.pax <= l.max; }
  /* primary activity + any extra excursions the guest added */
  function extraActs() { return (state.extraActs || []).map(function (s) { return actBySlug[s]; }).filter(Boolean); }
  function allActs() { var a = curAct(); return a ? [a].concat(extraActs()) : []; }
  /* every activity has its own day */
  function dateOf(a) { return a === curAct() ? (state.arrival || "") : ((state.extraDates || {})[slugOf(a.n)] || ""); }
  function actLine(a) { return a.n + (state.pax ? " - " + rateText(a) : "") + (extraActs().length && dateOf(a) ? " - " + formatFullDate(dateOf(a)) : ""); }
  function actNames() { return allActs().map(function (a) { return a.n; }).join(", "); }
  function chosenName() { return isActivity() ? actNames() : (state.room || ""); }
  function rateText(a) {
    if (a.gl) return "$" + a.g + " per hour";
    return "$" + actRate(a, state.pax || 1) + " per person" + (!a.t && /Min/i.test(a.note || "") ? " (group rate)" : "");
  }
  function totalText() {
    if (isActivity()) {
      var list = allActs();
      if (!list.length || !state.pax) return "";
      var fixed = 0, hourly = 0;
      list.forEach(function (a) { if (a.gl) hourly += a.g; else fixed += actTotal(a, state.pax); });
      var parts = [];
      if (fixed) parts.push("$" + fixed.toLocaleString());
      if (hourly) parts.push("$" + hourly.toLocaleString() + " / hour");
      return parts.join(" + ") + " +10% service";
    }
    var n = nights();
    return state.room && state.price && n ? "$" + (state.price * n).toLocaleString() + " +tax" : "";
  }
  function formatFullDate(iso) {
    return new Date(iso + "T00:00:00").toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" });
  }
  function activityRows() {
    var a = curAct();
    var extras = extraActs();
    var r = [
      ["Name", state.name || "\u2014"],
      ["Activity", a ? (extras.length ? actLine(a) : a.n) : "\u2014"]].concat(
      extras.map(function (x, i) { return ["Activity " + (i + 2), actLine(x)]; }), [
      ["Date", state.arrival ? formatFullDate(state.arrival) : "\u2014"],
      ["Number of pax", state.pax ? paxText() : "\u2014"]
    ]);
    if (a && state.pax && !extras.length) r.push(["Rate", rateText(a)]);
    r.push(["Email", state.email || "\u2014"]);
    if (state.phone) r.push(["Contact number", state.phone]);
    r.push(["Estimated total", totalText() || "\u2014"]);
    return r;
  }

  /* ---- per-mode wording / fields ---- */
  function setText(id, t) { var el = document.getElementById(id); if (el) el.textContent = t; }
  function setRow(field, label, visible) {
    var row = document.querySelector('.bk-ticket-row[data-field="' + field + '"]');
    if (!row) return;
    if (label) row.querySelector("span:first-child").textContent = label;
    row.style.display = visible ? "" : "none";
  }
  function applyMode() {
    var act = isActivity();
    if (flowEl) { flowEl.classList.toggle("bk-mode-activity", act); flowEl.classList.toggle("bk-mode-stay", !act); }
    setText("bk-rail-l1", act ? "Date" : "Dates");
    setText("bk-rail-l2", act ? "Your Activity" : "Your Stay");
    setText("bk-s1-title", act ? "When would you like to go?" : "When are you sailing in?");
    setText("bk-s1-sub", act ? "Pick the day you'd like to do it." : "Pick your arrival and departure dates.");
    setText("bk-pax-hint", act ? "Total number of guests joining" : "Total number of guests staying");
    setText("bk-s2-title", act ? "Choose your activity" : "Choose your stay");
    setText("bk-s2-sub", act ? "Pick an experience \u2014 rates update with your group size." : "Three ways to settle into the rhythm of the island. Pick the one that suits your party.");
    setText("bk-switch-label", act ? "Booking: Activity" : "Booking: Stay");
    var a0 = curAct();
    setText("bk-head-eyebrow", act ? "Activity Inquiry" : "Booking Inquiry");
    setText("bk-head-title", act ? (a0 ? a0.n : "Book an activity") : "Reserve your stay");
    setText("bk-head-sub", act
      ? "Pick your day and group size. This is an inquiry, not a charge \u2014 our island team confirms availability on WhatsApp."
      : "Choose your dates and room. This is an inquiry, not a charge \u2014 our island team confirms availability on WhatsApp.");
    setText("bk-s2-heading", act ? "Guests" : "Dates & guests");
    setText("bk-arrival-small", act ? "Pick your day" : "Check-in 1:00 PM");
    var arrLab = document.getElementById("bk-arrival-label");
    if (arrLab) arrLab.innerHTML = (act ? "Date" : "Arrival") + " <i>*</i>";
    updatePaxButtons();
    document.title = act ? "Activity Inquiry - Dhaankolhu Rasdhoo" : "Book Now - Dhaankolhu Rasdhoo";
    setRow("checkin", act ? "Date" : "Check-in", true);
    setRow("checkout", "", !act);
    setRow("nights", "", !act);
    setRow("room", act ? "Activity" : "Room category", true);
    updateTicket();
    updateOccupancyNote();
    window.requestAnimationFrame(recalibrateRailIndicator);
  }
  function setMode(m) {
    if (m !== "stay" && m !== "activity") return;
    if (state.mode && state.mode !== m) maxStepReached = 1;   /* new type → re-walk the steps */
    state.mode = m;
    applyMode();
    validateStep();
    saveDraft();
  }
  function jumpToStep(n) {
    var cur = form.querySelector(".bk-step.is-current");
    var tgt = form.querySelector('.bk-step[data-step="' + n + '"]');
    if (cur && tgt && cur !== tgt) { cur.classList.remove("is-current"); tgt.classList.add("is-current"); }
    currentStep = n;
    nextBtn.textContent = n === TOTAL_STEPS ? "Send via WhatsApp" : "Next";
    if (n === TOTAL_STEPS) buildReview();
    updateRail(n);
    validateStep();
  }

  /* ---- Step 2 (activity): category tabs + cards (same .op-room look) ---- */
  var CLOCK_SVG = '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';
  var WAVE_SVG = '<svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M2 9q2.5-2 5 0t5 0 5 0 5 0M2 14q2.5-2 5 0t5 0 5 0 5 0M2 19q2.5-2 5 0t5 0 5 0 5 0"/></svg>';

  function buildActivities() {
    if (!actGrid || !actTabs || !ACTS.length) return;
    actTabs.innerHTML = ACT_CATS.map(function (c, k) {
      return '<button type="button" role="tab" class="bk-act-tab' + (k === 0 ? " is-active" : "") + '" data-cat="' + c.id + '" aria-selected="' + (k === 0) + '">' + esc(c.label) + "</button>";
    }).join("");
    actGrid.innerHTML = ACTS.map(function (a) {
      var s = slugOf(a.n), pal = CAT_PAL[a.c] || CAT_PAL.snorkel;
      var from = a.t ? Math.min.apply(null, a.t) : a.g;
      return '<div class="bk-room bk-act" data-act="' + s + '" data-cat="' + a.c + '" tabindex="0" role="button" aria-pressed="false" style="--g1:' + pal[0] + ";--g2:" + pal[1] + '">' +
        '<div class="bk-room-check">\u2713</div>' +
        '<div class="bk-room-media"><div class="bk-room-img-wrap"><span class="bk-act-ph">' + WAVE_SVG + '</span>' +
        '<img decoding="async" class="bk-room-photo" alt="' + esc(a.n) + '" /><span class="bk-act-cat">' + esc(CAT_LABEL[a.c] || "") + "</span></div></div>" +
        '<div class="bk-room-body"><h3>' + esc(a.n) + "</h3>" +
        '<p class="bk-act-meta"><span>' + CLOCK_SVG + esc(a.d) + "</span>" + (a.note ? '<span class="bk-act-limit">' + esc(a.note) + "</span>" : "") + "</p>" +
        '<p class="bk-act-incl">' + esc(a.i.join(" \u00b7 ")) + "</p>" +
        '<div class="bk-room-price"><span class="bk-act-lab">' + (a.t ? "From" : (a.gl ? "Per hour" : "Per person")) + '</span><strong><span class="bk-act-rate">$' + from + "</span><small>" + (a.gl ? "/hr" : "/person") + "</small></strong></div></div></div>";
    }).join("");

    /* photo: img/experience/<slug>.webp → existing site photo → gradient placeholder */
    actGrid.querySelectorAll("img.bk-room-photo").forEach(function (im) {
      var card = im.closest(".bk-act"), s = card.getAttribute("data-act"), a = actBySlug[s], stage = 0;
      im.addEventListener("load", function () { im.classList.add("is-loaded"); });
      im.addEventListener("error", function () { stage++; if (stage === 1 && a.f) im.src = a.f; else im.remove(); });
      im.loading = "lazy";
      im.src = "img/experience/" + s + ".webp";
    });
    markActSelected();
  }

  function markActSelected() {
    if (!actGrid) return;
    actGrid.querySelectorAll(".bk-act").forEach(function (c) {
      var on = !!state.actSlug && c.getAttribute("data-act") === state.actSlug;
      c.classList.toggle("is-selected", on);
      c.setAttribute("aria-pressed", on ? "true" : "false");
    });
  }

  /* rates on the cards follow the group size; cards that don't fit it are flagged */
  function refreshActCards() {
    if (!actGrid) return;
    actGrid.querySelectorAll(".bk-act").forEach(function (c) {
      var a = actBySlug[c.getAttribute("data-act")];
      if (!a) return;
      var lab = c.querySelector(".bk-act-lab"), rate = c.querySelector(".bk-act-rate");
      if (a.t && state.pax) { lab.textContent = "For " + state.pax + " pax"; rate.textContent = "$" + actRate(a, state.pax); }
      else if (a.t) { lab.textContent = "From"; rate.textContent = "$" + Math.min.apply(null, a.t); }
      c.classList.toggle("is-unfit", !!state.pax && !paxFitsAct(a));
    });
  }

  function updateActNote() {
    refreshActCards();
    var actNote = document.getElementById("bk-act-note");
    renderActFixed();
    if (!actNote) return;
    var a = allActs().filter(function (x) { return !paxFitsAct(x); })[0], msg = "";
    if (a && state.pax) {
      var l = actLimits(a);
      msg = state.pax < l.min
        ? a.n + " needs at least " + l.min + " guests \u2014 you have " + state.pax + ". Please increase the number of guests above."
        : a.n + " takes up to " + l.max + " guests \u2014 you have " + state.pax + ". Please reduce the number of guests above.";
    }
    actNote.hidden = !msg;
    actNote.textContent = msg;
    actNote.classList.toggle("is-error", !!msg);
  }

  function selectActivity(card) {
    var already = card.classList.contains("is-selected");
    state.actSlug = already ? "" : card.getAttribute("data-act");
    markActSelected();
    validateStep();
    updateTicket("room");
    updateTicket("total");
    updateOccupancyNote();
    saveDraft();
  }

  if (actGrid) {
    actGrid.addEventListener("click", function (e) { var c = e.target.closest(".bk-act"); if (c) selectActivity(c); });
    actGrid.addEventListener("keydown", function (e) {
      if (e.key !== "Enter" && e.key !== " ") return;
      var c = e.target.closest(".bk-act"); if (!c) return;
      e.preventDefault(); selectActivity(c);
    });
  }
  if (actTabs) {
    actTabs.addEventListener("click", function (e) {
      var b = e.target.closest(".bk-act-tab");
      if (!b || b.classList.contains("is-active")) return;
      actTabs.querySelectorAll(".bk-act-tab").forEach(function (x) { var on = x === b; x.classList.toggle("is-active", on); x.setAttribute("aria-selected", on); });
      var cat = b.getAttribute("data-cat"), n = 0, shown = [];
      actGrid.querySelectorAll(".bk-act").forEach(function (c) {
        var show = cat === "all" || c.getAttribute("data-cat") === cat;
        c.hidden = !show;
        c.classList.remove("bk-enter");
        if (show) { c.style.setProperty("--i", Math.min(n++, 8)); shown.push(c); }
      });
      void actGrid.offsetWidth;
      shown.forEach(function (c) { c.classList.add("bk-enter"); });
    });
  }
  buildActivities();

  /* ---- deep links: book-now.html?type=activity&activity=<slug> | ?type=stay ---- */
  var actFixed = document.getElementById("bk-act-fixed");
  /* ---- add more excursions under the main activity card ---- */
  var extraBox = null;
  var dateField = document.querySelector('[data-op="arrival"]');   /* moved inside the activity card */
  function renderExtras() {
    if (!actFixed) return;
    if (!extraBox) {
      extraBox = document.createElement("div");
      extraBox.className = "op-extra";
      actFixed.parentNode.insertBefore(extraBox, document.getElementById("bk-act-note"));
      extraBox.addEventListener("change", function (e) {
        var day = e.target.getAttribute("data-date");
        if (day) {
          state.extraDates = state.extraDates || {};
          state.extraDates[day] = e.target.value;
          validateStep();
          saveDraft();
          return;
        }
        if (e.target.tagName !== "SELECT" || !actBySlug[e.target.value]) return;
        state.extraActs = (state.extraActs || []).concat(e.target.value);
        refreshExtras();
      });
      function setMenu(menu, open) {
        menu.classList.toggle("is-open", open);
        var t = menu.querySelector(".op-extra-add"); if (t) t.setAttribute("aria-expanded", open ? "true" : "false");
      }
      document.addEventListener("click", function (e) {
        var m = extraBox && extraBox.querySelector(".op-extra-menu.is-open");
        if (m && !m.contains(e.target)) setMenu(m, false);
      });
      document.addEventListener("keydown", function (e) {
        if (e.key !== "Escape") return;
        var m = extraBox && extraBox.querySelector(".op-extra-menu.is-open");
        if (m) { setMenu(m, false); m.querySelector(".op-extra-add").focus(); }
      });
      extraBox.addEventListener("click", function (e) {
        var tog = e.target.closest(".op-extra-add");
        if (tog) { var menu = tog.parentNode; setMenu(menu, !menu.classList.contains("is-open")); return; }
        var opt = e.target.closest("[data-add]");
        if (opt && actBySlug[opt.getAttribute("data-add")]) {
          state.extraActs = (state.extraActs || []).concat(opt.getAttribute("data-add"));
          refreshExtras();
          return;
        }
        var b = e.target.closest("[data-remove]");
        if (!b) return;
        if (state.extraDates) delete state.extraDates[b.getAttribute("data-remove")];
        state.extraActs = state.extraActs.filter(function (s) { return s !== b.getAttribute("data-remove"); });
        refreshExtras();
      });
    }
    if (!curAct()) { extraBox.innerHTML = ""; return; }
    var taken = allActs();
    var rows = extraActs().map(function (a) {
      return '<div class="op-extra-row"><div><h4>' + esc(a.n) + '</h4><span class="op-extra-time">' + CLOCK_SVG + esc(a.d) + (a.note ? " \u00b7 " + esc(a.note) : "") + '</span></div>' +
        '<div class="op-extra-date"><button type="button" class="op-date" data-empty="' + !dateOf(a) + '" aria-haspopup="dialog" aria-expanded="false">' + triggerText(dateOf(a)) + '</button>' +
        '<input type="hidden" data-date="' + slugOf(a.n) + '" value="' + dateOf(a) + '" /></div>' +
        '<strong>' + esc(rateText(a)) + '</strong>' +
        '<button type="button" data-remove="' + slugOf(a.n) + '" aria-label="Remove ' + esc(a.n) + '">\u00d7</button></div>';
    }).join("");
    var options = ACTS.filter(function (a) { return taken.indexOf(a) === -1; }).map(function (a) {
      var from = a.t ? Math.min.apply(null, a.t) : a.g;
      return '<button type="button" class="op-extra-opt" role="option" data-add="' + slugOf(a.n) + '"><span>' + esc(a.n) + '</span><em>$' + from + (a.gl ? " / hr" : " / person") + '</em></button>';
    }).join("");
    var html = rows + (options ? '<div class="op-extra-menu"><button type="button" class="op-extra-add" aria-haspopup="listbox" aria-expanded="false"><span>+ Add another excursion</span>' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>' +
      '<div class="op-extra-list" role="listbox"><div class="op-extra-list-in">' + options + '</div></div></div>' : "");
    if (extraBox.getAttribute("data-html") === html) return;
    if (activeCal && extraBox.contains(activeCal.triggerEl)) activeCal.close();
    extraBox.innerHTML = html;
    extraBox.setAttribute("data-html", html);
    extraBox.querySelectorAll(".op-extra-date").forEach(function (wrap) {
      var btn = wrap.querySelector("button");
      var cal = createCalendar({ triggerEl: btn, hiddenInput: wrap.querySelector("input"), min: todayStr });
      btn.addEventListener("click", function (event) {
        event.stopPropagation();
        if (activeCal === cal) { cal.close(); return; }
        if (activeCal) activeCal.close();
        cal.open();
      });
    });
  }
  function refreshExtras() {
    updateActNote();
    updateTicket("room");
    updateTicket("total");
    updateTotalNote();
    validateStep();
    saveDraft();
  }

  function renderActFixed() {
    if (!actFixed) return;
    renderExtras();
    var a = curAct();
    if (!a) { actFixed.innerHTML = ""; actFixed.removeAttribute("data-slug"); return; }
    var s = slugOf(a.n), from = a.t ? Math.min.apply(null, a.t) : a.g;
    var rate = "$" + from;   /* fixed on the card; the exact group rate shows in the total line below */
    var unit = a.gl ? "per hour" : "per person";
    if (actFixed.getAttribute("data-slug") !== s) {
      actFixed.setAttribute("data-slug", s);
      actFixed.innerHTML =
        '<div class="op-act-card">' +
          '<div class="op-act-photo"><img alt="' + esc(a.n) + '" /></div>' +
          '<div class="op-act-info"><h3>' + esc(a.n) + '</h3>' +
            '<div class="op-act-meta"><span>' + CLOCK_SVG + esc(a.d) + '</span>' + (a.note ? '<span>' + esc(a.note) + '</span>' : '') + '</div>' +
            '<p class="op-act-incl">' + esc(a.i.join(" \u00b7 ")) + '</p></div>' +
          '<div class="op-act-rate"><span class="op-act-from"></span><strong></strong><small></small></div>' +
        '</div>';
      var im = actFixed.querySelector("img"), stage = 0;
      im.addEventListener("error", function () { stage++; if (stage === 1 && a.f) im.src = a.f; else im.remove(); });
      im.src = "img/experience/" + s + ".webp";
    }
    var info = actFixed.querySelector(".op-act-info");
    if (dateField && dateField.parentNode !== info) info.appendChild(dateField);
    actFixed.querySelector(".op-act-from").textContent = a.t ? "From" : "";
    actFixed.querySelector(".op-act-rate strong").textContent = rate;
    actFixed.querySelector(".op-act-rate small").textContent = unit;
  }

  /* ?type=activity&activity=<slug> opens the same form as an activity inquiry:
     the activity is fixed (no room, no departure date) and the rate follows the group size. */
  function handleDeepLink() {
    var q = new URLSearchParams(location.search);
    if (q.get("type") !== "activity") {
      var roomName = q.get("room");
      if (!roomName) return;
      var roomCard = Array.prototype.find.call(roomGrid.querySelectorAll(".op-room"), function (card) {
        return card.getAttribute("data-room") === roomName;
      });
      if (!roomCard) return;
      roomGrid.querySelectorAll(".op-room").forEach(function (card) {
        var selected = card === roomCard;
        card.classList.toggle("is-selected", selected);
        card.setAttribute("aria-pressed", selected ? "true" : "false");
      });
      state.room = roomName;
      return;
    }
    var slug = q.get("activity") || "";
    if (!actBySlug[slug]) return;   /* unknown activity -> normal stay flow */
    state.actSlug = slug;
    setMode("activity");
    renderActFixed();
    updateActNote();
    updateTicket();
    validateStep();
  }

  /* ---------- restore a saved draft (back/forward nav, reload, revisit) ---------- */
  function restoreDraft() {
    clearDraft();
    return;   /* fresh, empty form every time (no pre-selected room) */
    var draft = loadDraft();
    if (!draft || !draft.state) return;

    for (var key in draft.state) {
      if (Object.prototype.hasOwnProperty.call(state, key)) state[key] = draft.state[key];
    }
    state.mode = "stay"; state.actSlug = "";   /* rooms only */

    /* dates */
    arrivalInput.value = state.arrival || "";
    departureInput.value = state.departure || "";
    arrivalTrigger.textContent = triggerText(state.arrival, CHECKIN_TIME);
    arrivalTrigger.setAttribute("data-empty", state.arrival ? "false" : "true");
    departureTrigger.textContent = triggerText(state.departure, CHECKOUT_TIME);
    departureTrigger.setAttribute("data-empty", state.departure ? "false" : "true");
    state.arrivalTime = CHECKIN_TIME;
    arrivalTimeInput.value = CHECKIN_TIME;
    state.departureTime = CHECKOUT_TIME;
    departureTimeInput.value = CHECKOUT_TIME;
    syncDepartureMin();

    /* stay/room */
    if (state.room) {
      var matchingRoom = roomGrid.querySelector('.op-room[data-room="' + state.room.replace(/"/g, '\\"') + '"]');
      if (matchingRoom) {
        roomGrid.querySelectorAll(".op-room").forEach(function (r) {
          r.classList.remove("is-selected");
          r.setAttribute("aria-pressed", "false");
        });
        matchingRoom.classList.add("is-selected");
        matchingRoom.setAttribute("aria-pressed", "true");
      }
    }

    /* activity */
    markActSelected();

    /* pax + occupancy note */
    /* older drafts only stored a single pax number -> treat them all as adults */
    if (!state.adults) { state.adults = Number(state.pax) || 2; state.children = 0; }
    var g = clampGuests(state.adults, state.children);
    state.adults = g.a; state.children = g.c; state.pax = g.a + g.c;
    adultsInput.value = String(state.adults);
    childrenInput.value = String(state.children);
    updatePaxButtons();
    updateOccupancyNote();

    /* traveller details */
    nameInput.value = state.name || "";
    emailInput.value = state.email || "";

    /* phone + country code */
    if (draft.selectedPhoneCode) {
      selectedPhoneCode = draft.selectedPhoneCode;
      var matchingCode = COUNTRY_CODES.filter(function (c) { return c.code === selectedPhoneCode; })[0];
      if (matchingCode) {
        codeFlagEl.textContent = matchingCode.flag;
        codeValueEl.textContent = matchingCode.code;
        paintFlags(codeFlagEl);
      }
    }
    if (state.phone) {
      var phoneDigits = state.phone.indexOf(selectedPhoneCode) === 0
        ? state.phone.slice(selectedPhoneCode.length).trim()
        : state.phone;
      phoneInput.value = phoneDigits;
      updatePhoneValidity();
    }

    /* step position — only resumed on back/forward/reload; a fresh visit
       (e.g. the header "Book now") starts on the Stay / Activity chooser,
       with the earlier answers still pre-filled */
    var savedStep = Number(draft.currentStep) || 1;
    var nav = (window.performance && performance.getEntriesByType && performance.getEntriesByType("navigation")[0]) || {};
    resumed = nav.type === "back_forward" || nav.type === "reload";
    if (!state.mode && resumed) state.mode = "stay"; /* drafts saved before activities existed */
    if (false) {
      maxStepReached = Math.max(Number(draft.maxStepReached) || 1, savedStep);
      jumpToStep(savedStep);
    } else {
      maxStepReached = 1;
    }
    applyMode();
    updateRail(currentStep);

    updateTicket();
    validateStep();
  }

  /* initial state */
  restoreDraft();
  applyMode();
  handleDeepLink();
  updateTicket();
  validateStep();
  updateRail(currentStep);

  /* the rail highlight's position/width is measured from the rendered
     button text, but if it's measured before the DM Sans/Poppins webfonts
     swap in, it locks onto the fallback font's (slightly different) text
     width — leaving the white highlight a few pixels off from the label
     it's supposed to sit under, clipping into the first letter. Re-measure
     once the real fonts are actually ready, and once more after a short
     delay as a fallback for browsers without the Font Loading API. */
  function recalibrateRailIndicator() {
    var active = document.querySelector(".bk-rail-step.is-active");
    if (active) moveRailIndicator(active);
  }
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(recalibrateRailIndicator).catch(function () {});
  }
  window.setTimeout(recalibrateRailIndicator, 400);
})();

/* ==========================================================================
   Room photo viewer — same "grow from the card" morph effect as index.html's
   highlight-expand-overlay (a FLIP animation: the panel is set to the
   clicked image's exact on-screen rect with no transition, then on the next
   frame we change its rect to fill the screen while a transition is on, so
   the browser animates the interpolation between the two — this is what
   makes it look like the card itself is smoothly growing into the full
   view, rather than a modal just fading/popping in). Reuses the very same
   CSS classes as the index.html version (already defined in style.css), so
   the visual result is identical; this module only drives book-now.html's
   copy of that markup and adds angle (prev/next) browsing within one room's
   3 photos instead of cycling between sibling cards.
   ========================================================================== */
(function () {
  var wraps = Array.prototype.slice.call(document.querySelectorAll("[data-room-gallery]"));
  /* the form runs inside the booking drawer's iframe, so tell the parent page
     when the photo viewer opens/closes (the parent hides its own X and wave) */
  function notifyParentViewer(open) {
    if (window.parent && window.parent !== window) {
      window.parent.postMessage({ type: "bk-room-viewer", open: !!open }, "*");
    }
  }
  var overlay = document.getElementById("room-expand-overlay");
  if (!wraps.length || !overlay) return;

  var backdrop = document.getElementById("room-expand-backdrop");
  var panel = document.getElementById("room-expand-panel");
  var panelImg = document.getElementById("room-expand-img");
  var panelTitle = document.getElementById("room-expand-title");
  var panelDesc = document.getElementById("room-expand-desc");
  var panelTags = document.getElementById("room-expand-tags");
  var panelThumbs = document.getElementById("room-expand-thumbs");
  var closeBtn = document.getElementById("room-expand-close");
  var prevBtn = document.getElementById("room-expand-prev");
  var nextBtn = document.getElementById("room-expand-next");

  var EXPAND_MS = 600;
  var COLLAPSE_MS = 480;
  var activeWrap = null;
  var activeAngles = [];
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
    /* use the visible area (without the scrollbar) so the viewer's left and
       right edges are equal and the prev/next arrows sit evenly */
    var vw = document.documentElement.clientWidth || window.innerWidth;
    var vh = document.documentElement.clientHeight || window.innerHeight;
    return { top: 0, left: 0, width: vw, height: vh };
  }

  function getAngles(wrap) {
    var img = wrap.querySelector(".op-img");
    return (img.getAttribute("data-angles") || img.src).split("|").filter(Boolean);
  }

  function getRoomMeta(wrap) {
    var card = wrap.closest(".op-room");
    var titleEl = card ? card.querySelector("h3") : null;
    var descEl = card ? card.querySelector(".op-room-desc") : null;
    return {
      title: titleEl ? titleEl.textContent.trim() : "",
      desc: descEl ? descEl.textContent.trim() : ""
    };
  }

  function syncCardActiveAngle(wrap, index) {
    var media = wrap.closest(".op-media");
    if (!media) return;
    var mainImg = wrap.querySelector(".op-img");
    var angles = getAngles(wrap);
    var url = angles[index];
    if (mainImg.getAttribute("src") !== url) {
      mainImg.classList.add("is-swapping");
      window.setTimeout(function () {
        mainImg.src = url;
        mainImg.classList.remove("is-swapping");
      }, 180);
    }
    /* TEMP DEMO ONLY: the 3 angle slots currently point to the same photo
       (placeholder until real distinct room photos are uploaded), so a
       plain src-swap wouldn't visibly show anything changed. This shifts
       the crop/zoom per angle purely so switching is visibly obvious in
       the meantime — remove the data-demo-angle attribute (and its CSS in
       book-now.css) once each angle has its own real photo. */
    mainImg.setAttribute("data-demo-angle", index);
    media.querySelectorAll(".op-angle").forEach(function (btn, i) {
      btn.classList.toggle("is-active", i === index);
      btn.setAttribute("aria-pressed", i === index ? "true" : "false");
    });
  }

  function renderPanel() {
    panelImg.src = activeAngles[activeIndex];
    panelImg.setAttribute("data-demo-angle", activeIndex); /* TEMP DEMO ONLY — see note in syncCardActiveAngle */
    var meta = getRoomMeta(activeWrap);
    panelTitle.textContent = meta.title;
    panelTitle.style.display = meta.title ? "" : "none";
    panelDesc.textContent = meta.desc;
    panelDesc.style.display = meta.desc ? "" : "none";

    /* thumbnail strip: one button per angle, active one highlighted,
       clicking jumps straight to that angle (same crossfade as prev/next) */
    panelThumbs.innerHTML = "";
    if (activeAngles.length > 1) {
      activeAngles.forEach(function (url, i) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "room-expand-thumb" + (i === activeIndex ? " is-active" : "");
        btn.style.backgroundImage = "url('" + url + "')";
        btn.setAttribute("aria-label", "Photo " + (i + 1) + " of " + activeAngles.length);
        btn.setAttribute("aria-pressed", i === activeIndex ? "true" : "false");
        btn.addEventListener("click", function (event) {
          event.stopPropagation();
          if (i !== activeIndex) showAngle(i, true);
        });
        panelThumbs.appendChild(btn);
      });
      panelThumbs.style.display = "";
    } else {
      panelThumbs.style.display = "none";
    }
  }

  function showAngle(index, animate) {
    activeIndex = (index + activeAngles.length) % activeAngles.length;
    if (animate) {
      panel.classList.add("is-swapping");
      window.setTimeout(function () {
        renderPanel();
        panel.classList.remove("is-swapping");
      }, 220);
    } else {
      renderPanel();
    }
    syncCardActiveAngle(activeWrap, activeIndex);
  }

  function openViewer(wrap, startIndex) {
    if (isAnimating) return;
    isAnimating = true;
    activeWrap = wrap;
    activeAngles = getAngles(wrap);
    activeIndex = startIndex || 0;
    syncCardActiveAngle(wrap, activeIndex);
    renderPanel();

    var startRect = wrap.getBoundingClientRect();
    var startRadius = getComputedStyle(wrap).borderRadius || "0px";

    overlay.classList.add("is-visible");
    document.body.classList.add("room-viewer-open");
    notifyParentViewer(true);
    document.body.classList.add("highlight-expand-lock");

    panel.style.transition = "none";
    setPanelRect(startRect, startRadius);
    panel.classList.add("is-active");
    void panel.offsetWidth; /* force reflow so the next change animates */

    requestAnimationFrame(function () {
      panel.style.transition = "top " + EXPAND_MS + "ms cubic-bezier(.16,1,.3,1), left " + EXPAND_MS + "ms cubic-bezier(.16,1,.3,1), width " + EXPAND_MS + "ms cubic-bezier(.16,1,.3,1), height " + EXPAND_MS + "ms cubic-bezier(.16,1,.3,1), border-radius " + EXPAND_MS + "ms cubic-bezier(.16,1,.3,1)";
      backdrop.classList.add("is-visible");
      setPanelRect(getExpandedRect(), "0px");
    });

    window.setTimeout(function () {
      panel.classList.add("show-content");
      isAnimating = false;
    }, EXPAND_MS);
  }

  function closeViewer() {
    if (isAnimating || !activeWrap) return;
    isAnimating = true;
    panel.classList.remove("show-content");

    var endRect = activeWrap.getBoundingClientRect();
    var endRadius = getComputedStyle(activeWrap).borderRadius || "0px";

    backdrop.classList.remove("is-visible");
    panel.style.transition = "top " + COLLAPSE_MS + "ms cubic-bezier(.4,0,.2,1), left " + COLLAPSE_MS + "ms cubic-bezier(.4,0,.2,1), width " + COLLAPSE_MS + "ms cubic-bezier(.4,0,.2,1), height " + COLLAPSE_MS + "ms cubic-bezier(.4,0,.2,1), border-radius " + COLLAPSE_MS + "ms cubic-bezier(.4,0,.2,1)";
    setPanelRect(endRect, endRadius);

    window.setTimeout(function () {
      panel.classList.remove("is-active");
      overlay.classList.remove("is-visible");
      document.body.classList.remove("room-viewer-open");
      notifyParentViewer(false);
      document.body.classList.remove("highlight-expand-lock");
      isAnimating = false;
      activeWrap = null;
    }, COLLAPSE_MS);
  }

  /* the main photo used to open the full viewer on click; now it's just
     part of the card's visual surface, so clicking it (or Enter/Space
     when focused) falls through to the existing room-selection handler
     on .op-room via normal bubbling — no listener needed here anymore. */

  /* angle thumbnails: these just switch which photo the card's main image
     shows (a quiet "select" action) — they no longer open the full-screen
     viewer themselves. Only the big photo (data-room-gallery wrap) opens
     that; clicking a thumbnail first picks the angle, then a click on the
     now-bigger main photo opens the viewer landed on that same angle. */
  document.querySelectorAll(".op-media").forEach(function (media) {
    var wrap = media.querySelector("[data-room-gallery]");
    media.querySelectorAll(".op-angle").forEach(function (btn, index) {
      btn.addEventListener("click", function (event) {
        event.stopPropagation();
        syncCardActiveAngle(wrap, index);
      });
      btn.addEventListener("keydown", function (event) {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        btn.click();
      });
    });
  });

  /* enlarge button on each room photo */
  document.querySelectorAll(".op-expand").forEach(function (btn) {
    btn.addEventListener("click", function (event) {
      event.stopPropagation();
      event.preventDefault();
      var wrap = btn.closest("[data-room-gallery]");
      var media = btn.closest(".op-media");
      var idx = 0;
      if (media) media.querySelectorAll(".op-angle").forEach(function (a, k) { if (a.classList.contains("is-active")) idx = k; });
      openViewer(wrap, idx);
    });
  });

  closeBtn.addEventListener("click", closeViewer);
  backdrop.addEventListener("click", closeViewer);
  prevBtn.addEventListener("click", function () { showAngle(activeIndex - 1, true); });
  nextBtn.addEventListener("click", function () { showAngle(activeIndex + 1, true); });
  document.addEventListener("keydown", function (event) {
    if (!panel.classList.contains("is-active")) return;
    if (event.key === "Escape") closeViewer();
    if (event.key === "ArrowRight") showAngle(activeIndex + 1, true);
    if (event.key === "ArrowLeft") showAngle(activeIndex - 1, true);
  });
})();

/* ==========================================================================
   Header contact bubble toggle (mirrors the floating contact-bubbles open/
   close behaviour from index.html/script.js — same interaction, just wired
   to this page's inline header version instead of the fixed corner one).
   ========================================================================== */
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

  /* same "chat widget that actually just opens WhatsApp" front door as the
     floating widget on index.html — typing a message and hitting send
     pre-fills that text into a WhatsApp chat with the same phone number
     used everywhere else on this page. */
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
