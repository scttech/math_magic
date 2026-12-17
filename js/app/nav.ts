// Every page's nav includes this, so importing init.ts here guarantees the
// content registry and active profile are bootstrapped even on pages that
// forget to import it directly.
import type { Profile } from '../core/types.ts';
import '../app/init.ts';
import { getActiveProfile } from '../core/profileStore.ts';
import { avatarIconUrl } from './avatars.ts';
import { mountCalculator } from './calculator.ts';
import { mountGlossaryPopover } from './glossaryPopover.ts';

const LINKS = [
  { href: 'index.html', label: 'Home' },
  { href: 'learn.html', label: 'Learn' },
  { href: 'quiz.html', label: 'Quiz' },
  { href: 'worksheet.html', label: 'Worksheets' },
  { href: 'skills.html', label: 'Skills' },
  { href: 'games.html', label: 'Games' },
  { href: 'dashboard.html', label: 'Progress' },
  { href: 'profiles.html', label: 'Profiles' },
  { href: 'settings.html', label: 'Settings' },
];

// index.html is the only page at the site root (required for GitHub Pages);
// every other page lives one level down in pages/. This nav is shared by
// both, so hrefs are resolved relative to wherever it's currently mounted.
const inPagesDir = /\/pages\//.test(location.pathname);

function resolveHref(href: string) {
  if (href === 'index.html') return inPagesDir ? '../index.html' : href;
  return inPagesDir ? href : `pages/${href}`;
}

function escapeHtml(str: string) {
  return str.replace(/[&<>"']/g, (c: string) => (({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }) as Record<string, string>)[c]);
}

function navLinksHtml(activeHref: string | null) {
  return LINKS.map((link) => {
    const isActive = link.href === activeHref;
    return `<li><a href="${resolveHref(link.href)}"${isActive ? ' class="active" aria-current="page"' : ''}>${link.label}</a></li>`;
  }).join('');
}

function profileHtml(profile: Profile | null) {
  if (!profile) return '';
  const avatar = profile.avatarIcon ? `<img class="avatar-thumb" src="${avatarIconUrl(profile.avatarIcon)}" alt="" />` : '\u{1F464} ';
  return `<a href="${resolveHref('profiles.html')}" class="nav-profile">${avatar}${escapeHtml(profile.name)}</a>`;
}

export function renderNav(activeHref: string | null) {
  mountCalculator();
  mountGlossaryPopover();

  const mount = document.getElementById('site-nav');
  if (!mount) return;
  mount.setAttribute('aria-label', 'Main navigation');
  const faviconSrc = new URL('../../assets/images/favicon-32.png', import.meta.url).href;
  mount.innerHTML = `<a href="${resolveHref('index.html')}" class="nav-brand"><img class="nav-brand-icon" src="${faviconSrc}" alt="" width="28" height="28" />Math Magic</a>
    <ul class="nav-links">${navLinksHtml(activeHref)}</ul>
    ${profileHtml(getActiveProfile())}`;
}
