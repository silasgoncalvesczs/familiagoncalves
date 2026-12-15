/* =====================================================================
   MÚSICA: caixinha de música feita com Web Audio + MP3 opcionais.
   As melodias abaixo são canções tradicionais em domínio público.
   Formato: "NOTA:duração" (duração em tempos, padrão 1). "R" = pausa.
   ===================================================================== */
(function () {
  "use strict";

  const MELODIAS = {
    noiteFeliz: {
      bpm: 96, transpor: 12,
      notas: "G4:1.5 A4:.5 G4 E4:3 G4:1.5 A4:.5 G4 E4:3 D5:2 D5 B4:3 C5:2 C5 G4:3 " +
        "A4:2 A4 C5:1.5 B4:.5 A4 G4:1.5 A4:.5 G4 E4:3 A4:2 A4 C5:1.5 B4:.5 A4 G4:1.5 A4:.5 G4 E4:3 " +
        "D5:2 D5 F5:1.5 D5:.5 B4 C5:3 E5:3 C5:1.5 G4:.5 E4 G4:1.5 F4:.5 D4 C4:6",
    },
    bateOSino: {
      bpm: 160, transpor: 12,
      notas: "E4 E4 E4:2 E4 E4 E4:2 E4 G4 C4:1.5 D4:.5 E4:4 F4 F4 F4:1.5 F4:.5 F4 E4 E4 E4:.5 E4:.5 " +
        "E4 D4 D4 E4 D4:2 G4:2 E4 E4 E4:2 E4 E4 E4:2 E4 G4 C4:1.5 D4:.5 E4:4 " +
        "F4 F4 F4 F4 F4 E4 E4 E4:.5 E4:.5 G4 G4 F4 D4 C4:4",
    },
    desejamos: {
      bpm: 168, transpor: 12,
      notas: "D4 G4 G4:.5 A4:.5 G4:.5 F#4:.5 E4 E4 E4 A4 A4:.5 B4:.5 A4:.5 G4:.5 F#4 D4 D4 " +
        "B4 B4:.5 C5:.5 B4:.5 A4:.5 G4 E4 D4:.5 D4:.5 E4 A4 F#4 G4:3",
    },
    enfeitem: {
      bpm: 150, transpor: 12,
      notas: "G4:1.5 F4:.5 E4 D4 C4 D4 E4 C4 D4:.5 E4:.5 F4:.5 D4:.5 E4:1.5 D4:.5 C4 B3 C4:2 " +
        "G4:1.5 F4:.5 E4 D4 C4 D4 E4 C4 D4:.5 E4:.5 F4:.5 D4:.5 E4:1.5 D4:.5 C4 B3 C4:2 " +
        "D4:1.5 E4:.5 F4 D4 E4:1.5 F4:.5 G4 D4 E4:.5 F#4:.5 G4 A4:.5 B4:.5 C5 B4 A4 G4:2 " +
        "G4:1.5 F4:.5 E4 D4 C4 D4 E4 C4 A4:.5 A4:.5 A4:.5 A4:.5 G4:1.5 F4:.5 E4 D4 C4:2",
    },
    alegria: {
      bpm: 150, transpor: 12,
      notas: "C5:2 B4:1.5 A4:.5 G4:3 F4 E4:2 D4:2 C4:3 G4 A4:3 A4 B4:3 B4 C5:5 R " +
        "C5 C5 B4 A4 G4 G4:1.5 F4:.5 E4 C5 C5 B4 A4 G4 G4:1.5 F4:.5 E4 " +
        "E4 E4 E4 E4 E4:.5 F4:.5 G4:3 F4:.5 E4:.5 D4 D4 D4 D4:.5 E4:.5 F4:3 E4:.5 D4:.5 " +
        "C4 C5:2 A4 G4:1.5 F4:.5 E4 F4 E4:2 D4:2 C4:4",
    },
  };

  const SEMITOM = { C: -9, D: -7, E: -5, F: -4, G: -2, A: 0, B: 2 };
  function frequencia(nome, transpor) {
    const m = /^([A-G])([#b]?)(-?\d)$/.exec(nome);
    if (!m) return null;
    let n = SEMITOM[m[1]] + (m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0) + (parseInt(m[3], 10) - 4) * 12 + (transpor || 0);
    return 440 * Math.pow(2, n / 12);
  }

  function analisar(melodia) {
    const tempo = 60 / melodia.bpm;
    let t = 0;
    const notas = [];
    for (const tok of melodia.notas.trim().split(/\s+/)) {
      const [nome, d] = tok.split(":");
      const dur = (d ? parseFloat(d) : 1) * tempo;
      if (nome !== "R") notas.push({ f: frequencia(nome, melodia.transpor), t, dur });
      t += dur;
    }
    return { notas, total: t };
  }

  let ctx = null, mestre = null, reverb = null, seco = null;
  let faixaAtual = null; // { parar() }
  let indice = -1;
  let mudo = localStorage.getItem("natal.mudo") === "1";
  const ouvintes = [];

  function volume() { return (window.NATAL && window.NATAL.volume) || 0.55; }

  function criarReverb() {
    const dur = 2.6, taxa = ctx.sampleRate, len = Math.floor(dur * taxa);
    const buf = ctx.createBuffer(2, len, taxa);
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
    }
    const conv = ctx.createConvolver();
    conv.buffer = buf;
    return conv;
  }

  function desbloquear() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      mestre = ctx.createGain();
      mestre.gain.value = mudo ? 0 : volume();
      mestre.connect(ctx.destination);
      seco = ctx.createGain(); seco.gain.value = 0.8; seco.connect(mestre);
      reverb = criarReverb();
      const molhado = ctx.createGain(); molhado.gain.value = 0.35;
      reverb.connect(molhado); molhado.connect(mestre);
    }
    if (ctx.state === "suspended") ctx.resume();
    return true;
  }

  // Um "sino" de caixinha de música: senoides com parciais que decaem.
  function sino(destino, f, t, dur, forca, guardar) {
    const parciais = [[1, 1], [2, 0.32], [3, 0.12], [4.2, 0.07]];
    const decai = Math.max(1.1, dur * 1.8);
    for (const [r, a] of parciais) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = f * r;
      const amp = 0.22 * a * (forca || 1);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(amp, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t + decai / r);
      osc.connect(g); g.connect(destino);
      osc.start(t); osc.stop(t + decai / r + 0.05);
      if (guardar) guardar.push(osc);
    }
  }

  function saidaNova() {
    const g = ctx.createGain();
    g.gain.value = 1;
    g.connect(seco); g.connect(reverb);
    return g;
  }

  function tocarMelodia(id) {
    const mel = MELODIAS[id];
    if (!mel) return null;
    const { notas, total } = analisar(mel);
    const saida = saidaNova();
    const oscs = [];
    const t0 = ctx.currentTime + 0.08;
    for (const n of notas) {
      sino(saida, n.f, t0 + n.t, n.dur, 1, oscs);
      sino(saida, n.f / 2, t0 + n.t, n.dur, 0.25, oscs); // eco grave suave
    }
    let fim = setTimeout(() => notificar(null), (total + 2) * 1000);
    return {
      parar() {
        clearTimeout(fim);
        const agora = ctx.currentTime;
        saida.gain.cancelScheduledValues(agora);
        saida.gain.setValueAtTime(saida.gain.value, agora);
        saida.gain.linearRampToValueAtTime(0, agora + 0.6);
        oscs.forEach(o => { try { o.stop(agora + 0.7); } catch (e) { /* já parado */ } });
        setTimeout(() => saida.disconnect(), 900);
      },
    };
  }

  function tocarArquivo(src) {
    const audio = new Audio(src);
    audio.volume = mudo ? 0 : volume();
    audio.play().catch(() => {});
    audio.addEventListener("ended", () => notificar(null));
    return {
      parar() {
        const v0 = audio.volume, passos = 12;
        let i = 0;
        const iv = setInterval(() => {
          i++;
          audio.volume = Math.max(0, v0 * (1 - i / passos));
          if (i >= passos) { clearInterval(iv); audio.pause(); }
        }, 50);
      },
      audio,
    };
  }

  function lista() { return (window.NATAL && window.NATAL.musicas) || []; }

  function tocar(i) {
    if (!desbloquear()) return;
    const l = lista();
    if (!l.length) return;
    parar();
    indice = ((i % l.length) + l.length) % l.length;
    const item = l[indice];
    faixaAtual = item.arquivo ? tocarArquivo(item.arquivo) : tocarMelodia(item.melodia);
    notificar(item);
  }

  function proxima() { tocar(indice + 1); }

  function parar() {
    if (faixaAtual) { faixaAtual.parar(); faixaAtual = null; }
  }

  function notificar(item) { ouvintes.forEach(fn => fn(item, mudo)); }

  function alternarMudo() {
    mudo = !mudo;
    localStorage.setItem("natal.mudo", mudo ? "1" : "0");
    if (ctx) mestre.gain.setTargetAtTime(mudo ? 0 : volume(), ctx.currentTime, 0.05);
    if (faixaAtual && faixaAtual.audio) faixaAtual.audio.volume = mudo ? 0 : volume();
    notificar(indice >= 0 ? lista()[indice] : null);
    return mudo;
  }

  // Efeitos curtos
  function encanto() {
    if (!desbloquear()) return;
    const s = saidaNova(), t = ctx.currentTime + 0.02;
    [1046.5, 1318.5, 1568, 2093, 2637].forEach((f, i) => sino(s, f, t + i * 0.07, 0.5, 0.7));
    setTimeout(() => s.disconnect(), 4000);
  }
  function selo() {
    if (!desbloquear()) return;
    const s = saidaNova(), t = ctx.currentTime + 0.02;
    sino(s, 196, t, 1.2, 1.4);
    sino(s, 293.7, t + 0.02, 1.2, 0.8);
    setTimeout(() => s.disconnect(), 4000);
  }
  function aviso() {
    if (!desbloquear()) return;
    const s = saidaNova(), t = ctx.currentTime + 0.02;
    sino(s, 1568, t, 0.6, 0.8);
    sino(s, 2093, t + 0.12, 0.8, 0.8);
    setTimeout(() => s.disconnect(), 4000);
  }

  window.Musica = {
    desbloquear, tocar, proxima, parar, alternarMudo, encanto, selo, aviso,
    get mudo() { return mudo; },
    aoMudar(fn) { ouvintes.push(fn); },
  };
})();
