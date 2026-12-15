const search = document.querySelector<HTMLInputElement>('#search-input')!;
const panel = document.getElementById('playground')!;
const choices = document.getElementById('choices')!;
const rows = Array.from(choices.querySelectorAll<HTMLElement>('.choice'));
const filters = document.querySelectorAll<HTMLButtonElement>('[data-filter]');
const empty = document.getElementById('no-results')!;
const digits = document.getElementById('digits')!;
let family = 'popular';
let current = rows.find(row => row.dataset.code === '200')!;

function select(row: HTMLElement) {
  current.querySelector('button')!.setAttribute('aria-pressed', 'false');
  row.querySelector('button')!.setAttribute('aria-pressed', 'true');
  current = row;
  const { code, name, description } = row.dataset;
  panel.dispatchEvent(new CustomEvent('preview-code', { detail: { code: Number(code), name, description } }));
  digits.querySelectorAll(':scope > use').forEach((digit, i) => digit.setAttribute('href', '#digit' + code![i]));
  digits.setAttribute('transform', code === '200' ? 'translate(51 49)' : 'translate(60 49)');
  document.getElementById('ok')!.style.display = code === '200' ? '' : 'none';
  document.getElementById('smile')!.setAttribute('transform', Number(code) >= 400 ? 'translate(0 84) scale(1 -1)' : '');
}

function inspect(row: HTMLElement) {
  select(row);
  panel.focus({ preventScroll: true });
  panel.scrollIntoView({ block: 'nearest' });
}

function refresh() {
  const query = search.value.toLowerCase().trim();
  const matches = rows.filter(row => {
    const { code, name, description, popular } = row.dataset;
    row.hidden = query
      ? ![code, name, description].join(' ').toLowerCase().includes(query)
      : family === 'popular' ? popular !== 'yes' : !code?.startsWith(family);
    return !row.hidden;
  });
  for (const filter of filters) {
    filter.setAttribute('aria-pressed', String(!query && filter.dataset.filter === family));
  }
  document.getElementById('list-title')!.textContent = query ? 'Results' : 'Explore codes';
  document.getElementById('matches')!.textContent = matches.length === 1 ? '1 code found' : matches.length + ' codes found';
  empty.hidden = matches.length > 0;
  panel.parentElement!.hidden = !matches.length;
  choices.scrollTop = 0;
  if (matches.length) select(matches[0]);
}

search.addEventListener('input', refresh);
search.form!.addEventListener('submit', event => {
  event.preventDefault();
  if (empty.hidden) inspect(current);
});
for (const row of rows) {
  row.querySelector('button')!.addEventListener('click', () => {
    if (matchMedia('(max-width: 900px)').matches) inspect(row);
    else select(row);
  });
}
for (const filter of filters) {
  filter.addEventListener('click', () => {
    family = filter.dataset.filter!;
    search.value = '';
    refresh();
  });
}
empty.querySelector('button')!.addEventListener('click', () => {
  search.value = '';
  refresh();
  search.focus();
});
