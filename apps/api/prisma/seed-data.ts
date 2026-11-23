import { ACHIEVEMENT_CATALOG } from '@nextjourney/contracts';

/**
 * Versioned story content: one per banner scene (slug = scene id), 5 chapters
 * each. A full EXP bar completes a chapter of the active story. Optional third item of a chapter: the
 * hook that leads to the next one. Only `beach` has the final script so far; the other stories still
 * have short provisional texts without a hook. No content typed straight into the production database.
 */
export const STORIES = [
  {
    slug: 'beach',
    name: 'Praia',
    themeColor: '#0ea5e9',
    description: 'Sol, areia e mar: uma viagem tranquila em que cada passo deixa o dia mais leve.',
    chapters: [
      [
        'A chegada',
        'O mar aparece no fim da trilha, azul de um jeito que você já tinha esquecido. Você tira os sapatos e a areia morna sobe pelos pés. Tem pouca gente: um senhor consertando uma rede, duas crianças atrás de uma bola. Ninguém pergunta de onde você vem. Você senta, respira fundo e percebe que chegou até aqui sem pressa nenhuma, um passo de cada vez. Hoje, basta isso.',
        'Na ponta da praia, uma canga vermelha balança no vento. Parece que alguém a deixou ali de propósito.',
      ],
      [
        'A canga vermelha',
        'A canga está presa entre uma cadeira e um cooler esquecido. Dona nenhuma por perto, só um bilhete na areia: "Pode usar. Só devolve o lugar bonito." Você estende o tecido, ajeita o canto contra o vento e, pela primeira vez em dias, tudo parece no lugar. Um cantinho seu, pequeno e firme. É assim que se recomeça: arrumando um pedaço de cada vez.',
        'Lá longe, um barco pequeno cruza o mar bem devagar. Alguém a bordo parece estar acenando para você.',
      ],
      [
        'O barco no horizonte',
        'O barco corta o mar tão devagar que dá para ver cada onda que ele atravessa. Uma pessoa no convés levanta o braço e acena. Você hesita, olha para os lados e acena de volta. O grito que vem de lá o vento desmancha, mas o sorriso chega inteiro. Seguir em frente também é isso: saber que, mesmo longe, tem gente no mesmo mar.',
        'O sol começa a descer. Na areia, alguém empilha gravetos e risca um fósforo. A noite vai pedir fogo.',
      ],
      [
        'A fogueira',
        'O sol desce vermelho e a primeira fogueira da noite acende. As faíscas sobem como se quisessem alcançar estrelas que ainda nem apareceram. Alguém passa um cobertor, alguém divide milho assado. A conversa vai ficando longa, sem assunto certo, e você ri de algo de que nem lembra mais. Cada hábito pequeno que você cumpriu foi um graveto jogado nesse fogo.',
        'No fim da noite, o barulho do mar muda. A água está subindo mais rápido do que deveria.',
      ],
      [
        'A maré alta',
        'A água sobe e a trilha por onde você veio some debaixo da espuma. Você pensa em recuar, mas a canga, a fogueira e o barco te trouxeram até aqui. Respira. A maré sobe, e também desce: o que parecia o fim da estrada era só o mar tomando fôlego. Quando a água volta, a areia está nova, lisa, sem uma única pegada. Tudo por escrever.',
        'Do outro lado da praia, uma trilha desconhecida se abre entre os pinheiros. A próxima jornada espera por você.',
      ],
    ],
  },
  {
    slug: 'rooftop',
    name: 'Cidade',
    themeColor: '#6366f1',
    description:
      'Avenidas, luzes e o rio ao fundo: a rotina de quem constrói a vida na cidade grande.',
    chapters: [
      [
        'A primeira avenida',
        'Você sai de casa cedo. A cidade acorda junto, e o ponto de ônibus já tem fila.',
      ],
      [
        'O prédio mais alto',
        'Da calçada, a torre com a luz vermelha parece alta demais. Hoje você olha para cima.',
      ],
      [
        'A hora do rush',
        'Carros nos dois sentidos, pressa em todo canto. Você segue no seu passo.',
      ],
      ['As luzes da noite', 'As janelas acendem uma a uma. Cada uma guarda uma rotina como a sua.'],
      [
        'O rio da cidade',
        'No fim da avenida, o rio reflete tudo. Dali, a cidade inteira cabe no olhar.',
      ],
    ],
  },
  {
    slug: 'zombie',
    name: 'Apocalipse zumbi',
    themeColor: '#84cc16',
    description:
      'Deserto, uma base militar sitiada e uma estrada vazia: seguir adiante é sobreviver.',
    chapters: [
      [
        'A estrada vazia',
        'O deserto é silêncio e poeira. Na linha do horizonte, uma base com luzes acesas.',
      ],
      [
        'A cerca elétrica',
        'Os zumbis se encostam na cerca e não passam. Você passa longe, sem olhar para trás.',
      ],
      ['O helicóptero', 'Um helicóptero faz a ronda. Alguém ainda está vivo e vigiando.'],
      ['A noite no deserto', 'Sem lua e sem pressa, você caminha guiado pelo refletor da torre.'],
      [
        'O ponto de resgate',
        'Depois de tanta estrada, o ponto de resgate aparece. A jornada continua, agora acompanhada.',
      ],
    ],
  },
  {
    slug: 'castle',
    name: 'Castelo',
    themeColor: '#dc2626',
    description:
      'Salões de pedra, tapete real e cavaleiros de guarda: uma corte que testa a sua constância.',
    chapters: [
      [
        'O portão do castelo',
        'Os guardas abrem passagem. O tapete vermelho se estende por todo o salão.',
      ],
      ['Os cavaleiros', 'Lanças, escudos e espadas enfileirados. Todos observam, nenhum se move.'],
      ['A sala das armas', 'Espadas na parede contam batalhas antigas. Você aprende com cada uma.'],
      [
        'O baú esquecido',
        'Num canto do corredor, um baú guarda algo que só aparece para quem insiste.',
      ],
      [
        'O salão sem trono',
        'O trono está vazio, e o caminho segue. Quem governa é quem não desiste.',
      ],
    ],
  },
  {
    slug: 'paradise',
    name: 'Floresta',
    themeColor: '#16a34a',
    description:
      'Campos floridos, pinheiros e uma casa ao lado do lago: o caminho mais calmo da jornada.',
    chapters: [
      [
        'A trilha entre os pinheiros',
        'As árvores se abrem num campo cheio de flores. A trilha é de terra batida.',
      ],
      [
        'A casa do lago',
        'Uma casa de madeira, fumaça na chaminé e um lago com lótus. Vale a pausa.',
      ],
      ['O arco-íris', 'A chuva passou e o céu pintou um arco-íris por cima das montanhas.'],
      [
        'A noite dos vaga-lumes',
        'Quando escurece, a floresta se enche de pequenas luzes que guiam o caminho.',
      ],
      [
        'O campo aberto',
        'Passadas as árvores, o campo se abre inteiro. Hora de escolher o próximo destino.',
      ],
    ],
  },
  {
    slug: 'hell',
    name: 'Inferno',
    themeColor: '#f97316',
    description:
      'Rios de lava, vulcões e ossos pelo caminho: a prova mais difícil, para quem aguenta o calor.',
    chapters: [
      ['O portão de brasas', 'O ar queima e o chão racha. Mesmo assim, o primeiro passo é seu.'],
      ['O rio de lava', 'A lava corre ao fundo e de vez em quando um gêiser corta o céu.'],
      ['Os ossos do caminho', 'Caveiras, costelas e tridentes marcam quem desistiu. Você segue.'],
      ['O vulcão', 'A montanha cospe fumaça e fogo, e o caminho passa bem rente a ela.'],
      ['O fim das brasas', 'O calor cede. Atrás de você, só cinzas; à frente, o próximo mundo.'],
    ],
  },
] as const;

export const ACHIEVEMENTS = ACHIEVEMENT_CATALOG.map((achievement, position) => ({
  slug: achievement.slug,
  name: achievement.name,
  description: achievement.description,
  trail: achievement.trail,
  tier: achievement.tier,
  glyph: achievement.glyph,
  secret: 'secret' in achievement,
  position,
}));
