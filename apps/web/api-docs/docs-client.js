// Script of the API documentation pages (/developers/...), served as is (no build step). It only
// adds conveniences: filtering the route index and copying the examples. The pages show everything
// without it, and it never calls the API.
(() => {
  const plural = (count) => `${count} ${count === 1 ? 'rota' : 'rotas'}`;

  function setupSearch() {
    const form = document.querySelector('form.search');
    const input = document.getElementById('route-search');
    const heading = document.getElementById('routes-count');
    const empty = document.querySelector('.empty');
    if (!form || !input || !heading || !empty) return;
    const groups = [...document.querySelectorAll('section.group')];
    const total = Number(heading.dataset.total);
    form.hidden = false;

    const apply = (raw) => {
      const term = raw.trim();
      const words = term.toLowerCase().split(/\s+/).filter(Boolean);
      let shown = 0;
      for (const group of groups) {
        let inGroup = 0;
        for (const row of group.querySelectorAll('li[data-route]')) {
          const match = words.every((word) => row.dataset.route.includes(word));
          row.hidden = !match;
          if (match) inGroup += 1;
        }
        group.hidden = inGroup === 0;
        shown += inGroup;
      }
      if (!words.length) heading.textContent = `Todas as rotas (${total}) · por recurso`;
      else if (shown) heading.textContent = `Resultado da busca (${plural(shown)})`;
      else heading.textContent = 'Sem resultados (0 rotas)';
      empty.hidden = Boolean(shown) || !words.length;
      const strong = empty.querySelector('.term');
      if (strong) strong.textContent = `“${term}”`;
      const url = new URL(window.location.href);
      if (term) url.searchParams.set('q', term);
      else url.searchParams.delete('q');
      window.history.replaceState(null, '', url);
    };

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      apply(input.value);
    });
    input.addEventListener('input', () => apply(input.value));
    empty.querySelector('[data-clear]')?.addEventListener('click', () => {
      input.value = '';
      apply('');
      input.focus();
    });
    const initial = new URL(window.location.href).searchParams.get('q');
    if (initial) {
      input.value = initial;
      apply(initial);
    }
  }

  function setupCopy() {
    for (const box of document.querySelectorAll('p.copy')) {
      const button = box.querySelector('button[data-copy]');
      const status = box.querySelector('.copied');
      const source = button && document.getElementById(button.dataset.copy);
      if (!button || !status || !source || !navigator.clipboard) continue;
      box.hidden = false;
      let timer;
      button.addEventListener('click', async () => {
        clearTimeout(timer);
        try {
          await navigator.clipboard.writeText(source.textContent ?? '');
          status.textContent = 'Copiado';
          status.classList.remove('error');
        } catch {
          status.textContent = 'Não deu para copiar. Selecione o texto e copie.';
          status.classList.add('error');
        }
        timer = setTimeout(() => {
          status.textContent = '';
        }, 4000);
      });
    }
  }

  setupSearch();
  setupCopy();
})();
