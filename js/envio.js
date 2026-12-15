/* =====================================================================
   PÁGINA PÚBLICA: escrever, selar e enviar a mensagem.
   ===================================================================== */
(function () {
  "use strict";
  const { $, escreverTexto, dataLonga, dataCurta } = window.Comum;
  const { espera, centro } = window.Magia;
  const CHAVE_NOME = "natal.nome";

  const form = $("carta"), nome = $("nome"), texto = $("texto"), contador = $("contador");
  const botao = $("enviar"), erro = $("erro");
  const ritual = $("ritual"), rolo = $("rolo"), selo = $("selo"), final = $("ritual-final");
  const limites = window.Dados.limites;

  nome.maxLength = limites.nome;
  texto.maxLength = limites.texto;
  nome.value = localStorage.getItem(CHAVE_NOME) || "";

  const circulo = window.Magia.circulo();
  ritual.querySelector(".ritual-palco").prepend(circulo);

  let ultimaEnviada = null, ocupado = false;

  function atualizarContador() {
    const n = texto.value.length;
    contador.textContent = n + " / " + limites.texto;
    contador.classList.toggle("perto", n > limites.texto * 0.9);
  }
  texto.addEventListener("input", atualizarContador);
  atualizarContador();

  texto.addEventListener("keydown", e => {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) form.requestSubmit();
  });

  function mostrarErro(msg) {
    erro.textContent = msg;
    erro.hidden = !msg;
  }

  // ---------- cerimônia ----------
  async function cerimonia(envio) {
    rolo.className = "pergaminho-enrolado";
    selo.className = "selo";
    circulo.className = "circulo-magico";
    final.hidden = true;
    ritual.hidden = false;
    ritual.classList.remove("fechando");

    form.classList.add("recolhendo");
    window.Magia.poeira(form.getBoundingClientRect(), { n: 140 });
    window.Musica.encanto();
    await espera(450);

    ritual.classList.add("aberto");
    circulo.classList.add("ativo");
    await espera(450);
    rolo.classList.add("aparece");
    await espera(900);

    selo.classList.add("carimbado");
    await espera(160);
    const c = centro(selo);
    window.Musica.selo();
    window.Magia.explosao(c.x, c.y, { n: 90, cores: ["#ff6b6b", "#e8a93a", "#ffe39a", "#c2283a"], vel: [60, 320] });
    await espera(650);

    const m = await envio; // se falhar, quem chamou desfaz a cerimônia

    circulo.classList.add("brilha");
    rolo.classList.add("levita");
    await espera(800);
    rolo.classList.add("voa");
    window.Magia.rastro(rolo, 1300, { porQuadro: 8 });
    window.Musica.encanto();
    await espera(1250);

    window.Magia.explosao(window.innerWidth / 2, window.innerHeight * 0.12, { n: 160, vel: [80, 420], estrelas: 0.35 });
    window.Magia.chuva(2600);
    circulo.classList.add("some");
    await espera(300);
    final.hidden = false;
    $("outra").focus();
    return m;
  }

  async function fecharRitual() {
    ritual.classList.add("fechando");
    await espera(450);
    ritual.hidden = true;
    ritual.classList.remove("aberto", "fechando");
    form.classList.remove("recolhendo");
  }

  form.addEventListener("submit", async e => {
    e.preventDefault();
    if (ocupado) return;
    mostrarErro("");
    if (!nome.value.trim()) { mostrarErro("Escreva seu nome."); nome.focus(); return; }
    if (!texto.value.trim()) { mostrarErro("Escreva sua mensagem."); texto.focus(); return; }

    ocupado = true;
    botao.disabled = true;
    window.Musica.desbloquear();
    localStorage.setItem(CHAVE_NOME, nome.value.trim());

    const envio = window.Dados.enviar({ nome: nome.value, texto: texto.value });
    envio.catch(() => {}); // o erro é tratado abaixo
    try {
      ultimaEnviada = await cerimonia(envio);
      texto.value = "";
      atualizarContador();
      carregarMinhas();
    } catch (err) {
      console.error(err);
      await fecharRitual();
      mostrarErro(err && err.amigavel
        ? err.message
        : "Não foi possível enviar agora. Tente de novo em instantes.");
    } finally {
      ocupado = false;
      botao.disabled = false;
    }
  });

  $("outra").addEventListener("click", async () => {
    await fecharRitual();
    texto.focus();
  });
  $("ver-minha").addEventListener("click", async () => {
    await fecharRitual();
    if (ultimaEnviada) abrirLeitura(ultimaEnviada);
  });

  // ---------- minhas mensagens ----------
  async function carregarMinhas() {
    const lista = await window.Dados.minhas();
    const ul = $("minhas-lista");
    ul.textContent = "";
    $("minhas").hidden = !lista.length;
    for (const m of lista) {
      const li = document.createElement("li");
      const b = document.createElement("button");
      b.type = "button";
      b.className = "minha";
      const topo = document.createElement("span");
      topo.className = "minha-topo";
      const data = document.createElement("time");
      data.textContent = dataCurta(m.criadaEm);
      const st = document.createElement("span");
      st.className = "minha-status" + (m.lida ? " lida" : "");
      st.textContent = m.lida === true ? "✓ Lida pela família" : m.lida === false ? "✉ Entregue" : "";
      topo.append(data, st);
      const trecho = document.createElement("span");
      trecho.className = "minha-trecho";
      trecho.textContent = m.texto;
      b.append(topo, trecho);
      b.addEventListener("click", () => abrirLeitura(m));
      li.appendChild(b);
      ul.appendChild(li);
    }
  }

  const modal = $("leitura");
  let focoAntes = null;
  function abrirLeitura(m) {
    focoAntes = document.activeElement;
    $("leitura-nome").textContent = m.nome;
    $("leitura-data").textContent = dataLonga(m.criadaEm);
    $("leitura-status").textContent = m.lida === true ? "✓ A família já leu esta mensagem." : m.lida === false ? "✉ Entregue. A família ainda vai ler." : "";
    modal.hidden = false;
    escreverTexto($("leitura-texto"), m.texto, 1200);
    $("leitura-fechar").focus();
  }
  function fecharLeitura() {
    modal.hidden = true;
    if (focoAntes) focoAntes.focus();
  }
  $("leitura-fechar").addEventListener("click", fecharLeitura);
  modal.addEventListener("click", e => { if (e.target === modal) fecharLeitura(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && !modal.hidden) fecharLeitura(); });

  // ---------- início ----------
  window.Dados.iniciar().then(modo => {
    $("aviso-demo").hidden = modo !== "demo";
    carregarMinhas();
  }).catch(err => {
    console.error(err);
    mostrarErro("Não foi possível conectar. Verifique sua internet e recarregue a página.");
  });
})();
