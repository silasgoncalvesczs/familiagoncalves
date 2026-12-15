# 🎄 Correio de Natal

Um mural de mensagens de Natal com clima mágico. Qualquer pessoa abre o link e escreve uma carta para a família. A família lê as cartas numa área reservada, com animações e músicas natalinas.

Funciona como site estático no GitHub Pages, com banco gratuito no Supabase. Não precisa de servidor, build nem framework.

**Veja funcionando:** https://silasgoncalvesczs.github.io/familiagoncalves/

---

## ✨ O que ele faz

**Para quem envia (página pública)**
- Escreve uma carta num pergaminho, sem precisar de cadastro.
- Assiste a uma cerimônia de envio: o círculo mágico se desenha, o selo de cera é carimbado e o pergaminho voa em meio a faíscas douradas.
- Vê somente as cartas que ele mesmo enviou, e se a família já leu cada uma.

**Para a família (`familia.html`)**
- Entra com e-mail e senha, ou por link mágico enviado ao e-mail. Só os e-mails cadastrados conseguem ler.
- Lê todas as cartas. A cada troca de carta há uma transição mágica e toca uma música natalina diferente.
- Marca cartas como lidas ou não lidas, filtra a lista, relê e apaga.
- Recebe as cartas novas na hora, em tempo real.
- Atalhos: `←` `→` navegam, `L` marca como lida, `M` liga ou desliga o som.
- Funciona na **Smart TV** só com o controle remoto: as setas andam pelos botões, OK confirma, e o modo TV aumenta as letras.

---

## 🧰 Tecnologias

| Parte | Como foi feita |
|---|---|
| Interface | HTML, CSS e JavaScript puros, com arquivos separados por responsabilidade |
| Animações | Canvas (céu estrelado com neve e partículas douradas), SVG animado (círculo mágico) e keyframes CSS |
| Música | Sintetizada no navegador com a Web Audio API, em timbre de caixinha de música. As melodias são de domínio público, então não há arquivos de áudio |
| Banco e login | [Supabase](https://supabase.com): Postgres com Row Level Security, login anônimo para quem envia e link mágico por e-mail para a família |
| Hospedagem | GitHub Pages |

As fontes vêm do Google Fonts. Todo o visual é original e não usa assets de jogos ou filmes.

---

## 🔒 Segurança

As regras de acesso ficam no próprio banco ([supabase.sql](supabase.sql)), e não no JavaScript:

- Cada visitante só consegue ler as próprias mensagens (`uid = auth.uid()`).
- Só os e-mails da tabela `familia` conseguem ler todas, marcar como lida e apagar.
- Quem envia só pode preencher `nome` e `texto`, por meio de permissões por coluna. Os tamanhos são validados no banco.
- A chave usada no site é a `anon`, que é pública por natureza. A chave `service_role` nunca vai para o código.

---

## 🚀 Use no seu Natal

1. **Faça um fork** deste repositório, ou baixe os arquivos.
2. **Teste localmente:** abra o `index.html` no navegador. Sem configuração ele roda em **modo demonstração**, guardando tudo no `localStorage`.
3. **Crie um projeto gratuito no Supabase:**
   - rode o [supabase.sql](supabase.sql) no SQL Editor, trocando `seu.email@exemplo.com` pelo e-mail de quem vai ler;
   - ative *Allow anonymous sign-ins* em Authentication → Sign In / Providers.
4. **Preencha o [js/config.js](js/config.js)** com a URL do projeto e a chave `anon`. Aproveite para trocar o nome da família e as músicas.
5. **Publique no GitHub Pages:** Settings → Pages → branch `main`. Depois adicione a URL do site em Authentication → URL Configuration, no Supabase.

O passo a passo completo, com cada tela do Supabase, está no **[LEIA-ME.md](LEIA-ME.md)**.

---

## 📁 Estrutura

```
index.html        página pública (enviar carta)
familia.html      área da família (ler cartas)
css/
  base.css        variáveis, pergaminho, botões
  magia.css       círculo mágico, selo, animações
  envio.css       layout da página pública
  familia.css     layout da área da família
js/
  config.js       ← o único arquivo que você precisa editar
  comum.js        utilidades (datas, texto "escrito à tinta")
  musica.js       caixinha de música (Web Audio)
  ceu.js          céu noturno animado
  magia.js        partículas e círculo mágico
  dados.js        Supabase / modo demonstração
  envio.js        lógica da página pública
  familia.js      lógica da área da família
  tv.js           controle remoto (setas + OK) e modo TV
supabase.sql      tabelas, permissões e regras de segurança
```

---

## 🎨 Personalizar

- **Nome da família, limites de texto e volume:** em `js/config.js`.
- **Músicas:** escolha entre as melodias de `js/musica.js` (Noite Feliz, Bate o Sino, Alegria ao Mundo…), ou aponte para MP3 próprios em `assets/musicas/`. Use só arquivos que você tenha direito de usar.
- **Cores e fontes:** ficam nas variáveis no topo de `css/base.css`.

---

## 🤝 Contribua

Sugestões, issues e pull requests são bem-vindos! Algumas ideias:

- novas melodias para a caixinha de música;
- temas para outras datas (aniversário, casamento, Ano Novo);
- tradução para outros idiomas.

Se usar no seu Natal, conte como foi! 🎅

---

Feito com carinho pela Família Gonçalves.
