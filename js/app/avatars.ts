// Manifest of selectable profile avatar icons (see assets/images/avatars/).
// Filenames only — profileStore stores just the filename, and views resolve
// it to a path via avatarIconUrl() so the storage format doesn't bake in a path.
export const AVATAR_ICONS = Array.from({ length: 41 }, (_, i) => `avatar-${String(i + 1).padStart(2, '0')}.jpg`);

// The URL is built relative to this module so that Vite can find the files and
// include them in the build.
export function avatarIconUrl(filename: string) {
  return new URL(`../../assets/images/avatars/${filename.replace(/\.jpg$/, '')}.jpg`, import.meta.url).href;
}
