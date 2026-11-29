import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

import { Constructor } from './geometria.js';
import { crearMateriales, gestor, lienzo } from './materiales.js';
import { construirSala, carteles, X, Z, PUERTA_1, PUERTA_2 } from './sala.js';
import { construirMuebles, crearAsientos } from './muebles.js';
import * as equipos from './equipos.js';
import { construirExterior, cieloNoche, ZONAS } from './exterior.js';
import { iniciarSonido, sonido } from './sonido.js';
import { iniciarPc } from './pc.js';
import { crearIncendio } from './incendio.js';
import { crearFantasma } from './fantasma.js';
import { entrarPantalla } from './barra.js';
import { crearEscape } from './escape.js';
import { esTactil, ControlesTactiles, crearMandos } from './tactil.js';

const $ = (id) => document.getElementById(id);

// ---------- motor ----------
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.shadowMap.autoUpdate = false; // sombras solo cuando algo se mueve
document.body.prepend(renderer.domElement);

const escena = new THREE.Scene();
escena.background = cieloNoche();
const camara = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.05, 150);
escena.add(camara);

const pmrem = new THREE.PMREMGenerator(renderer);
escena.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

// ---------- luces ----------
const ambiente = new THREE.HemisphereLight(0x7f99e0, 0x1c2230, 0.3);
escena.add(ambiente);

// luz de la luna: entra por las ventanas del lado izquierdo
const sol = new THREE.DirectionalLight(0x9db6ff, 0.75);
sol.position.set(-14, 17, 6);
sol.castShadow = true;
sol.shadow.mapSize.set(4096, 4096);
Object.assign(sol.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, near: 1, far: 60 });
sol.shadow.bias = -0.0003;
sol.shadow.normalBias = 0.03;
escena.add(sol);
const luces = [];
for (const x of [-1.75, 1.75]) {
  for (const z of [-3.2, 3.4]) {
    const l = new THREE.SpotLight(0xf6f8ff, 13, 11, 1.35, 0.85, 1.4);
    l.position.set(x, 3.75, z);
    l.target.position.set(x * 0.65, 0, z);
    l.castShadow = false;
    l.shadow.mapSize.set(1024, 1024);
    l.shadow.bias = -0.0004;
    l.shadow.normalBias = 0.025;
    l.shadow.radius = 4;
    escena.add(l, l.target);
    luces.push(l);
  }
}
const rebotes = [-3.8, 3.8].map((z) => {
  const l = new THREE.PointLight(0xfff6e8, 2.6, 9, 1.6);
  l.position.set(0, 3.3, z);
  escena.add(l);
  return l;
});

// ---------- escena ----------
const M = crearMateriales();
const b = new Constructor(escena);

const interactivos = {
  lista: [],
  agregar(objetos, texto, usar) {
    const item = { texto, usar };
    for (const o of [objetos].flat()) {
      o.userData.item = item;
      this.lista.push(o);
    }
  },
};

construirSala(escena, b, M);
M.pared.shadowSide = M.techo.shadowSide = THREE.DoubleSide;
const mob = construirMuebles(escena, b, M);
b.terminar();
const asientos = crearAsientos(escena, Constructor, M, mob.asientos);
const puertas = equipos.puertas(escena, M);
const ventiladores = equipos.ventiladores(escena, M);
const reguladores = equipos.reguladores(escena, M);
const interruptores = equipos.interruptores(escena, M);
const tubos = equipos.lamparas(escena, M);
const sala = equipos.proyeccion(escena, M);
const cosas = equipos.accesorios(escena, M);

let sombrasPendientes = 30;
const refrescarSombras = (cuadros = 2) => { sombrasPendientes = Math.max(sombrasPendientes, cuadros); };

// ---------- interfaz ----------
let temporizador;
function decir(texto, ms = 3500) {
  $('mensaje').textContent = texto;
  clearTimeout(temporizador);
  temporizador = setTimeout(() => { $('mensaje').textContent = ''; }, ms);
}

const tareas = {
  luz: 'Encuentra los interruptores y prende las luces',
  pistas: 'Reúne las 4 pistas del código (A, B, C, D)',
  caja: 'Abre la caja fuerte del mostrador',
  fuego: 'Sobrecarga: ¡apaga el incendio con el extintor!',
  gabinete: 'Abre el gabinete de red (llave + destornillador)',
  cable: 'Saca un cable de una PC y conéctalo a la laptop',
  claude: 'Pregúntale a Claude cómo salir',
  botiquin: 'Abre el botiquín y toma la llave',
  evacua: 'Abre la puerta principal y escapa',
};
const sufijos = {};
const pasoLi = {};
function pintarPasos() {
  Object.keys(tareas).forEach((id, i) => {
    pasoLi[id].textContent = hechas.has(id) || i <= hechas.size ? `${tareas[id]} ${sufijos[id] ?? ''}`.trim() : '🔒 ???';
  });
}
function setPaso(id, texto) { sufijos[id] = texto; pintarPasos(); }
const hechas = new Set();
for (const [id, texto] of Object.entries(tareas)) {
  const li = document.createElement('li');
  li.id = `t-${id}`;
  pasoLi[id] = li;
  $('mision').querySelector('ol').append(li);
}
pintarPasos();
$('progreso').textContent = `0/${Object.keys(tareas).length}`;
$('mision').querySelector('h2').onclick = () => $('mision').classList.toggle('plegado');
if (esTactil) $('mision').classList.add('plegado');
function lograr(id) {
  if (!tareas[id] || hechas.has(id)) return;
  hechas.add(id);
  $(`t-${id}`).classList.add('hecho');
  sonido.logro();
  $('progreso').textContent = `${hechas.size}/${Object.keys(tareas).length}`;
  pintarPasos();
}

let modal = null; // 'visor' | 'pc'
function abrirModal(cual) {
  modal = cual;
  $(cual).classList.remove('oculto');
  teclas.clear();
  controles.unlock();
}
function cerrarModal() {
  if (!modal) return;
  $(modal).classList.add('oculto');
  modal = null;
  controles.lock();
}
function leer(titulo, imagen) {
  $('visor').querySelector('img').src = imagen.toDataURL ? imagen.toDataURL() : imagen.src;
  $('visor').querySelector('figcaption').textContent = `${titulo} — clic o E para cerrar`;
  abrirModal('visor');
}
$('visor').onclick = cerrarModal;
iniciarPc(() => {}, cerrarModal, () => escape.alPrecision());
carteles(escena, interactivos, leer);
const fuera = construirExterior(escena, M, interactivos, leer);
const { reja } = fuera;
interactivos.agregar(reja.hoja.children, () => `${reja.abierta ? 'Cerrar' : 'Abrir'} la reja`, () => {
  reja.abierta = !reja.abierta;
  sonido.puerta();
});

// ---------- jugador ----------
const controles = esTactil ? new ControlesTactiles(camara) : new PointerLockControls(camara, renderer.domElement);
const teclas = new Set();
const jugador = { alto: 1.62, sentado: null, andado: 0, entro: false };
camara.position.set(5.3, jugador.alto, -Z + 2.3); // en el pasillo, frente a la puerta del laboratorio
camara.lookAt(3.5, 1.5, -Z + 0.6);

const RADIO = 0.2;
function choca(x, z) {
  const enPuerta = (p) => p.abierta && z > p.z0 + 0.1 && z < p.z1 - 0.1;
  const paso = enPuerta(puertas[1]) || (enPuerta(puertas[0]) && reja.abierta);
  if (x > X - RADIO) {
    if (x < X + 0.35) return !paso;
    const [x0, x1, z0, z1] = fuera.tachos;
    if (x < x1 + RADIO && x > x0 && z > z0 - RADIO && z < z1 + RADIO) return true;
    return !ZONAS.some(([a, c, d, e]) => x >= a && x <= c && z >= d && z <= e);
  }
  if (x < -X + RADIO || z < -Z + RADIO || z > Z - RADIO) return true;
  return mob.obstaculos.some(([x0, x1, z0, z1]) => x > x0 - RADIO && x < x1 + RADIO && z > z0 - RADIO && z < z1 + RADIO);
}

function levantarse() {
  const s = jugador.sentado;
  if (!s) return;
  jugador.sentado = null;
  s.asiento.grupo.visible = true;
  camara.position.set(s.desde.x, camara.position.y, s.desde.z);
}

function mover(dt) {
  const agachado = teclas.has('KeyC');
  if (jugador.sentado) {
    camara.position.y += (jugador.sentado.asiento.alto - camara.position.y) * Math.min(1, dt * 8);
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD'].some((k) => teclas.has(k)) || Math.hypot(joy.x, joy.y) > 0.3) levantarse();
    return;
  }
  const adelante = THREE.MathUtils.clamp((teclas.has('KeyW') || teclas.has('ArrowUp') ? 1 : 0) - (teclas.has('KeyS') || teclas.has('ArrowDown') ? 1 : 0) + joy.y, -1, 1);
  const lado = THREE.MathUtils.clamp((teclas.has('KeyD') || teclas.has('ArrowRight') ? 1 : 0) - (teclas.has('KeyA') || teclas.has('ArrowLeft') ? 1 : 0) + joy.x, -1, 1);
  const fuerza = Math.min(1, Math.hypot(adelante, lado));
  const rapidez = (agachado ? 0.9 : teclas.has('ShiftLeft') || joy.correr ? 3.1 : 1.65) * (1 - incendio.mareo * 0.65);
  const dir = new THREE.Vector3();
  camara.getWorldDirection(dir);
  dir.y = 0;
  dir.normalize();
  let dx = dir.x * adelante - dir.z * lado;
  let dz = dir.z * adelante + dir.x * lado;
  if (incendio.mareo && Math.hypot(dx, dz) > 0) {
    // mareado: los pasos se desvían de un lado a otro
    const desvio = Math.sin(performance.now() / 420) * incendio.mareo;
    [dx, dz] = [dx - dz * desvio, dz + dx * desvio];
  }
  const n = Math.hypot(dx, dz);
  let altura = (agachado ? 1.05 : jugador.alto) - incendio.mareo * 0.45;
  if (n > 0) {
    dx *= (rapidez * fuerza * dt) / n;
    dz *= (rapidez * fuerza * dt) / n;
    const p = camara.position;
    if (!choca(p.x + dx, p.z)) p.x += dx;
    if (!choca(p.x, p.z + dz)) p.z += dz;
    const antes = Math.floor(jugador.andado / 0.7);
    jugador.andado += Math.hypot(dx, dz);
    if (Math.floor(jugador.andado / 0.7) > antes) sonido.paso();
    altura += Math.sin((jugador.andado / 0.7) * Math.PI * 2) * 0.022;
  }
  camara.position.y += (altura - camara.position.y) * Math.min(1, dt * 12);
  if (camara.position.x < X - 1.0) {
    jugador.entro = true;
    escape.encerrar(); // la puerta se cierra con llave
  }
  if (jugador.entro && camara.position.x > X + 0.6 && !hechas.has('evacua')) {
    lograr('evacua');
    escape.fin();
  }
}

// ---------- mano y objetos que se sostienen ----------
const mano = new THREE.Group();
mano.position.set(0.24, -0.23, -0.42);
camara.add(mano);
const piel = new THREE.MeshStandardMaterial({ color: 0xb98064, roughness: 0.65 });
const brazo = new THREE.Group();
const capsula = (r, l, x, y, z, rx = Math.PI / 2, rz = 0) => {
  const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, l, 4, 10), piel);
  m.position.set(x, y, z);
  m.rotation.set(rx, 0, rz);
  brazo.add(m);
};
capsula(0.036, 0.2, 0.07, -0.08, 0.14, 1.15, 0);
capsula(0.036, 0.035, 0.015, -0.032, 0);
for (let i = 0; i < 4; i++) capsula(0.0095, 0.055, -0.02 + i * 0.022, -0.02, -0.06);
capsula(0.011, 0.045, -0.04, -0.02, -0.015, 1.2, -0.7);
mano.add(brazo);
mano.visible = false;

let enMano = null; // { tipo, objeto, origen }
let escape = null; // el juego de escape (se crea más abajo)
function tomar(tipo, objeto, escala, giro) {
  soltar();
  enMano = { tipo, objeto, padre: objeto.parent, pos: objeto.position.clone(), rot: objeto.rotation.clone(), esc: objeto.scale.clone() };
  mano.add(objeto);
  objeto.position.set(-0.01, 0.02, -0.04);
  objeto.rotation.set(...giro);
  objeto.scale.setScalar(escala);
  mano.visible = true;
  refrescarSombras();
}
function soltar() {
  if (!enMano) return;
  pulsaciones = 0;
  const previo = enMano;
  const { objeto, padre, pos, rot, esc } = enMano;
  padre.add(objeto);
  objeto.position.copy(pos);
  objeto.rotation.copy(rot);
  objeto.scale.copy(esc);
  enMano = null;
  mano.visible = false;
  sonido.extintor(false);
  escape?.alSoltar(previo);
  refrescarSombras();
}

// ---------- interacciones ----------
let lucesOn = false;
function brillo(f = 1) {
  luces.forEach((l) => { l.intensity = lucesOn ? 8 * f : 0; });
  tubos.emissiveIntensity = lucesOn ? 2.6 * f : 0.03;
}
function ponerLuces(on) {
  lucesOn = on;
  brillo();
  rebotes.forEach((l) => { l.intensity = on ? 2.2 : 0; });
  ambiente.intensity = on ? 0.95 : 0.3;
  escena.environmentIntensity = on ? 0.3 : 0.06;
  interruptores.forEach((i) => { i.tecla.rotation.x = on ? -0.2 : 0.2; });
  refrescarSombras();
}
interruptores.forEach((i) => interactivos.agregar(i.grupo.children, () => `${lucesOn ? 'Apagar' : 'Prender'} las luces`, () => {
  if (escape.estado.apagon) return decir('Sin energía: el gabinete se quemó. Los interruptores no responden.', 4000);
  if (!escape.estado.encerrado) return decir('Aún no estás dentro del laboratorio.', 2500);
  ponerLuces(!lucesOn);
  sonido.clic();
  if (lucesOn) lograr('luz');
}));

reguladores.forEach((r, i) => {
  const v = ventiladores[i];
  interactivos.agregar(r.objetos.flatMap((o) => (o.isGroup ? o.children : [o])), () => `Regulador ${i + 1}: ${v.nivel || 'OFF'} → ${(v.nivel + 1) % 6 || 'OFF'}`, () => {
    v.nivel = (v.nivel + 1) % 6;
    r.perilla.rotation.z = -v.nivel * (Math.PI / 6);
    sonido.clic();
    sonido.ventilador(ventiladores.reduce((s, f) => s + f.nivel, 0) / 5);
    if (v.nivel) lograr('ventilador');
  });
});

puertas.forEach((p) => interactivos.agregar(p.hoja, () => `${p.abierta ? 'Cerrar' : 'Abrir'} puerta`, () => {
  p.abierta = !p.abierta;
  sonido.puerta();
}));

mob.puestos.forEach((p) => {
  interactivos.agregar(p.funda, () => `Quitar funda del equipo ${p.n}`, () => {
    p.funda.visible = false;
    sonido.tela();
    escape.alQuitarFunda(p);
    refrescarSombras();
  });
  const fondo = lienzo(512, 288, (g) => {
    const d = g.createLinearGradient(0, 0, 512, 288);
    d.addColorStop(0, '#12386b'); d.addColorStop(1, '#2a8fd0');
    g.fillStyle = d; g.fillRect(0, 0, 512, 288);
    g.fillStyle = '#fff'; g.textAlign = 'center';
    g.font = 'bold 40px system-ui'; g.fillText(`Equipo ${p.n}`, 256, 125);
    g.font = '24px system-ui'; g.fillText('Laboratorio de IA · UCSS', 256, 170);
    g.fillStyle = '#0b1a30'; g.fillRect(0, 262, 512, 26);
  });
  interactivos.agregar(p.vidrio, () => (p.funda.visible ? '' : p.encendida ? 'Usar la PC' : 'Encender la PC'), () => {
    if (p.funda.visible) return;
    if (escape.estado.apagon) return decir('Sin energía: la PC no enciende.');
    if (!p.encendida) {
      p.encendida = true;
      p.vidrio.material.map = fondo;
      p.vidrio.material.color.set(0xffffff);
      p.vidrio.material.needsUpdate = true;
      sonido.encender();
    } else {
      abrirModal('pc');
    }
  });
});

asientos.forEach((a) => interactivos.agregar(a.grupo.children, () => 'Sentarse', () => {
  levantarse();
  jugador.sentado = { asiento: a, desde: camara.position.clone() };
  a.grupo.visible = false;
  camara.position.x = a.grupo.position.x;
  camara.position.z = a.grupo.position.z;
  if (a.tipo === 'silla') camara.rotation.set(-0.28, 0, 0, 'YXZ');
  if (a.tipo === 'taburete') camara.lookAt(-0.2, 1.1, -2.9); // el docente mira a la clase
  decir('Sentado. Muévete (WASD) para levantarte.', 2500);
  refrescarSombras();
}));

const { ecran, proyector } = sala;
interactivos.agregar(ecran.objetos, () => `${ecran.abajo ? 'Subir' : 'Bajar'} el ecran`, () => {
  ecran.abajo = !ecran.abajo;
  sonido.tela();
});

let pulsaciones = 0; // como el control real: la señal "agarra" recién a la tercera
function usarProyector() {
  if (!proyector.encendido) {
    sonido.clic();
    pulsaciones++;
    // la luz del proyector parpadea con cada intento
    proyector.led.material.color.set(0xffe27a);
    setTimeout(() => proyector.led.material.color.set(proyector.encendido ? 0x30ff70 : 0xff7a00), 180);
    if (pulsaciones < 3) {
      decir(pulsaciones === 1 ? 'Clic… no agarró. Apunta y vuelve a presionar (1 de 3)' : 'Clic… casi. Una vez más (2 de 3)', 2500);
      return;
    }
    pulsaciones = 0;
    proyector.encendido = true;
    proyector.indice = 0;
    ecran.abajo = true;
    sonido.encender();
    lograr('proyector');
    decir('Proyector encendido. Clic: siguiente diapositiva · Q: dejar el control', 4500);
  } else {
    proyector.indice++;
    if (proyector.indice >= proyector.diapositivas.length) proyector.encendido = false;
    sonido.clic();
  }
  if (proyector.encendido) proyector.imagen.material.map = proyector.diapositivas[proyector.indice];
  proyector.led.material.color.set(proyector.encendido ? 0x30ff70 : 0xff7a00);
}
interactivos.agregar(cosas.control.children, () => 'Tomar control del proyector', () => {
  tomar('control', cosas.control, 1, [0.5, 0, 0]);
  decir('Tienes el control. Presiona prender (clic) hasta 3 veces.');
});

interactivos.agregar(cosas.extintor.children, () => 'Tomar el extintor', () => {
  tomar('extintor', cosas.extintor, 0.55, [0, 0.6, 0]);
  decir('Mantén el clic para rociar. Q para devolverlo.');
});

interactivos.agregar(cosas.botiquin.children, () => 'Revisar el botiquín', () => decir('Botiquín: gasas, vendas, alcohol, guantes y curitas. Úsalo solo en emergencias.', 4500));
interactivos.agregar(mob.bidon, () => 'Tomar un vaso de agua', () => {
  sonido.sorbo();
  decir('Glu, glu… ¡refrescante! (pero lejos de las computadoras)');
});

sala.plumones.forEach((p) => interactivos.agregar(p.malla, () => `Tomar plumón ${p.nombre}`, () => {
  soltar();
  const copia = p.malla.clone();
  escena.add(copia);
  tomar('plumon', copia, 1, [Math.PI / 2 - 0.5, 0, 0]);
  enMano.color = p.color;
  enMano.padre = new THREE.Group(); // la copia desaparece al soltarla
  decir('Apunta a la pizarra y mantén el clic para escribir.');
}));
interactivos.agregar(sala.mota, () => 'Borrar la pizarra', () => {
  escape.borrarPizarra();
  sonido.tela();
});
interactivos.agregar(sala.pizarra, () => (enMano?.tipo === 'plumon' ? 'Mantén el clic para escribir' : 'Toma un plumón para escribir'), () => {});

// ---------- juego de escape ----------
escape = crearEscape({
  escena, interactivos, M, mob, puertas, reja, sala, proyector, ventiladores, reguladores, camara, cosas,
  decir, lograr, setPaso, abrirModal, cerrarModal, tomar, soltar, leer, ponerLuces, brillo,
  enMano: () => enMano,
  lucesOn: () => lucesOn,
  hayModal: () => !!modal,
});

// ---------- apuntar ----------
const rayo = new THREE.Raycaster();
const centro = new THREE.Vector2();
let apuntado = null, trazo = null, pulsado = false;

function visible(o) {
  for (; o; o = o.parent) if (!o.visible) return false;
  return true;
}
const solidos = [];
escena.traverse((o) => { if (o.isMesh && !o.userData.noRayo) solidos.push(o); });
// la mano y lo que sostiene no deben tapar la puntería
const enLaMano = (o) => { for (; o; o = o.parent) if (o === mano) return true; return false; };

function apuntar() {
  rayo.setFromCamera(centro, camara);
  rayo.far = 3.2;
  apuntado = null;
  for (const golpe of rayo.intersectObjects(solidos, false)) {
    const o = golpe.object;
    if (!visible(o) || enLaMano(o) || o.material === proyector.haz.material) continue;
    const item = o.userData.item;
    if (item) {
      const texto = item.texto();
      if (texto) apuntado = { item, texto, golpe };
    }
    if (o !== proyector.imagen) break; // lo primero que tapa la vista manda
  }
  const conMano = enMano?.tipo === 'control' ? 'Clic: usar el proyector' : '';
  $('aviso').textContent = apuntado ? `${esTactil ? '' : 'E · '}${apuntado.texto}` : conMano;
  $('mira').classList.toggle('activa', !!apuntado);
}

let tinta = 0;
function escribir() {
  if (!pulsado || enMano?.tipo !== 'plumon' || apuntado?.golpe.object !== sala.pizarra) {
    trazo = null;
    return;
  }
  const { uv } = apuntado.golpe;
  const p = [uv.x * 1600, (1 - uv.y) * 480];
  const g = sala.ctx;
  g.strokeStyle = enMano.color;
  g.lineWidth = 6;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(...(trazo ?? p));
  g.lineTo(p[0] + 0.1, p[1]);
  g.stroke();
  if (trazo) tinta += Math.hypot(p[0] - trazo[0], p[1] - trazo[1]);
  if (tinta > 250) lograr('pizarra');
  trazo = p;
  sala.pizarraTex.needsUpdate = true;
}

// ---------- incendio del armario (minijuego) ----------
const incendio = crearIncendio({
  escena, camara, decir,
  lienzoRender: renderer.domElement,
  lograr: () => sonido.logro(),
});

// ---------- susto: alumno fantasma sentado en la silla del equipo 5 ----------
const sillaFantasma = asientos.filter((a) => a.tipo === 'silla')[4];
const fantasma = crearFantasma({ escena, camara, silla: sillaFantasma });

// ---------- espuma del extintor ----------
const N = 350;
const posiciones = new Float32Array(N * 3).fill(-20);
const particulas = Array.from({ length: N }, () => ({ v: new THREE.Vector3(), vida: 0 }));
const geoEspuma = new THREE.BufferGeometry();
geoEspuma.setAttribute('position', new THREE.BufferAttribute(posiciones, 3));
const puff = lienzo(64, 64, (g) => {
  const d = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  d.addColorStop(0, 'rgba(255,255,255,.9)'); d.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = d; g.fillRect(0, 0, 64, 64);
});
const espuma = new THREE.Points(geoEspuma, new THREE.PointsMaterial({ map: puff, size: 0.17, transparent: true, depthWrite: false, opacity: 0.75 }));
espuma.frustumCulled = false;
escena.add(espuma);
let siguiente = 0;
function actualizarEspuma(dt) {
  const activo = pulsado && enMano?.tipo === 'extintor';
  sonido.extintor(activo);
  if (activo) {
    const dir = camara.getWorldDirection(new THREE.Vector3());
    const origen = mano.getWorldPosition(new THREE.Vector3()).addScaledVector(dir, 0.2);
    for (let i = 0; i < 6; i++) {
      const k = siguiente++ % N;
      origen.toArray(posiciones, k * 3);
      particulas[k].v.copy(dir).multiplyScalar(2.6 + Math.random()).add(new THREE.Vector3().randomDirection().multiplyScalar(0.45));
      particulas[k].vida = 1.1;
    }
  }
  particulas.forEach((p, k) => {
    if (p.vida <= 0) return;
    p.vida -= dt;
    p.v.multiplyScalar(1 - dt * 1.8);
    p.v.y -= dt * 0.5;
    posiciones[k * 3] += p.v.x * dt;
    posiciones[k * 3 + 1] += p.v.y * dt;
    posiciones[k * 3 + 2] += p.v.z * dt;
    if (p.vida <= 0) posiciones[k * 3 + 1] = -20;
  });
  geoEspuma.attributes.position.needsUpdate = true;
}

// ---------- entradas ----------
let gesto = 0;
function usar() {
  if (apuntado) {
    apuntado.item.usar();
    gesto = 1;
  }
}
addEventListener('keydown', (e) => {
  if (modal === 'visor' && e.code === 'KeyE') return cerrarModal();
  if (modal === 'libreta' && e.code === 'KeyN') return cerrarModal();
  if (modal || !controles.isLocked) return;
  if (e.code === 'KeyN' && !e.repeat) return escape.abrirLibreta();
  teclas.add(e.code);
  if (e.code === 'KeyE' && !e.repeat) usar();
  if (e.code === 'KeyQ') soltar();
});
addEventListener('keyup', (e) => teclas.delete(e.code));
function pulsarAccion() {
  pulsado = true;
  if (enMano?.tipo === 'control' && (!apuntado || apuntado.golpe.object === proyector.imagen || apuntado.golpe.object.material?.color?.getHex() === 0xf3f2ec)) {
    usarProyector();
    gesto = 1;
  } else if (enMano?.tipo !== 'extintor') usar();
}
addEventListener('mousedown', (e) => {
  if (esTactil || !controles.isLocked || e.button !== 0) return;
  pulsarAccion();
});
addEventListener('mouseup', () => { pulsado = false; });

// controles táctiles (solo se crean en teléfonos y tabletas)
const mandos = esTactil ? crearMandos({
  alPulsar: () => { if (controles.isLocked) pulsarAccion(); },
  alSoltarAccion: () => { pulsado = false; },
  alSoltarObjeto: () => { if (controles.isLocked) soltar(); },
  alAgachar: (v) => { if (v) teclas.add('KeyC'); else teclas.delete('KeyC'); },
  alPausa: () => controles.unlock(),
}) : null;
const joy = mandos?.joy ?? { x: 0, y: 0, correr: false };

const boton = $('entrar');
boton.disabled = true;
gestor.onLoad = () => {
  boton.disabled = false;
  boton.textContent = 'Jugar';
  refrescarSombras(4);
};
boton.onclick = () => {
  iniciarSonido();
  if (esTactil) entrarPantalla();
  controles.lock();
};
controles.addEventListener('lock', () => {
  document.body.classList.add('jugando');
  $('inicio').classList.add('oculto');
  mandos?.jugando(true);
});
controles.addEventListener('unlock', () => {
  document.body.classList.remove('jugando');
  teclas.clear();
  mandos?.reiniciar();
  mandos?.jugando(false);
  pulsado = false;
  if (!modal) {
    $('inicio').classList.remove('oculto');
    boton.textContent = 'Continuar';
  }
});

// ---------- postproceso ----------
const composer = new EffectComposer(renderer);
composer.renderTarget1.samples = composer.renderTarget2.samples = 4;
composer.addPass(new RenderPass(escena, camara));
const ao = new GTAOPass(escena, camara, innerWidth, innerHeight);
ao.updateGtaoMaterial({ radius: 0.35, distanceExponent: 1.5, thickness: 0.5, scale: 1.1 });
composer.addPass(ao);
composer.addPass(new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.18, 0.35, 1.25));
composer.addPass(new OutputPass());
$('calidad').onchange = () => refrescarSombras();

addEventListener('resize', () => {
  camara.aspect = innerWidth / innerHeight;
  camara.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  composer.setSize(innerWidth, innerHeight);
});

// ---------- bucle ----------
ponerLuces(false);
const reloj = new THREE.Timer();
let estadoFuego = 'esperando';
function cuadro(dt) {
  if (controles.isLocked) {
    mover(dt);
    escape.actualizar(dt, { incendio });
    if (incendio.estado !== estadoFuego) {
      if (estadoFuego === 'ardiendo' && (incendio.estado === 'apagado' || incendio.estado === 'mareado')) escape.apagon();
      estadoFuego = incendio.estado;
    }
  }
  mandos?.soltarVisible(!!enMano);

  for (const v of ventiladores) {
    v.velocidad += (v.nivel * 3.2 - v.velocidad) * Math.min(1, dt * 0.9);
    v.rotor.rotation.y += v.velocidad * dt;
  }
  for (const p of [...puertas, reja]) {
    const meta = p.abierta ? p.abiertaEn : 0;
    if (Math.abs(meta - p.giro) > 0.002) {
      p.giro += (meta - p.giro) * Math.min(1, dt * 5);
      p.grupo.rotation.y = p.giro;
      refrescarSombras();
    }
  }
  const metaEcran = ecran.abajo ? 1 : 0;
  if (Math.abs(metaEcran - ecran.t) > 0.001) {
    ecran.t += Math.sign(metaEcran - ecran.t) * Math.min(Math.abs(metaEcran - ecran.t), dt * 0.6);
    ecran.aplicar();
    refrescarSombras();
  }
  const proyectando = proyector.encendido && ecran.t > 0.99;
  proyector.imagen.visible = proyector.haz.visible = proyectando;

  gesto = Math.max(0, gesto - dt * 4);
  brazo.position.z = -Math.sin(gesto * Math.PI) * 0.1;
  if (!enMano) mano.visible = gesto > 0;

  apuntar();
  escribir();
  actualizarEspuma(dt);
  incendio.actualizar(dt, {
    jugando: controles.isLocked,
    adentro: Math.abs(camara.position.x) < X && Math.abs(camara.position.z) < Z,
    rociando: pulsado && enMano?.tipo === 'extintor',
    enAgua: escape.disparo, // la sobrecarga provoca el incendio
  });

  const enSitioDocente = jugador.sentado?.asiento.tipo === 'taburete';
  const tranquilo = controles.isLocked && incendio.estado !== 'ardiendo' && incendio.estado !== 'mareado';
  fantasma.actualizar(dt, tranquilo && enSitioDocente, tranquilo && jugador.sentado?.asiento === sillaFantasma);

  if (sombrasPendientes > 0) {
    renderer.shadowMap.needsUpdate = true;
    sombrasPendientes--;
  }
  if ($('calidad').checked) composer.render();
  else renderer.render(escena, camara);
}
renderer.setAnimationLoop((t) => {
  reloj.update(t);
  cuadro(Math.min(reloj.getDelta(), 0.05));
});

// para depurar y hacer capturas desde la consola
window.aula = { escape, fantasma, incendio, reja, controles, jugador, mob, asientos, reguladores, ventiladores, interruptores, sala, cosas, hechas, camara, escena, cuadro, ponerLuces, ecran, proyector, interactivos, renderer, puertas, THREE };
