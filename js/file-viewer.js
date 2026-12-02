import { assetUrl, isRepositoryConfigured, REPOSITORY_URL } from './config.js';
import { extOf, escapeHtml, fileHref, showToast } from './utils.js';

const previewTypes = new Set(['pdf', 'png', 'jpg', 'jpeg', 'webp', 'avif', 'txt', 'md', 'py', 'js', 'html', 'css', 'csv', 'mp4', 'webm', 'mp3', 'wav']);
export function canPreview(file) { return file.previewable !== false && previewTypes.has((file.extension || extOf(file.name)).toLowerCase()); }

function responsiveSrcset(entries = []) {
  if (!Array.isArray(entries)) return '';
  return entries.filter(item => item && typeof item.path === 'string' && !item.path.split('/').includes('..') && Number.isInteger(item.width) && item.width > 0)
    .map(item => `${assetUrl(item.path)} ${item.width}w`).map(escapeHtml).join(', ');
}

export async function openFilePreview(file) {
  if (!canPreview(file)) { showToast('Format ini tidak dapat dipratinjau di browser. Silakan unduh file.', 'warning'); return; }
  const dialog = document.querySelector('#viewer-dialog');
  const content = document.querySelector('#viewer-content');
  document.querySelector('#viewer-title').textContent = file.name;
  content.replaceChildren();
  const ext = (file.extension || extOf(file.name)).toLowerCase();
  const url = fileHref(file);
  try {
    if (ext === 'pdf') content.innerHTML = `<iframe class="preview-frame" src="${url}" title="Pratinjau ${escapeHtml(file.name)}" loading="lazy"></iframe>`;
    else if (['png', 'jpg', 'jpeg', 'webp', 'avif'].includes(ext)) {
      const images = file.responsiveImages || {};
      const sizes = escapeHtml(file.imageSizes || '(max-width: 600px) 100vw, 900px');
      const avif = responsiveSrcset(images.avif);
      const webp = responsiveSrcset(images.webp);
      const fallback = responsiveSrcset(images.fallback);
      content.innerHTML = `<picture class="preview-picture">${avif ? `<source type="image/avif" srcset="${avif}" sizes="${sizes}">` : ''}${webp ? `<source type="image/webp" srcset="${webp}" sizes="${sizes}">` : ''}<img class="preview-image" src="${url}"${fallback ? ` srcset="${fallback}" sizes="${sizes}"` : ''} alt="${escapeHtml(file.description || file.name)}" loading="lazy" decoding="async" fetchpriority="low"></picture>`;
    }
    else if (['mp4', 'webm', 'mp3', 'wav'].includes(ext)) {
      const media = document.createElement(['mp3', 'wav'].includes(ext) ? 'audio' : 'video');
      media.controls = true; media.preload = 'none'; media.src = url; media.className = 'preview-media'; content.append(media);
    } else {
      const response = await fetch(assetUrl(file.path));
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const text = await response.text();
      const pre = document.createElement('pre'); pre.className = `text-preview ${['py','js','html','css'].includes(ext) ? 'code-preview' : ''}`;
      const code = document.createElement('code'); code.textContent = text; pre.append(code); content.append(pre);
      if (ext === 'md') content.insertAdjacentHTML('afterbegin', '<p class="preview-note">Pratinjau teks Markdown. Format Markdown ditampilkan apa adanya.</p>');
    }
    if (!dialog.open) dialog.showModal();
  } catch (error) {
    content.innerHTML = `<div class="empty-state"><div class="empty-icon">!</div><h3>Pratinjau tidak tersedia</h3><p>File gagal dimuat. Periksa path materi pada metadata repository.</p></div>`;
    if (!dialog.open) dialog.showModal();
  }
}

export function repositoryLink() {
  return isRepositoryConfigured() ? `<a href="${REPOSITORY_URL}" target="_blank" rel="noreferrer">GitHub Repository</a>` : '';
}
