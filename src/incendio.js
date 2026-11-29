// Minijuego: la primera vez que intentas tomar agua se incendia el armario eléctrico.
// Hay que apagarlo con el extintor en 10 segundos o explota y quedas mareado.
import * as THREE from 'three';
import { X, Z } from './sala.js';
import { lienzo } from './materiales.js';
import { sonido } from './sonido.js';

const LIMITE = 10;          // segundos para apagarlo
const ROCIADO = 1.8;        // segundos rociando para apagarlo
const MAREO = 14;           // segundos que dura el mareo

// armario eléctrico (ver muebles.js)
const FRENTE = Z - 0.53;
const FOCO = new THREE.Vector3(-X + 0.6, 1.35, FRENTE);

function manchaSuave(centro, borde) {
  return lienzo(64, 64, (g) => {
    const d = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    d.addColorStop(0, centro);
    d.addColorStop(1, borde);
    g.fillStyle = d;
    g.fillRect(0, 0, 64, 64);
  });
}

/** Lengua de fuego: ancha abajo y en punta arriba. */
function lengua(abajo, arriba) {
  return lienzo(64, 96, (g) => {
    const d = g.createLinearGradient(0, 96, 0, 0);
    d.addColorStop(0, abajo);
    d.addColorStop(1, arriba);
    g.fillStyle = d;
    g.filter = 'blur(3px)';
    g.beginPath();
    g.moveTo(32, 4);
    g.bezierCurveTo(40, 30, 54, 44, 50, 68);
    g.bezierCurveTo(48, 92, 16, 92, 14, 68);
    g.bezierCurveTo(10, 46, 30, 36, 32, 4);
    g.fill();
  });
}

/** Nube de partículas que nacen, suben y mueren. */
function particulas(escena, n, textura, tamano, mezcla, opacidad) {
  const pos = new Float32Array(n * 3).fill(-30);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const puntos = new THREE.Points(geo, new THREE.PointsMaterial({
    map: textura, size: tamano, transparent: true, depthWrite: false, opacity: opacidad, blending: mezcla,
  }));
  puntos.frustumCulled = false;
  puntos.userData.noRayo = true;
  puntos.raycast = () => {};
  escena.add(puntos);
  const datos = Array.from({ length: n }, () => ({ v: new THREE.Vector3(), vida: 0 }));
  let siguiente = 0;
  return {
    emitir(x, y, z, vx, vy, vz, vida) {
      const k = siguiente++ % n;
      pos[k * 3] = x; pos[k * 3 + 1] = y; pos[k * 3 + 2] = z;
      datos[k].v.set(vx, vy, vz);
      datos[k].vida = vida;
    },
    avanzar(dt, empuje = 0) {
      datos.forEach((p, k) => {
        if (p.vida <= 0) return;
        p.vida -= dt;
        p.v.y += empuje * dt;
        pos[k * 3] += p.v.x * dt;
        pos[k * 3 + 1] = Math.min(3.9, pos[k * 3 + 1] + p.v.y * dt);
        pos[k * 3 + 2] += p.v.z * dt;
        if (p.vida <= 0) pos[k * 3 + 1] = -30;
      });
      geo.attributes.position.needsUpdate = true;
    },
  };
}

function interfaz() {
  const estilo = document.createElement('style');
  estilo.textContent = `
    #alarma { position: fixed; inset: 0; pointer-events: none; z-index: 5; opacity: 0;
      box-shadow: inset 0 0 160px 50px rgba(255,30,20,.85); }
    #hudFuego { position: fixed; left: 50%; top: 18px; transform: translateX(-50%); z-index: 6; pointer-events: none;
      width: min(520px, 90vw); padding: 12px 18px; border-radius: 12px; background: #2a0905ee; border: 2px solid #ff5a3c; text-align: center; }
    #hudFuego b { display: block; font-size: 22px; }
    #hudFuego .reloj { font-size: 34px; font-weight: 800; color: #ffd25a; }
    #hudFuego .barra { height: 10px; margin-top: 6px; border-radius: 5px; background: #ffffff22; overflow: hidden; }
    #hudFuego .barra i { display: block; height: 100%; width: 0; background: #6ee7a0; }
    #destelloFuego { position: fixed; inset: 0; pointer-events: none; z-index: 7; background: #fff2d0; opacity: 0; }
    #humoMareo { position: fixed; inset: 0; pointer-events: none; z-index: 4; opacity: 0;
      background: radial-gradient(circle, transparent 25%, rgba(10,6,4,.92) 80%); }`;
  document.head.append(estilo);
  const crear = (id, html = '') => {
    const e = document.createElement('div');
    e.id = id;
    e.innerHTML = html;
    document.body.append(e);
    return e;
  };
  const hud = crear('hudFuego', '<b>🔥 ¡FUEGO EN EL ARMARIO ELÉCTRICO!</b><span class="paso"></span><div class="reloj"></div><div class="barra"><i></i></div>');
  hud.classList.add('oculto');
  return {
    alarma: crear('alarma'),
    hud,
    paso: hud.querySelector('.paso'),
    reloj: hud.querySelector('.reloj'),
    barra: hud.querySelector('.barra i'),
    destello: crear('destelloFuego'),
    humo: crear('humoMareo'),
  };
}

export function crearIncendio({ escena, camara, lienzoRender, decir, lograr }) {
  const ui = interfaz();
  const llamas = particulas(escena, 520, lengua('rgba(255,115,0,.95)', 'rgba(190,20,0,0)'), 0.62, THREE.NormalBlending, 0.8);
  const nucleo = particulas(escena, 300, lengua('rgba(255,240,130,1)', 'rgba(255,150,0,0)'), 0.36, THREE.NormalBlending, 0.9);
  const humo = particulas(escena, 300, manchaSuave('rgba(45,40,38,.85)', 'rgba(45,40,38,0)'), 0.55, THREE.NormalBlending, 0.6);
  const chispas = particulas(escena, 400, manchaSuave('rgba(255,255,210,1)', 'rgba(255,150,0,0)'), 0.09, THREE.AdditiveBlending, 1);

  const luz = new THREE.PointLight(0xff7a22, 0, 8, 1.4);
  luz.position.set(FOCO.x, 1.6, FOCO.z - 0.35);
  escena.add(luz);

  // hollín que queda sobre las puertas del armario
  const hollin = new THREE.Mesh(
    new THREE.PlaneGeometry(1.2, 1.9),
    new THREE.MeshBasicMaterial({ map: manchaSuave('rgba(8,5,3,1)', 'rgba(8,5,3,0)'), transparent: true, opacity: 0, depthWrite: false }),
  );
  hollin.position.set(FOCO.x, 1.3, FRENTE - 0.006);
  hollin.rotation.y = Math.PI;
  hollin.raycast = () => {};
  escena.add(hollin);

  const juego = {
    estado: 'esperando', // esperando · ardiendo · apagado · mareado · terminado
    restante: LIMITE,
    fuerza: 0,      // 1 = fuego completo
    t: 0,           // segundos en el estado actual
    mareo: 0,       // 0 a 1, lo usa el movimiento del jugador
  };
  let temblor = 0, giroZ = 0;
  let proximoPitido = 0, proximaVoz = 0, urgente = false; // alertas sonoras

  function cambiar(estado) {
    juego.estado = estado;
    juego.t = 0;
  }

  function iniciar() {
    cambiar('ardiendo');
    juego.restante = LIMITE;
    juego.fuerza = 1;
    juego.mareo = 0;
    hollin.material.opacity = 0;
    ui.hud.classList.remove('oculto');
    // el susto: estallido, sacudida y fogonazo antes de la alarma
    temblor = 0.8;
    ui.destello.style.opacity = 0.7;
    sonido.susto();
    sonido.arranque();
    proximoPitido = 0.8;
    proximaVoz = 0.7;
    urgente = false;
  }

  /** Pitidos, voz y chispazos mientras arde. */
  function alertas() {
    const t = juego.t;
    if (t >= proximoPitido) {
      sonido.cuenta(juego.restante);
      proximoPitido = t + (juego.restante < 2 ? 0.16 : juego.restante < 4 ? 0.33 : juego.restante < 7 ? 0.6 : 1);
    }
    if (!urgente && juego.restante <= 3.5) {
      urgente = true;
      sonido.voz('¡Rápido! ¡Va a explotar!');
    } else if (!urgente && t >= proximaVoz) {
      sonido.voz('¡Fuego! ¡Fuego! ¡Usa el extintor!');
      proximaVoz = t + 3.8;
    }
    if (Math.random() < 0.025) sonido.chispazo();
  }

  function apagar() {
    cambiar('apagado');
    ui.hud.classList.add('oculto');
    sonido.alarma(false);
    sonido.victoria();
    sonido.voz('Fuego apagado. Bien hecho.');
    lograr();
    decir('¡Fuego apagado! 🧯 En un incendio eléctrico: corta la energía y usa extintor CO₂ o de polvo químico, nunca agua.', 9000);
  }

  function explotar() {
    cambiar('mareado');
    juego.fuerza = 0;
    temblor = 1;
    hollin.material.opacity = 0.95;
    ui.hud.classList.add('oculto');
    ui.destello.style.opacity = 1;
    sonido.alarma(false);
    sonido.callar();
    sonido.explosion(MAREO * 0.7);
    for (let i = 0; i < 400; i++) {
      const v = new THREE.Vector3().randomDirection().multiplyScalar(1.5 + Math.random() * 4);
      chispas.emitir(FOCO.x, FOCO.y, FRENTE - 0.1, v.x, Math.abs(v.y), -Math.abs(v.z), 0.4 + Math.random() * 1.1);
    }
    for (let i = 0; i < 160; i++) {
      const v = new THREE.Vector3().randomDirection().multiplyScalar(0.4 + Math.random() * 1.4);
      humo.emitir(FOCO.x, FOCO.y, FRENTE - 0.2, v.x, Math.abs(v.y) * 0.6, -Math.abs(v.z), 1.5 + Math.random() * 2.5);
    }
    decir('💥 ¡Explotó! Tardaste más de 10 segundos…', 5000);
  }

  /** ¿El chorro del extintor está dando en el fuego? */
  function acierta() {
    const hacia = FOCO.clone().sub(camara.position);
    const distancia = hacia.length();
    const mirada = camara.getWorldDirection(new THREE.Vector3());
    return distancia < 2.7 && mirada.angleTo(hacia) < THREE.MathUtils.degToRad(28);
  }

  function arder(dt) {
    const f = juego.fuerza;
    // las llamas salen de la base, de las rejillas y de la junta de las puertas
    const brote = (nube, ancho, alturas, adelante) => {
      const y = alturas[Math.floor(Math.random() * alturas.length)] + Math.random() * 0.25;
      nube.emitir(FOCO.x + (Math.random() - 0.5) * ancho, y, FRENTE - adelante - Math.random() * 0.08,
        (Math.random() - 0.5) * 0.18, 0.45 + Math.random() * 0.7, -Math.random() * 0.1, 0.25 + Math.random() * 0.4 * f);
    };
    for (let i = 0; i < Math.ceil(11 * f); i++) brote(llamas, 1.0, [0.2, 0.3, 0.6, 0.9, 1.25, 1.65], 0.04);
    for (let i = 0; i < Math.ceil(6 * f); i++) brote(nucleo, 0.7, [0.15, 0.2, 1.65], 0.09);
    if (Math.random() < f * 0.6) {
      humo.emitir(FOCO.x + (Math.random() - 0.5) * 0.9, 2.1, FRENTE - 0.1, (Math.random() - 0.5) * 0.2, 0.5, -0.12 - Math.random() * 0.2, 2.5 + Math.random() * 2);
    }
    if (Math.random() < 0.12) {
      chispas.emitir(FOCO.x + (Math.random() - 0.5) * 0.6, 1.5, FRENTE - 0.05, (Math.random() - 0.5) * 2.4, Math.random() * 1.5, -Math.random() * 1.6, 0.5);
    }
    hollin.material.opacity = Math.min(0.8, hollin.material.opacity + dt * 0.1);
  }

  /** Llamar una vez por cuadro, después de mover al jugador. */
  juego.actualizar = (dt, { jugando, adentro, rociando, enAgua }) => {
    // en el menú todo queda en pausa
    if (!jugando) {
      sonido.alarma(false);
      sonido.fuego(0);
      if (juego.estado === 'ardiendo') sonido.callar();
      return;
    }
    juego.t += dt;

    if (juego.estado === 'esperando') {
      if (adentro && enAgua) iniciar(); // ocurre una sola vez
    } else if (juego.estado === 'ardiendo') {
      sonido.alarma(true);
      const dando = rociando && acierta();
      if (dando) juego.fuerza = Math.max(0, juego.fuerza - dt / ROCIADO);
      juego.restante -= dt;
      arder(dt);
      alertas();
      ui.paso.textContent = !rociando ? 'Toma el extintor y mantén el clic sobre el fuego'
        : dando ? '¡Así! Sigue rociando' : 'Acércate y apunta al armario';
      ui.reloj.textContent = `${Math.max(0, juego.restante).toFixed(1)} s`;
      ui.barra.style.width = `${(1 - juego.fuerza) * 100}%`;
      if (juego.fuerza <= 0) apagar();
      else if (juego.restante <= 0) explotar();
    } else if (juego.estado === 'apagado' && juego.t < 3) {
      if (Math.random() < 0.5) humo.emitir(FOCO.x + (Math.random() - 0.5) * 0.9, 0.6 + Math.random(), FRENTE - 0.1, 0, 0.35, -0.1, 2);
    } else if (juego.estado === 'mareado') {
      juego.mareo = THREE.MathUtils.clamp((MAREO - juego.t) / 6, 0, 1);
      if (juego.t >= MAREO) {
        juego.mareo = 0;
        cambiar('terminado');
        decir('Ya se te pasó el mareo.', 6000);
      }
    }

    const vivo = juego.estado === 'ardiendo' ? juego.fuerza : 0;
    sonido.fuego(vivo);
    luz.intensity = vivo * (1.6 + Math.random() * 1.4);
    ui.alarma.style.opacity = vivo ? (Math.sin(juego.t * 10) > 0 ? 0.85 : 0.2) : 0;
    llamas.avanzar(dt, 0.6);
    nucleo.avanzar(dt, 0.5);
    humo.avanzar(dt, 0.05);
    chispas.avanzar(dt, -3.5);
    ui.destello.style.opacity = Math.max(0, Number(ui.destello.style.opacity) - dt * 1.4);
    efectos(dt);
  };

  /** Sacudida de la explosión y visión mareada. */
  const euler = new THREE.Euler(0, 0, 0, 'YXZ');
  function efectos(dt) {
    const m = juego.mareo;
    temblor = Math.max(0, temblor - dt * 0.7);
    const t = juego.t;
    const nuevoZ = m * Math.sin(t * 2.1) * 0.22 + temblor * (Math.random() - 0.5) * 0.18;
    if (nuevoZ !== 0 || giroZ !== 0) {
      euler.setFromQuaternion(camara.quaternion);
      euler.z = nuevoZ;
      euler.y += m * Math.sin(t * 1.3) * 0.35 * dt;
      euler.x = THREE.MathUtils.clamp(euler.x + m * Math.cos(t * 1.7) * 0.25 * dt, -1.5, 1.5);
      camara.quaternion.setFromEuler(euler);
      giroZ = nuevoZ;
    }
    const fov = 70 + m * Math.sin(t * 3) * 9;
    if (Math.abs(camara.fov - fov) > 0.01) {
      camara.fov = fov;
      camara.updateProjectionMatrix();
    }
    lienzoRender.style.filter = m ? `blur(${(m * (2.5 + 2 * Math.sin(t * 2.6))).toFixed(2)}px) saturate(${1 - m * 0.5}) hue-rotate(${(m * Math.sin(t) * 25).toFixed(0)}deg)` : '';
    ui.humo.style.opacity = m * (0.75 + 0.25 * Math.sin(t * 4));
  }

  juego.forzar = iniciar;
  juego.sonido = sonido; // para las pruebas
  return juego;
}
