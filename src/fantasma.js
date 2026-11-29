// Susto: sentado en el sitio del docente, a veces se ve un alumno fantasma
// sentado en la silla del equipo 5, mirándote. Solo parpadea unos instantes.
import * as THREE from 'three';
import { lienzo } from './materiales.js';

const azar = (a, b) => a + Math.random() * (b - a);

/** Cara pintada sobre la esfera de la cabeza (el frente cae en x = 256 de 1024). */
function cara() {
  return lienzo(1024, 512, (g) => {
    g.fillStyle = '#97a39c';
    g.fillRect(0, 0, 1024, 512);
    // manchas de piel muerta
    for (let i = 0; i < 1800; i++) {
      g.fillStyle = `rgba(${azar(50, 90)},${azar(60, 80)},${azar(70, 90)},${azar(0.03, 0.14)})`;
      g.beginPath();
      g.arc(azar(90, 420), azar(80, 460), azar(2, 14), 0, 7);
      g.fill();
    }
    const mancha = (x, y, rx, ry, color) => {
      const d = g.createRadialGradient(0, 0, 0, 0, 0, 1);
      d.addColorStop(0, color);
      d.addColorStop(0.65, color);
      d.addColorStop(1, 'rgba(0,0,0,0)');
      g.save();
      g.translate(x, y);
      g.scale(rx, ry);
      g.fillStyle = d;
      g.beginPath();
      g.arc(0, 0, 1, 0, 7);
      g.fill();
      g.restore();
    };
    mancha(222, 232, 34, 38, '#050303'); // cuencas hundidas
    mancha(292, 232, 34, 38, '#050303');
    mancha(256, 285, 7, 12, '#2a2220');  // nariz
    mancha(257, 352, 34, 72, '#020101'); // boca desencajada
    // dientes rotos
    g.fillStyle = '#8d866c';
    for (let x = 237; x <= 275; x += 9) {
      g.beginPath(); g.moveTo(x - 3, 302); g.lineTo(x + 3, 302); g.lineTo(x, 302 + azar(10, 22)); g.fill();
      g.beginPath(); g.moveTo(x - 3, 404); g.lineTo(x + 3, 404); g.lineTo(x, 404 - azar(8, 18)); g.fill();
    }
    // sombra en las mejillas hundidas
    mancha(188, 318, 24, 52, 'rgba(25,22,28,.5)');
    mancha(326, 318, 24, 52, 'rgba(25,22,28,.5)');
    // lágrimas negras y venas
    g.strokeStyle = 'rgba(8,4,4,.85)';
    g.lineCap = 'round';
    for (const [x, y] of [[212, 258], [230, 262], [288, 262], [302, 256]]) {
      g.lineWidth = azar(3, 6);
      g.beginPath();
      g.moveTo(x, y);
      g.bezierCurveTo(x + azar(-12, 12), y + 40, x + azar(-14, 14), y + 70, x + azar(-10, 10), y + azar(90, 150));
      g.stroke();
    }
    g.lineWidth = 1.5;
    g.strokeStyle = 'rgba(40,30,60,.55)';
    for (let i = 0; i < 40; i++) {
      let x = azar(160, 350), y = azar(120, 200);
      g.beginPath();
      g.moveTo(x, y);
      for (let k = 0; k < 4; k++) g.lineTo((x += azar(-12, 12)), (y += azar(-8, 14)));
      g.stroke();
    }
  });
}

/** Camisa sucia: las manchas van pintadas en la tela (el pecho cae en x = 384 de 512). */
function tela() {
  return lienzo(512, 256, (g) => {
    g.fillStyle = '#b9bfbc';
    g.fillRect(0, 0, 512, 256);
    const gota = (x, y, r, alfa) => {
      g.fillStyle = `rgba(${azar(35, 60)},8,6,${alfa})`;
      g.beginPath();
      g.arc(x, y, r, 0, 7);
      g.fill();
    };
    for (const [cx, cy, radio] of [[394, 90, 34], [364, 175, 42]]) {
      for (let i = 0; i < 70; i++) {
        const a = azar(0, 7), d = Math.random() ** 1.6 * radio;
        gota(cx + Math.cos(a) * d, cy + Math.sin(a) * d, azar(2, radio * 0.3), azar(0.25, 0.6));
      }
      for (const dx of [-14, 2, 17]) {
        for (let y = cy, r = 4; y < cy + azar(45, 90); y += 3, r *= 0.96) gota(cx + dx + azar(-1, 1), y, r, 0.55);
      }
    }
    for (let i = 0; i < 90; i++) gota(azar(310, 460), azar(30, 240), azar(0.5, 2.5), 0.7);
    for (let i = 0; i < 900; i++) {
      g.fillStyle = `rgba(60,55,45,${azar(0.03, 0.12)})`;
      g.fillRect(azar(0, 512), azar(0, 256), azar(2, 9), azar(2, 9));
    }
  });
}

/** Cuerpo sentado. En local, el frente es -z (igual que la silla). */
function cuerpo() {
  const grupo = new THREE.Group();
  const mat = (color, brillo = 0.12, extra = {}) =>
    new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: brillo, roughness: 0.9, ...extra });
  const piel = mat(0xaab5ae, 0.22);
  const camisa = mat(0xb9bfbc, 0.1);
  const pecho = new THREE.MeshStandardMaterial({ map: tela(), roughness: 0.9 });
  pecho.emissive.set(0xffffff);
  pecho.emissiveMap = pecho.map;
  pecho.emissiveIntensity = 0.06;
  const pantalon = mat(0x15181d, 0.05);
  const pelo = mat(0x060606, 0, { side: THREE.DoubleSide });

  /** Cápsula que une dos puntos. */
  const hueso = (material, a, b, r, padre = grupo) => {
    const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
    const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, va.distanceTo(vb), 5, 12), material);
    m.position.copy(va).add(vb).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.sub(va).normalize());
    padre.add(m);
    return m;
  };

  for (const s of [-1, 1]) {
    hueso(pantalon, [s * 0.09, 0.52, 0.08], [s * 0.11, 0.52, -0.27], 0.065); // muslos
    hueso(pantalon, [s * 0.11, 0.52, -0.28], [s * 0.11, 0.1, -0.3], 0.047);  // piernas
    hueso(pantalon, [s * 0.11, 0.04, -0.3], [s * 0.12, 0.03, -0.41], 0.04);  // pies
    // brazos colgando hacia el regazo
    hueso(camisa, [s * 0.18, 0.95, 0.03], [s * 0.23, 0.73, -0.03], 0.045);
    hueso(piel, [s * 0.23, 0.73, -0.03], [s * 0.09, 0.6, -0.23], 0.029);
    // dedos largos y huesudos
    for (let d = -2; d <= 2; d++) {
      hueso(piel, [s * 0.09, 0.595, -0.24], [s * 0.09 + d * 0.019, 0.565, -0.34 - (d === 0 ? 0.02 : 0)], 0.007);
    }
  }
  // tronco encorvado
  hueso(pecho, [0, 0.58, 0.09], [0, 0.9, 0.02], 0.135);
  hueso(camisa, [-0.12, 0.95, 0.03], [0.12, 0.95, 0.03], 0.075);
  hueso(piel, [0, 0.98, 0.02], [0.015, 1.09, -0.02], 0.036);
  // cabeza: su +z es la cara, para poder girarla con lookAt
  const cabeza = new THREE.Group();
  cabeza.position.set(0.01, 1.18, -0.04);
  const textura = cara();
  const craneo = new THREE.Mesh(
    new THREE.SphereGeometry(0.115, 32, 24).scale(0.92, 1.18, 0.95),
    new THREE.MeshStandardMaterial({ map: textura, emissive: 0xffffff, emissiveMap: textura, emissiveIntensity: 0.13, roughness: 0.75, bumpMap: textura, bumpScale: 2.5 }),
  );
  cabeza.add(craneo);
  const pupila = new THREE.MeshBasicMaterial({ color: 0xff3b2a });
  for (const s of [-1, 1]) {
    const ojo = new THREE.Mesh(new THREE.SphereGeometry(0.006, 8, 6), pupila);
    ojo.position.set(s * 0.024, 0.012, 0.107);
    cabeza.add(ojo);
  }
  // casquete y mechones largos que caen por los lados y delante
  const casco = new THREE.Mesh(new THREE.SphereGeometry(0.125, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.34), pelo);
  casco.scale.set(0.96, 1.2, 1);
  cabeza.add(casco);
  for (let i = 0; i < 90; i++) {
    const a = azar(0.72, Math.PI * 2 - 0.72); // 0 = frente: se deja libre la cara
    const x = Math.sin(a) * 0.108, z = Math.cos(a) * 0.108;
    hueso(pelo, [x * 0.85, azar(0.07, 0.11), z * 0.85], [x * azar(1.05, 1.35), azar(-0.3, -0.1), z * 1.05], azar(0.004, 0.011), cabeza);
  }
  for (const x of [-0.065, -0.048, 0.058]) hueso(pelo, [x * 0.5, 0.13, 0.07], [x, azar(-0.2, -0.1), 0.12], 0.004, cabeza);
  grupo.add(cabeza);

  grupo.traverse((o) => { o.raycast = () => {}; }); // no estorba al apuntar
  return { grupo, cabeza };
}

/** Susurro y golpe grave; en el susto fuerte, además un chillido. Sin archivos de audio. */
let audio;
function susurro(fuerte) {
  audio ??= new AudioContext();
  audio.resume();
  const t = audio.currentTime;
  const dur = fuerte ? 1.6 : 0.9;
  const salida = audio.createGain();
  salida.gain.setValueAtTime(0.001, t);
  salida.gain.exponentialRampToValueAtTime(fuerte ? 0.75 : 0.3, t + 0.03);
  salida.gain.exponentialRampToValueAtTime(0.001, t + dur);
  salida.connect(audio.destination);

  const aire = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate);
  const d = aire.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (0.5 + 0.5 * Math.sin(i / 900));
  const soplo = audio.createBufferSource();
  soplo.buffer = aire;
  const filtro = audio.createBiquadFilter();
  filtro.type = 'bandpass';
  filtro.frequency.value = 1700;
  filtro.Q.value = 3;
  soplo.connect(filtro).connect(salida);
  soplo.start(t);
  soplo.stop(t + dur);

  const voces = [[55, 55, 0.5], [58.5, 52, 0.5]];
  if (fuerte) voces.push([900, 1900, 0.18], [955, 1780, 0.18], [1330, 620, 0.1]);
  for (const [desde, hasta, volumen] of voces) {
    const o = audio.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(desde, t);
    o.frequency.exponentialRampToValueAtTime(hasta, t + dur);
    const g = audio.createGain();
    g.gain.value = volumen;
    o.connect(g).connect(salida);
    o.start(t);
    o.stop(t + dur);
  }
}

export function crearFantasma({ escena, camara, silla }) {
  const { grupo: figura, cabeza } = cuerpo();
  figura.position.set(silla.x, 0, silla.z);
  figura.rotation.y = silla.giro;
  figura.visible = false;
  escena.add(figura);

  // luz fría que solo existe mientras se ve
  const luz = new THREE.PointLight(0x9fd8e8, 0, 2.2, 1.5);
  luz.position.set(silla.x - 0.5, 1.5, silla.z - 0.45);
  escena.add(luz);

  // la cara que salta delante de los ojos en el susto final
  const encima = cabeza.clone();
  encima.visible = false;
  escena.add(encima);

  // el que se sienta a tu lado cuando ocupas su silla
  const { grupo: vecino, cabeza: cabezaVecino } = cuerpo();
  vecino.visible = false;
  escena.add(vecino);
  let rumbo = null;        // hacia dónde mirabas al sentarte en su silla
  let yaSalio = false;     // una vez por cada vez que te sientas

  /** Lo coloca pegado a ti, justo donde acabas de mirar. */
  function ponerAlLado() {
    const frente = camara.getWorldDirection(new THREE.Vector3()).setY(0).normalize();
    vecino.position.set(camara.position.x + frente.x * 0.62, camara.position.y - 1.15, camara.position.z + frente.z * 0.62);
    vecino.rotation.y = Math.atan2(frente.x, frente.z); // su frente (-z) hacia ti
  }

  // la pantalla se oscurece y se enturbia mientras aparece
  const velo = document.createElement('div');
  velo.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:3;opacity:0;'
    + 'background:radial-gradient(circle,rgba(0,0,0,.1) 22%,rgba(0,0,0,.95) 82%)';
  document.body.append(velo);

  const centro = new THREE.Vector3(silla.x, 1.0, silla.z);
  let espera = azar(1.5, 3); // segundos mirando antes de la primera aparición
  let destellos = [];        // [duración, qué se ve: null | 'silla' | 'lado' | 'encima']
  let veces = 0;

  function aparecer() {
    veces++;
    destellos = [[0.3, 'silla'], [0.2, null], [0.12, 'silla'], [0.45, null], [0.7, 'silla']];
    // desde la segunda vez, termina saltándote a la cara
    if (veces >= 2) destellos.push([0.25, null], [0.22, 'encima']);
    susurro(false);
  }

  function mostrar(que) {
    for (const id of ['mira', 'aviso', 'mensaje', 'mision', 'ayuda', 'barra']) document.getElementById(id).style.visibility = que ? 'hidden' : '';
    figura.visible = que === 'silla';
    encima.visible = que === 'encima';
    vecino.visible = que === 'lado';
    luz.intensity = que ? azar(0.8, 2.2) : 0;
    velo.style.opacity = que ? 0.95 : 0;
    velo.style.backdropFilter = que ? `blur(${azar(0.6, 1.6).toFixed(1)}px) grayscale(.6)` : 'none';
  }

  return {
    get visible() { return figura.visible || encima.visible || vecino.visible; },
    get veces() { return veces; },
    figura,
    encima,
    vecino,
    /** Llamar una vez por cuadro. `activo`: en el sitio del docente; `enSuSilla`: sentado donde él. */
    actualizar(dt, activo, enSuSilla = false) {
      if (!enSuSilla) {
        rumbo = null;
        yaSalio = false;
      } else if (!yaSalio) {
        const f = camara.getWorldDirection(new THREE.Vector3()).setY(0).normalize();
        rumbo ??= f.clone();
        // ángulo girado desde que te sentaste: positivo = hacia la derecha
        const giro = Math.atan2(rumbo.x * f.z - rumbo.z * f.x, rumbo.dot(f));
        if (giro > THREE.MathUtils.degToRad(55)) {
          yaSalio = true;
          ponerAlLado();
          destellos = [[0.55, 'lado'], [0.14, null], [0.8, 'lado'], [0.18, null], [0.22, 'encima']];
          susurro(true);
        }
      }
      if (!activo && !enSuSilla) {
        mostrar(null);
        destellos = [];
        espera = Math.max(espera, 1.5);
        return;
      }
      if (destellos.length) {
        const [, que] = destellos[0];
        const nuevo = que === 'encima' && !encima.visible;
        mostrar(que);
        if (nuevo) susurro(true);
        if (que === 'silla') {
          figura.position.set(silla.x + azar(-0.012, 0.012), 0, silla.z + azar(-0.012, 0.012));
          figura.updateMatrixWorld(true);
          cabeza.lookAt(camara.position); // te sigue con la mirada
          cabeza.rotateZ(Math.random() < 0.08 ? azar(-0.9, 0.9) : 0.32); // cabeza ladeada, con tirones
        } else if (que === 'lado') {
          vecino.updateMatrixWorld(true);
          cabezaVecino.lookAt(camara.position);
          cabezaVecino.rotateZ(Math.random() < 0.1 ? azar(-0.8, 0.8) : 0.35);
        } else if (que === 'encima') {
          const frente = camara.getWorldDirection(new THREE.Vector3());
          encima.position.copy(camara.position).addScaledVector(frente, 0.34);
          encima.position.x += azar(-0.008, 0.008);
          encima.position.y += azar(-0.012, 0.004);
          encima.lookAt(camara.position);
          encima.rotateZ(azar(-0.18, 0.18));
        }
        destellos[0][0] -= dt;
        if (destellos[0][0] <= 0) {
          destellos.shift();
          if (!destellos.length) {
            mostrar(null);
            espera = azar(7, 14);
          }
        }
        return;
      }
      if (!activo) return; // en su silla solo aparece al mirar a la derecha
      // solo aparece si estás mirando hacia allá, para que no pase desapercibido
      const mirada = camara.getWorldDirection(new THREE.Vector3());
      if (mirada.angleTo(centro.clone().sub(camara.position)) > THREE.MathUtils.degToRad(32)) return;
      espera -= dt;
      if (espera <= 0) aparecer();
    },
  };
}
