// Controles para teléfonos: palanca para caminar, deslizar para mirar y botones de acción.
import * as THREE from 'three';

export const esTactil = matchMedia('(pointer: coarse)').matches;
if (esTactil) document.body.classList.add('tactil');

const SENSIBILIDAD = 0.0048; // radianes por píxel deslizado
const RADIO_PALANCA = 54;

/** Sustituye a PointerLockControls: no hay bloqueo de puntero en el teléfono. */
export class ControlesTactiles extends THREE.EventDispatcher {
  constructor(camara) {
    super();
    const elemento = document.createElement('div'); // área que recibe los deslizamientos
    elemento.id = 'giro';
    elemento.addEventListener('contextmenu', (e) => e.preventDefault());
    document.body.append(elemento);
    this.isLocked = false;
    const euler = new THREE.Euler(0, 0, 0, 'YXZ');
    const dedos = new Map();

    elemento.addEventListener('pointerdown', (e) => {
      if (!this.isLocked) return;
      dedos.set(e.pointerId, { x: e.clientX, y: e.clientY });
      elemento.setPointerCapture(e.pointerId);
    });
    elemento.addEventListener('pointermove', (e) => {
      const p = dedos.get(e.pointerId);
      if (!p || !this.isLocked) return;
      const dx = e.clientX - p.x;
      const dy = e.clientY - p.y;
      p.x = e.clientX;
      p.y = e.clientY;
      euler.setFromQuaternion(camara.quaternion);
      euler.y -= dx * SENSIBILIDAD;
      euler.x = THREE.MathUtils.clamp(euler.x - dy * SENSIBILIDAD, -Math.PI / 2 + 0.02, Math.PI / 2 - 0.02);
      camara.quaternion.setFromEuler(euler);
    });
    const soltar = (e) => dedos.delete(e.pointerId);
    elemento.addEventListener('pointerup', soltar);
    elemento.addEventListener('pointercancel', soltar);
    this.soltarDedos = () => dedos.clear();
  }
  lock() {
    if (this.isLocked) return;
    this.isLocked = true;
    this.dispatchEvent({ type: 'lock' });
  }
  unlock() {
    if (!this.isLocked) return;
    this.isLocked = false;
    this.soltarDedos();
    this.dispatchEvent({ type: 'unlock' });
  }
}

const el = (tag, id, html = '') => {
  const n = document.createElement(tag);
  if (id) n.id = id;
  n.innerHTML = html;
  return n;
};

const ICONOS = {
  accion: '<svg viewBox="0 0 24 24"><path d="M9 11V5.5a1.5 1.5 0 013 0V10m0 0V4a1.5 1.5 0 013 0v6m0 0V6a1.5 1.5 0 013 0v8a6 6 0 01-6 6h-1a6 6 0 01-5-2.7L4 14a1.5 1.5 0 012.4-1.7L9 15" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  agachar: '<svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M6 17h12" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></svg>',
  soltar: '<svg viewBox="0 0 24 24"><path d="M12 4v11m0 0l-4-4m4 4l4-4M5 20h14" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  pausa: '<svg viewBox="0 0 24 24"><path d="M8 5v14M16 5v14" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg>',
};

/**
 * Crea la palanca, el área de giro y los botones.
 * Devuelve `joy` ({x, y, correr}) que se lee en cada cuadro.
 */
export function crearMandos({ alPulsar, alSoltarAccion, alSoltarObjeto, alAgachar, alPausa }) {
  const joy = { x: 0, y: 0, correr: false };
  const capa = el('div', 'mandos');

  // palanca flotante: aparece donde apoyas el pulgar
  const zona = el('div', 'palanca');
  const base = el('div', 'palanca-base', '<i></i>');
  const pulgar = base.firstChild;
  zona.append(base);
  let dedo = null;
  let centro = { x: 0, y: 0 };
  const poner = (x, y) => { base.style.left = `${x}px`; base.style.top = `${y}px`; };
  const reposo = () => { base.style.left = base.style.top = ''; base.classList.remove('activa'); pulgar.style.transform = ''; };
  const parar = () => { dedo = null; joy.x = joy.y = 0; joy.correr = false; reposo(); };
  zona.addEventListener('pointerdown', (e) => {
    if (dedo !== null) return;
    e.preventDefault();
    dedo = e.pointerId;
    zona.setPointerCapture(dedo);
    centro = { x: e.clientX, y: e.clientY };
    poner(centro.x, centro.y);
    base.classList.add('activa');
  });
  zona.addEventListener('pointermove', (e) => {
    if (e.pointerId !== dedo) return;
    let dx = e.clientX - centro.x;
    let dy = e.clientY - centro.y;
    const d = Math.hypot(dx, dy);
    if (d > RADIO_PALANCA) { dx *= RADIO_PALANCA / d; dy *= RADIO_PALANCA / d; }
    pulgar.style.transform = `translate(${dx}px, ${dy}px)`;
    const f = Math.min(1, d / RADIO_PALANCA);
    const zonaMuerta = f < 0.15;
    joy.x = zonaMuerta ? 0 : (dx / RADIO_PALANCA);
    joy.y = zonaMuerta ? 0 : (-dy / RADIO_PALANCA);
    joy.correr = f > 0.95; // empujar al máximo = correr
    base.classList.toggle('corre', joy.correr);
  });
  for (const t of ['pointerup', 'pointercancel']) zona.addEventListener(t, (e) => { if (e.pointerId === dedo) parar(); });

  const boton = (id, icono, texto) => el('button', id, `${icono}<span>${texto}</span>`);
  const bAccion = boton('b-accion', ICONOS.accion, 'Usar');
  const bAgachar = boton('b-agachar', ICONOS.agachar, 'Agachar');
  const bSoltar = boton('b-soltar', ICONOS.soltar, 'Soltar');
  bSoltar.hidden = true;

  // botón de acción: se mantiene pulsado para rociar o escribir
  bAccion.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    bAccion.setPointerCapture(e.pointerId);
    bAccion.classList.add('activa');
    alPulsar();
  });
  const fin = () => { bAccion.classList.remove('activa'); alSoltarAccion(); };
  bAccion.addEventListener('pointerup', fin);
  bAccion.addEventListener('pointercancel', fin);

  let agachado = false;
  bAgachar.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    agachado = !agachado;
    bAgachar.classList.toggle('activa', agachado);
    alAgachar(agachado);
  });
  bSoltar.addEventListener('pointerdown', (e) => { e.preventDefault(); alSoltarObjeto(); });

  capa.append(zona, bAgachar, bSoltar, bAccion);
  document.body.append(capa);

  // botón de pausa junto a los de la esquina
  const bPausa = el('button', 'b-pausa', ICONOS.pausa);
  bPausa.type = 'button';
  bPausa.title = 'Pausa';
  bPausa.addEventListener('click', alPausa);
  document.getElementById('barra')?.prepend(bPausa);

  for (const n of [capa, bPausa]) n.addEventListener('contextmenu', (e) => e.preventDefault());

  return {
    joy,
    soltarVisible(v) { if (bSoltar.hidden === v) bSoltar.hidden = !v; },
    reiniciar() {
      parar();
      agachado = false;
      bAgachar.classList.remove('activa');
      bAccion.classList.remove('activa');
    },
    jugando(v) { document.body.classList.toggle('jugando', v); },
  };
}
