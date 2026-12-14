const root = document.documentElement;
const theme = document.querySelector('#theme');
const menu = document.querySelector('#menu');
const nav = document.querySelector('#nav');
root.classList.add('enhanced');

function setTheme(dark) {
  root.classList.toggle('dark', dark);
  theme.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
  window.dispatchEvent(new Event('themechange'));
}
let preference;
try { preference = localStorage.getItem('theme'); } catch {}
setTheme(preference === 'dark');
theme.hidden = false;
theme.onclick = () => {
  setTheme(!root.classList.contains('dark'));
  try { localStorage.setItem('theme', root.classList.contains('dark') ? 'dark' : 'light'); } catch {}
};

function toggleMenu(open) {
  nav.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
}
menu.hidden = false;
menu.onclick = () => {
  toggleMenu(!nav.classList.contains('open'));
  if (nav.classList.contains('open')) nav.querySelector('a').focus();
};
document.addEventListener('click', e => { if (!menu.contains(e.target)) toggleMenu(false); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && nav.classList.contains('open')) {
    toggleMenu(false);
    menu.focus();
  }
});

