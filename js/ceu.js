/* =====================================================================
   CÉU DE NATAL: estrelas, lua, pinheiros e neve caindo (canvas #ceu).
   ===================================================================== */
(function () {
  "use strict";
  const canvas = document.getElementById("ceu");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const reduzido = matchMedia("(prefers-reduced-motion: reduce)").matches;

  let w = 0, h = 0, dpr = 1, fundo = null;
  let estrelas = [], flocos = [], cadente = null, proximaCadente = 0;

  function aleatorioSemente(s) {
    return function () {
      s |= 0; s = (s + 0x6d2b79f5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function pinheiro(c, x, base, alt, cor) {
    const larg = alt * 0.42;
    c.fillStyle = cor;
    for (let i = 0; i < 4; i++) {
      const topo = base - alt + i * alt * 0.2;
      const lb = larg * (0.45 + i * 0.2);
      c.beginPath();
      c.moveTo(x, topo);
      c.lineTo(x + lb, topo + alt * 0.38);
      c.lineTo(x - lb, topo + alt * 0.38);
      c.closePath();
      c.fill();
    }
    c.fillRect(x - alt * 0.03, base - alt * 0.08, alt * 0.06, alt * 0.1);
  }

  function casinha(c, x, base, s) {
    c.fillStyle = "#0a1230";
    c.fillRect(x, base - s * 0.7, s, s * 0.7);
    c.beginPath();
    c.moveTo(x - s * 0.12, base - s * 0.68);
    c.lineTo(x + s * 0.5, base - s * 1.12);
    c.lineTo(x + s * 1.12, base - s * 0.68);
    c.closePath();
    c.fill();
    // neve no telhado
    c.strokeStyle = "rgba(220,232,255,.55)";
    c.lineWidth = Math.max(1.5, s * 0.05);
    c.beginPath();
    c.moveTo(x - s * 0.1, base - s * 0.7);
    c.lineTo(x + s * 0.5, base - s * 1.1);
    c.lineTo(x + s * 1.1, base - s * 0.7);
    c.stroke();
    // janelas acesas
    const g = c.createRadialGradient(x + s * 0.3, base - s * 0.38, 0, x + s * 0.3, base - s * 0.38, s * 0.8);
    g.addColorStop(0, "rgba(255,190,90,.35)");
    g.addColorStop(1, "rgba(255,190,90,0)");
    c.fillStyle = g;
    c.fillRect(x - s, base - s * 1.4, s * 3, s * 1.6);
    c.fillStyle = "#ffc76a";
    c.fillRect(x + s * 0.16, base - s * 0.5, s * 0.22, s * 0.22);
    c.fillRect(x + s * 0.62, base - s * 0.5, s * 0.22, s * 0.22);
  }

  function desenharFundo() {
    fundo = document.createElement("canvas");
    fundo.width = w * dpr; fundo.height = h * dpr;
    const c = fundo.getContext("2d");
    c.scale(dpr, dpr);
    const rnd = aleatorioSemente(2512);

    const ceu = c.createLinearGradient(0, 0, 0, h);
    ceu.addColorStop(0, "#03061a");
    ceu.addColorStop(0.55, "#0c1640");
    ceu.addColorStop(0.85, "#1c2b63");
    ceu.addColorStop(1, "#263a78");
    c.fillStyle = ceu;
    c.fillRect(0, 0, w, h);

    // aurora suave
    const aur = c.createRadialGradient(w * 0.3, h * 0.25, 0, w * 0.3, h * 0.25, Math.max(w, h) * 0.6);
    aur.addColorStop(0, "rgba(90,180,160,.10)");
    aur.addColorStop(1, "rgba(90,180,160,0)");
    c.fillStyle = aur;
    c.fillRect(0, 0, w, h);

    // lua
    const lr = Math.max(18, Math.min(w, h) * 0.045);
    const lx = w * 0.84, ly = w < 700 ? h * 0.06 : h * 0.16;
    const halo = c.createRadialGradient(lx, ly, lr * 0.5, lx, ly, lr * 6);
    halo.addColorStop(0, "rgba(255,240,200,.28)");
    halo.addColorStop(1, "rgba(255,240,200,0)");
    c.fillStyle = halo;
    c.fillRect(lx - lr * 6, ly - lr * 6, lr * 12, lr * 12);
    c.fillStyle = "#fff4d6";
    c.beginPath(); c.arc(lx, ly, lr, 0, Math.PI * 2); c.fill();
    c.fillStyle = "rgba(210,190,150,.35)";
    c.beginPath(); c.arc(lx - lr * 0.3, ly - lr * 0.2, lr * 0.22, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.arc(lx + lr * 0.25, ly + lr * 0.3, lr * 0.14, 0, Math.PI * 2); c.fill();

    // colinas
    const chao = h * 0.86;
    function colina(alt, cor, fase) {
      c.fillStyle = cor;
      c.beginPath();
      c.moveTo(0, h);
      for (let x = 0; x <= w; x += 8) {
        c.lineTo(x, chao - alt - Math.sin(x / w * Math.PI * 2 + fase) * alt * 0.5 - Math.sin(x / 180 + fase) * 8);
      }
      c.lineTo(w, h);
      c.fill();
    }
    colina(h * 0.1, "#142155", 1.2);
    // pinheiros distantes
    for (let i = 0; i < w / 22; i++) {
      const x = rnd() * w;
      pinheiro(c, x, chao - h * 0.05 + rnd() * h * 0.04, 20 + rnd() * 30, "#0f1a46");
    }
    colina(h * 0.05, "#0d1638", 3.4);
    casinha(c, w * 0.12, chao + h * 0.02, Math.max(36, Math.min(w, h) * 0.07));
    // pinheiros próximos
    for (let i = 0; i < w / 60; i++) {
      const x = rnd() * w;
      if (Math.abs(x - w * 0.16) < 70) continue;
      pinheiro(c, x, h - rnd() * h * 0.03, 60 + rnd() * 80, "#070d28");
    }
    // chão de neve
    const neve = c.createLinearGradient(0, h * 0.94, 0, h);
    neve.addColorStop(0, "#9fb2dd");
    neve.addColorStop(1, "#5d6fa8");
    c.fillStyle = neve;
    c.beginPath();
    c.moveTo(0, h);
    for (let x = 0; x <= w; x += 10) c.lineTo(x, h * 0.965 + Math.sin(x / 90) * 4);
    c.lineTo(w, h);
    c.fill();
  }

  function criarEstrelas() {
    const n = Math.round((w * h) / 4500);
    estrelas = Array.from({ length: n }, () => ({
      x: Math.random() * w,
      y: Math.random() * h * 0.7,
      r: Math.random() < 0.08 ? 1.6 + Math.random() : 0.5 + Math.random() * 0.9,
      f: 0.5 + Math.random() * 2,
      p: Math.random() * Math.PI * 2,
    }));
    const nf = reduzido ? 40 : Math.round(Math.min(220, (w * h) / 7000));
    flocos = Array.from({ length: nf }, novoFloco);
  }

  function novoFloco(inicio) {
    const z = Math.random();
    return {
      x: Math.random() * w,
      y: inicio === true ? -10 : Math.random() * h,
      r: 0.8 + z * 2.6,
      v: 14 + z * 46,
      d: Math.random() * Math.PI * 2,
      a: 0.35 + z * 0.55,
    };
  }

  function redimensionar() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    w = window.innerWidth; h = window.innerHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    canvas.style.width = w + "px"; canvas.style.height = h + "px";
    desenharFundo();
    criarEstrelas();
  }

  let ultimo = performance.now();
  function quadro(agora) {
    const dt = Math.min(0.05, (agora - ultimo) / 1000);
    ultimo = agora;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(fundo, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const t = agora / 1000;
    for (const e of estrelas) {
      const brilho = reduzido ? 0.8 : 0.55 + 0.45 * Math.sin(t * e.f + e.p);
      ctx.globalAlpha = brilho;
      ctx.fillStyle = "#fff8e6";
      ctx.beginPath(); ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2); ctx.fill();
      if (e.r > 1.5) {
        ctx.globalAlpha = brilho * 0.4;
        ctx.fillRect(e.x - e.r * 3, e.y - 0.4, e.r * 6, 0.8);
        ctx.fillRect(e.x - 0.4, e.y - e.r * 3, 0.8, e.r * 6);
      }
    }

    if (!reduzido) {
      if (!cadente && agora > proximaCadente) {
        cadente = { x: Math.random() * w * 0.7, y: Math.random() * h * 0.3, vx: 520 + Math.random() * 300, vy: 180 + Math.random() * 120, vida: 0.9 };
        proximaCadente = agora + 7000 + Math.random() * 9000;
      }
      if (cadente) {
        cadente.x += cadente.vx * dt; cadente.y += cadente.vy * dt; cadente.vida -= dt;
        const g = ctx.createLinearGradient(cadente.x, cadente.y, cadente.x - cadente.vx * 0.18, cadente.y - cadente.vy * 0.18);
        g.addColorStop(0, "rgba(255,244,210,.9)");
        g.addColorStop(1, "rgba(255,244,210,0)");
        ctx.globalAlpha = Math.max(0, Math.min(1, cadente.vida * 2));
        ctx.strokeStyle = g; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(cadente.x, cadente.y);
        ctx.lineTo(cadente.x - cadente.vx * 0.18, cadente.y - cadente.vy * 0.18); ctx.stroke();
        if (cadente.vida <= 0) cadente = null;
      }
    }

    ctx.fillStyle = "#ffffff";
    for (let i = 0; i < flocos.length; i++) {
      const f = flocos[i];
      f.y += f.v * dt * (reduzido ? 0.4 : 1);
      f.d += dt * 0.8;
      f.x += Math.sin(f.d) * 12 * dt;
      if (f.y > h + 5) flocos[i] = novoFloco(true);
      ctx.globalAlpha = f.a;
      ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    requestAnimationFrame(quadro);
  }

  let espera;
  window.addEventListener("resize", () => {
    clearTimeout(espera);
    espera = setTimeout(redimensionar, 150);
  });
  redimensionar();
  requestAnimationFrame(quadro);
})();
