import { assetUrl } from './config.js';

export const escapeHtml = (value = '') => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
export const formatNumber = value => new Intl.NumberFormat('id-ID').format(value || 0);
export const chapterMeetings = chapter => Number.isInteger(chapter.totalJP / 2) ? chapter.totalJP / 2 : 0;
export const extOf = name => (String(name || '').split('.').pop() || '').toLowerCase();
export const fileHref = file => assetUrl(file.path);
export const initials = text => String(text || '').replace('Kelas ', '').trim();

const icons = {
  home: '<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-6v-7H9v7H4a1 1 0 0 1-1-1z"/>',
  book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  terminal: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="m7 9 3 3-3 3m6 0h4"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/>',
  moon: '<path d="M20.9 13A9 9 0 0 1 11 3.1 9 9 0 1 0 20.9 13Z"/>',
  arrow: '<path d="M7 17 17 7M7 7h10v10"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5M12 15V3"/>',
  file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h8"/>',
  chevron: '<path d="m9 18 6-6-6-6"/>',
  robot: '<rect x="4" y="7" width="16" height="13" rx="3"/><path d="M12 3v4m-5 5h.01M17 12h.01M9 16h6M2 12h2m16 0h2"/>',
  cat: '<path d="m5 9 1-5 5 3h2l5-3 1 5a8 8 0 1 1-14 0Z"/><path d="M9 13h.01M15 13h.01M10 16h4m-2-1v1"/>',
  fox: '<path d="m4 8 2-5 5 3h2l5-3 2 5-1 9-7 4-7-4z"/><path d="m8 13 4 3 4-3m-6-2h.01M14 11h.01"/>',
  astronaut: '<circle cx="12" cy="12" r="9"/><path d="M8 10a4 4 0 0 1 8 0v3H8zM9 17h6m-3-14v2"/>',
  alien: '<path d="M12 3c-5 0-8 4-8 9a8 8 0 0 0 16 0c0-5-3-9-8-9Z"/><path d="m7 11 4 2-3 2m9-4-4 2 3 2M10 19h4"/>',
  penguin: '<path d="M12 3c-5 0-8 5-8 11a8 8 0 0 0 16 0c0-6-3-11-8-11Z"/><path d="M8 13a4 4 0 0 1 8 0v4H8zM10 10h.01M14 10h.01m-4 10-3 1m7-1 3 1"/>',
  octopus: '<path d="M5 12a7 7 0 1 1 14 0v2c0 2-2 2-2 0v-1m-10 1c0 2-2 2-2 0v-2m5 3v2c0 2-2 2-2 0m5-2v2c0 2 2 2 2 0"/><path d="M9 10h.01M15 10h.01"/>',
  pixel: '<path d="M5 5h4V3h6v2h4v4h2v6h-2v4h-4v2H9v-2H5v-4H3V9h2z"/><path d="M8 10h2m4 0h2m-6 5h4"/>',
  gamepad: '<path d="M192 64C86 64 0 150 0 256S86 448 192 448l256 0c106 0 192-86 192-192s-86-192-192-192L192 64zM496 168a40 40 0 1 1 0 80 40 40 0 1 1 0-80zM392 304a40 40 0 1 1 80 0 40 40 0 1 1 -80 0zM168 200c0-13.3 10.7-24 24-24s24 10.7 24 24l0 32 32 0c13.3 0 24 10.7 24 24s-10.7 24-24 24l-32 0 0 32c0 13.3-10.7 24-24 24s-24-10.7-24-24l0-32-32 0c-13.3 0-24-10.7-24-24s10.7-24 24-24l32 0 0-32z"/>',
  snake: '<path d="M4 7a3 3 0 1 1 3 3h9a4 4 0 1 1 0 8h-2"/><path d="M4 7v7a3 3 0 1 0 3-3h7m-3 7h3m4-4h.01"/>',
  bug: '<path d="M12 8a5 5 0 0 1 5 5v3a5 5 0 0 1-10 0v-3a5 5 0 0 1 5-5Z"/><path d="M9 8 7 5m8 3 2-3M5 12H3m18 0h-2M5 17H3m18 0h-2M12 3v5m-2 4h4m-4 4h4"/>',
  puzzle: '<path d="M4 4h5a3 3 0 1 1 6 0h5v5a3 3 0 1 0 0 6v5h-5a3 3 0 1 0-6 0H4v-5a3 3 0 1 1 0-6z"/>',
  sparkle: '<path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l1 2.5 2 1-2 1-1 2.5-1-2.5-2-1 2-1z"/>',
  lightbulb: '<path d="M9 18h6m-5 4h4m-5-7a7 7 0 1 1 6 0c-.8.5-1 1.2-1 3h-4c0-1.8-.2-2.5-1-3Z"/>',
  detective: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5M5 8h11M8 5l1-2h5l1 2"/>',
  github: '<path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22"/>'
};
export function icon(name, size = 18) {
  if (name === 'terminal') return `<svg aria-hidden="true" data-icon="terminal" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="m7 9 3 3-3 3m6 0h4"/></svg>`;
  if (name === 'gamepad') return `<svg aria-hidden="true" data-icon="gamepad" width="${size}" height="${size}" viewBox="0 0 640 512" fill="none" stroke="currentColor" stroke-width="30" stroke-linecap="round" stroke-linejoin="round">${icons.gamepad}</svg>`;
  return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${icons[name] || icons.file}</svg>`;
}

export function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  localStorage.setItem('kka-theme', theme);
  const button = document.querySelector('[data-theme-toggle]');
  if (button) {
    button.innerHTML = icon(theme === 'dark' ? 'sun' : 'moon');
    button.setAttribute('aria-label', theme === 'dark' ? 'Aktifkan mode terang' : 'Aktifkan mode gelap');
    button.title = theme === 'dark' ? 'Mode terang' : 'Mode gelap';
  }
}

export function showToast(message, kind = 'info') {
  const region = document.querySelector('#toast-region');
  const toast = document.createElement('div');
  toast.className = `toast toast-${kind}`;
  toast.textContent = message;
  region.append(toast);
  window.setTimeout(() => toast.remove(), 3500);
}

export function highlight(text, query) {
  const safe = escapeHtml(text);
  const term = String(query || '').trim();
  if (!term) return safe;
  const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return safe.replace(new RegExp(`(${escaped})`, 'ig'), '<mark>$1</mark>');
}
