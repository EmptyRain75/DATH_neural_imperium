const root = document.documentElement;
const themeToggle = document.querySelector('[data-theme-toggle]');
let savedTheme = null;
try { savedTheme = localStorage.getItem('neural_atlas_theme'); } catch {}
if (savedTheme === 'light') root.classList.remove('dark');
if (savedTheme === 'dark') root.classList.add('dark');

function updateThemeControl() {
  if (!themeToggle) return;
  const dark = root.classList.contains('dark');
  themeToggle.textContent = dark ? '☼' : '☾';
  themeToggle.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
  themeToggle.setAttribute('title', dark ? 'Switch to light theme' : 'Switch to dark theme');
}

themeToggle?.addEventListener('click', () => {
  root.classList.toggle('dark');
  try { localStorage.setItem('neural_atlas_theme', root.classList.contains('dark') ? 'dark' : 'light'); } catch {}
  updateThemeControl();
  window.dispatchEvent(new CustomEvent('atlas:themechange'));
});
updateThemeControl();

const currentPath = location.pathname;
const graphLink = document.querySelector('[data-nav="graph"]');
const indexLink = document.querySelector('[data-nav="index"]');
if (graphLink && /graph\.html$/.test(currentPath)) graphLink.setAttribute('aria-current', 'page');
else if (indexLink) indexLink.setAttribute('aria-current', 'page');

let toastTimer;
window.atlasToast = (message) => {
  const toast = document.querySelector('[data-toast]');
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 1800);
};

window.atlasCopy = async (text) => {
  try {
    await navigator.clipboard.writeText(text);
    window.atlasToast('Copied to clipboard');
  } catch {
    const area = document.createElement('textarea');
    area.value = text;
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    window.atlasToast(ok ? 'Copied to clipboard' : 'Copy unavailable');
  }
};
