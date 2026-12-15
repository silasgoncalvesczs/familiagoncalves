/* =====================================================================
   COMUM: utilidades usadas pelas duas páginas.
   ===================================================================== */
(function () {
  "use strict";
  const cfg = window.NATAL || {};
  const familia = cfg.familia || "";

  document.querySelectorAll("[data-familia]").forEach(el => { el.textContent = familia; });
  document.querySelectorAll("[data-inicial]").forEach(el => { el.textContent = familia.charAt(0) || "✦"; });
  document.querySelectorAll("[data-ano]").forEach(el => { el.textContent = new Date().getFullYear(); });

  const fmtLonga = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" });
  const fmtCurta = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });

  /** Escreve o texto palavra por palavra, como tinta aparecendo no papel. */
  function escreverTexto(el, texto, duracaoMax) {
    el.textContent = "";
    const partes = String(texto).split(/(\s+)/);
    const palavras = partes.filter(p => p && !/^\s+$/.test(p)).length || 1;
    const passo = Math.min(70, (duracaoMax || 1600) / palavras);
    let i = 0;
    const frag = document.createDocumentFragment();
    for (const p of partes) {
      if (!p) continue;
      if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(p)); continue; }
      const s = document.createElement("span");
      s.className = "palavra";
      s.style.animationDelay = (i++ * passo) + "ms";
      s.textContent = p;
      frag.appendChild(s);
    }
    el.appendChild(frag);
  }

  let tempoAviso;
  /** Aviso curto no topo da tela. */
  function aviso(texto, ms) {
    let el = document.getElementById("aviso");
    if (!el) {
      el = document.createElement("div");
      el.id = "aviso";
      el.className = "aviso";
      el.setAttribute("role", "status");
      document.body.appendChild(el);
    }
    el.textContent = texto;
    el.classList.add("visivel");
    clearTimeout(tempoAviso);
    tempoAviso = setTimeout(() => el.classList.remove("visivel"), ms || 3500);
  }

  window.Comum = {
    familia,
    dataLonga: ms => fmtLonga.format(new Date(ms)),
    dataCurta: ms => fmtCurta.format(new Date(ms)),
    escreverTexto,
    aviso,
    $: id => document.getElementById(id),
  };
})();
