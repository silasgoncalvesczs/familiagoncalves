/* =====================================================================
   ÁREA DA FAMÍLIA: ler todas as mensagens, com magia e música.
   Atalhos: ← → navegam · L marca/desmarca como lida · M liga/desliga a música
   ===================================================================== */
(function () {
  "use strict";
  const { $, escreverTexto, dataLonga, dataCurta, aviso } = window.Comum;
  const { espera, centro } = window.Magia;
  const Dados = window.Dados, Musica = window.Musica, Magia = window.Magia;

  const telas = ["carregando", "portao", "abertura", "salao"];
  const carta = $("carta"), cTexto = $("c-texto"), seloLida = $("selo-lida");
  const vazio = $("vazio"), lista = $("lista"), lateral = $("lateral");

  let todas = new Map();  // id -> mensagem
  let ordem = [];         // ids visíveis no filtro atual, por ordem de chegada
  let filtro = "naoLidas";
  let atualId = null;
  let iniciou = false, aberto = false;
  let pararOuvir = null;
  let emTransicao = false, alvoPendente = null;

  const circulo = Magia.circulo();
  circulo.classList.add("fundo-leitor");
  $("palco").prepend(circulo);

  function mostrar(tela) {
    telas.forEach(t => { $(t).hidden = t !== tela; });
  }

  // ---------- filtros e contagens ----------
  const combina = m => filtro === "todas" || (filtro === "lidas" ? m.lida : !m.lida);

  function recomputar() {
    ordem = [...todas.values()].filter(combina).sort((a, b) => a.criadaEm - b.criadaEm).map(m => m.id);
  }

  function contagens() {
    const l = [...todas.values()];
    const nl = l.filter(m => !m.lida).length;
    return { todas: l.length, naoLidas: nl, lidas: l.length - nl };
  }

  // ---------- desenho da interface ----------
  function renderLista() {
    lista.textContent = "";
    for (const id of ordem) {
      const m = todas.get(id);
      const li = document.createElement("li");
      const b = document.createElement("button");
      b.type = "button";
      b.className = "item" + (m.lida ? " lida" : "");
      if (id === atualId) b.setAttribute("aria-current", "true");
      const topo = document.createElement("span");
      topo.className = "item-topo";
      const n = document.createElement("strong");
      n.textContent = m.nome;
      const d = document.createElement("time");
      d.textContent = dataCurta(m.criadaEm);
      topo.append(n, d);
      const t = document.createElement("span");
      t.className = "item-trecho";
      t.textContent = m.texto;
      b.append(topo, t);
      b.addEventListener("click", () => irPara(id));
      li.appendChild(b);
      lista.appendChild(li);
    }
    const atual = lista.querySelector("[aria-current]");
    if (atual) atual.scrollIntoView({ block: "nearest" });
  }

  function renderContagens() {
    const c = contagens();
    document.querySelectorAll("[data-conta]").forEach(el => { el.textContent = c[el.dataset.conta]; });
    document.querySelectorAll("[data-filtro]").forEach(el => {
      el.setAttribute("aria-selected", String(el.dataset.filtro === filtro));
    });
    $("resumo").textContent = c.todas
      ? `${c.naoLidas} não lida${c.naoLidas === 1 ? "" : "s"} · ${c.todas} no total`
      : "Nenhuma mensagem ainda";
    document.title = (c.naoLidas ? `(${c.naoLidas}) ` : "") + "Correio de Natal · Área da família";
  }

  function renderControles() {
    const i = ordem.indexOf(atualId);
    const m = todas.get(atualId);
    $("anterior").disabled = i <= 0;
    $("proxima").disabled = i < 0 || i >= ordem.length - 1;
    $("posicao").textContent = i >= 0 ? `${i + 1} de ${ordem.length}` : "";
    $("marcar").disabled = !m;
    $("apagar").disabled = !m;
    $("marcar").textContent = m && m.lida ? "Marcar como não lida" : "Marcar como lida";
    seloLida.hidden = !(m && m.lida);
  }

  function renderTudo() {
    renderContagens();
    renderLista();
    renderControles();
  }

  function mostrarVazio() {
    atualId = null;
    carta.hidden = true;
    vazio.hidden = false;
    const c = contagens();
    const link = new URL("./", location.href).href;
    $("vazio-texto").textContent =
      !c.todas ? `Ainda não chegou nenhuma mensagem. Compartilhe o link: ${link}` :
      filtro === "naoLidas" ? "Todas as mensagens foram lidas. Feliz Natal!" :
      filtro === "lidas" ? "Nenhuma mensagem foi marcada como lida ainda." : "";
    renderTudo();
  }

  // ---------- leitura com transição mágica ----------
  async function irPara(id) {
    lateral.classList.remove("aberta");
    if (id === atualId && !carta.hidden) return;
    alvoPendente = id;
    if (emTransicao) return;
    emTransicao = true;
    try {
      while (alvoPendente !== null) {
        const alvo = alvoPendente;
        alvoPendente = null;
        await transicionar(alvo);
      }
    } finally {
      emTransicao = false;
    }
  }

  async function transicionar(id) {
    const m = todas.get(id);
    if (!m) return;
    atualId = id;
    renderTudo();
    Musica.proxima();

    circulo.classList.remove("pulsa");
    void circulo.offsetWidth;
    circulo.classList.add("ativo", "pulsa");

    if (!carta.hidden) {
      carta.classList.remove("desenrolando");
      carta.classList.add("dissolvendo");
      Magia.poeira(carta.getBoundingClientRect(), { n: 200 });
      await espera(520);
    }

    $("c-nome").textContent = m.nome;
    $("c-data").textContent = dataLonga(m.criadaEm);
    $("c-data").dateTime = new Date(m.criadaEm).toISOString();
    cTexto.textContent = "";
    vazio.hidden = true;
    carta.hidden = false;
    carta.classList.remove("dissolvendo");
    void carta.offsetWidth;
    carta.classList.add("desenrolando");
    renderControles();

    const r = carta.getBoundingClientRect();
    Magia.explosao(r.left + r.width / 2, r.top + 8, { n: 50, vel: [40, 200], grav: 120 });
    Magia.explosao(r.left + r.width / 2, r.bottom - 8, { n: 50, vel: [40, 200], grav: 120 });
    await espera(380);
    escreverTexto(cTexto, m.texto, 1800);
    await espera(300);
  }

  function navegar(delta) {
    const i = ordem.indexOf(atualId);
    const j = i + delta;
    if (i < 0 || j < 0 || j >= ordem.length) return;
    irPara(ordem[j]);
  }

  async function alternarLida() {
    const m = todas.get(atualId);
    if (!m) return;
    const nova = !m.lida;
    m.lida = nova;
    renderContagens();
    renderLista();
    renderControles();
    if (nova) {
      seloLida.classList.remove("carimba");
      void seloLida.offsetWidth;
      seloLida.classList.add("carimba");
      const c = centro(seloLida);
      Magia.explosao(c.x, c.y, { n: 70, cores: ["#ff6b6b", "#e8a93a", "#ffe39a"], vel: [60, 260] });
      Musica.selo();
    }
    try {
      await Dados.marcarLida(m.id, nova);
    } catch (e) {
      console.error(e);
      m.lida = !nova;
      renderTudo();
      aviso("Não foi possível salvar. Verifique a conexão.");
    }
  }

  async function apagarAtual() {
    const m = todas.get(atualId);
    if (!m) return;
    if (!confirm(`Apagar a mensagem de ${m.nome}? Isso não pode ser desfeito.`)) return;
    try {
      await Dados.apagar(m.id);
    } catch (e) {
      console.error(e);
      aviso("Não foi possível apagar.");
      return;
    }
    const i = ordem.indexOf(m.id);
    todas.delete(m.id);
    ordem = ordem.filter(x => x !== m.id);
    Magia.poeira(carta.getBoundingClientRect(), { n: 220, cores: ["#c9b089", "#8a7a5c", "#ffe39a"] });
    carta.hidden = true;
    atualId = null;
    const proximo = ordem[i] || ordem[i - 1];
    if (proximo) irPara(proximo); else mostrarVazio();
  }

  function trocarFiltro(f) {
    filtro = f;
    recomputar();
    if (atualId && ordem.includes(atualId)) renderTudo();
    else if (ordem.length) irPara(ordem[0]);
    else mostrarVazio();
  }

  // ---------- dados em tempo real ----------
  function receber(listaNova, novas) {
    todas = new Map(listaNova.map(m => [m.id, m]));

    if (!iniciou) {
      iniciou = true;
      const c = contagens();
      filtro = c.naoLidas ? "naoLidas" : "todas";
      recomputar();
      $("abertura-resumo").textContent = !c.todas
        ? "Ainda não chegou nenhuma mensagem."
        : c.naoLidas
          ? `${c.naoLidas} mensage${c.naoLidas === 1 ? "m nova espera" : "ns novas esperam"} por vocês.`
          : `Todas as ${c.todas} mensagens já foram lidas. Que tal reler?`;
      mostrar("abertura");
      $("abrir").focus();
      return;
    }

    ordem = ordem.filter(id => todas.has(id));
    for (const id of novas) {
      const m = todas.get(id);
      if (!m) continue;
      if (combina(m) && !ordem.includes(id)) ordem.push(id);
      aviso(`✉ Nova mensagem de ${m.nome}!`, 5000);
      Musica.aviso();
      Magia.chuva(1500);
    }
    if (atualId && !todas.has(atualId)) {
      atualId = null;
      carta.hidden = true;
    }
    if (aberto && !atualId && ordem.length) { irPara(ordem[0]); return; }
    if (aberto && !atualId) { mostrarVazio(); return; }
    renderTudo();
  }

  function erroAoOuvir(e) {
    console.error(e);
    iniciou = false;
    aberto = false;
    mostrar("portao");
    $("entrar-form").hidden = true; $("portao-ok").hidden = true;
    $("portao-sair").hidden = false;
    $("portao-erro").hidden = false;
    $("portao-erro").textContent = e && e.code === "permission-denied"
      ? "Esta conta não tem permissão para ler as mensagens. Peça para incluir seu e-mail na tabela familia do Supabase."
      : "Não foi possível carregar as mensagens. Recarregue a página.";
  }

  function comecar(u) {
    $("usuario").textContent = u.email || u.nome;
    $("sair").hidden = !!u.demo;
    mostrar("carregando");
    if (pararOuvir) pararOuvir();
    pararOuvir = Dados.ouvirTodas(receber, erroAoOuvir);
  }

  // ---------- eventos ----------
  $("entrar-form").addEventListener("submit", async e => {
    e.preventDefault();
    const email = $("email").value.trim();
    if (!email) return;
    $("portao-erro").hidden = true;
    $("portao-ok").hidden = true;
    $("entrar").disabled = true;
    try {
      await Dados.entrar(email);
      $("portao-ok").hidden = false;
      $("portao-ok").textContent = `Link enviado para ${email}. Abra o e-mail neste aparelho e clique no link.`;
    } catch (err) {
      console.error(err);
      $("portao-erro").hidden = false;
      $("portao-erro").textContent = err && err.status === 429
        ? "Muitas tentativas. Espere um minuto e tente de novo."
        : "Não foi possível enviar o link. Confira o e-mail e tente de novo.";
    } finally {
      $("entrar").disabled = false;
    }
  });
  $("portao-sair").addEventListener("click", () => Dados.sair());
  $("sair").addEventListener("click", () => { Musica.parar(); Dados.sair(); });

  $("abrir").addEventListener("click", () => {
    Musica.desbloquear();
    aberto = true;
    mostrar("salao");
    Magia.chuva(2200);
    if (ordem.length) irPara(ordem[0]); else mostrarVazio();
  });

  $("anterior").addEventListener("click", () => navegar(-1));
  $("proxima").addEventListener("click", () => navegar(1));
  $("marcar").addEventListener("click", alternarLida);
  $("apagar").addEventListener("click", apagarAtual);
  $("abrir-lista").addEventListener("click", () => lateral.classList.toggle("aberta"));
  document.querySelectorAll("[data-filtro]").forEach(b => b.addEventListener("click", () => trocarFiltro(b.dataset.filtro)));

  $("som").addEventListener("click", () => {
    Musica.desbloquear();
    Musica.alternarMudo();
  });
  Musica.aoMudar((item, mudo) => {
    $("som").textContent = mudo ? "🔇" : "🔊";
    $("som").setAttribute("aria-pressed", String(!mudo));
    if (item) $("faixa").textContent = "♪ " + item.titulo;
  });
  $("som").textContent = Musica.mudo ? "🔇" : "🔊";

  document.addEventListener("keydown", e => {
    if ($("salao").hidden || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === "ArrowLeft") navegar(-1);
    else if (e.key === "ArrowRight") navegar(1);
    else if (e.key === "l" || e.key === "L") alternarLida();
    else if (e.key === "m" || e.key === "M") { Musica.desbloquear(); Musica.alternarMudo(); }
    else if (e.key === "Escape") lateral.classList.remove("aberta");
  });

  // ---------- início ----------
  Dados.iniciar().then(modo => {
    $("aviso-demo").hidden = modo !== "demo";
    Dados.aoMudarUsuario(u => {
      if (pararOuvir) { pararOuvir(); pararOuvir = null; }
      iniciou = false;
      aberto = false;
      if (!u) {
        Musica.parar();
        $("entrar-form").hidden = false;
        $("portao-sair").hidden = true;
        $("portao-erro").hidden = true;
        mostrar("portao");
      } else comecar(u);
    });
  }).catch(e => {
    console.error(e);
    mostrar("portao");
    $("entrar-form").hidden = true; $("portao-ok").hidden = true;
    $("portao-erro").hidden = false;
    $("portao-erro").textContent = "Não foi possível conectar. Verifique sua internet e recarregue a página.";
  });
})();
