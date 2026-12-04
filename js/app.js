import { loadRepository } from './data-loader.js';
import { getRoute, navigate } from './router.js';
import { renderHeader } from './components/header.js';
import { renderSidebar } from './components/sidebar.js';
import { renderBreadcrumb } from './components/breadcrumb.js';
import { renderChapterCard } from './components/chapter-card.js';
import { renderFileCard } from './components/file-card.js';
import { searchMaterials, getAllFiles } from './search.js';
import { openFilePreview, repositoryLink } from './file-viewer.js';
import { APP_BASE, ACADEMIC_YEAR, isRepositoryConfigured } from './config.js';
import { escapeHtml, formatNumber, highlight, icon, setTheme, showToast } from './utils.js';
import { getProfile, saveProfile, avatarFace } from './profile.js';

const main = document.querySelector('#main-content');
document.addEventListener('pointerdown', () => {
  document.documentElement.dataset.inputModality = 'pointer';
}, true);
document.addEventListener('keydown', event => {
  if (event.key === 'Tab') document.documentElement.dataset.inputModality = 'keyboard';
}, true);
let repository;
let searchQuery = new URLSearchParams(location.hash.split('?')[1] || '').get('q') || '';
let sidebarOpen = false;
let previousHash = location.hash;
let traverseHistory = false;
const scrollPositions = new Map();
let arcadeModulePromise;
let arcadeModule;
let renderGeneration = 0;

function localArcadeStats() {
  try {
    const saved = JSON.parse(localStorage.getItem('kka_app_arcade_stats_v1')) || {};
    return { played: Number(saved.played) || 0, best: Number(saved.best) || 0, correct: Number(saved.correct) || 0 };
  } catch { return { played: 0, best: 0, correct: 0 }; }
}
function normalizeGuessOutputIcons(gameId) {
  main.querySelectorAll('.arcade-card[data-game-id="guess-output"] .game-art').forEach(element => { element.innerHTML = icon('terminal', 48); });
  if (gameId === 'guess-output') { const art = main.querySelector('.game-intro .game-art'); if (art) art.innerHTML = icon('terminal', 42); }
}
function luminance(rgb) {
  const channel = value => { const normalized = value / 255; return normalized <= 0.04045 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * channel(rgb[0]) + 0.7152 * channel(rgb[1]) + 0.0722 * channel(rgb[2]);
}
function contrastRatio(first, second) {
  const [light, dark] = [luminance(first), luminance(second)].sort((a, b) => b - a);
  return (light + 0.05) / (dark + 0.05);
}
function applyAccessibleAccent(hex) {
  const darkMode = document.documentElement.dataset.theme === 'dark';
  const background = darkMode ? [24, 34, 48] : [255, 255, 255];
  const original = hex.match(/[\da-f]{2}/gi).map(value => parseInt(value, 16));
  const target = darkMode ? [255, 255, 255] : [0, 0, 0];
  let color = original;
  for (let step = 0; step <= 100 && contrastRatio(color, background) < 4.5; step += 1) {
    color = original.map((value, index) => Math.round(value + (target[index] - value) * (step / 100)));
  }
  const accent = `#${color.map(value => value.toString(16).padStart(2, '0')).join('')}`;
  const ink = contrastRatio([255, 255, 255], color) >= contrastRatio([17, 24, 39], color) ? '#fff' : '#111827';
  const hoverColor = color.map(value => Math.round(value * 0.82));
  const hoverAccent = `#${hoverColor.map(value => value.toString(16).padStart(2, '0')).join('')}`;
  const hoverInk = contrastRatio([255, 255, 255], hoverColor) >= contrastRatio([17, 24, 39], hoverColor) ? '#fff' : '#111827';
  document.documentElement.style.setProperty('--primary', accent);
  document.documentElement.style.setProperty('--primary-hover', hoverAccent);
  document.documentElement.style.setProperty('--focus', accent);
  document.documentElement.style.setProperty('--on-primary', ink);
  document.documentElement.style.setProperty('--on-primary-hover', hoverInk);
  return accent;
}
const profileForm = document.querySelector('#profile-form');
function applyProfileForm() {
  try {
    const data = new FormData(profileForm);
    const selectedAvatar = profileForm.querySelector('input[name="avatar"]:checked')?.value || getProfile().avatar;
    const profile = saveProfile({
      nickname: data.get('nickname'),
      avatar: selectedAvatar,
      accentColor: data.get('accentColor')
    });
    applyAccessibleAccent(profile.accentColor);
    document.querySelector('#profile-dialog').close();
    showToast('Profil tersimpan di perangkat ini.');
    render();
  } catch (error) {
    console.error('Gagal menerapkan profil:', error);
    showToast('Profil gagal diterapkan. Coba lagi.', 'error');
  }
}
profileForm?.querySelector('[data-profile-save]')?.addEventListener('click', applyProfileForm);
document.querySelector('#profile-dialog')?.addEventListener('close', () => applyAccessibleAccent(getProfile().accentColor));
document.querySelector('#avatar-grid')?.addEventListener('click', event => {
  const option = event.target.closest('.avatar-option');
  if (!option) return;
  const radio = option.querySelector('input[name="avatar"]');
  if (!radio) return;
  radio.checked = true;
  option.closest('.avatar-grid').querySelectorAll('.avatar-option').forEach(item => item.classList.toggle('selected', item === option));
});
function getArcadeModule() {
  arcadeModulePromise ||= import('./arcade.js').then(module => (arcadeModule = module));
  return arcadeModulePromise;
}
function prefetchArcade() {
  getArcadeModule().then(module => module.loadGames()).catch(() => {});
}
function arcadeSkeleton() {
  return `<div class="arcade-skeleton" role="status" aria-label="Memuat KKA Arcade"><div class="skeleton arcade-skeleton-hero"></div><div class="skeleton arcade-skeleton-toolbar"></div><div class="arcade-skeleton-grid">${Array.from({length:5},()=>'<div class="skeleton arcade-skeleton-card"></div>').join('')}</div></div>`;
}

function allChapters() { return repository.classes.flatMap(klass => klass.semesters.flatMap(semester => semester.chapters.map(chapter => ({ klass, semester, chapter })))); }
function selectedClass(id) { return repository.classes.find(item => item.id === id); }
function findChapter(klass, semesterId, number) {
  const semester = klass?.semesters.find(item => item.id === semesterId);
  return { semester, chapter: semester?.chapters.find(item => item.number === number) };
}
function stats() {
  const chapters = allChapters();
  const fileCount = getAllFiles(repository.classes).length;
  return { chapters: chapters.length, files: fileCount, complete: chapters.length ? Math.round(chapters.filter(item => item.chapter.files.length).length / chapters.length * 100) : 0 };
}
function footer() {
  return `<div class="footer-inner"><div><strong>KKA Learning Repository</strong><p>Koding dan Kecerdasan Artifisial · Tahun Pelajaran ${ACADEMIC_YEAR}</p></div><div class="footer-links">${isRepositoryConfigured() ? repositoryLink() : ''}<span>© ${new Date().getFullYear()} Triagantara Group</span></div></div>`;
}
function renderDashboard() {
  const stat = stats();
  const profile = getProfile(), arcade = localArcadeStats();
  const latest = getAllFiles(repository.classes).slice(0, 5);
  return `<section class="hero"><div class="hero-copy"><span class="eyebrow">REPOSITORI PEMBELAJARAN · ${ACADEMIC_YEAR}</span><h1>Belajar KKA,<br><span>lebih terarah.</span></h1><p>Temukan materi Koding dan Kecerdasan Artifisial berdasarkan kelas, semester, dan BAB.</p><form class="hero-search" id="hero-search"><label class="sr-only" for="hero-query">Cari materi</label>${icon('search')}<input id="hero-query" type="search" placeholder="Cari BAB, tujuan pembelajaran, atau file…" value="${escapeHtml(searchQuery)}"><button class="button button-primary" type="submit">Cari materi</button></form></div><div class="hero-art" aria-hidden="true"><div class="orbit orbit-one"></div><div class="orbit orbit-two"></div><div class="hero-tile tile-one">&lt;/&gt;</div><div class="hero-tile tile-two">AI</div><div class="hero-tile tile-three">01</div><div class="hero-center">KKA</div></div></section>
  <section class="section-block"><div class="section-heading"><div><span class="eyebrow">MULAI BELAJAR</span><h2>Pilih kelas</h2></div><a class="text-link" href="#/semua-materi">Lihat semua materi ${icon('arrow', 15)}</a></div><div class="class-grid">${repository.classes.map((klass, index) => `<a class="class-card class-card-${klass.id}" href="#/kelas/${klass.id}"><span class="class-index">0${index + 1}</span><span class="class-card-icon">${icon('book', 22)}</span><h3>${escapeHtml(klass.name)}</h3><p>${klass.semesters.reduce((sum, semester) => sum + semester.chapters.length, 0)} BAB pembelajaran</p><span class="class-card-arrow">Jelajahi kelas <b>→</b></span></a>`).join('')}</div></section>
  <section class="section-block"><div class="section-heading"><div><span class="eyebrow">RINGKASAN REPOSITORI</span><h2>Materi dalam angka</h2></div><span class="academic-pill">Tahun Pelajaran ${ACADEMIC_YEAR}</span></div><div class="stats-grid"><article class="stat-card"><span class="stat-icon blue">${icon('book')}</span><div><strong>${formatNumber(stat.chapters)}</strong><span>Total BAB</span></div></article><article class="stat-card"><span class="stat-icon green">${icon('file')}</span><div><strong>${formatNumber(stat.files)}</strong><span>File tersedia</span></div></article><article class="stat-card"><span class="stat-icon amber">${icon('arrow')}</span><div><strong>${stat.complete}%</strong><span>Kelengkapan materi</span></div></article></div></section>
  <section class="section-block"><div class="section-heading"><div><span class="eyebrow">PEMBARUAN</span><h2>Materi terbaru</h2></div></div>${latest.length ? `<div class="latest-list">${latest.map(({ klass, semester, chapter, file }) => renderFileCard(file, chapter)).join('')}</div>` : `<div class="empty-state compact-empty"><div class="empty-icon">${icon('file', 20)}</div><h3>Belum ada file materi</h3><p>Daftar materi akan muncul di sini setelah file ditambahkan ke BAB terkait.</p><a class="text-link" href="#/semua-materi">Jelajahi katalog BAB ${icon('arrow', 15)}</a></div>`}</section><section class="welcome-strip"><span>${avatarFace(profile.avatar)}</span><div><strong>Halo, ${escapeHtml(profile.nickname || "Code Explorer")}!</strong><small>Siap belajar hal baru hari ini?</small></div><a href="#/arcade">${arcade.played} game · best ${arcade.best}</a></section><section class="arcade-spotlight"><div><span class="eyebrow">KKA ARCADE SPOTLIGHT</span><h2>Guess the Output</h2><p>Latih intuisi coding Python dengan tantangan singkat.</p><a class="button button-primary" href="#/arcade/guess-output">Play Now</a></div><span class="dashboard-game-icon" aria-hidden="true">${icon('terminal',144)}</span></section><section class="quick-games"><span class="eyebrow">QUICK GAME ACCESS</span><div><a href="#/arcade/guess-output">${icon('terminal',18)} Guess the Output</a><a href="#/arcade/bug-hunter">${icon('bug',18)} Bug Hunter</a><a href="#/arcade/logic-lab">${icon('puzzle',18)} Logic Lab</a></div><small>${arcade.correct} jawaban benar terkumpul · skor hanya untuk belajar</small></section>`;
}
function assessmentType(id) { return repository.assessments.types.find(item => item.id === id); }
function assessmentFiles(classId, typeId) { return (repository.assessments.classes[classId] || []).find(item => item.type === typeId)?.files || []; }
function renderAssessmentCards(klass) {
  return `<section class="section-block assessment-section"><div class="section-heading"><div><span class="eyebrow">PERSIAPAN UJIAN</span><h2>Kisi-kisi & contoh soal</h2></div><span class="section-count">STS &middot; SAS &middot; USP</span></div><div class="assessment-grid">${repository.assessments.types.map(item => `<a class="assessment-card assessment-${item.id}" href="#/kelas/${klass.id}/asesmen/${item.id}"><span class="assessment-mark">${item.id.toUpperCase()}</span><span class="assessment-copy"><strong>${escapeHtml(item.name)}</strong><small>${escapeHtml(item.description)}</small></span><span class="assessment-arrow">&rarr;</span></a>`).join('')}</div></section>`;
}
function renderAssessment(route) {
  const type = assessmentType(route.assessmentType);
  const klass = route.classId ? selectedClass(route.classId) : null;
  if (!type || (route.classId && !klass)) return renderNotFound();
  const targets = klass ? [klass] : repository.classes;
  const files = targets.flatMap(item => assessmentFiles(item.id, type.id).map(file => ({ klass: item, file })));
  const label = type.id.toUpperCase();
  const scope = klass ? `${klass.name} &middot; ` : '';
  return `${renderBreadcrumb([{ label: 'Beranda', href: 'dashboard' }, ...(klass ? [{ label: klass.name, href: `kelas/${klass.id}` }] : []), { label }])}<section class="page-heading"><div><span class="eyebrow">KISI-KISI & CONTOH SOAL</span><h1>${scope}${label}</h1><p>${escapeHtml(type.description)}. File kisi-kisi dan contoh soal akan ditampilkan di halaman ini.</p></div><span class="assessment-heading-mark">${label}</span></section><section class="section-block file-section"><div class="section-heading"><div><span class="eyebrow">${klass ? escapeHtml(klass.name.toUpperCase()) : 'SEMUA KELAS'}</span><h2>File ${label} <span class="heading-count">${files.length}</span></h2></div></div>${files.length ? `<div class="file-list">${files.map(({file}) => renderFileCard(file, null)).join('')}</div>` : `<div class="empty-state"><div class="empty-icon">${icon('file',20)}</div><h3>Belum ada file ${label}</h3><p>Letakkan kisi-kisi atau contoh soal pada folder asesmen kelas, lalu daftarkan file di <code>data/assessments.json</code>.</p></div>`}</section>`;
}

function renderClass(route) {
  const klass = selectedClass(route.classId);
  if (!klass) return renderNotFound();
  const semesters = route.semesterId ? klass.semesters.filter(item => item.id === route.semesterId) : klass.semesters;
  if (route.semesterId && !semesters.length) return renderNotFound();
  const tabs = klass.semesters.map(item => `<a class="semester-tab ${route.semesterId === item.id ? 'active' : ''}" href="#/kelas/${klass.id}/${item.id}">${escapeHtml(item.name)}<span>${item.chapters.length}</span></a>`).join('');
  return `${renderBreadcrumb([{ label: 'Beranda', href: 'dashboard' }, { label: klass.name }])}<section class="page-heading class-heading"><div><span class="eyebrow">KATALOG PEMBELAJARAN · ${ACADEMIC_YEAR}</span><h1>${escapeHtml(klass.name)}</h1><p>Jelajahi materi Koding dan Kecerdasan Artifisial berdasarkan semester.</p></div><span class="class-emblem">${escapeHtml(klass.name.replace('Kelas ', ''))}</span></section><div class="semester-tabs">${tabs}</div>${semesters.map(semester => `<section class="semester-section"><div class="section-heading"><div><span class="eyebrow">${escapeHtml(klass.name.toUpperCase())}</span><h2>${escapeHtml(semester.name)}</h2></div><span class="section-count">${semester.chapters.length} BAB</span></div><div class="chapter-grid">${semester.chapters.map(chapter => renderChapterCard(chapter, klass, semester)).join('')}</div></section>`).join('')}${renderAssessmentCards(klass)}`;
}
function renderChapter(route) {
  const klass = selectedClass(route.classId);
  const { semester, chapter } = findChapter(klass, route.semesterId, route.chapterNumber);
  if (!chapter) return renderNotFound();
  const typeSet = [...new Set(chapter.files.map(file => file.category).filter(Boolean))];
  return `${renderBreadcrumb([{ label: 'Beranda', href: 'dashboard' }, { label: klass.name, href: `kelas/${klass.id}` }, { label: semester.name, href: `kelas/${klass.id}/${semester.id}` }, { label: `BAB ${String(chapter.number).padStart(2, '0')}` }])}<section class="page-heading chapter-heading"><div><span class="eyebrow">${escapeHtml(klass.name)} · ${escapeHtml(semester.name)}</span><h1>BAB ${String(chapter.number).padStart(2, '0')} — ${escapeHtml(chapter.title)}</h1><p>${escapeHtml(chapter.description)}</p></div></section><div class="chapter-summary"><div><span class="summary-label">Alokasi waktu</span><strong>${chapter.totalJP} JP</strong></div><div><span class="summary-label">Estimasi pertemuan</span><strong>${chapter.estimatedMeetings} pertemuan</strong></div><div><span class="summary-label">File tersedia</span><strong>${chapter.files.length} file</strong></div></div><section class="objectives-panel"><div class="section-heading"><div><span class="eyebrow">CAPAIAN PEMBELAJARAN</span><h2>Tujuan pembelajaran</h2></div></div><ul class="objective-list">${chapter.learningObjectives.map(objective => `<li><span class="objective-check">✓</span><span>${escapeHtml(objective)}</span></li>`).join('')}</ul></section><section class="section-block file-section"><div class="section-heading"><div><span class="eyebrow">SUMBER BELAJAR</span><h2>File materi <span class="heading-count">${chapter.files.length}</span></h2></div></div>${chapter.files.length ? `<div class="file-toolbar"><label class="sr-only" for="chapter-file-search">Cari file dalam BAB ini</label><input id="chapter-file-search" type="search" placeholder="Cari file…"><label class="sr-only" for="chapter-category">Filter kategori file</label><select id="chapter-category"><option value="">Semua kategori</option>${typeSet.map(type => `<option value="${escapeHtml(type)}">${escapeHtml(type)}</option>`).join('')}</select></div><div id="chapter-files" class="file-list">${chapter.files.map(file => renderFileCard(file, chapter)).join('')}</div><div id="chapter-files-empty" class="empty-state hidden"><h3>Tidak ada file yang cocok</h3><p>Ubah kata pencarian atau kategori file.</p></div>` : `<div class="empty-state"><div class="empty-icon">${icon('file', 20)}</div><h3>Materi belum tersedia</h3><p>File untuk BAB ini belum ditambahkan. Silakan kembali lagi nanti.</p></div>`}</section>`;
}
function renderAll() {
  const results = searchMaterials(repository.classes, searchQuery);
  const klasses = repository.classes;
  return `${renderBreadcrumb([{ label: 'Beranda', href: 'dashboard' }, { label: 'Semua Materi' }])}<section class="page-heading"><div><span class="eyebrow">PENCARIAN REPOSITORI</span><h1>Semua Materi</h1><p>Cari BAB, tujuan pembelajaran, atau file dari seluruh kelas.</p></div></section><form class="catalog-search" id="catalog-search"><label class="sr-only" for="catalog-query">Cari katalog</label>${icon('search')}<input id="catalog-query" type="search" value="${escapeHtml(searchQuery)}" placeholder="Ketik kata kunci…"><button class="button button-primary" type="submit">Cari</button></form><div class="filter-row"><label><span>Kelas</span><select id="filter-class"><option value="">Semua kelas</option>${klasses.map(klass => `<option value="${klass.id}">${klass.name}</option>`).join('')}</select></label><label><span>Semester</span><select id="filter-semester"><option value="">Semua semester</option><option value="ganjil">Semester Ganjil</option><option value="genap">Semester Genap</option></select></label><label><span>BAB</span><select id="filter-chapter"><option value="">Semua BAB</option>${allChapters().map(({ klass, semester, chapter }) => `<option value="${chapter.id}">${escapeHtml(klass.name)} · ${escapeHtml(semester.name)} · BAB ${String(chapter.number).padStart(2,'0')}</option>`).join('')}</select></label><label><span>Kategori file</span><select id="filter-category"><option value="">Semua kategori</option>${[...new Set(getAllFiles(klasses).map(item => item.file.category).filter(Boolean))].map(cat => `<option>${escapeHtml(cat)}</option>`).join('')}</select></label><label><span>Ekstensi</span><select id="filter-extension"><option value="">Semua ekstensi</option>${[...new Set(getAllFiles(klasses).map(item => item.file.extension || item.file.name.split('.').pop()).filter(Boolean))].map(ext => `<option value="${escapeHtml(ext.toLowerCase())}">.${escapeHtml(ext.toUpperCase())}</option>`).join('')}</select></label></div><div id="catalog-results">${renderResults(results)}</div>`;
}
function renderResults(results) {
  return `<div class="results-caption">${searchQuery ? `${results.length} hasil untuk “${escapeHtml(searchQuery)}”` : `${results.length} BAB dalam katalog`}</div>${results.length ? `<div class="results-list">${results.map(({ klass, semester, chapter, file }) => { const objective = chapter.learningObjectives.find(item => item.toLocaleLowerCase('id-ID').includes(searchQuery.toLocaleLowerCase('id-ID'))); const detail = file?.description || objective || chapter.description; const target = `#/kelas/${klass.id}/${semester.id}/bab-${String(chapter.number).padStart(2,'0')}`; return `<article class="result-card" data-result-href="${target}"><div class="result-context"><span>${escapeHtml(klass.name)}</span><span>${escapeHtml(semester.name)}</span><span>BAB ${String(chapter.number).padStart(2,'0')}</span></div><h2><a href="${target}">${highlight(file?.name || chapter.title, searchQuery)}</a></h2><p>${highlight(detail, searchQuery)}</p>${file ? `<div class="result-file">${renderFileCard(file, chapter)}</div>` : `<span class="availability"><i></i>${chapter.files.length ? `${chapter.files.length} file tersedia` : 'Belum ada file materi'}</span>`}</article>`; }).join('')}</div>` : `<div class="empty-state"><div class="empty-icon">${icon('search', 20)}</div><h3>${searchQuery ? 'Tidak ada hasil ditemukan' : 'Materi belum tersedia'}</h3><p>${searchQuery ? 'Coba kata kunci yang berbeda atau sesuaikan filter.' : 'Belum ada file materi pada katalog ini.'}</p></div>`}`;
}
function renderAbout() {
  return `${renderBreadcrumb([{ label: 'Beranda', href: 'dashboard' }, { label: 'Tentang' }])}<section class="page-heading"><div><span class="eyebrow">TENTANG REPOSITORI</span><h1>KKA Learning Repository</h1><p>Perpustakaan digital materi pembelajaran Koding dan Kecerdasan Artifisial untuk SMA.</p></div></section><article class="about-panel"><h2>Informasi kurikulum</h2><p>Katalog ini disusun mengikuti Program Semester KKA SMA Yadika 5 Jakarta Tahun Pelajaran 2026/2027 untuk kelas X, XI, dan XII.</p><h2>Pengelolaan materi</h2><p>Materi bersifat publik dan read-only. Penambahan BAB dan file dilakukan melalui perubahan data JSON dan commit pada repository. Seluruh file ditempatkan langsung dalam folder BAB. Metadata pertemuan, bila digunakan, hanya menjadi label file.</p><h2>Hak penggunaan</h2><p>Kode situs menggunakan lisensi MIT. File materi tetap menjadi hak pemiliknya kecuali lisensi lain dinyatakan secara terpisah.</p>${isRepositoryConfigured() ? `<p>${repositoryLink()}</p>` : ''}</article>`;
}
function renderNotFound() {
  return `${renderBreadcrumb([{ label: 'Beranda', href: 'dashboard' }, { label: 'Halaman tidak ditemukan' }])}<div class="empty-state not-found"><div class="not-found-code">404</div><h1>Halaman tidak ditemukan</h1><p>Alamat ini tidak cocok dengan halaman yang tersedia.</p><a class="button button-primary" href="#/dashboard">Kembali ke dashboard</a></div>`;
}
function syncHeader(route) {
  document.querySelector('#app-header').innerHTML = renderHeader(searchQuery);
  document.querySelector('[data-profile-open]').innerHTML = avatarFace(getProfile().avatar, 22);
  document.querySelector('#app-sidebar').innerHTML = renderSidebar(repository.classes, route);
  document.querySelector('#app-sidebar').classList.toggle('drawer-open', sidebarOpen);
  document.querySelector('[data-menu-toggle]')?.setAttribute('aria-expanded', String(sidebarOpen));
  document.querySelector('.app-shell').classList.toggle('sidebar-collapsed', localStorage.getItem('kka-sidebar-collapsed') === 'true');
  document.querySelector('#app-footer').innerHTML = footer();
  setTheme(document.documentElement.dataset.theme || 'light');
}
async function render() {
  if (!repository) return;
  const generation = ++renderGeneration;
  applyAccessibleAccent(getProfile().accentColor);
  const route = getRoute();
  syncHeader(route);
  if (route.page === 'arcade') {
    main.innerHTML = arcadeSkeleton();
    try {
      const module = await getArcadeModule();
      await module.loadGames();
      if (generation !== renderGeneration || getRoute().page !== 'arcade') return;
      main.innerHTML = module.renderArcade(route.gameId);
    } catch (error) {
      if (generation === renderGeneration) main.innerHTML = `<div class="error-state"><h2>Arcade tidak dapat dimuat</h2><p>${escapeHtml(error.message || 'Periksa koneksi lalu coba lagi.')}</p><button class="button button-primary" data-arcade-retry>Coba lagi</button></div>`;
    }
  } else {
    main.innerHTML = route.page === 'dashboard' ? renderDashboard() : route.page === 'class' ? renderClass(route) : route.page === 'chapter' ? renderChapter(route) : route.page === 'all' ? renderAll() : route.page === 'assessment' ? renderAssessment(route) : route.page === 'about' ? renderAbout() : renderNotFound();
  }
  if (route.page === 'arcade') normalizeGuessOutputIcons(route.gameId);
  applyAccessibleAccent(getProfile().accentColor);
  document.title = `${route.page === 'dashboard' ? 'Dashboard' : route.page === 'arcade' ? 'KKA Arcade' : route.page === 'chapter' ? `BAB ${route.chapterNumber}` : route.page === 'class' ? selectedClass(route.classId)?.name || 'Kelas' : route.page === 'all' ? 'Semua Materi' : route.page === 'assessment' ? route.assessmentType.toUpperCase() : route.page === 'about' ? 'Tentang' : '404'} · KKA Learning`;
  const savedScroll = traverseHistory ? scrollPositions.get(location.hash) : null;
  traverseHistory = false;
  window.scrollTo({ top: savedScroll || 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
}

document.addEventListener('click', async event => {
  const resultCard = event.target.closest('.result-card[data-result-href]');
  if (resultCard && !event.target.closest('a,button,input,select,textarea,[data-preview-file]')) location.hash = resultCard.dataset.resultHref;
  if (event.target.closest('[data-profile-close]')) document.querySelector('#profile-dialog').close();
  if (event.target.closest('[data-profile-open]')) { window.mascotClicks=(window.mascotClicks||0)+1; if(window.mascotClicks===5){showToast('Beep boop! Rahasia kecil: rasa ingin tahu adalah superpower.');window.mascotClicks=0} }
  if (event.target.closest('[data-profile-open]')) { const p=getProfile(), f=document.querySelector('#profile-form'); f.elements.nickname.value=p.nickname; f.elements.accentColor.value=p.accentColor; document.querySelector('#avatar-grid').innerHTML=['robot','cat','fox','astronaut','alien','penguin','octopus','pixel-bot'].map(id=>`<label class="avatar-option ${p.avatar===id?'selected':''}"><input type="radio" name="avatar" value="${id}" ${p.avatar===id?'checked':''}><span>${avatarFace(id)}</span><small>${id.replace('-',' ')}</small></label>`).join(''); const st=localArcadeStats(); document.querySelector('#profile-stats').textContent=`${st.played} game dimainkan · best ${st.best} · aktivitas belajar lokal`; document.querySelector('#profile-dialog').showModal(); }
  if (event.target.closest('[data-profile-reset]') && confirm('Reset profil lokal?')) { localStorage.removeItem('kka_app_profile_v1'); document.querySelector('#profile-dialog').close(); render(); }
  if (event.target.closest('[data-progress-reset]') && confirm('Hapus semua statistik dan riwayat game lokal?')) { localStorage.removeItem('kka_app_arcade_stats_v1'); localStorage.removeItem('kka_app_arcade_history_v1'); document.querySelector('#profile-dialog').close(); render(); }
  if (event.target.closest('[data-arcade-retry]')) { render(); }
  if (getRoute().page === 'arcade' && (event.target.closest('[data-game-start]') || event.target.closest('[data-game-next]') || event.target.closest('[data-game-hint]') || event.target.closest('[data-answer]'))) {
    const module = await getArcadeModule();
    const start = event.target.closest('[data-game-start]');
    if (start) {
      try { await module.loadGameQuestions(start.dataset.gameStart); }
      catch (error) { showToast(error.message || 'Soal gagal dimuat.', 'error'); return; }
    }
    if (await module.handleArcadeClick(event.target)) render();
  }
  if (event.target.closest('#app-header .global-search svg') && matchMedia('(max-width: 560px)').matches) {
    const form = document.querySelector('#app-header .global-search');
    form.classList.toggle('search-open');
    if (form.classList.contains('search-open')) form.querySelector('input').focus();
  }
  const preview = event.target.closest('[data-preview-file]');
  if (preview) {
    const file = getAllFiles(repository.classes).find(item => item.file.id === preview.dataset.previewFile)?.file || Object.values(repository.assessments.classes).flat().flatMap(item => item.files).find(item => item.id === preview.dataset.previewFile);
    if (file) await openFilePreview(file);
  }
  if (event.target.closest('[data-close-viewer]')) document.querySelector('#viewer-dialog').close();
  if (event.target.closest('[data-menu-toggle]')) { sidebarOpen = !sidebarOpen; document.querySelector('#app-sidebar').classList.toggle('drawer-open', sidebarOpen); event.target.closest('[data-menu-toggle]').setAttribute('aria-expanded', String(sidebarOpen)); event.target.closest('[data-menu-toggle]').setAttribute('aria-label', sidebarOpen ? 'Tutup navigasi' : 'Buka navigasi'); }
  if (event.target.closest('[data-theme-toggle]')) { setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'); applyAccessibleAccent(getProfile().accentColor); }
  if (event.target.closest('[data-sidebar-collapse]')) {
    const next = localStorage.getItem('kka-sidebar-collapsed') !== 'true';
    localStorage.setItem('kka-sidebar-collapsed', String(next)); document.querySelector('.app-shell').classList.toggle('sidebar-collapsed', next);
  }
  if (event.target.closest('#app-sidebar a')) { sidebarOpen = false; document.querySelector('#app-sidebar').classList.remove('drawer-open'); document.querySelector('[data-menu-toggle]')?.setAttribute('aria-expanded', 'false'); document.querySelector('[data-menu-toggle]')?.setAttribute('aria-label', 'Buka navigasi'); }
});
document.addEventListener('pointerover', event => {
  if (event.target.closest('a[href^="#/arcade"]')) prefetchArcade();
});
document.addEventListener('focusin', event => {
  if (event.target.closest('a[href^="#/arcade"]')) prefetchArcade();
});
document.addEventListener('submit', event => {
  const form = event.target;
  if (form.matches('#global-search, #hero-search, #catalog-search')) {
    event.preventDefault();
    const input = form.querySelector('input[type="search"]');
    searchQuery = input.value.trim();
    navigate(`semua-materi${searchQuery ? `?q=${encodeURIComponent(searchQuery)}` : ''}`);
  }
});
document.addEventListener('change', event => {
  if (event.target.matches('#arcade-difficulty,#arcade-class')) { const difficulty=document.querySelector('#arcade-difficulty').value, klass=document.querySelector('#arcade-class').value; document.querySelectorAll('.arcade-card').forEach(card=>card.hidden=Boolean((difficulty&&card.dataset.difficulty!==difficulty)||(klass&&!card.dataset.classes.includes(klass)))); return; }
  if (!event.target.matches('#filter-class, #filter-semester, #filter-chapter, #filter-category, #filter-extension, #chapter-category')) return;
  if (event.target.matches('#chapter-category')) { document.querySelector('#chapter-category').dispatchEvent(new Event('input', { bubbles: true })); return; }
  const filters = { classId: document.querySelector('#filter-class').value, semesterId: document.querySelector('#filter-semester').value, chapterId: document.querySelector('#filter-chapter').value, category: document.querySelector('#filter-category').value, extension: document.querySelector('#filter-extension').value };
  const results = searchMaterials(repository.classes, searchQuery, filters);
  const output = document.querySelector('#catalog-results');
  if (output) output.innerHTML = renderResults(results);
});
document.addEventListener('input', event => {
  if (event.target.matches('#chapter-file-search, #chapter-category')) {
    const query = (document.querySelector('#chapter-file-search')?.value || '').toLocaleLowerCase('id-ID');
    const category = document.querySelector('#chapter-category')?.value || '';
    const cards = [...document.querySelectorAll('#chapter-files .file-card')];
    let visible = 0;
    for (const card of cards) {
      const show = card.textContent.toLocaleLowerCase('id-ID').includes(query) && (!category || card.textContent.includes(category));
      card.hidden = !show; if (show) visible++;
    }
    document.querySelector('#chapter-files-empty')?.classList.toggle('hidden', visible !== 0);
  }
});
window.addEventListener('hashchange', () => { scrollPositions.set(previousHash, window.scrollY); previousHash = location.hash; searchQuery = new URLSearchParams(location.hash.split('?')[1] || '').get('q') || (getRoute().page === 'all' ? searchQuery : ''); render(); });
window.addEventListener('popstate', () => { traverseHistory = true; });
let secretKeys=[]; window.addEventListener('keydown', event => { if (event.key === 'Escape' && sidebarOpen) { sidebarOpen = false; document.querySelector('#app-sidebar').classList.remove('drawer-open'); document.querySelector('[data-menu-toggle]')?.setAttribute('aria-expanded', 'false'); document.querySelector('[data-menu-toggle]')?.setAttribute('aria-label', 'Buka navigasi'); document.querySelector('[data-menu-toggle]')?.focus(); } if(event.key==='Escape'||['INPUT','TEXTAREA','SELECT'].includes(event.target?.tagName)||event.target?.isContentEditable)return; secretKeys.push(event.key);secretKeys=secretKeys.slice(-10);if(secretKeys.join(',')==='ArrowUp,ArrowUp,ArrowDown,ArrowDown,ArrowLeft,ArrowRight,ArrowLeft,ArrowRight,b,a'){showToast('✨ Secret unlocked: keep curious, keep creating!');document.body.classList.add('secret-mode');setTimeout(()=>document.body.classList.remove('secret-mode'),2200)} });
window.addEventListener('scroll', () => {
  let button = document.querySelector('#back-to-top');
  if (window.scrollY > 500 && !button) { button = document.createElement('button'); button.id = 'back-to-top'; button.className = 'back-to-top'; button.setAttribute('aria-label', 'Kembali ke atas'); button.textContent = '↑'; button.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' })); document.body.append(button); }
  else if (window.scrollY <= 500 && button) button.remove();
});

try {
  const savedTheme = localStorage.getItem('kka-theme');
  document.documentElement.dataset.theme = savedTheme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  repository = await loadRepository();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register(new URL('sw.js', APP_BASE), { scope: APP_BASE.pathname }).catch(() => {});
  await render();
} catch (error) {
  main.innerHTML = `<div class="error-state"><div class="error-mark">!</div><h1>Repositori tidak dapat dimuat</h1><p>${escapeHtml(error.message || 'Terjadi kesalahan saat memuat data.')}</p><button class="button button-primary" type="button" onclick="location.reload()">Coba lagi</button></div>`;
  showToast('Gagal memuat data kurikulum.', 'error');
}
