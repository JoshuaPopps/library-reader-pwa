/* Pocket Garage — Bike Family Hero Art (v2, Dec 20 2026).
   Original traced-style silhouette/line art per bike family, drawn
   as inline SVG in the 1990 Treatment (gloss black, chrome, purple
   #9d6bff). No factory art, no photos. Canonical copy: vendor
   verbatim, do not fork. No dependencies, no network, offline-safe.

   This is the DEFAULT hero. The rider's own bike photo overrides it
   (bike-hero.js, unchanged): photo if they added one, this art if
   they haven't. Trim deltas only where the shape actually changes
   (Springer front end, bagger fairing/bags).

   Every drawing is triple-checked before it ships: rideable (bars,
   grips, lever, mirror, seat, pegs/boards, both wheels on the
   ground), correct engine family shape (Evo / Twin Cam / Knuckle /
   Sportster unit), correct family silhouette (Softail hidden-shock
   triangle vs Sportster twin shocks vs Knuckle rigid + springer).
   Parts carry data-part attributes so tests can pin that checklist. */
(function (root) {
  "use strict";

  var CHROME = "#d7dae6", BODY = "#17171f", TIRE = "#0c0c11",
      TIRE_EDGE = "#45455a", PURPLE = "#9d6bff", DIM = "#8b8fa3";

  function n(v) { return Math.round(v * 10) / 10; }
  function line(x1, y1, x2, y2, w, c) {
    return '<line x1="' + n(x1) + '" y1="' + n(y1) + '" x2="' + n(x2) +
      '" y2="' + n(y2) + '" stroke="' + (c || CHROME) + '" stroke-width="' +
      (w || 3) + '" stroke-linecap="round"/>';
  }
  function path(d, fill, stroke, w) {
    return '<path d="' + d + '" fill="' + (fill || BODY) + '" stroke="' +
      (stroke || CHROME) + '" stroke-width="' + (w || 3) +
      '" stroke-linejoin="round" stroke-linecap="round"/>';
  }
  function circle(cx, cy, r, fill, stroke, w, dash) {
    return '<circle cx="' + n(cx) + '" cy="' + n(cy) + '" r="' + n(r) +
      '" fill="' + (fill || "none") + '" stroke="' + (stroke || CHROME) +
      '" stroke-width="' + (w || 3) + '"' +
      (dash ? ' stroke-dasharray="' + dash + '"' : "") + "/>";
  }
  function pipe(x1,y1,x2,y2,w){
    return line(x1,y1,x2,y2,w,CHROME)+line(x1,y1,x2,y2,w-4.5,"#23232f");
  }
  function spring(x1, y1, x2, y2, coils, amp) {
    var dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1;
    var px = -dy / len * amp, py = dx / len * amp, pts = [];
    for (var i = 0; i <= coils * 2; i++) {
      var t = i / (coils * 2), s = (i === 0 || i === coils * 2) ? 0 : (i % 2 ? 1 : -1);
      pts.push(n(x1 + dx * t + px * s) + "," + n(y1 + dy * t + py * s));
    }
    return '<polyline points="' + pts.join(" ") + '" fill="none" stroke="' +
      CHROME + '" stroke-width="2.5" stroke-linejoin="round"/>';
  }

  /* ---- wheels: spokes / solid disc (Fat Boy) / cast mags ---- */
  function wheel(cx, cy, r, style, fat) {
    var s = '<g data-part="wheel">';
    s += circle(cx, cy, r, TIRE, TIRE_EDGE, fat ? 13 : 9);
    s += circle(cx, cy, r - (fat ? 9 : 7), "none", DIM, 1.6);
    var rim = r - 17;
    if (style === "solid") {
      s += circle(cx, cy, rim, "#23232f", CHROME, 2.5);
      s += circle(cx, cy, rim - 9, "none", DIM, 1.4, "3 5");
    } else if (style === "mag") {
      s += circle(cx, cy, rim, "none", CHROME, 3);
      for (var i = 0; i < 5; i++) {
        var a = i * Math.PI * 2 / 5 + 0.5;
        s += line(cx, cy, cx + Math.cos(a) * rim, cy + Math.sin(a) * rim, 7);
      }
    } else {
      s += circle(cx, cy, rim, "none", CHROME, 2.5);
      for (var j = 0; j < 12; j++) {
        var b = j * Math.PI / 6;
        s += line(cx, cy, cx + Math.cos(b) * rim, cy + Math.sin(b) * rim, 1.3, DIM);
      }
    }
    s += circle(cx, cy, 15, "none", DIM, 2, "4 3");      /* brake disc */
    s += circle(cx, cy, 5.5, CHROME, CHROME, 1);          /* hub/axle */
    return s + "</g>";
  }
  function fender(cx, cy, r, a0, a1, w) {
    function pt(a, rr) { return n(cx + Math.cos(a) * rr) + " " + n(cy + Math.sin(a) * rr); }
    return path("M" + pt(a0, r) + " A" + r + " " + r + " 0 0 1 " + pt(a1, r) +
      " L" + pt(a1, r - w) + " A" + (r - w) + " " + (r - w) + " 0 0 0 " +
      pt(a0, r - w) + " Z", BODY, CHROME, 2.8);
  }

  /* ---- engines: the family tell ---- */
  function cylinder(x, y, ang, len, wid, head) {
    /* finned barrel from crank (x,y) leaning ang degrees from vertical */
    var rad = ang * Math.PI / 180, dx = Math.sin(rad), dy = -Math.cos(rad);
    var tx = x + dx * len, ty = y + dy * len;
    var px = Math.cos(rad) * wid / 2, py = Math.sin(rad) * wid / 2;
    var s = path("M" + n(x - px) + " " + n(y - py) + " L" + n(tx - px * 0.82) +
      " " + n(ty - py * 0.82) + " L" + n(tx + px * 0.82) + " " + n(ty + py * 0.82) +
      " L" + n(x + px) + " " + n(y + py) + " Z", "#1d1d28", CHROME, 2.6);
    for (var i = 1; i <= 4; i++) {
      var t = i / 5, fx = x + dx * len * t, fy = y + dy * len * t;
      s += line(fx - px, fy - py, fx + px, fy + py, 1.5, DIM);
    }
    if (head === "knuckle") {
      /* the knuckle rocker boxes: two bumps like a fist */
      s += circle(tx - px * 0.45, ty - 4, 8.5, "#23232f", CHROME, 2.4);
      s += circle(tx + px * 0.45, ty - 4, 8.5, "#23232f", CHROME, 2.4);
    } else {
      s += path("M" + n(tx - px) + " " + n(ty - py) + " L" + n(tx - px * 0.9) +
        " " + n(ty - 13) + " L" + n(tx + px * 0.9) + " " + n(ty - 13) +
        " L" + n(tx + px) + " " + n(ty + py) + " Z", "#23232f", CHROME, 2.4);
    }
    return s;
  }
  function engine(kind) {
    var s = '<g data-part="engine" data-engine="' + kind + '">';
    if (kind === "sportster") {
      /* unit construction: engine + gearbox one case, big round primary */
      s += path("M292 268 L292 222 Q292 206 312 204 L392 204 Q410 204 410 224 " +
        "L410 252 Q410 268 392 268 Z", "#1d1d28", CHROME, 2.8);
      s += circle(326, 240, 21, "#23232f", CHROME, 2.4);
      s += cylinder(356, 214, -17, 60, 31, "box");
      s += cylinder(386, 214, 19, 60, 31, "box");
      s += circle(372, 196, 15, "#23232f", PURPLE, 2.6);   /* round air cleaner */
    } else if (kind === "knuckle") {
      s += path("M300 266 L304 228 Q306 214 322 212 L388 212 Q402 212 402 228 " +
        "L400 266 Z", "#1d1d28", CHROME, 2.8);
      s += circle(330, 242, 17, "#23232f", CHROME, 2.4);   /* primary */
      s += cylinder(348, 218, -16, 60, 31, "knuckle");
      s += cylinder(380, 218, 18, 60, 31, "knuckle");
      s += circle(366, 200, 11, "#23232f", PURPLE, 2.4);   /* small air cleaner */
    } else { /* evo / tc big twin */
      s += path("M296 268 L300 224 Q302 208 320 206 L394 206 Q408 206 408 224 " +
        "L406 268 Z", "#1d1d28", CHROME, 2.8);
      s += circle(326, 242, 18, "#23232f", CHROME, 2.4);   /* primary cover */
      s += cylinder(350, 216, -16, 62, 33, "box");
      s += cylinder(382, 216, 18, 62, 33, "box");
      if (kind === "tc") {
        s += '<ellipse cx="368" cy="198" rx="21" ry="14" fill="#23232f" ' +
          'stroke="' + PURPLE + '" stroke-width="2.6"/>';  /* oval TC airbox */
        s += circle(396, 244, 10, "#23232f", CHROME, 2.2); /* cam cover */
      } else {
        s += circle(368, 198, 16, "#23232f", PURPLE, 2.6);
      }
    }
    return s + "</g>";
  }

  /* ---- one parameterized motorcycle, side view, facing right ---- */
  var CONFIGS = {
    "sportster-evo":    { engine: "sportster", wheels: "spoke", tank: "peanut",
      seat: "sportster", rear: "shocks", fork: "telescopic", bars: "flat",
      exhaust: "staggered", boards: false, rearFender: "bobbed", slim: true },
    "sportster-rubber": { engine: "sportster", wheels: "mag", tank: "peanut-big",
      seat: "sportster", rear: "shocks", fork: "telescopic", bars: "flat",
      exhaust: "staggered", boards: false, rearFender: "bobbed", slim: true },
    "sportster-ironhead": { engine: "sportster", wheels: "spoke", tank: "peanut",
      seat: "sportster", rear: "shocks", fork: "telescopic", bars: "buckhorn",
      exhaust: "staggered", boards: false, rearFender: "full", slim: true },
    "softail-evo":      { engine: "evo", wheels: "solid", tank: "fatbob",
      seat: "two-up", rear: "softail", fork: "telescopic", bars: "buckhorn",
      exhaust: "shotgun", boards: true, rearFender: "full", fatFront: true },
    "softail-tc":       { engine: "tc", wheels: "solid", tank: "fatbob",
      seat: "two-up", rear: "softail", fork: "telescopic", bars: "buckhorn",
      exhaust: "shotgun", boards: true, rearFender: "full", fatFront: true },
    "softail-springer": { engine: "evo", wheels: "spoke", tank: "fatbob",
      seat: "two-up", rear: "softail", fork: "springer", bars: "buckhorn",
      exhaust: "shotgun", boards: true, rearFender: "full" },
    "knucklehead":      { engine: "knuckle", wheels: "spoke", tank: "teardrop",
      seat: "solo", rear: "rigid", fork: "springer", bars: "wide",
      exhaust: "fishtail", boards: true, rearFender: "valanced" },
    "dyna-evo":         { engine: "evo", wheels: "mag", tank: "fatbob",
      seat: "two-up", rear: "shocks", fork: "telescopic", bars: "flat",
      exhaust: "staggered", boards: false, rearFender: "full" },
    "shovel-late":      { engine: "evo", wheels: "spoke", tank: "fatbob",
      seat: "two-up", rear: "shocks", fork: "telescopic", bars: "buckhorn",
      exhaust: "shotgun", boards: true, rearFender: "full" },
    "fxr-evo":          { engine: "evo", wheels: "mag", tank: "fatbob",
      seat: "two-up", rear: "shocks", fork: "telescopic", bars: "flat",
      exhaust: "staggered", boards: false, rearFender: "full" },
    "bagger-evo":       { engine: "evo", wheels: "solid", tank: "fatbob",
      seat: "two-up", rear: "shocks", fork: "telescopic", bars: "buckhorn",
      exhaust: "shotgun", boards: true, rearFender: "full",
      fairing: true, bags: true, fatFront: true }
  };

  function bikeSvg(artId, label) {
    var c = CONFIGS[artId] || CONFIGS["softail-evo"];
    var rearX = 150, frontX = c.slim ? 484 : 492, wheelY = 240;
    var rearR = 62, frontR = c.slim ? 60 : 62;
    var headX = 446, headY = 126;             /* steering head */
    var shockMarkup = "";
    var s = "";

    /* ground + purple underglow */
    s += '<ellipse cx="320" cy="306" rx="262" ry="10" fill="' + PURPLE +
      '" opacity="0.16"/>';
    s += line(38, 303, 602, 303, 2.5, DIM);

    /* rear suspension / swingarm — the family tell */
    if (c.rear === "softail") {
      s += '<g data-part="rear-suspension" data-kind="softail">' +
        path("M" + rearX + " " + wheelY + " L272 176 L292 240 Z",
             "none", CHROME, 3.4) +
        line(rearX, wheelY, 292, 240, 4) + "</g>";
    } else if (c.rear === "rigid") {
      s += '<g data-part="rear-suspension" data-kind="rigid">' +
        line(rearX, wheelY, 274, 168, 4) + line(rearX, wheelY, 292, 244, 4) +
        "</g>";
    } else {
      s += '<g data-part="rear-suspension" data-kind="twin-shocks">' +
        line(rearX, wheelY, 296, 244, 4.5) + "</g>";
      shockMarkup = '<g data-part="shock">' +
        line(rearX + 30, wheelY - 6, 272, 182, 3, DIM) +
        spring(rearX + 30, wheelY - 6, 272, 182, 7, 3.5) + "</g>";
    }

    /* frame */
    s += '<g data-part="frame">' +
      line(headX, headY, 282, 158, 5) +                 /* backbone */
      line(headX, headY + 8, 408, 252, 5) +             /* downtube */
      line(282, 158, 294, 246, 4.5) +                   /* seat tube */
      line(294, 262, 406, 262, 4) + "</g>";             /* cradle */

    /* oil tank / side cover under the seat */
    s += c.slim
      ? path("M252 176 L300 176 L296 216 L258 216 Z", "#1d1d28", CHROME, 2.4)
      : path("M248 172 Q248 162 262 162 L296 162 Q306 162 304 176 " +
             "L300 212 Q299 222 288 222 L262 222 Q250 222 249 208 Z",
             "#1d1d28", CHROME, 2.4);

    s += engine(c.engine);

    /* exhaust */
    s += '<g data-part="exhaust">';
    if (c.exhaust === "fishtail") {
      s += path("M398 226 Q420 252 392 264 L196 276 Q176 277 168 268 " +
        "L150 262 L168 252 Q178 262 198 261 L384 250 Q402 248 390 232 Z",
        "#2a2a38", CHROME, 3);
    } else if (c.exhaust === "staggered") {
      s += pipe(402, 232, 238, 262, 10);
      s += pipe(396, 250, 222, 280, 10);
      s += line(238, 262, 224, 264, 11, PURPLE) + line(222, 280, 208, 282, 11, PURPLE);
    } else { /* shotgun */
      s += pipe(404, 228, 196, 258, 11);
      s += pipe(400, 248, 190, 278, 11);
      s += line(196, 258, 182, 260, 12, PURPLE) + line(190, 278, 176, 280, 12, PURPLE);
    }
    s += "</g>";

    /* footboards / mid pegs */
    s += '<g data-part="controls-feet">' + (c.boards
      ? path("M316 278 L372 278 L376 288 L320 288 Z", "#23232f", CHROME, 2.6)
      : line(338, 272, 366, 272, 8, CHROME)) + "</g>";

    /* tank */
    s += '<g data-part="tank">';
    if (c.tank === "peanut" || c.tank === "peanut-big") {
      var big = c.tank === "peanut-big";
      s += path("M" + (big ? 298 : 312) + " 162 Q" + (big ? 306 : 318) + " 134 " +
        (big ? 358 : 364) + " 130 Q416 128 434 144 Q440 158 424 164 " +
        "Q362 176 " + (big ? 312 : 324) + " 172 Q" + (big ? 294 : 306) + " 170 " +
        (big ? 298 : 312) + " 162 Z", BODY, CHROME, 3);
      s += line(374, 131, 374, 123, 5, PURPLE);         /* cap */
    } else if (c.tank === "teardrop") {
      s += path("M292 166 Q298 132 354 126 Q422 122 440 142 Q446 160 422 166 " +
        "Q350 180 308 176 Q290 174 292 166 Z", BODY, CHROME, 3);
      s += path("M334 130 Q374 124 408 133 L404 143 Q370 135 338 139 Z",
        "#23232f", PURPLE, 2.2);                        /* tank dash */
    } else { /* fatbob */
      s += path("M282 164 Q284 124 348 118 Q428 112 446 136 Q452 156 424 164 " +
        "Q344 180 298 176 Q280 174 282 164 Z", BODY, CHROME, 3);
      s += line(368, 117, 368, 109, 5, PURPLE);
      s += line(300, 158, 428, 148, 2, PURPLE);         /* pinstripe */
    }
    s += "</g>";

    /* seat */
    s += '<g data-part="seat">';
    if (c.seat === "solo") {
      s += path("M206 164 Q246 146 294 156 Q304 160 298 172 Q248 180 214 176 " +
        "Q200 174 206 164 Z", "#23232f", CHROME, 2.8);
      s += spring(228, 176, 228, 198, 3, 5) + spring(276, 176, 276, 198, 3, 5);
    } else if (c.seat === "sportster") {
      s += path("M212 166 Q264 152 314 160 L316 174 Q262 182 218 178 " +
        "Q206 176 212 166 Z", "#23232f", CHROME, 2.8);
    } else {
      s += path("M196 162 Q232 148 270 155 L288 159 Q318 155 328 164 " +
        "L326 178 Q264 186 204 178 Q190 174 196 162 Z", "#23232f", CHROME, 2.8);
    }
    s += "</g>";

    /* front fork + headlight */
    s += '<g data-part="front-fork" data-kind="' + c.fork + '">';
    if (c.fork === "springer") {
      s += line(headX - 4, headY, frontX - 6, wheelY, 4.5);
      s += line(headX + 14, headY + 4, frontX + 8, wheelY - 4, 3.5);
      s += spring(headX - 2, headY - 20, headX + 14, headY + 26, 4, 7);
      s += circle(frontX, wheelY, 8, "none", CHROME, 2.6);  /* rocker */
    } else {
      s += line(headX - 2, headY, frontX - 4, wheelY, 6);
      s += line(headX + 10, headY + 6, frontX + 8, wheelY, 4);
      s += line(headX - 8, headY + 16, headX + 16, headY + 22, 5); /* tree */
    }
    s += "</g>";
    s += '<g data-part="headlight">' +
      path("M452 128 L478 134 L478 156 L452 162 Q444 145 452 128 Z",
           "#23232f", CHROME, 2.8) +
      line(478, 136, 478, 154, 4, PURPLE) + "</g>";

    /* handlebars: riser, bar, grip, lever, mirror — rideable */
    s += '<g data-part="handlebars">';
    var gripX, gripY;
    if (c.bars === "flat") {
      s += line(headX - 2, headY, 436, 104, 5);
      s += path("M436 104 Q420 92 398 94", "none", CHROME, 4.5);
      gripX = 398; gripY = 94;
    } else if (c.bars === "wide") {
      s += line(headX - 2, headY, 434, 100, 5);
      s += path("M434 100 Q404 84 372 92", "none", CHROME, 4.5);
      gripX = 372; gripY = 92;
    } else { /* buckhorn */
      s += line(headX - 2, headY, 430, 98, 5);
      s += path("M430 98 Q404 78 380 88 Q368 94 372 106", "none", CHROME, 4.5);
      gripX = 374; gripY = 102;
    }
    s += line(gripX, gripY, gripX - 19, gripY + 3, 9, PURPLE);   /* grip */
    s += line(gripX - 4, gripY + 6, gripX - 26, gripY + 16, 2.6, DIM); /* lever */
    s += line(gripX + 6, gripY - 2, gripX + 2, gripY - 26, 2.6, DIM);
    s += '<ellipse cx="' + (gripX + 2) + '" cy="' + (gripY - 32) +
      '" rx="13" ry="8" fill="#23232f" stroke="' + CHROME +
      '" stroke-width="2.4" data-part="mirror"/>';
    s += "</g>";

    /* fenders */
    s += '<g data-part="fenders">';
    s += fender(frontX, wheelY, frontR + 7, Math.PI * 1.08, Math.PI * 1.92, 9);
    if (c.rearFender === "valanced")
      s += fender(rearX, wheelY, rearR + 8, Math.PI * 0.92, Math.PI * 1.98, 17);
    else if (c.rearFender === "bobbed")
      s += fender(rearX, wheelY, rearR + 7, Math.PI * 1.02, Math.PI * 1.86, 9);
    else
      s += fender(rearX, wheelY, rearR + 7, Math.PI * 0.96, Math.PI * 1.94, 11);
    s += "</g>";

    /* bagger trim delta */
    if (c.fairing) {
      s += '<g data-part="fairing">' + path(
        "M440 96 Q488 82 512 108 Q526 138 508 164 Q482 184 456 172 " +
        "Q434 154 434 124 Q434 106 440 96 Z", BODY, CHROME, 3) +
        path("M448 94 Q484 80 506 100", "none", DIM, 2.4) +
        circle(478, 132, 16, "#23232f", PURPLE, 2.8) + "</g>";
    }

    /* wheels last so hubs sit on top of fork/swingarm ends */
    s += '<g data-part="rear-wheel">' + wheel(rearX, wheelY, rearR, c.wheels, false) + "</g>";
    s += '<g data-part="front-wheel">' + wheel(frontX, wheelY, frontR, c.wheels, !!c.fatFront) + "</g>";
    s += shockMarkup;
    if (c.bags) {
      s += '<g data-part="saddlebags">' + path(
        "M88 182 L198 182 Q210 182 210 196 L206 248 Q205 260 192 260 " +
        "L100 260 Q88 260 88 246 L88 196 Q88 182 88 182 Z",
        BODY, CHROME, 3) + line(90, 206, 208, 206, 2.2, PURPLE) + "</g>";
    }

    return '<svg viewBox="0 0 640 360" role="img" aria-label="' +
      String(label || "Motorcycle silhouette").replace(/"/g, "&quot;") +
      '" xmlns="http://www.w3.org/2000/svg">' + s + "</svg>";
  }

  /* Default art for a roster bike: its family art if it has one,
     the Softail silhouette for the demo Fat Boy, else generic Evo
     Softail. A user photo always overrides this (bike-hero.js). */
  function artForBike(bike) {
    if (bike && bike.art && CONFIGS[bike.art]) return bike.art;
    if (bike && bike.family && root.PG_BikeFamilies)
      return root.PG_BikeFamilies.artFor(bike.family, bike.trim) || "softail-evo";
    return "softail-evo";
  }

  var api = { bikeSvg: bikeSvg, artForBike: artForBike,
    artIds: Object.keys(CONFIGS), version: "2" };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.PG_BikeArt = api;
})(typeof window !== "undefined" ? window : globalThis);
