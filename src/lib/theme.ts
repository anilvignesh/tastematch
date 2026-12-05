/** Light or dark. Follows the phone's setting; `?theme=dark|light|auto` overrides it and is remembered. */
const KEY = 'tm-theme';

export function applyTheme(): void {
  const asked = new URLSearchParams(location.search).get('theme');
  if (asked === 'dark' || asked === 'light') localStorage.setItem(KEY, asked);
  if (asked === 'auto') localStorage.removeItem(KEY);
  const media = matchMedia('(prefers-color-scheme: dark)');
  const set = () => {
    const pick = localStorage.getItem(KEY) ?? (media.matches ? 'dark' : 'light');
    document.documentElement.dataset.theme = pick;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', pick === 'dark' ? '#17140f' : '#faf1e8');
  };
  set();
  media.addEventListener('change', set);
}
