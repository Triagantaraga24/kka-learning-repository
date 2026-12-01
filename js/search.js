export function searchMaterials(classes, query, filters = {}) {
  const term = query.trim().toLocaleLowerCase('id-ID');
  const results = [];
  for (const klass of classes) for (const semester of klass.semesters) for (const chapter of semester.chapters) {
    if (filters.classId && filters.classId !== klass.id) continue;
    if (filters.semesterId && filters.semesterId !== semester.id) continue;
    if (filters.chapterId && filters.chapterId !== chapter.id) continue;
    if (filters.chapterId && filters.chapterId !== chapter.id) continue;
    const chapterText = [chapter.title, chapter.description, ...chapter.learningObjectives].join(' ').toLocaleLowerCase('id-ID');
    const chapterHit = !term || chapterText.includes(term);
    let chapterAdded = false;
    for (const file of chapter.files) {
      if (filters.category && file.category !== filters.category) continue;
      if (filters.extension && String(file.extension || file.name.split('.').pop()).toLowerCase() !== filters.extension) continue;
      const fileHit = [file.name, file.description, file.category].join(' ').toLocaleLowerCase('id-ID').includes(term);
      if (fileHit && (term || filters.category || filters.extension)) results.push({ klass, semester, chapter, file });
    }
    if (chapterHit && !filters.category && !filters.extension) { results.push({ klass, semester, chapter, file: null }); chapterAdded = true; }
  }
  return results;
}

export function getAllFiles(classes) {
  const files = [];
  for (const klass of classes) for (const semester of klass.semesters) for (const chapter of semester.chapters) {
    for (const file of chapter.files) files.push({ klass, semester, chapter, file });
  }
  return files;
}
