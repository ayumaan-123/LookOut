const targetSelector = [
  'button', 'a', 'input', 'select', 'textarea',
  '[role="dialog"]', '[role="status"]', '[role="alert"]',
  'h1', 'h2', 'h3', 'h4', 'p', 'time', 'dd',
  '.runbar__state', '.label__chip', '.tag__status', '.log__text', '.safety',
].join(',');

const slug = (value) => String(value || '')
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/^-|-$/g, '')
  .slice(0, 44);

function addTestId(element) {
  if (!(element instanceof Element) || element.hasAttribute('data-testid')) return;
  const label = element.getAttribute('aria-label')
    || element.getAttribute('title')
    || element.getAttribute('placeholder')
    || element.textContent
    || element.getAttribute('role')
    || element.tagName;
  const role = element.getAttribute('role') || element.tagName.toLowerCase();
  const base = `${slug(role) || 'element'}-${slug(label) || 'item'}`;
  let next = 1;
  while (document.querySelector(`[data-testid="${base}-${next}"]`)) next += 1;
  element.setAttribute('data-testid', `${base}-${next}`);
}

function scan(root) {
  if (root instanceof Element && root.matches(targetSelector)) addTestId(root);
  root.querySelectorAll?.(targetSelector).forEach(addTestId);
}

export function installTestIds() {
  requestAnimationFrame(() => scan(document));
  const observer = new MutationObserver((records) => {
    records.forEach((record) => record.addedNodes.forEach((node) => scan(node)));
  });
  observer.observe(document.documentElement, { childList: true, subtree: true });
}