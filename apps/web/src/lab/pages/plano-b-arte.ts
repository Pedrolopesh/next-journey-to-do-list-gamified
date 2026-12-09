import { h, panel } from '../dom';
import type { LabPage } from '../page';

const list = (...items: string[]): HTMLElement =>
  h('ul', '', ...items.map((item) => h('li', '', item)));

const PROMPT =
  'Pixel art de jogo de plataforma 16-bit, cores vivas e saturadas, céu azul com nuvens, ' +
  'ilhas flutuantes com grama e pedra, castelo ao fundo, cachoeira, ponte de madeira, árvores ' +
  'cheias, contornos escuros e sombreado em blocos. Personagem pequeno de perfil, com mochila, ' +
  'andando para a direita. Sem texto, sem logotipos e sem interface.';

/** Fallback art direction, kept in case the current asset packs ever become a problem. */
export const artFallbackPage: LabPage = {
  id: 'plano-b-arte',
  label: 'Plano B de arte (IA)',
  mount(host) {
    const prompt = h('pre', '', PROMPT);
    prompt.style.whiteSpace = 'pre-wrap';
    host.append(
      h('h1', '', 'Plano B de arte (IA)'),
      panel(
        'Quando usar',
        h(
          'p',
          '',
          'Só se os assets atuais derem problema (licença, atribuição, falta de peças ou ' +
            'qualidade). Aí a arte passa a ser produzida com IA, no estilo abaixo.',
        ),
      ),
      panel(
        'Estilo de referência',
        list(
          'Pixel art detalhada, com cara de jogo de plataforma e aventura.',
          'Cenário com profundidade: primeiro plano com chão e árvores, fundo com ilhas, castelo e céu.',
          'Cores vivas e claras, contorno escuro e sombreado em blocos.',
          'Personagem pequeno, de perfil, com mochila.',
          'Interface de jogo por cima: vidas, nível com barra, moedas e baú.',
          'Trilha de evolução em selos redondos, do iniciante ao certificado.',
          'Cartões de progresso e missão do dia, com barra de EXP e sequência.',
        ),
        h(
          'p',
          '',
          'A imagem de referência fica fora do repositório, na pasta de design. É um anúncio ' +
            'de terceiros: serve de inspiração, sem copiar arte, personagem ou textos.',
        ),
      ),
      panel('Prompt inicial', prompt),
      panel(
        'Antes de trocar',
        list(
          'Testar um cenário e o personagem andando, antes de gerar o resto.',
          'O personagem é montado em camadas (corpo, cabelo, roupa): confirmar que a IA mantém o alinhamento em todos os quadros.',
          'Conferir os termos de uso comercial da ferramenta escolhida e registrar os créditos.',
          'Gerar consome créditos: aprovar os prompts antes.',
        ),
      ),
    );
  },
};
