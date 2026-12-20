/* Activity detail page (activity.html?a=<slug>). Data comes from activity-data.js.
   Photos: img/experience/<slug>.webp (hero). Row icons: img/experience/svg/<slug>-2/-3/-4.svg (optional; png/webp also tried). */
(function () {
  var DATA = window.DHK_ACTIVITIES || [];
  var CAT = { snorkel: "Snorkeling", fishing: "Fishing", evening: "Cruise & Dining", trips: "Day Trips" };
  function slug(n) { return n.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); }

  var want = new URLSearchParams(location.search).get("a");
  var a = DATA.filter(function (x) { return slug(x.n) === want; })[0];
  if (!a) { location.replace("experience.html#activity-rates"); return; }
  document.title = a.n + " - Dhaankolhu Rasdhoo";

  var main = document.getElementById("ap-main");
  var unit = a.gl ? "per hour" : "per person";
  var from = a.t ? Math.min.apply(null, a.t) : a.g;
  var time = a.d === "Per hour" ? "Hourly" : a.d;
  // "Inquire Now" opens the booking drawer in activity mode (booking-drawer.js); without JS it opens the same form as a page
  var inq = "book-now.html?type=activity&activity=" + slug(a.n);
  var clock = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';

  // tries each source in turn; leaves the dark frame if none exists
  function img(list, alt) {
    list = list.filter(Boolean);
    return '<img decoding="async" alt="' + alt + '" src="' + list[0] + '" data-next="' + list.slice(1).join("|") + '" />';
  }
  function photos(n) {
    var base = "img/experience/" + slug(a.n);
    /* the small icons (<slug>-2/-3/-4) live in img/experience/svg/ ; the hero photo stays in img/experience/ */
    return [n ? "img/experience/svg/" + slug(a.n) + "-" + n + ".svg" : "", base + ".webp", a.f];
  }

  var rates = a.t
    ? '<ul><li><span>1 pax</span><b>$' + a.t[0] + '</b></li><li><span>2 pax</span><b>$' + a.t[1] + '</b></li><li><span>3+ pax</span><b>$' + a.t[2] + '</b></li></ul>'
    : '<ul><li><span>' + (/Min/i.test(a.note || "") ? "Group rate, " : "Rate, ") + unit + '</span><b>$' + a.g + '</b></li></ul>';

  function row(n, title, body) {
    return '<article class="ap-row ap-rise"><div class="ap-row-media">' + img(photos(n), a.n) + '</div>' +
      '<div class="ap-row-body"><h3>' + title + '</h3>' + body + '</div></article>';
  }

  var others = DATA.filter(function (x) { return x !== a; })
    .sort(function (x, y) { return (y.c === a.c) - (x.c === a.c); });

  main.innerHTML =
    '<div class="ap-hero"><div class="ap-hero-media">' + img(photos(0), a.n) + '</div></div>' +
    '<div class="ap-content">' +
      '<section class="ap-intro ap-rise"><span class="ap-eyebrow">' + CAT[a.c] + '</span><h1>' + a.n + '</h1><p>' + a.x + (a.l ? " " + a.l : "") + '</p>' +
        '<p class="ap-facts">' + (a.t ? "From " : "") + '<strong>$' + from + '</strong> ' + unit + '<span>' + clock + time + '</span></p>' +
        '<a class="ap-btn" href="' + inq + '">Inquire Now</a></section>' +
      '<section class="ap-rows">' +
        row(2, "Rates", rates + '<small>All rates are in US dollars and subject to a 10% service charge.</small>') +
        row(3, "What’s Included", '<ul class="ap-incl">' + a.i.map(function (x) { return "<li>" + x + "</li>"; }).join("") + "</ul>") +
        row(4, "Good to Know", '<ul><li><span>Duration</span><b>' + time + '</b></li>' + (a.note ? '<li><span>Group size</span><b>' + a.note + '</b></li>' : "") + '<li><span>Category</span><b>' + CAT[a.c] + "</b></li></ul>") +
      "</section>" +
      '<section class="ap-others ap-rise"><span class="ap-eyebrow">Experiences</span><h2>Other Experiences</h2>' +
        '<div class="ap-slider"><button type="button" class="ap-arrow" data-dir="-1" aria-label="Previous"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>' +
        '<div class="ap-track">' + others.map(function (o) {
          return '<article class="xp-card is-in"><div class="xp-media">' + img(["img/experience/" + slug(o.n) + ".webp", o.f], o.n) + '</div>' +
            '<div class="xp-body"><h3>' + o.n + '</h3><p>' + o.x + '</p><a class="xp-btn" href="activity.html?a=' + slug(o.n) + '">More Details</a></div></article>';
        }).join("") + "</div>" +
        '<button type="button" class="ap-arrow" data-dir="1" aria-label="Next"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button></div></section>' +
    "</div>";

  main.querySelectorAll("img").forEach(function (im) {
    im.addEventListener("error", function () {
      var next = (im.getAttribute("data-next") || "").split("|").filter(Boolean);
      if (!next.length) { im.remove(); return; }
      im.setAttribute("data-next", next.slice(1).join("|"));
      im.src = next[0];
    });
  });

  var track = main.querySelector(".ap-track"), arrows = main.querySelectorAll(".ap-arrow");
  function sync() {
    arrows[0].disabled = track.scrollLeft <= 2;
    arrows[1].disabled = track.scrollLeft >= track.scrollWidth - track.clientWidth - 2;
  }
  arrows.forEach(function (b) {
    b.addEventListener("click", function () {
      var card = track.firstElementChild;
      track.scrollBy({ left: +b.getAttribute("data-dir") * (card.offsetWidth + 20), behavior: "smooth" });
    });
  });
  track.addEventListener("scroll", sync, { passive: true });
  window.addEventListener("resize", sync);
  sync();

  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var rise = main.querySelectorAll(".ap-rise");
  if (reduce || !("IntersectionObserver" in window)) { rise.forEach(function (el) { el.classList.add("is-in"); }); }
  else {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); } });
    }, { threshold: 0.12 });
    rise.forEach(function (el) { io.observe(el); });
  }

  // parallax: the hero photo scrolls at half speed, so it "stays behind"
  if (!reduce) {
    var hero = main.querySelector(".ap-hero"), media = main.querySelector(".ap-hero-media"), ticking = false;
    var move = function () {
      ticking = false;
      var y = Math.max(0, window.scrollY);
      if (y <= hero.offsetHeight) media.style.transform = "translate3d(0," + (y * 0.5) + "px,0)";
    };
    window.addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(move); } }, { passive: true });
    move();
  }
})();
