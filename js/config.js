/* =====================================================================
   CONFIGURAÇÃO DO CORREIO DE NATAL
   Edite aqui, salve e recarregue a página.
   ===================================================================== */
window.NATAL = {
  // Nome que aparece nas páginas e no círculo mágico
  familia: "Gonçalves",

  // Cole aqui os dados do seu projeto Supabase
  // (Painel do Supabase > Project Settings > API: "Project URL" e a chave "anon public").
  // Enquanto url estiver vazio, o site roda em MODO DEMONSTRAÇÃO:
  // as mensagens ficam só no navegador, bom para testar no seu computador.
  supabase: {
    url: "",       // ex.: "https://abcdefgh.supabase.co"
    chaveAnon: "", // a chave "anon" / "publishable" (pode ficar pública; quem protege é o supabase.sql)
  },

  // Tamanho máximo dos campos (mantenha igual ao supabase.sql)
  limites: { nome: 60, texto: 1000 },

  // Volume da música (0 a 1)
  volume: 0.55,

  // Playlist da área da família. Cada troca de mensagem toca a próxima.
  //  - { titulo, melodia }  -> caixinha de música gerada pelo navegador (já incluídas, domínio público)
  //  - { titulo, arquivo }  -> seu próprio MP3 em assets/musicas/ (use só músicas que você pode publicar)
  musicas: [
    { titulo: "Noite Feliz", melodia: "noiteFeliz" },
    { titulo: "Bate o Sino", melodia: "bateOSino" },
    { titulo: "Desejamos Feliz Natal", melodia: "desejamos" },
    { titulo: "Enfeitem os Salões", melodia: "enfeitem" },
    { titulo: "Alegria ao Mundo", melodia: "alegria" },
    // { titulo: "Minha música", arquivo: "assets/musicas/minha-musica.mp3" },
  ],
};
