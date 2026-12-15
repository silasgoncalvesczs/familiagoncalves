/* =====================================================================
   MAGIA: faíscas douradas (canvas #faiscas) e o círculo mágico (SVG).
   ===================================================================== */
(function () {
  "use strict";
  const reduzido = matchMedia("(prefers-reduced-motion: reduce)").matches;

  let canvas = document.getElementById("faiscas");
  if (!canvas) {
    canvas = document.createElement("canvas");
    canvas.id = "faiscas";
    canvas.setAttribute("aria-hidden", "true");
    document.body.appendChild(canvas);
  }
  const ctx = canvas.getContext("2d");
  let w = 0, h = 0, dpr = 1;
  const particulas = [];
  const emissores = [];
  let rodando = false, ultimo = 0;

  const OURO = ["#fff6d8", "#ffe39a", "#f2c45c", "#e8a93a"];

  function redimensionar() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    w = window.innerWidth; h = window.innerHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    canvas.style.width = w + "px"; canvas.style.height = h + "px";
  }
  window.addEventListener("resize", redimensionar);
  redimensionar();

  const sprites = new Map();
  function sprite(cor) {
    if (sprites.has(cor)) return sprites.get(cor);
    const s = document.createElement("canvas");
    s.width = s.height = 64;
    const c = s.getContext("2d");
    const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.18, cor);
    g.addColorStop(0.45, cor + "55");
    g.addColorStop(1, cor + "00");
    c.fillStyle = g;
    c.fillRect(0, 0, 64, 64);
    sprites.set(cor, s);
    return s;
  }

  const entre = (a, b) => a + Math.random() * (b - a);
  const escolher = l => l[(Math.random() * l.length) | 0];

  function adicionar(p) {
    if (particulas.length > 1400) return;
    p.max = p.vida;
    particulas.push(p);
    iniciar();
  }

  function iniciar() {
    if (rodando) return;
    rodando = true;
    ultimo = performance.now();
    requestAnimationFrame(quadro);
  }

  function quadro(agora) {
    const dt = Math.min(0.05, (agora - ultimo) / 1000);
    ultimo = agora;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = "lighter";

    for (let i = emissores.length - 1; i >= 0; i--) {
      const e = emissores[i];
      if (agora > e.fim) { emissores.splice(i, 1); continue; }
      e.passo(dt, agora);
    }

    for (let i = particulas.length - 1; i >= 0; i--) {
      const p = particulas[i];
      p.vida -= dt;
      if (p.vida <= 0) { particulas.splice(i, 1); continue; }
      p.vx *= Math.pow(p.atrito, dt * 60);
      p.vy *= Math.pow(p.atrito, dt * 60);
      p.vy += p.grav * dt;
      if (p.oscila) p.vx += Math.sin(agora / 300 + p.fase) * p.oscila * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      const k = p.vida / p.max;
      const alfa = Math.min(1, (1 - k) * 8) * Math.pow(k, 0.7);
      const tam = p.tam * (0.4 + 0.6 * k);
      ctx.globalAlpha = alfa;
      ctx.drawImage(sprite(p.cor), p.x - tam, p.y - tam, tam * 2, tam * 2);
      if (p.estrela) {
        ctx.globalAlpha = alfa * 0.7;
        ctx.fillStyle = p.cor;
        ctx.fillRect(p.x - tam * 2.2, p.y - 0.6, tam * 4.4, 1.2);
        ctx.fillRect(p.x - 0.6, p.y - tam * 2.2, 1.2, tam * 4.4);
      }
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";

    if (particulas.length || emissores.length) requestAnimationFrame(quadro);
    else { rodando = false; ctx.clearRect(0, 0, w, h); }
  }

  function particula(x, y, o) {
    o = o || {};
    const ang = o.angulo != null ? o.angulo + entre(-(o.abertura || Math.PI), o.abertura || Math.PI) : entre(0, Math.PI * 2);
    const vel = entre(o.vel ? o.vel[0] : 40, o.vel ? o.vel[1] : 260);
    adicionar({
      x, y,
      vx: Math.cos(ang) * vel + (o.vx || 0),
      vy: Math.sin(ang) * vel + (o.vy || 0),
      vida: entre(o.vida ? o.vida[0] : 0.6, o.vida ? o.vida[1] : 1.5),
      tam: entre(o.tam ? o.tam[0] : 3, o.tam ? o.tam[1] : 9),
      cor: escolher(o.cores || OURO),
      grav: o.grav != null ? o.grav : 80,
      atrito: o.atrito || 0.96,
      estrela: Math.random() < (o.estrelas != null ? o.estrelas : 0.15),
      oscila: o.oscila || 0,
      fase: Math.random() * 6,
    });
  }

  /** Explosão de faíscas num ponto. */
  function explosao(x, y, o) {
    o = o || {};
    const n = reduzido ? Math.round((o.n || 70) / 4) : (o.n || 70);
    for (let i = 0; i < n; i++) particula(x, y, o);
  }

  /** Poeira dourada saindo de um retângulo (para "dissolver" algo). */
  function poeira(ret, o) {
    o = o || {};
    const n = reduzido ? 30 : (o.n || 160);
    for (let i = 0; i < n; i++) {
      particula(entre(ret.left, ret.right), entre(ret.top, ret.bottom), Object.assign({
        angulo: -Math.PI / 2, abertura: 0.8, vel: [20, 120], vida: [0.8, 2], tam: [2, 6],
        grav: -40, atrito: 0.98, oscila: 60, estrelas: 0.08,
      }, o));
    }
  }

  /** Rastro que segue um elemento enquanto ele se move. */
  function rastro(el, ms, o) {
    o = o || {};
    emissores.push({
      fim: performance.now() + ms,
      passo() {
        const r = el.getBoundingClientRect();
        const x = r.left + r.width / 2, y = r.top + r.height / 2;
        const n = reduzido ? 1 : (o.porQuadro || 6);
        for (let i = 0; i < n; i++) {
          particula(x + entre(-r.width / 3, r.width / 3), y + entre(-r.height / 3, r.height / 3), Object.assign({
            vel: [10, 80], vida: [0.5, 1.3], tam: [2, 7], grav: 60, estrelas: 0.2,
          }, o));
        }
      },
    });
    iniciar();
  }

  /** Estrelinhas caindo do topo da tela. */
  function chuva(ms, o) {
    o = o || {};
    emissores.push({
      fim: performance.now() + ms,
      passo() {
        if (Math.random() > (reduzido ? 0.1 : 0.6)) return;
        particula(entre(0, w), -10, Object.assign({
          angulo: Math.PI / 2, abertura: 0.3, vel: [60, 160], vida: [2, 3.5], tam: [2, 6],
          grav: 30, atrito: 0.995, oscila: 40, estrelas: 0.35,
        }, o));
      },
    });
    iniciar();
  }

  let contador = 0;
  /** Cria o círculo mágico (SVG). Adicione a classe "ativo" para desenhá-lo. */
  function circulo(texto) {
    const id = "anel-" + (++contador);
    const familia = (window.NATAL && window.NATAL.familia) || "";
    texto = texto || ("✦ FELIZ NATAL ✦ FAMÍLIA " + familia.toUpperCase() + " ✦ PAZ ✦ AMOR ✦ ESPERANÇA ✦ ALEGRIA ");
    const pontos = [];
    for (let k = 0; k < 8; k++) {
      const a = k * Math.PI / 4 - Math.PI / 2;
      pontos.push(`<circle cx="${(Math.cos(a) * 160).toFixed(1)}" cy="${(Math.sin(a) * 160).toFixed(1)}" r="7" pathLength="1" class="cm-traco cm-no"/>`);
    }
    // guirlanda de louro: em cada ponto do ramo saem duas folhas (uma para fora,
    // outra para dentro), todas inclinadas no mesmo sentido; frutinhas vermelhas em 8 pontos
    const RAMO = 137;
    const folha = "M0,0 Q6,-11 0,-22 Q-6,-11 0,0 M0,-4 L0,-18";
    const folhas = [], frutas = [];
    for (let k = 0; k < 24; k++) {
      for (const giro of [55, 125]) {
        folhas.push(`<path d="${folha}" transform="rotate(${k * 15}) translate(0,${-RAMO}) rotate(${giro})" pathLength="1" class="cm-traco cm-folha"/>`);
      }
    }
    for (let k = 0; k < 8; k++) {
      const ang = k * 45 + 22.5;
      for (const [dx, dy] of [[0, 0], [-6, 5], [6, 5]]) {
        frutas.push(`<circle cx="${dx}" cy="${dy - RAMO}" r="3.6" transform="rotate(${ang})" class="cm-fruta"/>`);
      }
    }
    const braco ="M0,-12 L0,-74 M0,-34 L-15,-49 M0,-34 L15,-49 M0,-54 L-10,-65 M0,-54 L10,-65";
    const flocos = [0, 60, 120, 180, 240, 300].map(a => `<path d="${braco}" transform="rotate(${a})" pathLength="1" class="cm-traco"/>`).join("");
    const div = document.createElement("div");
    div.className = "circulo-magico";
    div.setAttribute("aria-hidden", "true");
    div.innerHTML =
      `<svg viewBox="-205 -205 410 410">
        <defs><path id="${id}" d="M0,-174 a174,174 0 1,1 0,348 a174,174 0 1,1 0,-348"/></defs>
        <g class="cm-externo">
          <circle r="192" pathLength="1" class="cm-traco"/>
          <circle r="186" pathLength="1" class="cm-fino"/>
          <circle r="161" pathLength="1" class="cm-traco"/>
          <text class="cm-runas"><textPath href="#${id}" textLength="1085" lengthAdjust="spacing">${texto}</textPath></text>
        </g>
        <g class="cm-medio">
          <circle r="${RAMO}" pathLength="1" class="cm-traco"/>
          ${folhas.join("")}
          ${frutas.join("")}
          <circle r="113" pathLength="1" class="cm-fino"/>
          ${pontos.join("")}
        </g>
        <g class="cm-interno">
          <circle r="84" pathLength="1" class="cm-traco"/>
          ${flocos}
          <circle r="8" class="cm-centro"/>
        </g>
      </svg>`;
    return div;
  }

  const espera = ms => new Promise(r => setTimeout(r, reduzido ? Math.min(ms, 250) : ms));

  function centro(el) {
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }

  window.Magia = { explosao, poeira, rastro, chuva, circulo, espera, centro, reduzido, OURO };
})();
