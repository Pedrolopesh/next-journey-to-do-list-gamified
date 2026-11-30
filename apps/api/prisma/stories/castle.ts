import type { StoryPart } from './types.js';

/**
 * "Castelo": the released parts, in reading order. Each part is one chapter. The text is the
 * author's: it is imported from their document, not edited here.
 */
export const CASTLE_PARTS: readonly StoryPart[] = [
  {
    // Parte 1
    title: 'O baú que respira',
    paragraphs: [
      'A tampa do baú range, a luz entra, e a primeira coisa que você ouve em cem anos é um grito.',
      '— Tá vivo! O tesouro tá vivo!',
      'Uma menina magra de avental, com o cabelo preso num lenço sujo, recua três passos e cai sentada no tapete vermelho. Na mão dela, uma chave de ferro torta. Atrás dela, o salão do trono: enorme, frio, iluminado por candelabros de ferro pendurados no teto, com uma fileira de armaduras vazias montando guarda nas paredes e, no fundo, sobre três degraus de mármore, um trono vazio.',
      'Você conhece esse salão. Você já se ajoelhou na frente desse trono para receber uma espada.',
      'Só que nada no seu corpo está do jeito que você lembra.',
      {
        mage: 'Você não tem corpo. Tem uma chama. Uma chama azul do tamanho de um punho, flutuando dentro do baú, sem pavio nem vela. Quando você tenta mexer a mão, a chama estica de lado. Quando tenta falar, ela crepita. Você se concentra na lembrança das palavras antigas e consegue uma única faísca: uma luzinha que sobe do baú e acende sozinha a vela apagada mais próxima. É o feitiço mais simples que existe, o primeiro que todo aprendiz aprende. Cem anos atrás, você derrubava muralhas.',
        knight:
          'O baú está vazio, a não ser por você, e você não está nele. Você está do lado de fora: dentro de uma das armaduras da parede, a terceira da fileira, enferrujada e torta. Sua alma escorreu do baú para o metal como água para um copo. Você tenta dar um passo, e a armadura inteira range como uma porta velha. O joelho trava. O braço esquerdo cai sozinho. Cem anos atrás, você carregava um escudo do tamanho de uma mesa.',
        necromancer:
          'Você olha para as próprias mãos, e são ossos. Brancos, limpos, presos uns aos outros por um fio de luz verde fraquinho, que pulsa onde antes passavam as veias. Seu esqueleto ficou cem anos dobrado dentro do baú, e sua alma voltou para ele. Você senta, e os ossos estalam. Você estende a mão para a menina, querendo acalmá-la, e ela grita mais alto. Justo. Cem anos atrás, você comandava um exército de mortos. Hoje você mal comanda o próprio dedo.',
        slime:
          'Você é uma gota. Uma gota de cera viva, translúcida e brilhante, do tamanho de uma maçã, no fundo do baú. Não tem braço, não tem perna, não tem rosto. Tem vontade. Você se estica na direção da luz do candelabro, e alguma coisa acontece: um fiozinho de luz desce da vela até você, e seu corpo de cera esquenta e cresce um pouquinho, do tamanho de uma maçã e meia. Você não sabe como sabe, mas sabe: luz é comida. E este castelo tem muita vela.',
      },
      '* * *',
      '— Finalmente — diz uma voz em cima do trono. — Achei que você ia dormir mais cem.',
      'No encosto do trono vazio, pousado como uma gárgula, tem um corvo. Um corvo grande, preto, que é meio transparente: dá para ver o brasão do trono através das asas dele. Os olhos são duas brasas vermelhas. Ele inclina a cabeça de um jeito que você conhece.',
      '— Vesper.',
      'O nome sai de você antes que você saiba que lembra dele. Seu familiar. Seu companheiro de viagem por vinte anos, que dormia no seu ombro e roubava pão dos soldados.',
      '— Ele mesmo. Ainda bonito, ainda espectral. — O corvo desce do trono e pousa na borda do baú. — Desculpa o despertar sem cerimônia. A menina aí abriu o baú por mim. Eu disse que tinha ouro dentro. Pequeno detalhe.',
      'A menina, ainda no chão, olha do corvo para você e de volta para o corvo.',
      '— Você disse que era ouro! Eu tenho dívida de três anos com a cozinha!',
      '— E agora você tem uma lenda. É muito melhor que ouro. — O Vesper vira para você. — Essa é a Lina. Criada, ladra, péssima em guardar segredo. Lina, essa é a Sentinela de Valdória.',
      'A Lina fica branca.',
      '— A Sentinela Traidora?',
      'A palavra cai no salão como uma pedra num poço.',
      '— Traidora? — você repete.',
      'O Vesper suspira, um suspiro teatral de corvo.',
      '— Faz cem anos, Sentinela. Muita coisa mudou. O Rei Sombrio caiu, o reino ficou de pé, o Aldric virou rei. E a história precisava de uma vilã. — Ele aponta com o bico para a parede do fundo, atrás do trono. — Adivinha quem foi escolhido.',
      'Na parede, iluminada pelos candelabros, tem uma tapeçaria enorme. Bordada em fios de ouro e vermelho, mostra um campo de batalha à noite, com um sol negro no céu. No meio, duas figuras. Uma delas, de manto azul, segura uma espada atravessada no peito da outra.',
      'Você reconhece o rosto da figura de manto azul. Aldric. Seu melhor amigo. O menino de quem você cuidou desde os doze anos, que aprendeu a segurar espada com você.',
      'A outra figura, no chão, tem o seu escudo. O seu brasão.',
      'Embaixo, em letras douradas: ALDRIC, O LEAL, DERROTA A SENTINELA TRAIDORA NA NOITE DO ECLIPSE.',
      'Você chega mais perto. E repara num detalhe que o bordador, cem anos atrás, deve ter colocado de propósito. No rosto do Aldric, embaixo do elmo, bordada em fio prateado, escorre uma lágrima.',
      'Você sobe para o Nível 2.',
    ],
  },
  {
    // Parte 2
    title: 'Os escudos da guarda',
    paragraphs: [
      'As botas chegam antes das vozes: passos pesados de ferro no corredor, muitos, vindo rápido.',
      '— Os guardas da ronda — sussurra a Lina, pulando de pé. — Eles ouviram o grito. Meu grito. Ai, eu e minha boca.',
      '— Atrás do trono — diz o Vesper, calmo. — Tem uma porta na terceira pedra da esquerda. O Aldric mandou fazer, para fugir de reunião chata.',
      'Você não lembra dessa porta. Mas, quando a Lina empurra a terceira pedra da esquerda, a parede gira, e um corredor estreito e escuro se abre atrás da tapeçaria. Vocês entram no exato segundo em que as portas do salão se abrem.',
      'Pela fresta, você vê os guardas entrando: seis cavaleiros de armadura prateada, com escudos redondos no braço. No centro de cada escudo, pintado em azul, o brasão do Rei Aldric: uma torre com um olho em cima. Na frente deles, um homem alto, de barba ruiva e capa vermelha, com a mão no cabo da espada.',
      '— Sir Cadmus — cochicha a Lina. — Capitão da Guarda Real. Ele não ri. Nunca. Eu tentei uma vez com uma piada de galinha.',
      'O Sir Cadmus para na frente do baú aberto. Olha para dentro. Fica muito tempo em silêncio.',
      '— Pelo sangue do Rei Aldric — diz ele, por fim, e a voz dele é baixa e dura. — Quem abriu isto vai responder diante da coroa. Fechem o castelo. Ninguém sai. Procurem em cada sala, em cada poço, em cada chaminé. A Sentinela despertou.',
      '— Como ele sabe? — você pergunta.',
      '— A guarda conta essa história pros novatos há cem anos — diz o Vesper. — "Se o baú abrir, a traidora volta." Pequeno detalhe.',
      'O corredor secreto desce em espiral até a ala da guarda, onde o castelo guarda armas e escudos e onde dormem os cavaleiros. A Lina vai na frente com uma vela. O Vesper voa em silêncio, sem bater as asas, sabendo onde vira cada curva antes de vocês chegarem nela.',
      '— Você conhece esse castelo melhor que eu — você diz.',
      '— Tive cem anos pra decorar. — Ele não olha para trás. — Fantasma não tem muito o que fazer.',
      'O corredor termina numa grade. Do outro lado, o salão de armas: braseiros acesos em suportes de ferro, prateleiras cheias de escudos com o brasão da torre e do olho, lanças encostadas na parede. E dois cavaleiros de guarda na única saída.',
      '— Eu distraio — diz a Lina, já tirando o lenço da cabeça. — Eu sei chorar na hora que eu quiser. É meu talento.',
      'Ela chora. Muito bem, aliás. Sai pela grade aos soluços, dizendo que viu um fantasma na cozinha. Um dos guardas vai atrás dela. O outro fica.',
      'E é aí que ele te vê.',
      {
        mage: 'O guarda levanta a lança para a chama azul flutuando na grade. Você não tem mão para lançar feitiço, então lança com a vontade. Os braseiros do salão respondem: as chamas deles se curvam todas na sua direção, como plantas virando para o sol, e você bebe um pouco do fogo de cada uma. Cresce. Ganha um contorno de braço. E solta um sopro de fumaça espessa, cinza, que enche o salão inteiro. O guarda tosse, cego, e vocês passam. Na fumaça, você lembra: era assim que você começava os cercos, cem anos atrás.',
        knight:
          'O guarda avança com a lança, e a sua armadura enferrujada levanta o braço sozinha, por instinto, antes de você pensar. A lança bate no metal e escorrega. Você pega um escudo da prateleira, um dos escudos da torre e do olho, e o peso no braço é a coisa mais certa que você sentiu desde que acordou. Um empurrão, só um, e o guarda vai parar sentado num barril de flechas. O joelho da armadura não range mais. Você sente o metal se ajeitar em volta da sua alma, como uma roupa que finalmente serviu.',
        necromancer:
          'O guarda vê um esqueleto atrás da grade e congela. Você sente, no chão embaixo dos seus pés de osso, um eco: um soldado antigo que morreu nesse salão, há muito tempo, durante um cerco. Você chama, e o eco atende. Uma sombra de cavaleiro sobe do chão, transparente, com armadura de dois séculos atrás, e faz uma reverência para você. Depois vira para o guarda e simplesmente… encara. O guarda larga a lança e sai correndo. O eco te olha, espera uma ordem, e volta para o chão. O primeiro dos seus.',
        slime:
          'O guarda pisa em você. Literalmente: você é uma gota de cera no chão, e a bota dele te achata. Não dói. Você escorre por entre os dedos de ferro da bota, sobe pela canela da armadura e se estica até o braseiro mais próximo, bebendo a luz. Cresce. Do tamanho de um gato. Aí você faz uma coisa que nem sabia que conseguia: encosta no escudo da prateleira e, por um segundo, copia a forma dele. Vira um escudo de cera, redondo e brilhante, com uma torre e um olho desenhados. O guarda olha para baixo, não entende nada e decide que precisa dormir mais.',
      },
      '* * *',
      'Vocês encontram a Lina no pátio de serviço, escondida atrás de um monte de feno, enxugando lágrimas falsas e rindo de verdade.',
      '— Daqui a dez dias — diz ela, ofegante —, é a coroação da princesa Isolde. A bisneta do Rei Aldric. O castelo vai estar cheio de gente de fora. É a melhor hora pra fugir.',
      '— Fugir? — diz o Vesper. — Ou voltar?',
      'Você olha para o castelo. Para as janelas acesas da torre mais alta. Para o brasão da torre e do olho pintado nos escudos da guarda, que cem anos atrás não existia. Pensa na tapeçaria. No seu nome. Na lágrima bordada no rosto do Aldric.',
      'Alguém mentiu. E todo mundo acreditou durante cem anos.',
      '— Dez dias — você diz. — É o tempo que eu tenho pra descobrir o que aconteceu na Noite do Eclipse. E pra devolver meu nome antes de essa coroa sentar na cabeça de alguém.',
      'O Vesper bate as asas sem barulho, satisfeito.',
      '— Era isso que eu queria ouvir.',
      'Você sobe para o Nível 3.',
    ],
  },
  {
    // Parte 3
    title: 'A mesa vazia',
    paragraphs: [
      'O banquete começa com trinta trombetas e um javali inteiro carregado por quatro criados, e ninguém repara em mais um rosto estranho no meio de quinhentos.',
      'É o banquete de abertura das festas da coroação. O grande salão do castelo está iluminado por lustres de velas do tamanho de carroças, pendurados em correntes, com centenas de chamas tremendo no ar quente. Mesas compridas cobertas de toalha branca e de comida: tortas, frutas empilhadas, pães em forma de torre, taças de prata. Nobres de todos os cantos do reino, rindo alto. Músicos num balcão. Cachorros embaixo das mesas, esperando os ossos.',
      'A Lina conseguiu um lugar para você entre os criados que servem o vinho. Disse que você é da família dela, lá do interior. O Vesper ficou do lado de fora, numa janela alta, porque um corvo espectral num banquete chamaria atenção.',
      {
        mage: 'Você já tem forma: nos últimos dias, bebendo a luz das velas do castelo à noite, sua chama azul ganhou braços, pernas, um rosto de fogo frio. Para o banquete, você aprende o segundo feitiço: o véu. É uma ilusão simples, que faz quem olha ver o que espera ver. Os nobres olham para você e veem um criado comum de túnica marrom. Os lustres de velas, porém, inclinam todas as chamas na sua direção quando você passa embaixo. Você pede, em silêncio, que elas parem de te cumprimentar.',
        knight:
          'Uma armadura andando no banquete não seria estranho, a guarda está por toda parte. O problema é que a sua é de cem anos atrás. A Lina passou duas noites esfregando a ferrugem e pintando um brasão da torre e do olho no seu peito com tinta roubada da capela. Você fica de pé na parede, entre dois guardas de verdade, sem se mexer, e ninguém desconfia. Um deles, inclusive, cochicha para você que o javali está seco. Você concorda com um rangido.',
        necromancer:
          'Os ossos são o problema. A Lina resolveu com um manto de criado com capuz, luvas e uma máscara de festa, dessas que os nobres usam nos bailes de coroação. Você serve vinho com as luvas tremendo. Mas descobre uma coisa: no salão tem ecos. Muitos. Soldados, cozinheiros, nobres que morreram no castelo ao longo dos séculos. Eles estão por toda parte, sentados nas mesas sem ninguém ver, e todos viram a cabeça para você quando você entra. Alguns fazem reverência. Eles lembram de você. E nenhum deles te chama de traidora.',
        slime:
          'Você está dentro de um lustre. A Lina te subiu numa cesta de velas novas, e você se espalhou entre elas, bebendo a luz de cem chamas ao mesmo tempo. Está do tamanho de um cachorro grande agora, e mais: tocou tanta coisa nos últimos dias que consegue copiar formas maiores. Uma cadeira. Uma taça. Um rosto. Lá de cima, você vê o salão inteiro, e é lá de cima que você repara na mesa que ninguém usa.',
      },
      '* * *',
      'Tem uma mesa vazia no banquete.',
      'Fica perto da mesa da família real, mas um pouco afastada, num canto. Uma mesa pequena, para uma pessoa só, com toalha branca, um prato de prata, uma taça cheia de vinho e uma cadeira de espaldar alto. Ninguém senta nela. Ninguém nem olha para ela. Os criados servem comida no prato como se alguém fosse comer.',
      'Na mesa principal, a princesa Isolde ergue a taça. Tem uns vinte anos, cabelo escuro preso numa trança simples e um vestido azul sem joia nenhuma, o que, num banquete daqueles, é quase um escândalo. Tem os olhos do Aldric. Você reconhece de longe.',
      '— Ao meu bisavô, o Rei Aldric — diz ela. — E ao amigo ausente.',
      '— Ao amigo ausente — repete o salão inteiro, sem pensar, e todos bebem.',
      'Mais tarde, quando a música fica alta, a princesa passa perto de onde você está. A Lina, que não sabe ficar quieta, pergunta antes que você consiga impedir:',
      '— Alteza, pra quem é aquela mesa?',
      'A princesa Isolde olha para a mesa vazia e sorri um pouco.',
      '— Ninguém sabe. É uma tradição. O Rei Aldric deixou escrito no testamento: em todo banquete deste castelo, uma mesa posta para o amigo ausente. Para sempre. Meu avô achava que era para os soldados mortos na Noite do Eclipse. Meu pai achava que era para alguém que o Aldric amou e perdeu. — Ela dá de ombros. — Eu acho que ele só queria que a gente lembrasse que até um rei tem saudade.',
      'Ela vai embora. Do outro lado do salão, o mordomo-chefe bate um sino, pede silêncio e anuncia, com orgulho, que a coroa da cerimônia já foi escolhida: uma coroa antiga, de pedra escura e ouro, encontrada há poucos dias no subsolo do castelo, num lugar que ninguém sabia que existia. Os nobres aplaudem. Você não.',
      'No fim do banquete, quando o salão esvazia e os criados começam a recolher os pratos, você vai até a mesa vazia.',
      'Passa a mão pela madeira. É a mesma mesa. Tem cem anos de cera de vela e de vinho derramado, mas é a mesma: a mesa da sala de guerra, onde você e o Aldric planejavam as batalhas, debruçados sobre os mapas até de madrugada. Você reconhece a marca de faca no canto, que você fez com as próprias mãos num dia de raiva.',
      'Você levanta a toalha e olha embaixo.',
      'Gravado na madeira, com a ponta de uma faca, em letra torta de quem escreve chorando, tem uma frase que ninguém viu em cem anos:',
      'Para a minha Sentinela. Perdoa-me. — A.',
      'Você sobe para o Nível 4.',
    ],
  },
  {
    // Parte 4
    title: 'A torre do mago',
    paragraphs: [
      'O Vesper para na porta da torre do mago e não entra.',
      '— Cheiro de sálvia — diz ele, encolhendo as asas. — Me dá alergia. Eu espero aqui fora. Pequeno detalhe.',
      'Corvo espectral não tem nariz que funcione. Você sabe disso, e ele sabe que você sabe. Mas sobe a escada em espiral com a Lina mesmo assim, porque a pergunta que não sai da sua cabeça desde o banquete é maior: por que alguém pede perdão para quem acabou de chamar de traidora?',
      'A torre do mago é o lugar mais bagunçado do castelo. Livros empilhados do chão ao teto, formando colunas tortas que parecem prestes a cair. Esferas de vidro flutuando no ar, cada uma com uma luz de cor diferente dentro, girando devagar como planetas. Um caldeirão de cobre borbulhando num canto, soltando um vapor roxo que cheira a canela e a chuva. E, no meio da sala, numa mesa redonda coberta de veludo, uma bola de cristal do tamanho de uma cabeça.',
      '— Não, não, não, aí não — diz uma voz de velho, nervosa, atrás de uma das colunas de livros. — Esse fica do lado do de capa verde. O de capa verde é sensível.',
      'O Mestre Orin aparece de trás da pilha, de camisola de dormir e chapéu pontudo torto, segurando um livro em cada mão. É o homem mais velho que você já viu, com uma barba que vai até a cintura e óculos tão grossos que os olhos parecem dois ovos.',
      'Ele olha para a Lina. Depois olha para você. E derruba os dois livros.',
      {
        mage: '— Essa chama — sussurra o Orin, apontando com o dedo tremendo. — Eu conheço o tom dela. Está descrito no diário da minha tataravó: azul de inverno, com o centro branco. Só uma pessoa no mundo queimava assim. — As esferas da sala começam a girar mais rápido em volta de você. Os livros das pilhas se abrem sozinhos, folheando as páginas, oferecendo feitiços. Você lê três de uma vez, sem querer, e aprende o terceiro: o escudo de chama, uma parede de fogo frio que nada atravessa. Pela primeira vez desde que acordou, você se sente do tamanho que era.',
        knight:
          '— Esse amassado — sussurra o Orin, chegando perto da sua armadura e tocando o metal do ombro. — Eu já vi esse amassado. Num desenho. No diário da minha tataravó, que foi maga do Rei Aldric. — Ele estala os dedos, e uma das armaduras decorativas da torre ganha vida e te ataca com uma espada de treino. Você defende sem pensar, três golpes, e na quarta vez desarma a armadura com um movimento que nenhum guarda do castelo conhece. O Orin bate palmas. Sua armadura, agora, não range mais nada. Está leve, firme. Sua.',
        necromancer:
          '— Esse fio verde — sussurra o Orin, sem coragem de chegar perto. — Só uma pessoa na história de Valdória conseguiu prender a própria alma nos ossos assim. Está no diário da minha tataravó, que foi maga do Rei Aldric. — Enquanto ele fala, você sente os ecos da torre. São magos antigos, dezenas, sentados nas pilhas de livros. Um deles, uma mulher alta de capa cinza, chega perto de você e encosta a mão transparente no seu ombro de osso. É a tataravó do Orin. Ela sorri. E se junta aos seus ecos.',
        slime:
          '— Essa luz — sussurra o Orin, ajoelhando no chão para olhar de perto a gota brilhante do tamanho de um cachorro que se arrasta até ele. — Esse tom de luz está descrito no diário da minha tataravó. Era a cor da alma da Sentinela. — As esferas flutuantes da sala descem uma por uma na sua direção, oferecendo a luz delas. Você bebe de três e cresce do tamanho de uma pessoa. Toca a mão do Orin, por curiosidade, e de repente sabe copiar uma forma humana: dois braços, duas pernas, um rosto. Ainda translúcido. Ainda de cera. Mas um rosto. O seu.',
      },
      '* * *',
      'O Mestre Orin sentou numa pilha de livros, porque as pernas não seguravam mais.',
      '— A Sentinela — diz ele. — A verdadeira. Minha família guarda um segredo há cem anos, de mãe para filha, de mestre para aprendiz. Que o baú do salão do trono nunca pode ser aberto. Nunca. Nem que o reino esteja caindo.',
      '— Por quê?',
      '— Porque dentro dele não tinha só você. — O Orin tira os óculos e limpa na camisola, nervoso. — O diário não diz o quê. Minha tataravó só escreveu que era uma coisa que nunca deveria ver a luz do sol de novo. E que o Rei Aldric chorou por três dias depois de selar o baú.',
      '— A tapeçaria diz que eu traí o reino.',
      '— A tapeçaria foi feita por ordem do próprio Rei Aldric. Um mês depois da Noite do Eclipse. — O Orin coloca os óculos de volta. — Minha tataravó escreveu que o rei disse: "Ninguém vai querer abrir o baú de uma traidora."',
      'A Lina, que estava quieta havia um tempo recorde, solta o ar.',
      '— Ele mentiu pra proteger você. Ou pra proteger todo mundo de você.',
      '— A bola de cristal pode mostrar — diz o Orin, olhando para a mesa de veludo. — A Noite do Eclipse. O que realmente aconteceu. Ela mostra o passado para quem estava lá. Mas antes…',
      'Ele para. Olha para a janela, para baixo, para a porta da torre, onde uma sombra de corvo espera pousada no parapeito, com os olhos de brasa virados para cima.',
      'O Orin baixa a voz até quase não dar para ouvir.',
      '— Esse corvo que anda com você, Sentinela. Ele está no diário também. Ele estava lá na Noite do Eclipse.',
      'Você sobe para o Nível 5.',
    ],
  },
  {
    // Parte 5
    title: 'A Noite do Eclipse',
    paragraphs: [
      'A bola de cristal fica preta quando você encosta nela, e depois você não está mais na torre.',
      'Está num campo de batalha. A grama queimada, o céu sem estrelas e, no alto, um sol negro: o eclipse que durou uma noite inteira, cem anos atrás. O cheiro de fumaça e de ferro. Os gritos. Você está vendo tudo de fora, como um fantasma, e ao mesmo tempo sente tudo de dentro, como se estivesse vivendo de novo.',
      'No meio do campo, o Rei Sombrio está de joelhos.',
      'É uma figura enorme, feita de sombra e de armadura negra, com uma coroa de pedra escura e ouro na cabeça. E na frente dele, de escudo erguido, com o manto rasgado e o rosto sujo de terra, está você. Você de cem anos atrás, no auge da força, a Sentinela de Valdória.',
      {
        mage: 'Você de cem anos atrás ergue as duas mãos, e o céu inteiro responde: uma coluna de fogo azul desce do eclipse como um raio e atravessa o Rei Sombrio de cima a baixo. A armadura dele racha. A sombra escorre. Você, na torre, lembra o nome do feitiço, e a lembrança volta para o seu corpo de chama como um gole de água depois de um dia no deserto.',
        knight:
          'Você de cem anos atrás avança com o escudo na frente, recebe três golpes da espada negra sem recuar um passo e, no quarto, bate com o escudo no peito do Rei Sombrio com tanta força que o som ecoa pelo vale inteiro. A armadura dele racha. Você, na torre, sente o golpe nos braços de metal, e a lembrança do movimento volta para sempre.',
        necromancer:
          'Você de cem anos atrás ergue o cajado de osso, e o campo de batalha se levanta. Os soldados mortos daquela noite, dos dois lados, se erguem como ecos de luz verde e cercam o Rei Sombrio. Mas não atacam com raiva. Atacam com uma calma triste, como quem cumpre uma última ordem. Você, na torre, sente o peso de cada um deles, e entende que nunca os mandou lutar: eles escolheram.',
        slime:
          'Isso você não lembrava: antes de ser uma gota de cera, você era uma pessoa. A pessoa de cem anos atrás, na visão, tem o seu rosto, o rosto que você copiou na torre do mago. E luta com uma luz que sai do próprio peito, a mesma luz que hoje você bebe das velas. Ela atravessa o Rei Sombrio, que racha como vidro. Você, na torre, entende por que renasceu assim: a sua alma era luz. E luz sem corpo procura o que conseguir para se segurar.',
      },
      '* * *',
      'O Rei Sombrio cai. A armadura negra se desfaz em fumaça. Só sobra, no chão queimado, a coroa de pedra escura e ouro.',
      'Você de cem anos atrás se abaixa para pegá-la.',
      '— Não toca! — grita alguém. É o Aldric, correndo pelo campo, jovem, de manto azul, sem barba.',
      'Mas você já tocou. Para destruí-la, você pensou. Para levar ela até a forja do castelo e derreter. E no momento em que seus dedos fecham na pedra escura, a coroa fala.',
      'Não com voz. Com vontade. Uma vontade enorme, fria, que entra pela sua mão e sobe pelo braço. Põe. Só um instante. Você derrotou ele. É sua por direito.',
      'E no seu ombro, na visão, pousado como sempre, está o Vesper. Corvo de carne e pena, não espectral. Os olhos dele estão vermelhos como brasa.',
      '— Põe — sussurra ele no seu ouvido. — Você seria tão maior que ele.',
      'Você de cem anos atrás não põe. Mas também não consegue soltar. A sombra da coroa começa a subir pelo seu braço, escura, devagar, como água suja subindo num pano.',
      'O Aldric chega e para na sua frente, com a espada na mão, sem saber o que fazer.',
      '— Aldric — diz você de cem anos atrás, com a voz já mudando, ficando mais grave, mais fria. — Me escuta. Ela não solta. Daqui a pouco eu não vou ser mais eu. Vou ser ele.',
      '— A gente dá um jeito. O mago…',
      '— Não tem tempo. — Você olha para ele, e a visão te mostra o seu próprio rosto, cem anos atrás, pedindo. — Faz o que eu te ensinei. Protege o reino. Mesmo de mim.',
      'O Aldric chora. Está chorando do mesmo jeito que na tapeçaria, com a lágrima escorrendo embaixo do elmo. E levanta a espada.',
      'A visão fica branca.',
      'Depois mostra a capela do castelo. A maga de capa cinza, a tataravó do Orin, desenhando círculos de luz no chão em volta de um baú de madeira escura. Dentro do baú, você e a coroa. E o Aldric, de pé ao lado, com o rosto destruído, dizendo para ninguém:',
      '— Ninguém vai querer abrir o baú de uma traidora.',
      'A bola de cristal solta a sua mão.',
      'Você está de volta na torre, no chão, com a Lina ajoelhada do seu lado e o Orin segurando a respiração. Ninguém fala nada. Não precisa.',
      'Ninguém te traiu. Você pediu para morrer. E o seu melhor amigo carregou isso, e carregou a sua má fama, para o resto da vida, só para ninguém nunca mais tocar naquela coroa.',
      'Você levanta e desce a escada da torre correndo. Passa pela porta, onde não tem mais corvo nenhum pousado no parapeito. Atravessa o castelo até o salão do trono e para na frente do baú, ainda aberto, do jeito que a Lina deixou na primeira noite.',
      'Por dentro da tampa, gravado na madeira, tem um olho. O mesmo olho que aparece em cima da torre no brasão do Aldric.',
      'O baú está vazio.',
      'Na primeira noite, quando a tampa abriu, não foi só você que saiu dele.',
      'Você sobe para o Nível 6.',
    ],
  },
];
