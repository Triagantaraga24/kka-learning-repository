const appEntry = typeof document === 'undefined' ? null : document.querySelector('script[data-app-root]');
export const APP_BASE = new URL('../', appEntry?.src || import.meta.url);
export const REPOSITORY_URL = 'https://github.com/USERNAME/REPOSITORY';
export const ACADEMIC_YEAR = '2026/2027';

export function assetUrl(path = '') {
  return new URL(path.replace(/^\//, ''), APP_BASE).href;
}

export function isRepositoryConfigured() {
  return !/USERNAME|REPOSITORY/.test(REPOSITORY_URL);
}
