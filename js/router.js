export function getRoute() {
  const parts = location.hash.replace(/^#\/?/, '').split('?')[0].split('/').filter(Boolean);
  if (!parts.length || parts[0] === 'dashboard') return { page: 'dashboard' };
  if (parts[0] === 'tentang') return { page: 'about' };
  if (parts[0] === 'semua-materi') return { page: 'all' };
  if (parts[0] === 'arcade') return { page: 'arcade', gameId: parts[1] || null };
  if (parts[0] === 'asesmen' && ['sts','sas','usp'].includes(parts[1])) return { page: 'assessment', assessmentType: parts[1] };
  if (parts[0] === 'kelas' && parts[1]) {
    const assessmentIndex = parts.indexOf('asesmen', 2);
    const assessmentType = assessmentIndex >= 0 ? parts[assessmentIndex + 1] : null;
    const route = { page: 'class', classId: parts[1], semesterId: parts[2] === 'asesmen' ? null : parts[2] || null, chapterNumber: null, assessmentType: null };
    if (['sts','sas','usp'].includes(assessmentType)) {
      route.page = 'assessment';
      route.assessmentType = assessmentType;
    }
    if (parts[3]?.startsWith('bab-')) {
      route.page = 'chapter';
      route.chapterNumber = Number(parts[3].slice(4));
    }
    return route;
  }
  return { page: 'not-found' };
}

export function navigate(path) {
  const hash = `#/${path.replace(/^\/#?\/?/, '')}`;
  if (location.hash === hash) window.dispatchEvent(new HashChangeEvent('hashchange'));
  else location.hash = hash;
}
