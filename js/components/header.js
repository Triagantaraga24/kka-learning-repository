import { icon } from '../utils.js';
import { avatarFace } from '../profile.js';

export function renderHeader(query = '') {
  return `<div class="topbar-inner"><button class="icon-button mobile-menu" type="button" data-menu-toggle aria-controls="app-sidebar" aria-expanded="false" aria-label="Buka navigasi">${icon('menu')}</button><a href="#/dashboard" class="brand" aria-label="KKA Learning Repository, beranda"><span class="brand-mark">K</span><span><strong>KKA Learning</strong><small>Repository</small></span></a><form class="global-search" id="global-search"><label class="sr-only" for="global-query">Cari materi</label>${icon('search')}<input id="global-query" name="q" type="search" placeholder="Cari materi, BAB, atau tujuan pembelajaran…" value="${query}" autocomplete="off"><kbd>Enter</kbd></form><button class="icon-button profile-trigger" type="button" data-profile-open aria-label="Buka profil">${avatarFace('robot',22)}</button><button class="icon-button theme-toggle" data-theme-toggle type="button" aria-label="Aktifkan mode gelap"></button></div>`;
}
