interface Example { code: number; name: string; description: string; }

// Only append text nodes. The response may include user-controlled headers.
function renderJSON(target: HTMLElement, text: string) {
  const parts = text.split(/("(?:\\.|[^"\\])*"|-?\d+(?:\.\d+)?)/g);
  target.replaceChildren();
  parts.forEach((part, i) => {
    if (i % 2 === 0) {
      target.append(part);
      return;
    }
    const span = document.createElement('span');
    span.className = !part.startsWith('"') ? 'number' : parts[i + 1].startsWith(':') ? 'key' : 'string';
    span.textContent = part;
    target.append(span);
  });
}

export function initPlayground() {
  const panel = document.querySelector<HTMLElement>('#playground')!;
  const endpoint = panel.querySelector('#endpoint')!;
  const send = panel.querySelector<HTMLButtonElement>('#try-it-btn')!;
  const output = panel.querySelector<HTMLElement>('#response-body')!;
  const state = panel.querySelector('output')!;
  const bodyTab = panel.querySelector<HTMLButtonElement>('#body-tab')!;
  const headersTab = panel.querySelector<HTMLButtonElement>('#headers-tab')!;
  const copy = panel.querySelector<HTMLButtonElement>('.copy-button')!;
  let request: AbortController | undefined;
  let body = '';
  let headers = '';

  function show(headersVisible = false) {
    const text = headersVisible ? headers : body;
    copy.dataset.text = text;
    copy.disabled = !text;
    bodyTab.setAttribute('aria-pressed', String(!headersVisible));
    headersTab.setAttribute('aria-pressed', String(headersVisible));
    output.setAttribute('aria-label', headersVisible ? 'Response headers' : 'Response body');
    renderJSON(output, text || 'No response body');
    output.scrollTop = 0;
  }

  function select(example: Example) {
    request?.abort();
    send.disabled = false;
    headersTab.disabled = true;
    state.textContent = 'Example';
    body = [204, 205, 444, 499].includes(example.code) ? '' : JSON.stringify(example, null, 2);
    endpoint.textContent = '/http/' + example.code;
    panel.querySelector('#selected')!.textContent = example.code + ' ' + example.name;
    const details = panel.querySelector<HTMLAnchorElement>('#details');
    if (details) details.href = '/codes/' + example.code;
    show();
  }

  select(JSON.parse(panel.dataset.example!));
  panel.addEventListener('preview-code', event => select((event as CustomEvent<Example>).detail));
  bodyTab.addEventListener('click', () => show());
  headersTab.addEventListener('click', () => show(true));
  send.addEventListener('click', async () => {
    const controller = new AbortController();
    request = controller;
    send.disabled = true;
    headersTab.disabled = true;
    state.textContent = 'Sending…';
    const start = performance.now();
    try {
      const res = await fetch(endpoint.textContent + '?no_redirect', { signal: controller.signal });
      const raw = await res.text();
      if (controller.signal.aborted) return;
      const status = res.headers.get('x-original-status') || res.status;
      body = raw && res.headers.get('content-type')?.includes('application/json')
        ? JSON.stringify(JSON.parse(raw), null, 2) : raw;
      headers = JSON.stringify(Object.fromEntries(res.headers), null, 2);
      state.textContent = status + ' / ' + Math.round(performance.now() - start) + ' ms';
      headersTab.disabled = false;
      show();
    } catch {
      if (controller.signal.aborted) return;
      const proxy = endpoint.textContent === '/http/407';
      state.textContent = proxy ? 'Use curl' : 'Failed';
      body = proxy
        ? 'curl -i ' + location.origin + '/http/407'
        : 'Could not read the response. Check your connection and try again.';
      show();
      if (proxy) output.prepend('Your browser blocked the proxy response. Run this in a terminal instead.\n\n');
    } finally {
      if (!controller.signal.aborted) send.disabled = false;
    }
  });
}
