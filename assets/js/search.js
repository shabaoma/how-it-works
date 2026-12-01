(() => {
  const trigger = document.querySelector('.search-trigger');
  const dialog = document.getElementById('site-search-dialog');
  if (!trigger || typeof dialog?.showModal !== 'function') return;

  const input = document.getElementById('site-search-input');
  const results = dialog.querySelector('.search-results');
  const status = dialog.querySelector('.search-status');
  const normalize = value => value.normalize('NFKC').toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const items = JSON.parse(document.getElementById('site-search-index').textContent)
    .map(item => ({
      ...item,
      names: item.names.map(normalize),
      text: normalize(item.text)
    }));

  function render() {
    const query = normalize(input.value);
    const terms = query.split(' ');
    results.replaceChildren();
    results.scrollTop = 0;
    if (!query) {
      status.textContent = '';
      return;
    }

    const matches = items.flatMap(item => {
      if (!terms.every(term => item.names.some(name => name.includes(term)) || item.text.includes(term))) return [];
      const score = Math.max(...item.names.map(name => {
        if (name === query) return 3;
        if (name.startsWith(query)) return 2;
        return terms.every(term => name.includes(term)) ? 1 : 0;
      }));
      return [{ item, score }];
    }).sort((a, b) => b.score - a.score);

    for (const { item } of matches) {
      const row = document.createElement('li');
      const link = document.createElement('a');
      const title = document.createElement('strong');
      const description = document.createElement('span');
      link.href = item.url;
      title.textContent = item.title;
      description.textContent = item.description;
      link.append(title, description);
      row.append(link);
      results.append(row);
    }
    status.textContent = matches.length
      ? dialog.dataset.count.replace('{count}', matches.length)
      : dialog.dataset.empty;
  }

  function open() {
    dialog.showModal();
    input.focus();
    input.select();
  }

  trigger.addEventListener('click', open);
  dialog.addEventListener('close', () => trigger.focus());
  dialog.querySelector('.search-close').addEventListener('click', () => dialog.close());
  input.addEventListener('input', render);
  document.addEventListener('keydown', event => {
    if (event.key !== '/' || event.defaultPrevented || event.repeat ||
        event.ctrlKey || event.altKey || event.metaKey || dialog.open ||
        event.target.closest('input, textarea, select, dialog, [contenteditable]')) return;
    event.preventDefault();
    open();
  });

  dialog.addEventListener('keydown', event => {
    event.stopPropagation();
    if (event.isComposing || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const links = [...results.querySelectorAll('a')];
    const index = links.indexOf(document.activeElement);
    if (!links.length || (index < 0 && document.activeElement !== input)) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      links[Math.min(index + 1, links.length - 1)].focus();
    } else if (event.key === 'ArrowUp' && index >= 0) {
      event.preventDefault();
      (links[index - 1] || input).focus();
    } else if (event.key === 'Enter' && document.activeElement === input) {
      event.preventDefault();
      links[0].click();
    }
  });

  trigger.hidden = false;
})();
