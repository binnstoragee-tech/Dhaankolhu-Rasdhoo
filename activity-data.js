/* Dhaankolhu Rasdhoo — Activity data (single source of truth).
   Used by activity-rates.js (index.html + offers.html) AND book-now.js.
   Edit prices/details ONLY here. Load this file BEFORE activity-rates.js / book-now.js. */
(function () {
  window.DHK_ACTIVITY_CATS = [
    { id: "all", label: "All", full: "All Activities" },
    { id: "snorkel", label: "Snorkeling" },
    { id: "fishing", label: "Fishing" },
    { id: "evening", label: "Cruise & Dining" },
    { id: "trips", label: "Day Trips & Expeditions" }
  ];

  // PRICING: every activity now has ONE flat price per person (no 1 pax / 2 pax / 3+ pax discount).
  // The old tiered prices were [1 pax, 2 pax, 3+ pax]: 1 Spot Snorkeling [40,38,35]; 3 Spot Snorkeling [85,85,75]; Manta Snorkeling [90,80,70]; Turtle Snorkeling [55,50,45]; Night Fishing with BBQ Dinner [65,60,55]; Day Fishing with BBQ Dinner [65,60,55]; Sunset Cruise [85,80,70]; Beach Dinner [100,85,75]; Sandbank Dinner [150,120,100]; Sandbank Full Day Trip [60,50,40]
  // To bring tiers back for an activity, replace its  g: X  with  t: [1pax, 2pax, 3+pax]  (the site code still supports it).
  // f = fallback photo already on the site (used until img/experience/<slug>.webp exists)
  // x = card description   l = extra line on the activity page   t = [1 pax, 2 pax, 3+ pax]   g = group-only price (per person)   gl = price label   note = pax rule
  window.DHK_ACTIVITIES = [
    { n: "1 Spot Snorkeling", x: "New to snorkeling or short on time? Slip into the clear water with our guide at one beautiful reef spot, and take home GoPro photos and videos.", l: "It is an easy first taste of the Maldives underwater, with gear, water and a towel all ready for you.", f: "img/experience/1-spot.webp", c: "snorkel", d: "45 min", g: 40, i: ["Snorkel Gear", "Water", "Towel", "Guide", "GoPro Pics & Vids"], feat: true },
    { n: "Big Game Fishing", x: "For anglers who dream big. Head out to open sea and chase a serious catch, with the boat booked by the hour for up to five guests.", l: "Choose how long you want to stay out, bring your crew and enjoy the excitement of the strike.", f: "img/experience/big-game-fishing.webp", c: "fishing", d: "Per hour", g: 90, gl: "per hour", note: "Max 5 pax", i: ["Fishing Equipment", "Water", "Snacks", "Guide"] },
    { n: "Manta Snorkeling", x: "Imagine a manta ray gliding gracefully beneath you. Head out with our guide in search of these gentle giants for a moment you will never forget.", l: "Mantas are wild and sightings cannot be promised, which makes every encounter feel truly special.", f: "img/experience/manta.webp", c: "snorkel", d: "1 hr 30 min", g: 90, i: ["Snorkel Gear", "Water", "Towel", "Guide", "GoPro Pics & Vids"] },
    { n: "3 Spot Snorkeling", x: "One reef is never enough. Explore three different snorkeling spots around Rasdhoo with our guide, each with its own colours, corals and marine life.", l: "Two full hours give you time to relax into the water, while our GoPro captures the moments you will want to share.", f: "img/experience/3-spot.webp", c: "snorkel", d: "2 hr", g: 85, i: ["Snorkel Gear", "Water", "Towel", "Guide", "GoPro Pics & Vids"] },
    { n: "Turtle Snorkeling", x: "Swim in the turquoise shallows and look for sea turtles grazing and gliding over the reef. A calm, magical trip loved by families and couples.", l: "Our guide shows you where to look and how to enjoy them respectfully, while the GoPro does the rest.", f: "img/experience/turtle.webp", c: "snorkel", d: "1 hr 30 min", g: 55, i: ["Snorkel Gear", "Water", "Towel", "Guide", "GoPro Pics & Vids"], feat: true },

    { n: "Gangehi Shark Quest", x: "Ready for a thrill? Snorkel with our guide in search of sharks in their natural home, and bring back a story your friends will not believe.", l: "This one is for small groups of four or more, so gather your travel companions and dive in together.", f: "img/experience/shark-quest.webp", c: "snorkel", d: "1 hr 30 min", g: 70, note: "Min 4 pax", i: ["Snorkel Gear", "Water", "Towel", "Guide", "GoPro Pics & Vids"] },
    { n: "Night Fishing with BBQ Dinner", x: "Cast your line as the night settles over the ocean, then enjoy a BBQ dinner. Relaxed, fun and full of real island flavour.", l: "No experience needed: fishing equipment, snacks, water and a guide are all included.", f: "img/experience/night-fishing.webp", c: "fishing", d: "2 hr", g: 65, i: ["Fishing Equipment", "Water", "Snacks", "Guide"], feat: true },
    { n: "Day Fishing with BBQ Dinner", x: "Feel the sea breeze, drop your line into bright blue water and try your luck, then round off the trip with a tasty BBQ dinner.", l: "Beginners are welcome, with fishing equipment, snacks, water and a guide provided.", f: "img/experience/day-fishing.webp", c: "fishing", d: "2 hr", g: 65, i: ["Fishing Equipment", "Water", "Snacks", "Guide"] },

    { n: "Sunset Cruise", x: "Watch the sky turn gold and pink as you cruise across the lagoon. Snacks on board and drone footage make this the evening to remember.", l: "Perfect for couples, families and anyone who wants to end the day slowly, surrounded by the ocean.", f: "img/experience/sunset-cruise.webp", c: "evening", d: "2 hr", g: 85, i: ["Snacks", "Water", "Drone Pics & Vids"], feat: true },
    { n: "Beach Dinner", x: "Trade the dining room for soft sand and the sound of the waves. A private-feeling dinner by the shore for birthdays, anniversaries or just because.", l: "Come hungry, take your time and let the island set the mood.", c: "evening", d: "2 hr", g: 100, i: ["Meal"] },
    { n: "Sandbank Dinner", x: "Picture a table on a tiny strip of white sand with the ocean all around you. Our most romantic dinner, made for proposals and celebrations.", l: "Three unhurried hours let you enjoy your meal and the view without any rush.", c: "evening", d: "3 hr", g: 150, i: ["Meal"] },

    { n: "Sandbank Full Day Trip", x: "Spend the whole day on a dazzling sandbank: swim, snorkel, soak up the sun and enjoy lunch surrounded by nothing but blue.", l: "Seven hours of pure island escape, with snorkel gear, towel, water, guide and GoPro photos included.", c: "trips", d: "7 hr", g: 60, i: ["Lunch", "Snorkel Gear", "Water", "Towel", "Guide", "GoPro Pics & Vids"], feat: true },
    { n: "Island Hopping", x: "See more of the Maldives in one day. Visit neighbouring islands with our guide and discover how local island life really feels.", l: "A meal is included, so all you need to bring is your camera and your curiosity.", c: "trips", d: "8 hr", g: 100, note: "Min 4 pax", i: ["Meal", "Guide"] },
    { n: "Madivaru Camping", x: "Fall asleep to the sound of the sea. Camp overnight at Madivaru with tents, fishing and meals: a true island adventure few travellers get to try.", l: "Seventeen hours away from the everyday, ideal for groups of friends and families of four or more.", c: "trips", d: "17 hr", g: 200, note: "Min 4 pax", i: ["Camping Tents", "Fishing Equipment", "Meal", "Water", "GoPro Pics & Vids"] },
    { n: "Whale Shark Trip", x: "Come face to face with the largest fish in the ocean. A full day searching for whale sharks with our guide, and a bucket-list moment if you meet one.", l: "These are wild animals, so sightings are never guaranteed, but the search itself is an adventure.", f: "img/experience/whale-shark-trip.webp", c: "trips", d: "7 hr", g: 160, note: "Min 8 pax", i: ["Snorkel Gear", "Water", "Meal", "Towel", "Guide", "GoPro Pics & Vids"], feat: true },
    { n: "Hanifaru Bay Manta", x: "Visit world-famous Hanifaru Bay, known for its manta gatherings, and snorkel where nature puts on one of its most amazing shows.", l: "Manta activity depends on the season and sea conditions, so ask us about the best dates before you book.", c: "trips", d: "8 hr", g: 200, note: "Min 4 pax", i: ["Snorkel Gear", "Water", "Meal", "Towel", "Guide", "GoPro Pics & Vids"] }
  ];
})();

/* Activity photos in img/experience: if the file is not .webp, try the other common extensions.
   Runs in the capture phase, so the card's own "no photo" fallback only fires after all of them fail. */
(function () {
  var EXT = ["webp", "jpg", "jpeg", "png", "jfif", "JPG", "JPEG", "PNG"];
  var ICON_EXT = ["svg", "png", "webp", "jpg", "jpeg"]; /* files inside img/experience/svg/ */
  document.addEventListener("error", function (e) {
    var im = e.target;
    if (!im || im.tagName !== "IMG") return;
    var m = /^(img\/experience\/[^?#]+)\.(\w+)$/.exec(im.getAttribute("src") || "");
    if (!m) return;
    var list = m[1].indexOf("img/experience/svg/") === 0 ? ICON_EXT : EXT;
    var next = list[list.indexOf(m[2]) + 1];
    if (!next) return;
    e.stopImmediatePropagation();
    im.src = m[1] + "." + next;
  }, true);
})();
