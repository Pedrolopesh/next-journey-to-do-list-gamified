/** Pages of the lab sign-in: plain forms, no script, in the colors of the app. */

const ESCAPES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};
const escapeHtml = (text: string): string =>
  text.replace(/[&<>"']/g, (char) => ESCAPES[char] ?? char);

const STYLE = `<style>
body{margin:0;min-height:100vh;display:grid;place-items:center;padding:20px;box-sizing:border-box;background:#1a1a2e;color:#f1f5f9;font:16px/1.5 system-ui,sans-serif}
main{width:100%;max-width:360px;background:#16213e;border:1px solid #334155;border-radius:16px;padding:24px}
h1{margin:0 0 4px;font-size:22px}
p{margin:0 0 16px;color:#94a3b8;font-size:14px}
p.error{color:#ef4444}
label{display:block;margin-bottom:6px;font-size:14px;font-weight:600}
input{width:100%;box-sizing:border-box;margin-bottom:16px;background:#12122a;border:1px solid #334155;border-radius:10px;padding:12px;color:#f1f5f9;font:inherit}
button{width:100%;border:0;border-radius:12px;background:#7c3aed;box-shadow:0 5px 0 #5b21b6;padding:12px;color:#fff;font:inherit;font-weight:700;cursor:pointer}
a{display:block;margin-top:20px;color:#a78bfa;font-size:14px;text-align:center}
:focus-visible{outline:3px solid #f59e0b;outline-offset:2px}
</style>`;

function shell(content: string): string {
  return [
    '<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    '<title>Acesso ao laboratório · Next Journey</title>',
    STYLE,
    '</head><body><main><h1>Laboratório</h1>',
    content,
    '<a href="/">Voltar para o site</a></main></body></html>',
  ].join('');
}

export function emailPage(): string {
  return shell(
    '<p>Área restrita. Informe o seu e-mail para receber um código de acesso.</p>' +
      '<form method="post" action="/admin/code">' +
      '<label for="email">E-mail</label><input id="email" name="email" type="email" autocomplete="email" required>' +
      '<button type="submit">Enviar código</button></form>',
  );
}

export function codePage(email: string, wrong = false): string {
  return shell(
    (wrong
      ? '<p class="error">Código inválido ou expirado.</p>'
      : '<p>Se este e-mail tiver acesso, o código chega em instantes.</p>') +
      '<form method="post" action="/admin/confirm">' +
      `<input type="hidden" name="email" value="${escapeHtml(email)}">` +
      '<label for="code">Código de 6 dígitos</label><input id="code" name="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" required>' +
      '<button type="submit">Entrar</button></form>' +
      '<a href="/admin">Pedir outro código</a>',
  );
}

export function unavailablePage(): string {
  return shell('<p>O acesso ao laboratório ainda não foi configurado.</p>');
}
