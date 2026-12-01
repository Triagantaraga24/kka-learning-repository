import { escapeHtml, chapterMeetings, formatNumber } from '../utils.js';

export function renderChapterCard(chapter, klass, semester) {
  const count = chapter.files.length;
  const href = `kelas/${klass.id}/${semester.id}/bab-${String(chapter.number).padStart(2, '0')}`;
  return `<a class="chapter-card" href="#/${href}"><div class="chapter-card-top"><span class="chapter-number">BAB ${String(chapter.number).padStart(2, '0')}</span><span class="availability ${count ? 'available' : ''}"><i></i>${count ? `${formatNumber(count)} file` : 'Belum tersedia'}</span></div><h3>${escapeHtml(chapter.title)}</h3><p>${escapeHtml(chapter.description)}</p><div class="chapter-meta"><span>${chapter.totalJP} JP</span><span>${chapterMeetings(chapter)} pertemuan</span><span>${formatNumber(chapter.learningObjectives.length)} tujuan</span></div><span class="card-arrow" aria-hidden="true">→</span></a>`;
}
