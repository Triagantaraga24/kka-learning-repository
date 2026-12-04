import { escapeHtml, extOf, fileHref, icon } from '../utils.js';
import { canPreview } from '../file-viewer.js';

export function renderFileCard(file, chapter) {
  const extension = (file.extension || extOf(file.name)).toUpperCase();
  const meeting = file.meetingNumber ? `<span class="meeting-badge">${escapeHtml(file.meetingLabel || `Pertemuan ${file.meetingNumber}`)} · 2 JP</span>` : '';
  return `<article class="file-card"><div class="file-icon">${icon('file')}</div><div class="file-info"><div class="file-title-row"><h3>${escapeHtml(file.name)}</h3><span class="file-extension">${escapeHtml(extension)}</span></div><p>${escapeHtml(file.description || 'File materi pembelajaran.')}</p><div class="file-tags"><span>${escapeHtml(file.category || 'Materi')}</span>${meeting}${file.size ? `<span>${escapeHtml(file.size)}</span>` : ''}</div></div><div class="file-actions">${canPreview(file) ? `<button class="button button-secondary button-small" type="button" data-preview-file="${escapeHtml(file.id)}">Pratinjau</button>` : ''}<a class="button button-primary button-small" href="${escapeHtml(fileHref(file))}" download="${escapeHtml(file.name)}" data-download-file="${escapeHtml(file.id)}">${icon('download', 15)}<span>Unduh</span></a></div></article>`;
}
