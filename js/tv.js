/* =====================================================================
   TV: navegação com o controle remoto (setas + OK) e "modo TV".
   - Modo TV: liga sozinho em navegadores de Smart TV; force com
     familia.html?tv=1 (ou desligue com ?tv=0). A escolha fica salva.
   - mover(direcao): leva o foco para o botão mais próximo naquela
     direção, olhando a posição dos elementos na tela.
   ===================================================================== */
(function () {
  "use strict";
  const CHAVE = "natal.tv";

  // ---------- liga/desliga o modo TV ----------
  function detectar() {
    const p = new URLSearchParams(location.search).get("tv");
    try {
      if (p === "1" || p === "0") localStorage.setItem(CHAVE, p);
      const salvo = localStorage.getItem(CHAVE);
      if (salvo === "1" || salvo === "0") return salvo === "1";
    } catch (e) { /* navegador sem localStorage */ }
    return /smart-?tv|tizen|web0s|webos|netcast|hbbtv|bravia|appletv|googletv|android tv|crkey|aft[a-z]|roku|viera|philipstv/i
      .test(navigator.userAgent);
  }
  const ativo = detectar();
  if (ativo) document.documentElement.classList.add("modo-tv");

  // ---------- teclado x mouse ----------
  // Botão focado com clique: as setas continuam trocando de mensagem como antes.
  // Focado com teclado/controle: as setas passeiam pelos botões.
  let teclado = ativo, focoTeclado = false;
  addEventListener("pointerdown", () => { teclado = false; }, true);
  addEventListener("keydown", () => { teclado = true; }, true);
  addEventListener("focusin", () => { focoTeclado = teclado; }, true);

  // ---------- teclas especiais do controle ----------
  const codigosVoltar = new Set([461, 10009, 8]); // LG, Samsung, alguns aparelhos
  function ehVoltar(e) {
    if (e.key === "Escape" || e.key === "GoBack" || e.key === "BrowserBack") return true;
    const alvo = e.target;
    const digitando = alvo && (alvo.tagName === "INPUT" || alvo.tagName === "TEXTAREA");
    return codigosVoltar.has(e.keyCode) && !(e.keyCode === 8 && digitando);
  }
  const proximaTeclas = new Set(["PageDown", "MediaTrackNext", "MediaFastForward", "ChannelDown"]);
  const anteriorTeclas = new Set(["PageUp", "MediaTrackPrevious", "MediaRewind", "ChannelUp"]);

  // ---------- navegação espacial ----------
  const SELETOR = "button, input, select, textarea, a[href], [tabindex]:not([tabindex='-1'])";

  function visivel(el) {
    if (el.disabled || el.closest("[hidden]")) return false;
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) return false;
    if (r.right <= 1 || r.left >= innerWidth - 1) return false; // gaveta fechada, fora da tela
    return getComputedStyle(el).visibility !== "hidden";
  }

  function focaveis(raiz) {
    return [...(raiz || document).querySelectorAll(SELETOR)].filter(visivel);
  }

  function mover(direcao, raiz) {
    const lista = focaveis(raiz);
    if (!lista.length) return false;
    const atual = document.activeElement;
    if (!atual || atual === document.body || !lista.includes(atual)) {
      focar(lista[0]);
      return true;
    }
    const a = atual.getBoundingClientRect();
    const ax = a.left + a.width / 2, ay = a.top + a.height / 2;
    const horizontal = direcao === "esquerda" || direcao === "direita";
    const sinal = direcao === "direita" || direcao === "baixo" ? 1 : -1;
    let melhor = null, melhorNota = Infinity;

    for (const el of lista) {
      if (el === atual || el.contains(atual) || atual.contains(el)) continue;
      const r = el.getBoundingClientRect();
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      // precisa estar mesmo naquela direção
      const avanco = horizontal ? (cx - ax) * sinal : (cy - ay) * sinal;
      if (avanco <= 4) continue;
      const borda = horizontal
        ? (sinal > 0 ? r.left - a.right : a.left - r.right)
        : (sinal > 0 ? r.top - a.bottom : a.top - r.bottom);
      if (borda < -Math.min(horizontal ? a.width : a.height, horizontal ? r.width : r.height) / 2) continue;
      const lado = horizontal
        ? Math.max(0, Math.max(a.top, r.top) - Math.min(a.bottom, r.bottom))
        : Math.max(0, Math.max(a.left, r.left) - Math.min(a.right, r.right));
      const desvio = horizontal ? Math.abs(cy - ay) : Math.abs(cx - ax);
      const nota = Math.max(0, borda) + lado * 3 + desvio * 0.15;
      if (nota < melhorNota) { melhorNota = nota; melhor = el; }
    }
    if (!melhor) return false;
    focar(melhor);
    return true;
  }

  function focar(el) {
    if (!el) return;
    el.focus({ preventScroll: true });
    el.scrollIntoView({ block: "nearest", inline: "nearest" });
  }

  // ---------- tela sempre ligada (a TV não entra em descanso) ----------
  let trava = null, querTrava = false;
  async function pedirTrava() {
    if (!querTrava || trava || !("wakeLock" in navigator) || document.hidden) return;
    try {
      trava = await navigator.wakeLock.request("screen");
      trava.addEventListener("release", () => { trava = null; });
    } catch (e) { /* sem permissão: tudo bem */ }
  }
  function manterLigada(sim) {
    querTrava = sim;
    if (sim) pedirTrava();
    else if (trava) { trava.release(); trava = null; }
  }
  document.addEventListener("visibilitychange", pedirTrava);

  window.TV = {
    ativo, mover, focar, focaveis, ehVoltar, manterLigada,
    get teclado() { return teclado; },
    get focoTeclado() { return focoTeclado; },
    ehProxima: e => proximaTeclas.has(e.key),
    ehAnterior: e => anteriorTeclas.has(e.key),
  };
})();
