// Pantalla completa y enlace de Instagram del autor.
const INSTAGRAM = 'https://www.instagram.com/jhordev.ing?lqvp=MThqa25jbnUwOG91Nw==';

const ICONO_IG = `<svg viewBox="0 0 24 24" aria-hidden="true">
  <defs><linearGradient id="ig" x1="0" y1="1" x2="1" y2="0">
    <stop offset="0" stop-color="#feda75"/><stop offset=".3" stop-color="#fa7e1e"/>
    <stop offset=".55" stop-color="#d62976"/><stop offset=".8" stop-color="#962fbf"/><stop offset="1" stop-color="#4f5bd5"/>
  </linearGradient></defs>
  <rect width="24" height="24" rx="6" fill="url(#ig)"/>
  <rect x="4.5" y="4.5" width="15" height="15" rx="4.5" fill="none" stroke="#fff" stroke-width="1.8"/>
  <circle cx="12" cy="12" r="3.6" fill="none" stroke="#fff" stroke-width="1.8"/>
  <circle cx="16.4" cy="7.6" r="1.15" fill="#fff"/>
</svg>`;

const ICONO_PANTALLA = `<svg viewBox="0 0 24 24" aria-hidden="true">
  <path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

const hayPantalla = !!document.documentElement.requestFullscreen;

function alternarPantalla() {
  if (!hayPantalla) return;
  if (document.fullscreenElement) document.exitFullscreen();
  else entrarPantalla();
}

/** Pasa a pantalla completa y, en teléfonos, fuerza la orientación horizontal. */
export function entrarPantalla() {
  if (!hayPantalla || document.fullscreenElement) return;
  document.documentElement.requestFullscreen()
    .then(() => screen.orientation?.lock?.('landscape').catch(() => {}))
    .catch(() => {});
}

const barra = document.createElement('div');
barra.id = 'barra';
barra.innerHTML = `
  <button type="button" title="Pantalla completa (F)">${ICONO_PANTALLA}<span>Pantalla completa</span> <kbd>F</kbd></button>
  <a href="${INSTAGRAM}" target="_blank" rel="noopener noreferrer" title="Sígueme en Instagram">${ICONO_IG}<span>Sígueme <b>@jhordev.ing</b></span></a>`;
document.body.append(barra);

const boton = barra.querySelector('button');
boton.onclick = () => {
  alternarPantalla();
  boton.blur();
};
if (!hayPantalla) boton.hidden = true; // iPhone no permite pantalla completa
document.addEventListener('fullscreenchange', () => {
  // en pantalla completa el panel de la sesión se pliega para despejar la vista
  document.body.classList.toggle('pantalla-completa', !!document.fullscreenElement);
  if (document.fullscreenElement) document.getElementById('mision')?.classList.add('plegado');
  boton.querySelector('span').textContent = document.fullscreenElement ? 'Salir de pantalla completa' : 'Pantalla completa';
});
addEventListener('keydown', (e) => {
  if (e.target.matches?.('input, textarea')) return;
  if (e.code === 'KeyF' && !e.repeat && !e.ctrlKey && !e.metaKey) alternarPantalla();
});
