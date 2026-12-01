import { escapeHtml } from '../utils.js';

export function renderBreadcrumb(items) {
  return `<nav class="breadcrumbs" aria-label="Breadcrumb">${items.map((item, index) => `${index ? '<span class="crumb-separator" aria-hidden="true">/</span>' : ''}${item.href ? `<a href="#/${item.href}">${escapeHtml(item.label)}</a>` : `<span aria-current="page">${escapeHtml(item.label)}</span>`}`).join('')}</nav>`;
}
