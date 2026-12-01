import { assetUrl } from './config.js';

export async function loadRepository() {
  const response = await fetch(assetUrl('data/curriculum.json'));
  if (!response.ok) throw new Error(`Kurikulum gagal dimuat (${response.status}).`);
  const curriculum = await response.json();
  const assessmentResponse = await fetch(assetUrl('data/assessments.json'));
  if (!assessmentResponse.ok) throw new Error(`Data asesmen gagal dimuat (${assessmentResponse.status}).`);
  const assessments = await assessmentResponse.json();
  const classes = await Promise.all(curriculum.classes.map(async item => {
    const res = await fetch(assetUrl(item.dataFile));
    if (!res.ok) throw new Error(`Data ${item.name} gagal dimuat (${res.status}).`);
    const data = await res.json();
    return { ...item, ...data };
  }));
  const ids = new Set();
  for (const klass of classes) for (const semester of klass.semesters || []) for (const chapter of semester.chapters || []) {
    if (!Number.isInteger(chapter.totalJP) || chapter.totalJP % 2 !== 0) throw new Error(`${chapter.title}: total JP harus bilangan genap.`);
    chapter.estimatedMeetings = chapter.totalJP / 2;
    if (!Array.isArray(chapter.files)) chapter.files = [];
    for (const file of chapter.files) {
      if (ids.has(file.id)) throw new Error(`ID file duplikat: ${file.id}`);
      ids.add(file.id);
      if (String(file.path || '').split('/').some(part => part === '..')) throw new Error(`Path file tidak valid: ${file.path}`);
    }
  }
  for (const groups of Object.values(assessments.classes || {})) for (const group of groups) for (const file of group.files || []) {
    if (ids.has(file.id)) throw new Error(`ID file duplikat: ${file.id}`);
    ids.add(file.id);
    if (String(file.path || '').split('/').some(part => part === '..')) throw new Error(`Path file tidak valid: ${file.path}`);
  }
  return { curriculum, classes, assessments };
}
