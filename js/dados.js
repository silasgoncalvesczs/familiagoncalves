/* =====================================================================
   DADOS: guarda e lê as mensagens.
   - Modo "supabase": banco Postgres + Auth do Supabase (quando js/config.js tem url e chave).
   - Modo "demo": tudo no localStorage deste navegador, para testes.
   ===================================================================== */
(function () {
  "use strict";
  const SUPABASE_JS = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js";
  const TABELA = "mensagens";
  const CHAVE_DEMO = "natal.demo.mensagens";
  const CHAVE_MINHAS = "natal.minhas";
  const CHAVE_UID = "natal.uid";

  const cfg = window.NATAL || {};
  const limites = cfg.limites || { nome: 60, texto: 1000 };
  let modo = null, sb = null, iniciando = null;

  function configurado() {
    const s = cfg.supabase || {};
    return !!(s.url && s.chaveAnon);
  }

  function carregarScript(src) {
    return new Promise((ok, falha) => {
      const s = document.createElement("script");
      s.src = src;
      s.onload = ok;
      s.onerror = () => falha(new Error("Falha ao carregar " + src));
      document.head.appendChild(s);
    });
  }

  function iniciar() {
    if (iniciando) return iniciando;
    iniciando = (async () => {
      if (!configurado()) { modo = "demo"; return modo; }
      await carregarScript(SUPABASE_JS);
      sb = window.supabase.createClient(cfg.supabase.url, cfg.supabase.chaveAnon, {
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
      });
      modo = "supabase";
      return modo;
    })();
    return iniciando;
  }

  // ---------- utilidades ----------
  function ler(chave, padrao) {
    try { return JSON.parse(localStorage.getItem(chave)) || padrao; } catch (e) { return padrao; }
  }
  function gravar(chave, valor) { localStorage.setItem(chave, JSON.stringify(valor)); }
  function idAleatorio() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
  function uidLocal() {
    let u = localStorage.getItem(CHAVE_UID);
    if (!u) { u = "local-" + idAleatorio(); localStorage.setItem(CHAVE_UID, u); }
    return u;
  }
  function amigavel(msg) { const e = new Error(msg); e.amigavel = true; return e; }
  function comPrazo(promessa, ms, msg) {
    return Promise.race([promessa, new Promise((_, f) => setTimeout(() => f(amigavel(msg)), ms))]);
  }
  function limpar({ nome, texto }) {
    nome = String(nome || "").replace(/\s+/g, " ").trim().slice(0, limites.nome);
    texto = String(texto || "").replace(/\r\n/g, "\n").trim().slice(0, limites.texto);
    if (!nome) throw amigavel("Escreva seu nome.");
    if (!texto) throw amigavel("Escreva sua mensagem.");
    return { nome, texto };
  }
  function daLinha(r) {
    return { id: r.id, nome: r.nome, texto: r.texto, lida: !!r.lida, criadaEm: new Date(r.criada_em).getTime() };
  }
  function checar({ data, error }) {
    if (error) throw error;
    return data;
  }
  const SEM_CONEXAO = "Sem conexão. Tente de novo em instantes.";

  // ---------- visitante (quem envia) ----------
  async function sessaoAtual() {
    const { data } = await sb.auth.getSession();
    return data.session;
  }
  async function garantirVisitante() {
    const s = await sessaoAtual();
    if (s) return s.user;
    const { data, error } = await sb.auth.signInAnonymously();
    if (error) throw error;
    return data.user;
  }

  function guardarMinha(m) {
    const l = ler(CHAVE_MINHAS, []);
    l.push({ id: m.id, nome: m.nome, texto: m.texto, criadaEm: m.criadaEm });
    gravar(CHAVE_MINHAS, l);
  }

  async function enviar(dados) {
    await iniciar();
    const { nome, texto } = limpar(dados);
    if (modo === "demo") {
      const m = { id: "d-" + idAleatorio(), nome, texto, uid: uidLocal(), lida: false, criadaEm: Date.now() };
      const todas = ler(CHAVE_DEMO, []);
      todas.push(m);
      gravar(CHAVE_DEMO, todas);
      guardarMinha(m);
      return m;
    }
    await comPrazo(garantirVisitante(), 15000, SEM_CONEXAO);
    // uid, lida e criada_em são preenchidos pelo próprio banco
    const linha = checar(await comPrazo(
      sb.from(TABELA).insert({ nome, texto }).select().single(), 20000, SEM_CONEXAO));
    const m = daLinha(linha);
    guardarMinha(m);
    return m;
  }

  /** Mensagens enviadas por esta pessoa (com status "lida" quando disponível). */
  async function minhas() {
    await iniciar();
    const locais = ler(CHAVE_MINHAS, []);
    let lista = locais.map(m => Object.assign({ lida: null }, m));
    if (modo === "demo") {
      const todas = ler(CHAVE_DEMO, []);
      lista = lista.map(m => {
        const t = todas.find(x => x.id === m.id);
        return t ? Object.assign({}, m, { lida: t.lida }) : m;
      });
    } else {
      try {
        // não cria conta anônima só para olhar: quem nunca enviou não tem o que ver
        const s = await sessaoAtual();
        if (!s) return lista;
        const linhas = checar(await comPrazo(
          sb.from(TABELA).select("*").eq("uid", s.user.id), 10000, "tempo"));
        const doServidor = linhas.map(daLinha);
        const ids = new Set(doServidor.map(m => m.id));
        lista = doServidor.concat(lista.filter(m => !ids.has(m.id)));
      } catch (e) { /* sem conexão: mostra a cópia local */ }
    }
    return lista.sort((a, b) => b.criadaEm - a.criadaEm);
  }

  // ---------- família (quem lê) ----------
  /** Avisa quando muda quem está logado (ignora visitantes anônimos). */
  function aoMudarUsuario(cb) {
    if (modo === "demo") { cb({ demo: true, nome: "Modo demonstração" }); return () => {}; }
    let ultimo;
    const { data } = sb.auth.onAuthStateChange((_evento, sessao) => {
      const u = sessao && sessao.user && !sessao.user.is_anonymous ? sessao.user : null;
      const id = u ? u.id : null;
      if (id === ultimo) return; // renovação de token etc.
      ultimo = id;
      // fora do callback: o Supabase pede para não chamar a API dentro dele
      setTimeout(() => cb(u ? { uid: u.id, email: u.email, nome: u.email } : null), 0);
    });
    return () => data.subscription.unsubscribe();
  }

  /** Envia um link de acesso para o e-mail. */
  async function entrar(email) {
    const destino = location.href.split("#")[0].split("?")[0];
    const { error } = await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: destino } });
    if (error) throw error;
  }

  async function entrarComSenha(email, senha) {
    if (modo === "demo") return;
    const { error } = await sb.auth.signInWithPassword({ email, password: senha });
    if (error) throw error;
  }
  // define (ou troca) a senha da conta logada; depois dá para entrar só com e-mail e senha
  async function definirSenha(senha) {
    if (modo === "demo") return;
    const { error } = await sb.auth.updateUser({ password: senha });
    if (error) throw error;
  }
  function sair() { return modo === "demo" ? Promise.resolve() : sb.auth.signOut(); }

  /**
   * Escuta todas as mensagens em tempo real.
   * cb(lista, novasIds): novasIds são as que chegaram depois da primeira leitura.
   */
  function ouvirTodas(cb, erro) {
    let conhecidas = null;
    const emitir = lista => {
      const novas = conhecidas ? lista.filter(m => !conhecidas.has(m.id)).map(m => m.id) : [];
      conhecidas = new Set(lista.map(m => m.id));
      cb(lista.sort((a, b) => a.criadaEm - b.criadaEm), novas);
    };

    if (modo === "demo") {
      const ler1 = () => emitir(ler(CHAVE_DEMO, []).map(m => Object.assign({}, m)));
      const aoGuardar = e => { if (e.key === CHAVE_DEMO) ler1(); };
      window.addEventListener("storage", aoGuardar);
      setTimeout(ler1, 0);
      return () => window.removeEventListener("storage", aoGuardar);
    }

    let ativo = true, canal = null, espera = null;
    const buscar = async () => {
      try {
        const linhas = checar(await sb.from(TABELA).select("*").order("criada_em", { ascending: true }));
        if (ativo) emitir(linhas.map(daLinha));
      } catch (e) { if (ativo && erro) erro(e); }
    };

    (async () => {
      try {
        // só a família pode ler tudo; para os outros o banco devolveria só as próprias
        const ehFamilia = checar(await sb.rpc("eh_familia"));
        if (!ehFamilia) { const e = new Error("sem permissão"); e.code = "permission-denied"; throw e; }
      } catch (e) { if (ativo && erro) erro(e); return; }
      if (!ativo) return;
      await buscar();
      canal = sb.channel("mensagens-familia")
        .on("postgres_changes", { event: "*", schema: "public", table: TABELA }, () => {
          clearTimeout(espera);
          espera = setTimeout(buscar, 250);
        })
        .subscribe();
    })();

    return () => {
      ativo = false;
      clearTimeout(espera);
      if (canal) sb.removeChannel(canal);
    };
  }

  async function marcarLida(id, lida) {
    if (modo === "demo") {
      const todas = ler(CHAVE_DEMO, []);
      const m = todas.find(x => x.id === id);
      if (m) { m.lida = lida; gravar(CHAVE_DEMO, todas); }
      return;
    }
    const linhas = checar(await sb.from(TABELA)
      .update({ lida, lida_em: lida ? new Date().toISOString() : null })
      .eq("id", id).select("id"));
    if (!linhas.length) throw new Error("sem permissão");
  }

  async function apagar(id) {
    if (modo === "demo") {
      gravar(CHAVE_DEMO, ler(CHAVE_DEMO, []).filter(x => x.id !== id));
      return;
    }
    const linhas = checar(await sb.from(TABELA).delete().eq("id", id).select("id"));
    if (!linhas.length) throw new Error("sem permissão");
  }

  window.Dados = {
    iniciar, enviar, minhas, aoMudarUsuario, entrar, entrarComSenha, definirSenha, sair, ouvirTodas, marcarLida, apagar,
    get modo() { return modo; },
    limites,
  };
})();
