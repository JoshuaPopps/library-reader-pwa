/* Pocket Garage — Ask the Library (semantic search, staged Dec 12 2026).
 * Calls the owner's home Garage Mechanic API only when reachable (LAN/VPN).
 * Default endpoint is the owner's Tailscale Serve HTTPS address (tailnet-
 * only, unreachable off-tailnet); settings can override it per browser.
 * No library text, passages, or embeddings are baked into this app — public /
 * offline visitors get a graceful "available at home" state. Specs/torques
 * shown come only from the cited passages returned by the home server. */
(function () {
  "use strict";
  var LS_KEY = "pg-library-endpoint";
  var DEFAULT_ENDPOINT = "https://umbrel.tail1faf6f.ts.net:8443";

  function endpoint() {
    try { return (localStorage.getItem(LS_KEY) || DEFAULT_ENDPOINT).replace(/\/+$/, ""); }
    catch (e) { return DEFAULT_ENDPOINT; }
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function snippet(text, n) {
    var t = String(text || "").replace(/\s+/g, " ").trim();
    return t.length > n ? t.slice(0, n) + "…" : t;
  }

  var CSS = [
    ".pg-lib{--pgl-purple:#9d6bff;--pgl-bg:#070709;--pgl-card:#101014;--pgl-line:#2a2a33;--pgl-text:#e8e6df;--pgl-muted:#a49fb3}",
    ".pg-lib h3{font-family:UnifrakturCook,serif;font-weight:400;font-size:1.5rem;margin:.2rem 0 .4rem;color:var(--pgl-text)}",
    ".pg-lib .pgl-note{color:var(--pgl-muted);font-size:.95rem;line-height:1.45}",
    ".pg-lib .pgl-row{display:flex;gap:.5rem;margin:.7rem 0}",
    ".pg-lib input[type=text],.pg-lib input[type=url]{flex:1;min-width:0;background:var(--pgl-bg);color:var(--pgl-text);border:1px solid var(--pgl-line);border-radius:8px;padding:.65rem .7rem;font:inherit}",
    ".pg-lib input:focus{outline:2px solid var(--pgl-purple);outline-offset:1px}",
    ".pg-lib button{background:linear-gradient(180deg,#1c1c22,#0c0c10);color:var(--pgl-text);border:1px solid var(--pgl-purple);border-radius:8px;padding:.65rem 1rem;font:inherit;font-weight:700;cursor:pointer}",
    ".pg-lib button:hover{transform:none}",
    ".pg-lib button:disabled{opacity:.5;cursor:wait}",
    ".pg-lib .pgl-status{color:var(--pgl-muted);font-size:.9rem;margin:.4rem 0}",
    ".pg-lib .pgl-status.ok{color:#8fd18f}.pg-lib .pgl-status.bad{color:#e0a458}",
    ".pg-lib .pgl-hit{background:var(--pgl-card);border:1px solid var(--pgl-line);border-left:3px solid var(--pgl-purple);border-radius:8px;padding:.7rem .8rem;margin:.6rem 0}",
    ".pg-lib .pgl-cite{font-weight:700;color:var(--pgl-text)}",
    ".pg-lib .pgl-meta{color:var(--pgl-muted);font-size:.82rem;text-transform:uppercase;letter-spacing:.06em;margin:.15rem 0 .4rem}",
    ".pg-lib .pgl-text{color:var(--pgl-text);line-height:1.5;white-space:pre-wrap;word-break:break-word}",
    ".pg-lib details{margin-top:.8rem}.pg-lib summary{color:var(--pgl-muted);cursor:pointer}",
    ".pg-lib .pgl-examples button{border-color:var(--pgl-line);font-weight:400;font-size:.88rem;padding:.4rem .6rem;margin:.2rem .2rem 0 0}"
  ].join("\n");

  function mount(el) {
    if (!el || el.dataset.pglMounted) return;
    el.dataset.pglMounted = "1";
    if (!document.getElementById("pg-lib-css")) {
      var st = document.createElement("style"); st.id = "pg-lib-css"; st.textContent = CSS;
      document.head.appendChild(st);
    }
    el.classList.add("pg-lib");
    el.innerHTML =
      "<h3>Ask the Library</h3>" +
      "<p class='pgl-note'>Describe the symptom in plain English — <em>“pops on decel”</em>, " +
      "<em>“knucklehead oil pump”</em> — and your home library (manuals, Easyriders, Tech Tips) " +
      "answers with cited pages. Search runs on your home server, so this works on your " +
      "Wi-Fi or VPN, not out in the wild.</p>" +
      "<div class='pgl-row'><input type='text' class='pgl-q' placeholder='What is it doing?' " +
      "aria-label='Library search question'><button type='button' class='pgl-go'>Search</button></div>" +
      "<div class='pgl-examples'>" +
      ["why does my bike shoot flames when I let off the throttle", "torque for cylinder head bolts Evo",
       "carburetor jetting lean popping on deceleration", "knucklehead oil pump"].map(function (q) {
        return "<button type='button' data-q='" + esc(q) + "'>" + esc(q) + "</button>";
      }).join("") + "</div>" +
      "<p class='pgl-status' role='status'></p><div class='pgl-results'></div>" +
      "<details><summary>Home server settings</summary>" +
      "<p class='pgl-note'>Garage Mechanic address — enter your home server " +
      "address once (it stays in this browser, never in the published app). " +
      "Note: browsers block an HTTPS page calling a plain-HTTP address — for " +
      "the published app, point this at an HTTPS address.</p>" +
      "<div class='pgl-row'><input type='url' class='pgl-ep' placeholder='https://your-home-server.example' aria-label='Garage Mechanic endpoint'>" +
      "<button type='button' class='pgl-save'>Save</button></div></details>";

    var q = el.querySelector(".pgl-q"), go = el.querySelector(".pgl-go"),
        status = el.querySelector(".pgl-status"), results = el.querySelector(".pgl-results"),
        ep = el.querySelector(".pgl-ep");
    ep.value = endpoint();

    function setStatus(msg, cls) { status.textContent = msg; status.className = "pgl-status " + (cls || ""); }

    function render(data) {
      var hits = (data && data.results) || [];
      if (!hits.length) { results.innerHTML = "<p class='pgl-note'>No passages matched. Try describing the symptom differently.</p>"; return; }
      /* Semantic hits first in the UI: keyword factory hits are numerous and
       bury the meaning-matched pages a symptom question is after. */
      var ordered = hits.filter(function(h){return h.via==='semantic';})
        .concat(hits.filter(function(h){return h.via!=='semantic';}));
      results.innerHTML = ordered.slice(0, 12).map(function (h) {
        var meta = [h.kind || "", h.via || "", (h.score != null ? "match " + Number(h.score).toFixed(3) : "")]
          .filter(Boolean).join(" · ");
        return "<article class='pgl-hit'><div class='pgl-cite'>" + esc(h.cite || "Library passage") + "</div>" +
          "<div class='pgl-meta'>" + esc(meta) + "</div>" +
          "<div class='pgl-text'>" + esc(snippet(h.text, 900)) + "</div></article>";
      }).join("");
    }

    function search() {
      var query = q.value.trim();
      if (!query) { setStatus("Type a symptom or question first.", "bad"); return; }
      if (!endpoint()) { setStatus("Set your home server address in settings below first — it is not baked into the published app.", "bad"); return; }
      go.disabled = true; setStatus("Asking the library…"); results.innerHTML = "";
      var url = endpoint() + "/search?mode=hybrid&q=" + encodeURIComponent(query);
      var ctl = ("AbortController" in window) ? new AbortController() : null;
      var timer = ctl ? setTimeout(function () { ctl.abort(); }, 30000) : null;
      fetch(url, ctl ? { signal: ctl.signal } : undefined)
        .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
        .then(function (data) {
          setStatus(((data.results || []).length) + " cited passages from your library.", "ok");
          render(data);
        })
        .catch(function () {
          var mixed = location.protocol === "https:" && endpoint().indexOf("http://") === 0;
          setStatus(mixed
            ? "Library search is available at home — this HTTPS page can't call the plain-HTTP home server. Set an HTTPS address in settings below."
            : "Library search is available at home — couldn't reach the Garage Mechanic server. Check Wi-Fi/VPN and the address in settings below.", "bad");
        })
        .then(function () { go.disabled = false; if (timer) clearTimeout(timer); });
    }

    go.addEventListener("click", search);
    q.addEventListener("keydown", function (e) { if (e.key === "Enter") search(); });
    el.querySelectorAll(".pgl-examples button").forEach(function (b) {
      b.addEventListener("click", function () { q.value = b.getAttribute("data-q"); search(); });
    });
    el.querySelector(".pgl-save").addEventListener("click", function () {
      try { localStorage.setItem(LS_KEY, ep.value.trim().replace(/\/+$/, "")); } catch (e) {}
      setStatus("Saved. Endpoint: " + endpoint(), "ok");
    });

    /* Reachability probe — quiet, sets expectations before first search. */
    if (!endpoint()) { setStatus("Library search runs on your home server — set its address in settings below to connect.", "bad"); return; }
    fetch(endpoint() + "/health").then(function (r) { return r.json(); }).then(function (h) {
      if (h && h.ok) setStatus("Home library connected" + (h.semantic && h.semantic.rows ? " — " + h.semantic.rows.toLocaleString() + " passages indexed." : "."), "ok");
    }).catch(function () {
      setStatus("Library search is available at home — server not reachable from here right now.", "bad");
    });
  }

  window.LibrarySearch = { mount: mount, endpoint: endpoint };
  document.addEventListener("DOMContentLoaded", function () {
    document.querySelectorAll("[data-library-search]").forEach(mount);
  });
})();
