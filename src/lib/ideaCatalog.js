/** Catálogo local de ideias de encontro (PT-BR). Mesma ideia para os dois no mesmo dia. */
const I = (title, label, icon, indoor, budget, why) => ({ title, label, icon, indoor, budget, why });

export const IDEAS = [
  I('Filme e cobertor', 'um filme de cobertor', 'film-outline', true, 'zero', 'Sofá, pipoca e a gente colado.'),
  I(
    'Pizza em casa',
    'uma pizza em casa',
    'pizza-outline',
    true,
    'baixo',
    'Massa pronta, cobertura à escolha de vocês.'
  ),
  I(
    'Jantar à luz de vela',
    'um jantar à luz de vela',
    'wine-outline',
    true,
    'medio',
    'Luz baixa deixa qualquer prato mais bonito.'
  ),
  I('Café da tarde juntos', 'um café da tarde', 'cafe-outline', true, 'baixo', 'Pausa pequena, conversa grande.'),
  I(
    'Cozinhar uma receita nova',
    'cozinhar uma receita nova',
    'restaurant-outline',
    true,
    'baixo',
    'Errar junto na cozinha é metade da graça.'
  ),
  I(
    'Jogo de tabuleiro',
    'um jogo de tabuleiro',
    'dice-outline',
    true,
    'zero',
    'Competir de brincadeira também é carinho.'
  ),
  I(
    'Playlist e dança na sala',
    'dançar na sala',
    'musical-notes-outline',
    true,
    'zero',
    'Ninguém está vendo, só vocês dois.'
  ),
  I(
    'Livraria e chocolate quente',
    'uma livraria e chocolate quente',
    'book-outline',
    true,
    'baixo',
    'Escolher um livro um para o outro.'
  ),
  I(
    'Museu ou exposição',
    'um museu ou exposição',
    'color-palette-outline',
    true,
    'baixo',
    'Arte rende conversa por dias.'
  ),
  I('Maratona de série', 'uma maratona de série', 'tv-outline', true, 'zero', 'Só mais um episódio, prometido.'),
  I('Massagem de casal', 'uma noite de massagem', 'heart-outline', true, 'zero', 'Cuidar do outro sem pressa.'),
  I(
    'Noite de spa em casa',
    'uma noite de spa em casa',
    'sparkles-outline',
    true,
    'baixo',
    'Máscara, vela e silêncio gostoso.'
  ),
  I('Fondue em casa', 'um fondue em casa', 'flame-outline', true, 'medio', 'Dividir o mesmo pote é bem romântico.'),
  I(
    'Karaokê em casa',
    'um karaokê em casa',
    'mic-outline',
    true,
    'zero',
    'Desafinar junto vale mais que acertar sozinho.'
  ),
  I(
    'Quebra-cabeça a dois',
    'um quebra-cabeça',
    'extension-puzzle-outline',
    true,
    'baixo',
    'Peça por peça, sem relógio.'
  ),
  I(
    'Cartas para o futuro',
    'escrever cartas um para o outro',
    'mail-outline',
    true,
    'zero',
    'Palavras guardadas para abrir daqui a um ano.'
  ),
  I('Álbum de fotos', 'rever fotos antigas', 'images-outline', true, 'zero', 'Lembrar como tudo começou.'),
  I('Acampar na sala', 'acampar na sala', 'bonfire-outline', true, 'zero', 'Colchão no chão, lanterna e histórias.'),
  I('Aula de culinária', 'uma aula de culinária', 'school-outline', true, 'medio', 'Aprender algo novo lado a lado.'),
  I('Cinema', 'ir ao cinema', 'videocam-outline', true, 'medio', 'Escuro, pipoca e mão dada.'),
  I('Teatro ou show', 'um teatro ou show', 'ticket-outline', true, 'medio', 'Uma noite diferente para lembrar.'),
  I(
    'Videogame cooperativo',
    'jogar videogame juntos',
    'game-controller-outline',
    true,
    'zero',
    'Time perfeito, sem brigar pelo controle.'
  ),
  I('Brunch caprichado', 'um brunch caprichado', 'egg-outline', true, 'baixo', 'Manhã lenta com mesa farta.'),
  I(
    'Degustação de vinhos',
    'uma degustação de vinhos',
    'wine-outline',
    true,
    'medio',
    'Descobrir o favorito dos dois.'
  ),
  I(
    'Fazer bolo juntos',
    'fazer um bolo juntos',
    'nutrition-outline',
    true,
    'baixo',
    'Cheirinho bom e farinha no nariz.'
  ),
  I('Banho de banheira', 'um banho de banheira', 'water-outline', true, 'zero', 'Água quente, luz baixa e calma.'),
  I(
    'Decorar o cantinho',
    'decorar o cantinho de vocês',
    'home-outline',
    true,
    'baixo',
    'Deixar a casa com a cara dos dois.'
  ),
  I(
    'Planejar a próxima viagem',
    'planejar a próxima viagem',
    'airplane-outline',
    true,
    'zero',
    'Sonhar juntos já é metade do passeio.'
  ),
  I(
    'Perguntas para se conhecer',
    'um jogo de perguntas',
    'chatbubbles-outline',
    true,
    'zero',
    'Sempre dá para descobrir algo novo.'
  ),
  I('Pintura a dois', 'pintar juntos', 'brush-outline', true, 'baixo', 'Resultado torto, memória perfeita.'),
  I(
    'Passeio no golden hour',
    'um passeio no golden hour',
    'sunny-outline',
    false,
    'zero',
    'A luz dourada melhora tudo, até a gente.'
  ),
  I('Parque ou praça', 'um passeio no parque', 'leaf-outline', false, 'zero', 'Ar livre e tempo sem pressa.'),
  I('Sorvete na rua', 'um sorvete na rua', 'ice-cream-outline', false, 'baixo', 'Doce simples, sorriso garantido.'),
  I(
    'Almoço ao ar livre',
    'um almoço ao ar livre',
    'restaurant-outline',
    false,
    'medio',
    'Mesa na calçada e domingo no ar.'
  ),
  I('Caminhada leve', 'uma caminhada leve', 'walk-outline', false, 'zero', 'Papo solto no ritmo de vocês.'),
  I('Piquenique', 'um piquenique', 'basket-outline', false, 'baixo', 'Toalha no gramado e cestinha cheia.'),
  I(
    'Pôr do sol com vista',
    'ver o pôr do sol',
    'partly-sunny-outline',
    false,
    'zero',
    'Um dia fechando bonito ao lado de quem importa.'
  ),
  I(
    'Passeio de bicicleta',
    'um passeio de bicicleta',
    'bicycle-outline',
    false,
    'baixo',
    'Pedalar lado a lado, sem destino.'
  ),
  I('Feira de rua', 'uma feira de rua', 'storefront-outline', false, 'baixo', 'Provar de tudo, comprar pouco.'),
  I(
    'Pastel na feira',
    'um pastel de feira',
    'fast-food-outline',
    false,
    'baixo',
    'Clássico paulistano com caldo de cana.'
  ),
  I('Bar de esquina', 'um bar de esquina', 'beer-outline', false, 'medio', 'Petisco, cerveja gelada e boa conversa.'),
  I('Ver estrelas', 'ver as estrelas', 'moon-outline', false, 'zero', 'Deitar na grama e achar constelação.'),
  I(
    'Mirante da cidade',
    'um mirante da cidade',
    'business-outline',
    false,
    'zero',
    'A cidade inteira acesa, só para os dois.'
  ),
  I('Passeio sem destino', 'um passeio sem destino', 'car-outline', false, 'baixo', 'Estrada, música e janela aberta.'),
  I('Mercado municipal', 'o mercadão', 'cart-outline', false, 'medio', 'Sanduíche de mortadela e pastel de bacalhau.'),
  I(
    'Dia de fotos pela cidade',
    'um dia de fotos pela cidade',
    'camera-outline',
    false,
    'zero',
    'Cada um fotografa o que o outro nem viu.'
  ),
  I('Bairro novo', 'explorar um bairro novo', 'compass-outline', false, 'zero', 'Virar a esquina sem mapa.'),
  I('Exposição ao ar livre', 'uma exposição ao ar livre', 'flower-outline', false, 'zero', 'Cultura com céu aberto.'),
  I('Jardim botânico', 'um jardim botânico', 'rose-outline', false, 'baixo', 'Verde, sombra e silêncio bom.'),
  I('Sebo de livros', 'um sebo de livros', 'library-outline', false, 'baixo', 'Garimpar uma dedicatória esquecida.'),
  I('Aula de dança', 'uma aula de dança', 'body-outline', false, 'medio', 'Pisar no pé também é aprender.'),
  I('Patins ou skate', 'andar de patins', 'footsteps-outline', false, 'baixo', 'Cair rindo vale mais que andar certo.'),
  I('Café especial', 'um café especial', 'cafe-outline', false, 'baixo', 'Um café bom e uma mesa na janela.'),
  I(
    'Jantar num lugar novo',
    'um jantar num lugar novo',
    'restaurant-outline',
    false,
    'medio',
    'Experimentar o que nunca pediram.'
  ),
  I(
    'Show ao ar livre',
    'um show ao ar livre',
    'musical-note-outline',
    false,
    'zero',
    'Música ao vivo no meio do povo.'
  ),
  I(
    'Festival de comida',
    'um festival de comida',
    'nutrition-outline',
    false,
    'medio',
    'Dividir porções e provar de tudo.'
  ),
  I('Brinde na varanda', 'um brinde na varanda', 'wine-outline', false, 'baixo', 'Duas taças e o céu de fundo.'),
  I('Pé na areia', 'um pé na areia', 'umbrella-outline', false, 'zero', 'Se tiver mar por perto, vale a viagem.'),
  I(
    'Mini viagem de um dia',
    'uma mini viagem de um dia',
    'map-outline',
    false,
    'medio',
    'Ir e voltar com histórias novas.'
  ),
  I('Trilha curta', 'uma trilha curta', 'trail-sign-outline', false, 'zero', 'Cansar um pouco e rir muito.'),
];

const ISO_RE = /^\d{4}-\d{2}-\d{2}$/;

function dayNumber(iso) {
  const [y, m, d] = String(iso).split('-').map(Number);
  return Math.floor(Date.UTC(y, m - 1, d) / 86400000);
}

const gcd = (a, b) => (b ? gcd(b, a % b) : a);

/**
 * Determinística por data ISO. Passo coprimo ao tamanho do pool: dias seguidos nunca repetem
 * (desde que o filtro indoor seja o mesmo nos dois dias).
 */
export function pickIdea(iso, { indoorOnly = false } = {}) {
  const day = ISO_RE.test(String(iso)) ? dayNumber(iso) : 0;
  const pool = indoorOnly ? IDEAS.filter((idea) => idea.indoor) : IDEAS;
  let step = 7;
  while (gcd(step, pool.length) !== 1) step += 2;
  return pool[(((day * step) % pool.length) + pool.length) % pool.length];
}
