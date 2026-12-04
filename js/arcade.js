import { assetUrl } from './config.js';
import { escapeHtml, icon } from './utils.js';
import { getProfile, avatarFace } from './profile.js';

const STATS = 'kka_app_arcade_stats_v1';
const HISTORY = 'kka_app_arcade_history_v1';
const jokes = ['Bug ditemukan. Developer selamat.', 'AI masih belajar, kamu juga.', 'Your brain.exe is running successfully.', 'Error 404: Rasa ingin menyerah tidak ditemukan.'];
const emptyStats = () => ({ played: 0, best: 0, correct: 0, bests: {} });
let games = [];
let questions = {};
let state = null;
const gameIcons = { 'guess-output': 'terminal', 'bug-hunter': 'bug', 'logic-lab': 'puzzle', 'ai-detective': 'detective', 'prompt-master': 'sparkle' };
const isGuessOutput = game => game.id === 'guess-output' || game.thumbnail === 'terminal' || game.title?.toLocaleLowerCase('en').includes('guess the output');
const terminalGlyph = (size = 36) => `<svg aria-hidden="true" data-icon="terminal" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="m7 9 3 3-3 3m6 0h4"/></svg>`;
const gameIcon = (game, size = 36) => isGuessOutput(game) ? terminalGlyph(size) : icon(gameIcons[game.id] || 'gamepad', size);

export function stats() {
  try {
    const saved = JSON.parse(localStorage.getItem(STATS)) || {};
    return {
      played: Number.isFinite(saved.played) ? saved.played : 0,
      best: Number.isFinite(saved.best) ? saved.best : 0,
      correct: Number.isFinite(saved.correct) ? saved.correct : 0,
      bests: saved.bests && typeof saved.bests === 'object' ? saved.bests : {}
    };
  } catch { return emptyStats(); }
}

export async function loadGames() {
  if (games.length) return;
  const response = await fetch(assetUrl('data/arcade/games.json'));
  if (!response.ok) throw new Error('Daftar game arcade gagal dimuat.');
  games = await response.json();
}

export async function loadGameQuestions(gameId) {
  if (questions[gameId]) return;
  const game = games.find(item => item.id === gameId);
  if (!game) throw new Error('Game tidak ditemukan.');
  const result = await fetch(assetUrl(`data/arcade/${game.data}`));
  if (!result.ok) throw new Error(`Soal ${game.title} gagal dimuat.`);
  const rows = await result.json();
  const invalid = !Array.isArray(rows) || rows.length === 0 || rows.some(q =>
      !q.id || !q.classLevel || !q.difficulty || !q.question || !Array.isArray(q.options) ||
      !q.options.includes(q.correctAnswer) || !q.explanation || !q.hint ||
      (q.codeOptions !== undefined && (!Array.isArray(q.codeOptions) || q.codeOptions.some(option => typeof option !== 'string' || !q.options.includes(option))))
  );
  if (invalid) throw new Error(`Schema soal ${game.title} tidak valid.`);
  questions[game.id] = rows;
}

export function renderArcade(id = null) {
  const saved = stats();
  const profile = getProfile();
  if (id) {
    const game = games.find(item => item.id === id);
    if (!game) return '<div class="empty-state">Game tidak ditemukan.</div>';
    if (state?.game.id !== id) state = null;
    return renderPlay(game);
  }
  state = null;
  return `<section class="arcade-hero"><div><span class="eyebrow">KKA ARCADE</span><h1>Belajar sambil bermain.</h1><p>Asah logika, coding, dan literasi AI lewat tantangan singkat. Skor hanya untuk keseruan belajar.</p><a class="button button-primary" href="#/arcade/guess-output">Mulai bermain</a></div><div class="arcade-mascot" aria-hidden="true">${icon('gamepad',128)}</div></section><div class="arcade-toolbar"><div><strong>${games.length} game tersedia</strong><span> · ${saved.played} dimainkan · best ${saved.best} poin</span></div><div><label>Difficulty <select id="arcade-difficulty"><option value="">Semua</option><option>Easy</option><option>Medium</option><option>Hard</option></select></label><label>Kelas <select id="arcade-class"><option value="">Semua</option><option>X</option><option>XI</option><option>XII</option></select></label></div></div><div class="arcade-grid" id="arcade-grid">${games.map(gameCard).join('')}</div><p class="arcade-personal">${avatarFace(profile.avatar)} ${escapeHtml(profile.nickname || 'Code Explorer')} · ${saved.correct} jawaban benar</p>`;
}

function gameCard(game) {
  const isTerminalGame = isGuessOutput(game);
  return `<article class="arcade-card" data-game-id="${escapeHtml(game.id)}" data-difficulty="${escapeHtml(game.difficulty)}" data-classes="${game.classes.map(escapeHtml).join(',')}"><div class="game-art ${isTerminalGame ? 'terminal-game-art' : ''}" aria-hidden="true">${gameIcon(game,48)}</div><span class="eyebrow">${escapeHtml(game.category)}</span><h2>${escapeHtml(game.title)}</h2><p>${escapeHtml(game.description)}</p><div class="game-meta">${escapeHtml(game.difficulty)} · Kelas X–XII</div><a class="button button-primary" href="#/arcade/${encodeURIComponent(game.id)}">Mainkan</a></article>`;
}

function renderPlay(game) {
  if (!state) return `<a class="text-link" href="#/arcade">← Kembali ke Arcade</a><section class="game-intro"><span class="game-art" aria-hidden="true">${gameIcon(game,42)}</span><span class="eyebrow">${escapeHtml(game.category)}</span><h1>${escapeHtml(game.title)}</h1><p>${escapeHtml(game.instructions)}</p><button class="button button-primary" data-game-start="${escapeHtml(game.id)}">Mulai Game</button></section>`;
  if (state.done) return `<section class="game-summary"><span class="eyebrow">SESI SELESAI</span><h1>Skor kamu: ${state.score}</h1><p>${state.correct} benar · ${state.wrong} salah · ${Math.round(state.correct / state.items.length * 100)}% akurasi · ${Math.floor((Date.now() - state.started) / 1000)} detik</p><p>Personal best: ${stats().bests[game.id] || state.score}</p><p class="secret-joke">${escapeHtml(state.joke)}</p><button class="button button-primary" data-game-start="${escapeHtml(game.id)}">Main lagi</button> <a class="button" href="#/arcade">Keluar</a></section>`;

  const question = state.items[state.index];
  const answered = state.answerIndex !== null;
  return `<a class="text-link" href="#/arcade">← Keluar game</a><section class="play-panel"><div class="play-top"><span>${escapeHtml(game.title)}</span><span>Soal ${state.index + 1}/${state.items.length} · Skor ${state.score}</span></div><div class="progress-track" role="progressbar" aria-label="Progress permainan" aria-valuemin="0" aria-valuemax="${state.items.length}" aria-valuenow="${state.index}"><span style="width:${state.index / state.items.length * 100}%"></span></div><div class="question-content">${renderQuestionContent(question.question)}</div><button class="hint-button" data-game-hint aria-controls="game-hint" ${state.hintShown ? 'aria-expanded="true"' : 'aria-expanded="false"'}>${icon('lightbulb',16)} Petunjuk</button><p class="hint-copy" id="game-hint" ${state.hintShown ? '' : 'hidden'}>${escapeHtml(question.hint)}</p><div class="answer-options">${question.options.map((option, index) => {
    const isCorrect = option === question.correctAnswer;
    const selectedWrong = answered && index === state.answerIndex && !state.answerCorrect;
    return `<button class="answer-option ${answered && isCorrect ? 'correct' : ''} ${selectedWrong ? 'wrong' : ''}" data-answer="${index}" ${answered ? 'disabled' : ''}>${renderAnswerOption(option, question)}</button>`;
  }).join('')}</div><div class="answer-feedback" aria-live="polite">${answered ? `<strong>${state.answerCorrect ? 'Benar! +100 poin' : 'Belum tepat.'}</strong><p>${escapeHtml(question.explanation)}</p>` : ''}</div><button class="button button-primary next-button" data-game-next ${answered ? '' : 'hidden'}>${state.index === state.items.length - 1 ? 'Lihat hasil' : 'Soal berikutnya'}</button></section>`;
}

function isPythonCode(block) {
  const lines = block.trim().split('\n');
  const codeLine = /^(?:\s{4,})?(?:#|@|\w+\s*(?:=|\+=|-=|\*=|\/=)|(?:if|elif|else|for|while|def|class|return|print|import|from|with|try|except|finally|raise|pass|break|continue)\b|[\w.]+\s*\()/;
  return lines.length > 1 ? lines.some(line => codeLine.test(line)) && lines.every(line => !line.trim() || codeLine.test(line) || /^\s/.test(line)) : codeLine.test(lines[0]);
}

function highlightPython(source) {
  const token = /#[^\n]*|(?:'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*")|\b(?:False|None|True|and|as|assert|async|await|break|class|continue|def|del|elif|else|except|finally|for|from|global|if|import|in|is|lambda|nonlocal|not|or|pass|raise|return|try|while|with|yield)\b|\b(?:abs|all|any|bool|dict|enumerate|float|input|int|len|list|map|max|min|print|range|set|str|sum|tuple|type|zip)\b|\b\d+(?:\.\d+)?\b|(?:\/\/\=|\*\*\=|==|!=|<=|>=|\+=|-=|\*=|\/=|\/\/|\+|-|\*|\/|%|=|<|>)|\b[A-Za-z_]\w*\b/g;
  const classes = [
    ['comment', /^#/], ['string', /^(?:'|")/], ['keyword', /^(?:False|None|True|and|as|assert|async|await|break|class|continue|def|del|elif|else|except|finally|for|from|global|if|import|in|is|lambda|nonlocal|not|or|pass|raise|return|try|while|with|yield)$/],
    ['builtin', /^(?:abs|all|any|bool|dict|enumerate|float|input|int|len|list|map|max|min|print|range|set|str|sum|tuple|type|zip)$/], ['number', /^\d/], ['operator', /^(?:==|!=|<=|>=|\+=|-=|\*=|\/=|\/\/=|\*\*=|[+\-*\/%=<>])$/]
  ];
  let output = '', cursor = 0;
  for (const match of source.matchAll(token)) {
    output += escapeHtml(source.slice(cursor, match.index));
    const text = match[0], kind = classes.find(([, pattern]) => pattern.test(text))?.[0];
    output += kind ? `<span class="syntax-${kind}">${escapeHtml(text)}</span>` : escapeHtml(text);
    cursor = match.index + text.length;
  }
  output += escapeHtml(source.slice(cursor));
  return output;
}

function renderQuestionContent(value) {
  const blocks = String(value).split(/\n\s*\n/);
  const codeIndex = blocks.findIndex(isPythonCode);
  if (codeIndex < 0) return `<h1 class="question-prompt">${escapeHtml(value).replace(/\n/g, '<br>')}</h1>`;
  const prompt = blocks.slice(0, codeIndex).join('\n\n').trim();
  const source = blocks.slice(codeIndex).join('\n\n').trimEnd();
  return `${prompt ? `<h1 class="question-prompt">${escapeHtml(prompt).replace(/\n/g, '<br>')}</h1>` : '<h1 class="question-prompt">Perhatikan potongan kode berikut.</h1>'}<figure class="question-code"><figcaption>Python${state.game.id === 'bug-hunter' ? ' · Kode tantangan' : ''}</figcaption><pre tabindex="0" aria-label="Kode Python, gunakan tombol panah untuk menggulir secara horizontal"><code class="language-python">${highlightPython(source)}</code></pre></figure>`;
}

function renderAnswerOption(value, question) {
  const option = String(value);
  // Code typography is opt-in per question; never infer it from ordinary answer text.
  if (Array.isArray(question.codeOptions) && question.codeOptions.includes(option)) {
    return `<code class="answer-code language-python">${highlightPython(option)}</code>`;
  }
  return escapeHtml(option);
}

function shuffled(items) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function generatedQuestions(gameId) {
  const id = `dynamic-${Date.now()}-${Math.floor(Math.random() * 1e6)}`;
  const base = { classLevel: 'X', difficulty: 'Easy' };
  if (gameId === 'guess-output') {
    const left = 2 + Math.floor(Math.random() * 9);
    const right = 2 + Math.floor(Math.random() * 8);
    const result = left + right;
    const answer = String(result);
    const distractors = new Set([result + 1, result - 1, left * right, result + 3].filter(value => value !== result));
    while (distractors.size < 3) distractors.add(result + 10 + distractors.size);
    return [{ ...base, id, difficulty: 'Easy', question: `Apa output dari kode ini?\n\nangka = ${left}\nangka += ${right}\nprint(angka)`, options: shuffled([answer, ...[...distractors].slice(0, 3).map(String)]), correctAnswer: answer, explanation: `Operator += menambahkan ${right} ke nilai awal ${left}, sehingga hasilnya ${result}.`, hint: 'Operator += sama dengan menjumlahkan lalu menyimpan kembali nilainya.' }];
  }
  if (gameId === 'logic-lab') {
    const start = 2 + Math.floor(Math.random() * 12);
    const step = 2 + Math.floor(Math.random() * 7);
    const answer = start + step * 4;
    return [{ ...base, id, question: `Pola angka: ${start}, ${start + step}, ${start + 2 * step}, ${start + 3 * step}, … Angka berikutnya?`, options: shuffled([...new Set([answer, answer + step, answer - step, answer + 1])]), correctAnswer: answer, explanation: `Setiap langkah bertambah ${step}, jadi angka selanjutnya adalah ${answer}.`, hint: 'Cari selisih antara dua angka yang berurutan.' }];
  }
  if (gameId === 'bug-hunter') {
    const cases = [
      { code: 'nilai = 8\nprint(total)', answer: 'Name Error', why: 'Nama total belum pernah didefinisikan.' },
      { code: "umur = 16\nprint(umur + '1')", answer: 'Type Error', why: 'Integer dan string tidak dapat dijumlahkan langsung.' },
      { code: 'if skor > 75\n    print("Lulus")', answer: 'Syntax Error', why: 'Baris if memerlukan tanda titik dua di akhir kondisi.' },
      { code: 'for i in range(3):\n    print(i)', answer: 'Indentasi valid', why: 'Baris print merupakan isi blok for karena menjorok empat spasi.' }
    ];
    const item = cases[Math.floor(Math.random() * cases.length)];
    const options = item.answer === 'Indentasi valid'
      ? shuffled(['Indentasi valid', 'Syntax Error', 'Name Error', 'Type Error'])
      : shuffled(['Syntax Error', 'Name Error', 'Type Error', 'Indentation Error']);
    return [{ ...base, id, question: `Temukan jenis error pada kode berikut:\n\n${item.code}`, options, correctAnswer: item.answer, explanation: item.why, hint: 'Periksa nama variabel, tipe data, tanda baca, dan indentasi.' }];
  }
  if (gameId === 'ai-detective') {
    const subjects = ['rekomendasi video', 'filter email spam', 'pengenal gambar'];
    const subject = subjects[Math.floor(Math.random() * subjects.length)];
    return [{ ...base, id, difficulty: 'Medium', question: `Sebuah sistem ${subject} menemukan pola dari banyak contoh berlabel dan memperbaiki modelnya setelah dievaluasi. Pendekatan mana yang paling tepat?`, options: shuffled(['Machine learning', 'Aturan tetap saja', 'Penyimpanan file', 'Kalkulator biasa']), correctAnswer: 'Machine learning', explanation: 'Machine learning mempelajari pola dari contoh. Kualitas data dan evaluasi tetap penting; hasilnya tidak otomatis netral atau selalu benar.', hint: 'Sistem belajar dari contoh, bukan hanya menjalankan satu aturan yang ditulis tetap.' }];
  }
  if (gameId === 'prompt-master') {
    const topics = ['if/else', 'perulangan', 'fungsi Python'];
    const topic = topics[Math.floor(Math.random() * topics.length)];
    const best = `Jelaskan ${topic} untuk siswa SMA dengan analogi sehari-hari, satu contoh Python singkat, dan penjelasan tiap baris.`;
    return [{ ...base, question: `Pilih prompt terbaik untuk belajar ${topic}.`, options: shuffled([best, `Jelaskan ${topic}.`, 'Buat jawaban yang keren dan panjang.', 'Ceritakan semua hal tentang komputer.']), correctAnswer: best, explanation: 'Prompt yang jelas menyebut topik, audiens, konteks, dan bentuk jawaban. Periksa lagi jawaban AI karena bisa keliru.', hint: 'Cari prompt yang menyebut topik, siapa pembacanya, dan bentuk output.' }];
  }
  return [];
}

function sessionQuestions(game) {
  const pool = [...(questions[game.id] || []), ...generatedQuestions(game.id), ...generatedQuestions(game.id)];
  return shuffled(pool).slice(0, Math.min(5, pool.length)).map(question => ({
    ...question,
    options: shuffled(question.options)
  }));
}

function startGame(game) {
  const pool = game ? sessionQuestions(game) : [];
  if (!pool.length) return false;
  state = {
    game,
    items: pool,
    index: 0,
    score: 0,
    correct: 0,
    wrong: 0,
    started: Date.now(),
    done: false,
    answerIndex: null,
    answerCorrect: false,
    hintShown: false
  };
  return true;
}

function finishGame() {
  state.done = true;
  const old = stats();
  const bests = { ...old.bests, [state.game.id]: Math.max(old.bests[state.game.id] || 0, state.score) };
  localStorage.setItem(STATS, JSON.stringify({
    played: old.played + 1,
    best: Math.max(old.best, state.score),
    correct: old.correct + state.correct,
    bests
  }));
  try {
    const history = JSON.parse(localStorage.getItem(HISTORY) || '[]');
    history.push({ gameId: state.game.id, score: state.score, date: Date.now() });
    localStorage.setItem(HISTORY, JSON.stringify(history.slice(-50)));
  } catch { /* History is optional; scores remain available. */ }
  state.joke = jokes[Math.floor(Math.random() * jokes.length)];
}

export function handleArcadeClick(target) {
  const startButton = target.closest('[data-game-start]');
  if (startButton) return startGame(games.find(game => game.id === startButton.dataset.gameStart));

  if (!state || state.done) return false;
  if (target.closest('[data-game-hint]')) {
    state.hintShown = true;
    const hint = document.querySelector('.hint-copy');
    if (hint) hint.hidden = false;
    target.closest('[data-game-hint]').setAttribute('aria-expanded', 'true');
    return true;
  }

  const answer = target.closest('[data-answer]');
  if (answer && state.answerIndex === null) {
    const question = state.items[state.index];
    const index = Number(answer.dataset.answer);
    state.answerIndex = index;
    state.answerCorrect = question.options[index] === question.correctAnswer;
    if (state.answerCorrect) {
      state.correct += 1;
      state.score += 100;
    } else state.wrong += 1;
    return true;
  }

  if (target.closest('[data-game-next]') && state.answerIndex !== null) {
    state.index += 1;
    if (state.index >= state.items.length) finishGame();
    else {
      state.answerIndex = null;
      state.answerCorrect = false;
      state.hintShown = false;
    }
    return true;
  }
  return false;
}
