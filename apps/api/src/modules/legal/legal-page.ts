import type { LegalDocument } from '@nextjourney/contracts';

import { CONTROLLER } from './legal-documents.js';

const ESCAPES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

/** Escapes text for an HTML body or attribute. Every text of a document goes through here. */
export function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (char) => ESCAPES[char] ?? char);
}

/** A public page before its frame: the tab title and the HTML of the content. */
export type PublicPage = { title: string; body: string };

const PAGE_STYLE =
  '<style>body{font-family:system-ui,sans-serif;line-height:1.55;max-width:44rem;margin:0 auto;padding:1.5rem 1rem;color:#1a1a2e}h1{font-size:1.6rem}h2{font-size:1.15rem;margin-top:1.8rem}.meta{color:#555;font-size:.9rem}</style>';

/**
 * The public support page (the support URL the app stores ask for). The contact comes from the
 * environment; without it the page still explains where to find help, with no address.
 */
export function supportPage(contactEmail: string | undefined): PublicPage {
  const contact = contactEmail
    ? `<p>Fale com a gente pelo e-mail <a href="mailto:${escapeHtml(contactEmail)}">${escapeHtml(contactEmail)}</a>. Conte o que aconteceu e, se puder, a versão do app e o aparelho que você usa.</p>`
    : '<p>Em breve este canal terá um e-mail de contato.</p>';
  return {
    title: 'Suporte',
    body: [
      '<h1>Suporte</h1>',
      '<section><h2>Precisa de ajuda?</h2>',
      contact,
      '</section>',
      '<section><h2>Sua conta e seus dados</h2>',
      '<p>Você pode excluir a sua conta e os seus dados a qualquer momento: veja <a href="/delete-account">como excluir a conta</a>. Os detalhes estão na <a href="/legal/privacy">Política de Privacidade</a> e nos <a href="/legal/terms">Termos de Uso</a>.</p>',
      '</section>',
    ].join(''),
  };
}

/**
 * The public account deletion page (the URL Google Play asks for): how to ask for it, in the app or
 * without it, what is removed and when. It has to match what `AccountService` does.
 */
export function accountDeletionPage(options: {
  contactEmail: string | undefined;
  /** Days between the request and the permanent removal. */
  purgeDays: number;
}): PublicPage {
  const { contactEmail, purgeDays } = options;
  const email = contactEmail ? escapeHtml(contactEmail) : '';
  const withoutApp = contactEmail
    ? `<p>Se você não tem mais o aplicativo ou não consegue entrar, envie um e-mail para <a href="mailto:${email}?subject=Excluir%20minha%20conta">${email}</a> com o assunto “Excluir minha conta”. Escreva a partir do e-mail da sua conta: é assim que confirmamos que ela é sua.</p><p>Respondemos no mesmo e-mail, e a exclusão segue os prazos abaixo.</p>`
    : '<p>Em breve este canal terá um e-mail de contato.</p>';
  return {
    title: 'Excluir a conta',
    body: [
      '<h1>Excluir a conta do Next Journey</h1>',
      `<p>Como pedir a exclusão da sua conta no Next Journey, aplicativo da ${escapeHtml(CONTROLLER)}, e dos dados ligados a ela.</p>`,
      '<section><h2>Pelo aplicativo</h2>',
      '<ol>',
      '<li>Abra o Next Journey e entre na sua conta.</li>',
      '<li>Toque em <strong>Perfil</strong> e depois em <strong>Configurações</strong>.</li>',
      '<li>Toque em <strong>Excluir conta</strong>.</li>',
      '<li>Confirme que a conta é sua: toque em <strong>Enviar código</strong>, digite o código de 6 dígitos recebido por e-mail e toque em <strong>Excluir minha conta</strong>. Se preferir, confirme entrando de novo com o Google ou a Apple.</li>',
      '</ol></section>',
      '<section><h2>Sem o aplicativo</h2>',
      withoutApp,
      '</section>',
      '<section><h2>O que é apagado e quando</h2>',
      '<ul>',
      '<li><strong>Na hora:</strong> nome, e-mail, vínculo com o Google ou a Apple, respostas opcionais (meta, faixa etária, gênero e lembretes) e o nome e a classe do personagem. A conta é desconectada de todos os aparelhos.</li>',
      `<li><strong>Em até ${purgeDays} dias:</strong> o restante da conta é apagado de vez: itens e notas, categorias, marcações, EXP, moedas, nível, conquistas, progresso nas histórias, aparência do personagem, aparelhos conectados e registro de aceite dos Termos.</li>`,
      '<li><strong>Cópias de segurança do banco de dados:</strong> mantidas por 7 dias.</li>',
      '<li><strong>O que pode ficar:</strong> registros técnicos, pelo tempo necessário para segurança e diagnóstico, e dados exigidos para defesa em processos ou cumprimento de dever legal.</li>',
      '</ul>',
      '<p>A exclusão não pode ser desfeita. Depois dela, o mesmo e-mail pode abrir uma conta nova, que começa do zero.</p>',
      '</section>',
      '<section><p>Mais detalhes na <a href="/legal/privacy">Política de Privacidade</a>.</p></section>',
    ].join(''),
  };
}

/** The public page of a legal text (the URLs the app stores ask for). */
export function legalPage(document: LegalDocument): PublicPage {
  const sections = document.sections
    .map((section) => {
      const paragraphs = section.paragraphs.map((text) => `<p>${escapeHtml(text)}</p>`).join('');
      const bullets =
        section.bullets.length > 0
          ? `<ul>${section.bullets.map((text) => `<li>${escapeHtml(text)}</li>`).join('')}</ul>`
          : '';
      return `<section><h2>${escapeHtml(section.heading)}</h2>${paragraphs}${bullets}</section>`;
    })
    .join('');
  const title = escapeHtml(document.title);
  return {
    title: document.title,
    body: [
      `<h1>${title}</h1>`,
      `<p class="meta">Versão ${escapeHtml(document.version)} · atualizado em ${escapeHtml(document.updatedAt)}</p>`,
      sections,
    ].join(''),
  };
}

/**
 * The plain frame the API serves: a small inline style, no script and no external resource, so
 * the page works anywhere. The site wraps the same content in its own themed frame.
 */
export function renderPlainPage(page: PublicPage): string {
  return [
    '<!doctype html>',
    '<html lang="pt-BR">',
    '<head>',
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    `<title>${escapeHtml(page.title)} · Next Journey</title>`,
    PAGE_STYLE,
    '</head>',
    '<body>',
    page.body,
    '</body>',
    '</html>',
  ].join('');
}

export const renderSupportPage = (contactEmail: string | undefined): string =>
  renderPlainPage(supportPage(contactEmail));

export const renderAccountDeletionPage = (
  options: Parameters<typeof accountDeletionPage>[0],
): string => renderPlainPage(accountDeletionPage(options));

export const renderLegalPage = (document: LegalDocument): string =>
  renderPlainPage(legalPage(document));
