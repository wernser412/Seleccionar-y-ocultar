// ==UserScript==
// @name         🧹 Seleccionar y Ocultar
// @namespace    local
// @version      2026.12.27.2
// @author       wernser412
// @updateURL    https://github.com/wernser412/Seleccionar-y-ocultar/raw/refs/heads/main/Seleccionar-y-Ocultar.user.js
// @downloadURL  https://github.com/wernser412/Seleccionar-y-ocultar/raw/refs/heads/main/Seleccionar-y-Ocultar.user.js
// @description  Oculta elementos de la página, solo en los sitios que agregues
// @match        *://*/*
// @run-at       document-start
// @noframes
// @grant        GM_addStyle
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_registerMenuCommand
// ==/UserScript==

(function () {
  "use strict";

  const K_SITES = "sitios";   // ["ejemplo.com", "otro.com/ruta"]
  const K_HIDDEN = "ocultos"; // { "host/ruta": [{ selector, label }] }
  const K_PAUSED = "pausado";
  const K_GUI = "guiVisible";
  const K_POS = "posicion"; // { x, y } desde abajo a la izquierda

  const getSites = () => GM_getValue(K_SITES, []);
  const getHidden = () => GM_getValue(K_HIDDEN, {});
  const pageKey = () => location.hostname + location.pathname;
  const pageRules = () => getHidden()[pageKey()] || [];
  const paused = () => GM_getValue(K_PAUSED, true);
  const guiVisible = () => GM_getValue(K_GUI, true);

  /* ---------- Sitios ---------- */

  const normalize = (text) =>
    String(text).trim().toLowerCase()
      .replace(/^[a-z]+:\/\//, "")
      .replace(/^www\./, "")
      .replace(/[?#].*$/, "")
      .replace(/\/+$/, "");

  function matches(pattern) {
    const [host, ...rest] = pattern.split("/");
    const current = location.hostname.toLowerCase().replace(/^www\./, "");
    const hostRe = new RegExp("^(.*\\.)?" +
      host.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*") + "$");
    if (!hostRe.test(current)) return false;
    const path = rest.join("/").replace(/\*+$/, "");
    return !path || location.pathname.toLowerCase().slice(1).startsWith(path);
  }

  const isActive = () => getSites().some(matches);

  /* ---------- Ocultar ---------- */

  let pageStyle;

  const validSelector = (s) => {
    if (typeof s !== "string" || !s || /[{}]/.test(s)) return false;
    try { document.createDocumentFragment().querySelector(s); return true; }
    catch { return false; }
  };

  function applyRules() {
    const css = isActive()
      ? pageRules().filter(r => validSelector(r.selector))
          .map(r => `${r.selector}{display:none!important}`).join("\n")
      : "";
    if (!pageStyle || !pageStyle.isConnected) {
      if (!css || !document.documentElement) return;
      pageStyle = GM_addStyle(css);
    } else if (pageStyle.textContent !== css) {
      pageStyle.textContent = css;
    }
  }

  function setRules(list) {
    const all = getHidden();
    if (list.length) all[pageKey()] = list;
    else delete all[pageKey()];
    GM_setValue(K_HIDDEN, all);
    applyRules();
    render();
  }

  function buildSelector(el) {
    const parts = [];
    for (let node = el; node && node !== document.documentElement; node = node.parentElement) {
      if (node.id && document.querySelectorAll("#" + CSS.escape(node.id)).length === 1) {
        parts.unshift("#" + CSS.escape(node.id));
        break;
      }
      let part = CSS.escape(node.localName);
      const parent = node.parentElement;
      if (parent) {
        const same = [...parent.children].filter(c => c.localName === node.localName);
        if (same.length > 1) part += `:nth-of-type(${same.indexOf(node) + 1})`;
      }
      parts.unshift(part);
    }
    return parts.join(" > ");
  }

  function describe(el) {
    let label = el.localName;
    if (el.id) label += "#" + el.id;
    else if (el.classList.length) label += "." + [...el.classList].slice(0, 2).join(".");
    else {
      const text = (el.textContent || "").trim().replace(/\s+/g, " ").slice(0, 28);
      if (text) label += ` “${text}”`;
    }
    return label;
  }

  /* ---------- Interfaz (aislada del CSS de la página) ---------- */

  let host, root, $;
  let restoreOpen = false;
  let sitesOpen = false;

  const CSS_UI = `
    * { box-sizing:border-box; font-family:Segoe UI,Arial,sans-serif; }
    .panel, .fab { position:fixed; z-index:2147483647; background:#14161a; color:#eee;
      box-shadow:0 8px 28px rgba(0,0,0,.45); border:1px solid #333; font-size:12.5px; }
    .fab { left:20px; bottom:70px; border-radius:999px; padding:6px 10px; display:flex; gap:8px; align-items:center; }
    .panel { border-radius:12px; padding:12px; max-height:70vh; overflow:auto; }
    #restore { left:20px; bottom:120px; width:300px; }
    #sites { right:20px; top:20px; width:340px; }
    [hidden] { display:none !important; }
    #drag { cursor:move; touch-action:none; user-select:none; font-size:16px; padding:0 2px; }
    .fab { white-space:nowrap; user-select:none; }
    button { background:#2a2e36; color:#eee; border:0; border-radius:7px; padding:5px 9px; cursor:pointer; font-size:12px; }
    button:hover { background:#3a3f4a; }
    input[type=text] { flex:1; min-width:0; background:#1d2025; color:#eee; border:1px solid #444; border-radius:7px; padding:5px 8px; }
    .line { display:flex; gap:6px; align-items:center; margin:8px 0; flex-wrap:wrap; }
    .item { display:flex; gap:8px; align-items:center; background:#1d2025; border-radius:8px; padding:6px 8px; margin:4px 0; }
    .item span { flex:1; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
    #box { position:fixed; pointer-events:none; z-index:2147483646; border:2px solid #ff4d6d; background:rgba(255,77,109,.15); }
  `;

  const HTML_UI = `
    <div id="box" hidden></div>
    <div class="fab" id="fab" hidden>
      <span id="drag" title="Arrastrar para mover">⠿</span>
      <button id="pause"></button><span id="state"></span><button id="list"></button>
    </div>
    <div class="panel" id="restore" hidden>
      <div class="line"><b style="flex:1">🧹 Elementos ocultos</b><button id="all">Restaurar todo</button></div>
      <div id="items"></div>
    </div>
    <div class="panel" id="sites" hidden>
      <div class="line"><b style="flex:1">🌐 Sitios</b><button id="close">✕</button></div>
      <div class="line"><input type="text" id="url" placeholder="ejemplo.com"><button id="add">Agregar</button></div>
      <div class="line"><button id="current">＋ Sitio actual</button></div>
      <div id="siteList"></div>
      <div class="line"><button id="export">⬇ Exportar</button><button id="import">⬆ Importar</button></div>
      <input type="file" id="file" accept=".json,application/json" hidden>
    </div>
  `;

  function ensureUI() {
    if (host) {
      if (!host.isConnected) document.documentElement.appendChild(host);
      return;
    }
    host = document.createElement("div");
    root = host.attachShadow({ mode: "closed" });
    const style = document.createElement("style");
    style.textContent = CSS_UI;
    const wrap = document.createElement("div");
    // innerHTML fijo; algunos sitios exigen Trusted Types
    const doc = new DOMParser().parseFromString(
      window.trustedTypes
        ? window.trustedTypes.createPolicy("syo-ui", { createHTML: s => s }).createHTML(HTML_UI)
        : HTML_UI, "text/html");
    wrap.append(...doc.body.childNodes);
    root.append(style, wrap);
    document.documentElement.appendChild(host);
    $ = (id) => root.getElementById(id);

    enableDrag();
    window.addEventListener("resize", placeUI);
    $("pause").onclick = togglePause;
    $("list").onclick = () => { restoreOpen = !restoreOpen; render(); };
    $("all").onclick = () => setRules([]);
    $("close").onclick = () => { sitesOpen = false; render(); };
    $("add").onclick = () => addSite($("url").value);
    $("current").onclick = () => addSite(location.hostname);
    $("url").onkeydown = (e) => { if (e.key === "Enter") addSite($("url").value); };
    $("export").onclick = exportData;
    $("import").onclick = () => $("file").click();
    $("file").onchange = importData;
    // Que las teclas escritas aquí no activen atajos de la página
    ["keydown", "keyup", "keypress"].forEach(t => host.addEventListener(t, e => e.stopPropagation()));
  }

  /* ---------- Posición de la barra ---------- */

  let position = null; // posición mientras se arrastra

  // Coloca la barra sin salirse de la ventana, y la lista junto a ella
  function placeUI() {
    const fab = $("fab");
    if (fab.hidden) return;
    const { x, y } = position || GM_getValue(K_POS, { x: 20, y: 70 });
    const limit = (value, max) => Math.min(Math.max(value, 0), Math.max(max, 0));
    const left = limit(x, document.documentElement.clientWidth - fab.offsetWidth);
    const bottom = limit(y, window.innerHeight - fab.offsetHeight);
    fab.style.left = left + "px";
    fab.style.bottom = bottom + "px";

    const panel = $("restore");
    if (panel.hidden) return;
    panel.style.left = limit(left, document.documentElement.clientWidth - panel.offsetWidth) + "px";
    const above = window.innerHeight - bottom - fab.offsetHeight - 8;
    const openUp = above >= bottom - 8; // hacia donde haya más espacio
    panel.style.maxHeight = Math.max(openUp ? above : bottom - 8, 80) + "px";
    panel.style.bottom = openUp ? bottom + fab.offsetHeight + 8 + "px" : "auto";
    panel.style.top = openUp ? "auto" : window.innerHeight - bottom + 8 + "px";
  }

  function enableDrag() {
    const handle = $("drag");
    let offset = null;

    handle.onpointerdown = (e) => {
      const r = $("fab").getBoundingClientRect();
      offset = { x: e.clientX - r.left, y: r.bottom - e.clientY };
      handle.setPointerCapture(e.pointerId);
      e.preventDefault();
    };
    handle.onpointermove = (e) => {
      if (!offset) return;
      position = { x: e.clientX - offset.x, y: window.innerHeight - e.clientY - offset.y };
      placeUI();
    };
    handle.onpointerup = handle.onpointercancel = () => {
      offset = null;
      if (!position) return;
      // Se guarda donde quedó realmente, ya ajustada a la ventana
      const fab = $("fab");
      GM_setValue(K_POS, { x: parseFloat(fab.style.left), y: parseFloat(fab.style.bottom) });
      position = null;
    };
  }

  function row(text, buttonText, onClick) {
    const div = document.createElement("div");
    div.className = "item";
    const span = document.createElement("span");
    span.textContent = span.title = text;
    const btn = document.createElement("button");
    btn.textContent = buttonText;
    btn.onclick = onClick;
    div.append(span, btn);
    return div;
  }

  function render() {
    const active = isActive();
    if (!document.documentElement || (!active && !sitesOpen && !host)) return;
    ensureUI();

    const rules = pageRules();
    $("fab").hidden = !active || !guiVisible();
    $("pause").textContent = paused() ? "▶" : "⏸";
    $("state").textContent = paused() ? "Pausado" : "Seleccionando";
    $("list").textContent = `♻ Ocultos (${rules.length})`;
    $("restore").hidden = !(active && restoreOpen && guiVisible());
    $("items").replaceChildren(...rules.map(r =>
      row(r.label || r.selector, "Restaurar",
        () => setRules(pageRules().filter(x => x.selector !== r.selector)))));

    $("sites").hidden = !sitesOpen;
    $("siteList").replaceChildren(...getSites().map(s =>
      row(s, "Quitar", () => {
        GM_setValue(K_SITES, getSites().filter(x => x !== s));
        refresh();
      })));

    if (!active || paused() || !guiVisible()) $("box").hidden = true;
    placeUI();
  }

  function refresh() {
    applyRules();
    render();
  }

  function addSite(text) {
    const site = normalize(text);
    if (!site) return;
    if (!getSites().includes(site)) GM_setValue(K_SITES, [...getSites(), site]);
    $("url").value = "";
    refresh();
  }

  function togglePause() {
    GM_setValue(K_PAUSED, !paused());
    render();
  }

  /* ---------- Exportar / Importar ---------- */

  function exportData() {
    const data = JSON.stringify({ sitios: getSites(), ocultos: getHidden() }, null, 2);
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([data], { type: "application/json" }));
    a.download = "seleccionar-y-ocultar.json";
    root.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  // Importar SUMA a lo que ya existe, no lo borra
  async function importData(e) {
    const input = e.target;
    const file = input.files[0];
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (!Array.isArray(data.sitios)) throw new Error("formato");
      const sites = data.sitios.map(normalize).filter(Boolean);
      GM_setValue(K_SITES, [...new Set([...getSites(), ...sites])]);

      const all = getHidden();
      for (const [key, list] of Object.entries(data.ocultos || {})) {
        if (!Array.isArray(list)) continue;
        const current = all[key] || [];
        for (const r of list) {
          if (r && validSelector(r.selector) && !current.some(x => x.selector === r.selector)) {
            current.push({ selector: r.selector, label: String(r.label || r.selector) });
          }
        }
        all[key] = current;
      }
      GM_setValue(K_HIDDEN, all);
      refresh();
      alert("Importación completada.");
    } catch {
      alert("El archivo no es una copia válida.");
    }
    input.value = "";
  }

  /* ---------- Selección en la página ---------- */

  const selecting = () => host && isActive() && !paused() && guiVisible();
  const isOwn = (e) => e.composedPath().includes(host);

  function target(e) {
    const el = e.composedPath()[0];
    if (!(el instanceof Element) || el === document.body || el === document.documentElement) return null;
    return el;
  }

  window.addEventListener("mousemove", (e) => {
    if (!selecting()) return;
    const el = !isOwn(e) && target(e);
    const box = $("box");
    box.hidden = !el;
    if (!el) return;
    const r = el.getBoundingClientRect();
    Object.assign(box.style, { top: r.top + "px", left: r.left + "px", width: r.width + "px", height: r.height + "px" });
  }, true);

  window.addEventListener("click", (e) => {
    if (!selecting() || isOwn(e)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    const el = target(e);
    if (!el) return;
    const selector = buildSelector(el);
    $("box").hidden = true;
    if (!pageRules().some(r => r.selector === selector)) {
      setRules([...pageRules(), { selector, label: describe(el) }]);
    }
  }, true);

  window.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || !host) return;
    if (sitesOpen) { sitesOpen = false; render(); }
    else if (selecting()) togglePause();
  }, true);

  /* ---------- Arranque ---------- */

  // Se registra primero para que salga arriba en el menú
  GM_registerMenuCommand("👁 Mostrar/Ocultar GUI", () => {
    GM_setValue(K_GUI, !guiVisible());
    // Al volver a mostrarla empieza en pausa, para no ocultar nada sin querer
    GM_setValue(K_PAUSED, true);
    restoreOpen = false;
    render();
  });

  GM_registerMenuCommand("🌐 Agregar Sitios", () => {
    sitesOpen = true;
    render();
  });

  applyRules();
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", refresh, { once: true });
  } else {
    refresh();
  }

  // Páginas que cambian de dirección sin recargar
  let lastUrl = location.href;
  setInterval(() => {
    if (location.href !== lastUrl) { lastUrl = location.href; refresh(); }
    else applyRules();
  }, 1000);
})();
