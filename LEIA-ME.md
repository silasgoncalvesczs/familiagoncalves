# Correio de Natal · Família Gonçalves

Um site para amigos e parentes deixarem mensagens de Natal para a família.

- **`index.html` (público):** a pessoa escreve a mensagem. Ela é enrolada num pergaminho, selada com cera e sai voando dentro de um círculo mágico. Depois, cada pessoa vê **só as mensagens que ela mesma enviou**, e se a família já leu.
- **`familia.html` (restrito):** a família entra com um link mágico enviado por e-mail e lê **todas** as mensagens. Cada troca de mensagem tem a transição mágica (o pergaminho vira poeira dourada e o próximo se desenrola) e toca uma música natalina. Dá para marcar como lida ou não lida, filtrar (Não lidas / Lidas / Todas), reler e apagar. Mensagens novas chegam na hora, com aviso.

Atalhos na área da família: **← →** navegam · **L** marca/desmarca como lida · **M** liga/desliga a música.

## Estrutura

```
index.html          página pública (enviar)
familia.html        área da família (ler)
supabase.sql        banco de dados + regras de segurança (cole no Supabase)
css/
  base.css          cores, fontes, botões, pergaminho
  magia.css         círculo mágico, selo de cera, animações
  envio.css         layout da página pública
  familia.css       layout da área da família
js/
  config.js         ← EDITE AQUI: nome da família, Supabase, músicas
  comum.js          utilidades das duas páginas
  dados.js          salvar/ler mensagens (Supabase ou modo demonstração)
  musica.js         caixinha de música + canções natalinas
  ceu.js            céu noturno com neve (fundo)
  magia.js          faíscas douradas e círculo mágico
  envio.js          lógica da página pública
  familia.js        lógica da área da família
assets/
  icone.svg         ícone da aba
  musicas/          seus MP3 (opcional)
_original/          cartão 3D antigo (não é publicado, está no .gitignore)
```

## 1. Testar no computador (modo demonstração)

Sem configurar nada, o site já funciona em **modo demonstração**: as mensagens ficam guardadas só no seu navegador.

No VS Code, instale a extensão **Live Preview** (Microsoft), clique com o botão direito em `index.html` e escolha **Show Preview**. Envie algumas mensagens e depois abra `familia.html` no mesmo navegador.

## 2. Criar o banco de dados (Supabase, gratuito)

1. Crie uma conta em <https://supabase.com> e clique em **New project**. Escolha a região **South America (São Paulo)** e anote a senha do banco, mesmo que não vá usá-la aqui.
2. **Banco e segurança:** menu *SQL Editor > New query*. Cole todo o conteúdo de [`supabase.sql`](supabase.sql), **troque `SEU_EMAIL@gmail.com` pelo seu e-mail** (e acrescente outros familiares, se quiser) e clique em **Run**.
   - Para incluir mais alguém depois: *Table Editor > familia > Insert row*, com o e-mail da pessoa.
3. **Login dos visitantes:** *Authentication > Sign In / Providers* (ou *Settings*). Ative **Allow anonymous sign-ins**. A pessoa que envia não precisa criar conta.
4. **Login da família:** o provedor **Email** já vem ativado. É ele que envia o link mágico.
5. **Endereço do site:** *Authentication > URL Configuration*:
   - **Site URL:** `https://silasgoncalvesczs.github.io/familiagoncalves/`
   - **Redirect URLs:** adicione `https://silasgoncalvesczs.github.io/familiagoncalves/familia.html`. Para testar no computador, adicione também o endereço do Live Preview, por exemplo `http://127.0.0.1:3000/familia.html`.
6. **Chaves:** *Project Settings > API* (ou *Data API / API Keys*). Copie a **Project URL** e a chave **anon / publishable** para `js/config.js`, no campo `supabase`.

> A chave `anon` pode ficar pública no código. Quem protege as mensagens são as regras (RLS) criadas pelo `supabase.sql`. **Nunca** coloque a chave `service_role` / `secret` no site.

## 3. Publicar no GitHub Pages

1. Crie um repositório no GitHub (por exemplo, `natal-goncalves`) e envie os arquivos:
   ```bash
   git init
   git add .
   git commit -m "Correio de Natal"
   git branch -M main
   git remote add origin https://github.com/SEU-USUARIO/natal-goncalves.git
   git push -u origin main
   ```
2. No repositório: *Settings > Pages > Source: Deploy from a branch*, depois *Branch: `main` / `(root)`* e **Save**.
3. Em 1 ou 2 minutos o site estará em:
   - Público: `https://SEU-USUARIO.github.io/natal-goncalves/`
   - Família: `https://SEU-USUARIO.github.io/natal-goncalves/familia.html`

Compartilhe só o primeiro link. O segundo pode até ser aberto por outras pessoas, mas quem não está na tabela `familia` não consegue ler nada.

## Como a família entra

1. Abra `familia.html`, digite seu e-mail e clique em **Enviar link**.
2. Abra o e-mail **no mesmo aparelho** e clique no link. Você volta logado e fica logado nesse navegador até clicar em **Sair**.

O plano gratuito do Supabase envia poucos e-mails por hora (cerca de 2 a 4). Se aparecer "Muitas tentativas", espere um pouco. Para um limite maior, configure um SMTP próprio em *Authentication > Emails > SMTP Settings*.

## Personalizar

- **Nome da família, limites de texto, volume:** `js/config.js`.
- **Músicas:** a lista `musicas` em `js/config.js`. Já vêm 5 canções de domínio público (Noite Feliz, Bate o Sino, Desejamos Feliz Natal, Enfeitem os Salões, Alegria ao Mundo). Para usar MP3 próprios, veja `assets/musicas/LEIA-ME.md`.
- **Cores e fontes:** variáveis no começo de `css/base.css`.
- **Textos das páginas:** direto em `index.html` e `familia.html`.
- **Limites de caracteres:** se mudar, mude também os `check` em `supabase.sql` e rode o trecho de novo.

## Observações

- O plano gratuito do Supabase aguenta com folga o volume de mensagens de uma família. Projetos gratuitos **pausam após 7 dias sem uso**: se o site ficar parado, entre no painel e clique em *Restore*. Durante o Natal, com mensagens chegando, ele fica ativo.
- Contra spam: cada mensagem tem limite de tamanho, o Supabase limita logins anônimos por IP e só a família pode ler. Para spam que passar, use o botão **Apagar**. Não ative o CAPTCHA do Supabase sem adaptar o código: o envio pararia de funcionar.
- As animações respeitam a opção "reduzir movimento" do sistema.
