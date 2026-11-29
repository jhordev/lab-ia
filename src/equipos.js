import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { malla } from './geometria.js';
import { tex, lienzo } from './materiales.js';
import { X, Z, PUERTA_1, PUERTA_2, alturaTecho } from './sala.js';

const caja = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const redonda = (w, h, d, r = 0.01) => new RoundedBoxGeometry(w, h, d, 2, r);

export function puertas(escena, M) {
  return [[PUERTA_1, -Math.PI / 2, true], [PUERTA_2, 0, false]].map(([[z0, z1], giroAbierta, abierta], i) => {
    // la bisagra va en el borde más cercano a la pared del fondo / frente
    const frente = i === 0;
    const ancho = z1 - z0;
    const bisagra = new THREE.Group();
    bisagra.position.set(X - 0.03, 0, frente ? z0 : z1);
    escena.add(bisagra);
    const sentido = frente ? 1 : -1;
    const hoja = malla(caja(0.045, 2.18, ancho - 0.02), M.puerta, bisagra, 0, 1.1, (sentido * ancho) / 2);
    for (const s of [-1, 1]) {
      malla(new THREE.CylinderGeometry(0.014, 0.014, 0.13, 10), M.metal, hoja, s * 0.055, -0.08, sentido * (ancho / 2 - 0.12)).rotation.x = Math.PI / 2;
      malla(new THREE.CylinderGeometry(0.028, 0.028, 0.04, 12), M.metal, hoja, s * 0.035, -0.08, sentido * (ancho / 2 - 0.07)).rotation.z = Math.PI / 2;
    }
    for (const z of [z0, z1]) malla(caja(0.09, 2.24, 0.05), M.puerta, escena, X, 1.12, z);
    malla(caja(0.09, 0.05, ancho), M.puerta, escena, X, 2.22, (z0 + z1) / 2);
    // abierta: la hoja gira hacia dentro del aula, contra la pared de la pizarra
    const abiertaEn = frente ? giroAbierta : Math.PI / 2;
    const p = { grupo: bisagra, hoja, abierta, giro: abierta ? abiertaEn : 0, abiertaEn, z0, z1 };
    bisagra.rotation.y = p.giro;
    return p;
  });
}

export function ventiladores(escena, M) {
  return [[-1.75, -3.2], [1.75, -2.0], [-1.2, 4.3]].map(([x, z]) => {
    const techo = alturaTecho(x);
    malla(new THREE.CylinderGeometry(0.016, 0.016, 0.9, 8), M.aluminio, escena, x, techo - 0.45, z);
    malla(new THREE.ConeGeometry(0.07, 0.09, 16), M.blanco, escena, x, techo - 0.08, z);
    const rotor = new THREE.Group();
    rotor.position.set(x, techo - 0.95, z);
    escena.add(rotor);
    malla(new THREE.CylinderGeometry(0.11, 0.09, 0.1, 24), M.blanco, rotor);
    for (let i = 0; i < 3; i++) {
      const brazo = new THREE.Group();
      brazo.rotation.y = (i * Math.PI * 2) / 3;
      rotor.add(brazo);
      const aspa = malla(redonda(0.55, 0.008, 0.13, 0.004), M.blanco, brazo, 0.37, -0.01, 0);
      aspa.rotation.x = 0.14;
      aspa.castShadow = false;
    }
    return { rotor, velocidad: 0, nivel: 0 };
  });
}

export function reguladores(escena, M) {
  return [0, 1, 2].map((i) => {
    const x = 1.97 + i * 0.17;
    const caj = malla(redonda(0.15, 0.21, 0.05), M.blanco, escena, x, 1.5, -Z + 0.025);
    const cara = malla(new THREE.PlaneGeometry(0.146, 0.204), new THREE.MeshStandardMaterial({ map: tex(`halux${i + 1}`) }), escena, x, 1.5, -Z + 0.0515);
    const perilla = new THREE.Group();
    perilla.position.set(x, 1.467, -Z + 0.064);
    escena.add(perilla);
    malla(new THREE.CylinderGeometry(0.029, 0.031, 0.022, 24), M.blanco, perilla).rotation.x = Math.PI / 2;
    malla(redonda(0.062, 0.014, 0.014, 0.004), M.blanco, perilla, 0, 0, 0.014);
    malla(caja(0.012, 0.006, 0.002), M.rojo, perilla, 0.02, 0, 0.022);
    return { objetos: [caj, cara, perilla], perilla };
  });
}

export function interruptores(escena, M) {
  const map = tex('interruptor');
  return [[2.45, 1.4, -Z, 0], [2.42, 1.36, Z, Math.PI]].map(([x, y, z, giro]) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = giro;
    escena.add(g);
    malla(redonda(0.095, 0.15, 0.045), M.blanco, g, 0, 0, 0.022);
    malla(new THREE.PlaneGeometry(0.09, 0.142), new THREE.MeshStandardMaterial({ map }), g, 0, 0, 0.0455);
    const tecla = malla(redonda(0.045, 0.032, 0.012, 0.003), M.blanco, g, 0, 0.005, 0.05);
    return { grupo: g, tecla };
  });
}

export function lamparas(escena, M) {
  const encendido = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xf4f8ff, emissiveIntensity: 2.6 });
  for (const x of [-1.75, 1.75]) {
    for (const z of [-4.7, -1.6, 1.5, 4.6]) {
      const y = alturaTecho(x) - 0.16;
      malla(redonda(1.2, 0.06, 0.14), M.blanco, escena, x, y + 0.03, z).castShadow = false;
      for (const d of [-0.033, 0.033]) {
        const t = malla(new THREE.CylinderGeometry(0.019, 0.019, 1.16, 8), encendido, escena, x, y - 0.012, z + d);
        t.rotation.z = Math.PI / 2;
        t.castShadow = false;
      }
    }
  }
  return encendido;
}

export function proyeccion(escena, M) {
  // proyector colgado
  const y = 3.05, z = -Z + 3.5;
  malla(new THREE.CylinderGeometry(0.025, 0.025, alturaTecho(0) - y, 8), M.blanco, escena, 0, (alturaTecho(0) + y) / 2, z);
  malla(redonda(0.34, 0.11, 0.28, 0.025), M.blanco, escena, 0, y, z);
  const lente = malla(new THREE.CylinderGeometry(0.04, 0.045, 0.05, 20), M.negro, escena, 0.08, y, z - 0.15);
  lente.rotation.x = Math.PI / 2;
  const led = malla(new THREE.SphereGeometry(0.008), new THREE.MeshBasicMaterial({ color: 0xff7a00 }), escena, -0.1, y - 0.02, z - 0.145);

  // pizarra acrílica
  const pizarraCanvas = document.createElement('canvas');
  pizarraCanvas.width = 1600;
  pizarraCanvas.height = 480;
  const ctx = pizarraCanvas.getContext('2d');
  const limpiar = () => { ctx.fillStyle = '#e9eced'; ctx.fillRect(0, 0, 1600, 480); };
  limpiar();
  const pizarraTex = new THREE.CanvasTexture(pizarraCanvas);
  pizarraTex.colorSpace = THREE.SRGBColorSpace;
  pizarraTex.anisotropy = 8;
  const ancho = 4.0, alto = 1.2, cx = -0.2, cy = 1.55;
  const pizarra = malla(new THREE.PlaneGeometry(ancho, alto), new THREE.MeshStandardMaterial({ map: pizarraTex, roughness: 0.14, metalness: 0.05 }), escena, cx, cy, -Z + 0.022);
  for (const s of [-1, 1]) {
    malla(caja(ancho + 0.05, 0.028, 0.035), M.aluminio, escena, cx, cy + (s * alto) / 2, -Z + 0.02);
    malla(caja(0.028, alto, 0.035), M.aluminio, escena, cx + (s * ancho) / 2, cy, -Z + 0.02);
  }
  malla(caja(1.4, 0.015, 0.08), M.aluminio, escena, cx - 1.2, cy - alto / 2 - 0.02, -Z + 0.05);
  const mota = malla(redonda(0.14, 0.05, 0.06), new THREE.MeshStandardMaterial({ color: 0x1e54c8 }), escena, cx - 1.55, cy - alto / 2 + 0.015, -Z + 0.06);
  const plumones = [0x14181d, 0xc8202a, 0x1857b8].map((color, i) => {
    const m = malla(new THREE.CylinderGeometry(0.014, 0.014, 0.13, 10), new THREE.MeshStandardMaterial({ color, roughness: 0.3 }), escena, cx - 1.15 + i * 0.19, cy - alto / 2, -Z + 0.065);
    m.rotation.z = Math.PI / 2;
    return { malla: m, color: `#${color.toString(16).padStart(6, '0')}`, nombre: ['negro', 'rojo', 'azul'][i] };
  });

  // ecran enrollable
  const eAncho = 2.2, eAlto = 1.9, eArriba = 3.28;
  malla(redonda(eAncho + 0.14, 0.09, 0.09, 0.02), M.blanco, escena, 0, eArriba + 0.03, -Z + 0.09);
  const tela = new THREE.Group();
  tela.position.set(0, eArriba, -Z + 0.1);
  escena.add(tela);
  const lona = new THREE.MeshStandardMaterial({ color: 0xf3f2ec, roughness: 0.95 });
  malla(new THREE.PlaneGeometry(eAncho, eAlto), M.negro, tela, 0, -eAlto / 2, 0);
  const blanco = malla(new THREE.PlaneGeometry(eAncho - 0.09, eAlto - 0.08), lona, tela, 0, -eAlto / 2, 0.002);
  const barra = malla(new THREE.CylinderGeometry(0.022, 0.022, eAncho + 0.06, 10), M.blanco, escena, 0, eArriba - eAlto, -Z + 0.1);
  barra.rotation.z = Math.PI / 2;
  const tirador = new THREE.Group();
  escena.add(tirador);
  malla(new THREE.CylinderGeometry(0.004, 0.004, 0.55, 5), M.negro, tirador, 0, -0.27, 0);
  malla(new THREE.SphereGeometry(0.028, 12, 8), M.negro, tirador, 0, -0.56, 0);

  // diapositivas
  const diapositivas = [
    ['Sesión 01', 'Introducción a la Inteligencia Artificial', 'Laboratorio de IA · UCSS Nueva Cajamarca'],
    ['¿Qué es la IA?', 'Sistemas que aprenden de datos para', 'reconocer patrones y tomar decisiones'],
    ['Aprendizaje automático', 'Datos  →  Entrenamiento  →  Modelo', 'Modelo + dato nuevo  →  Predicción'],
    ['Práctica', 'Quita la funda, enciende tu PC', 'y entrena tu primera red neuronal'],
    ['🔑 Pista B', 'Esta noche la clave es', 'B = 8'],
  ].map(([titulo, a, b]) => lienzo(1024, 840, (g) => {
    g.fillStyle = '#0e2a4d'; g.fillRect(0, 0, 1024, 840);
    g.fillStyle = '#f6f8fb'; g.fillRect(28, 150, 968, 540);
    g.fillStyle = '#0e2a4d'; g.textAlign = 'center';
    g.font = 'bold 70px system-ui'; g.fillText(titulo, 512, 330);
    g.font = '40px system-ui'; g.fillText(a, 512, 450); g.fillText(b, 512, 515);
  }));
  const imagen = new THREE.Mesh(new THREE.PlaneGeometry(eAncho - 0.11, eAlto - 0.1), new THREE.MeshBasicMaterial({ map: diapositivas[0], color: 0xd0d0d0 }));
  imagen.position.set(0, eArriba - eAlto / 2, -Z + 0.106);
  imagen.visible = false;
  escena.add(imagen);
  const haz = new THREE.Mesh(
    new THREE.CylinderGeometry(0.02, 1.15, 3.4, 4, 1, true, Math.PI / 4),
    new THREE.MeshBasicMaterial({ color: 0xbfd6ff, transparent: true, opacity: 0.025, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }),
  );
  haz.position.set(0.04, (y + eArriba - eAlto / 2) / 2, (z - Z + 0.1) / 2);
  haz.lookAt(0, eArriba - eAlto / 2, -Z + 0.1);
  haz.rotateX(-Math.PI / 2);
  haz.visible = false;
  escena.add(haz);

  const ecran = {
    objetos: [blanco, barra, ...tirador.children], abajo: true, t: 1,
    aplicar() {
      const k = Math.max(0.02, this.t);
      tela.scale.y = k;
      barra.position.y = eArriba - eAlto * k;
      tirador.position.set(0, barra.position.y, -Z + 0.1);
    },
  };
  ecran.aplicar();

  return {
    ecran, pizarra, pizarraTex, ctx, limpiar, mota, plumones,
    proyector: { encendido: false, indice: 0, diapositivas, imagen, haz, led },
  };
}

export function accesorios(escena, M) {
  // control remoto Epson sobre el pupitre del docente
  const control = new THREE.Group();
  const cara = lienzo(128, 384, (g) => {
    g.fillStyle = '#e8e8e4'; g.fillRect(0, 0, 128, 384);
    g.fillStyle = '#59626c'; g.fillRect(10, 10, 108, 76);
    g.fillStyle = '#1e8fd6'; g.fillRect(20, 20, 30, 18);
    g.fillStyle = '#fff';
    for (let f = 0; f < 6; f++) for (let c = 0; c < 3; c++) g.fillRect(18 + c * 34, 100 + f * 34, 24, 15);
    g.fillStyle = '#33405a'; g.font = 'bold 24px Arial'; g.textAlign = 'center'; g.fillText('EPSON', 64, 350);
  });
  malla(redonda(0.065, 0.022, 0.19, 0.008), M.blanco, control);
  malla(new THREE.PlaneGeometry(0.06, 0.182), new THREE.MeshStandardMaterial({ map: cara }), control, 0, 0.0118, 0).rotation.x = -Math.PI / 2;
  control.position.set(-X + 0.74, 1.132, -Z + 1.38);
  control.rotation.y = Math.PI;
  escena.add(control);

  // extintor
  const extintor = new THREE.Group();
  malla(new THREE.CapsuleGeometry(0.085, 0.38, 6, 20), M.rojo, extintor, 0, 0, 0);
  malla(new THREE.CylinderGeometry(0.025, 0.03, 0.08, 10), M.metal, extintor, 0, 0.3, 0);
  malla(caja(0.13, 0.015, 0.025), M.rojo, extintor, 0.02, 0.36, 0);
  const manguera = new THREE.CatmullRomCurve3([[0, 0.31, 0], [-0.1, 0.42, 0], [-0.17, 0.3, 0], [-0.13, 0, 0.02]].map((p) => new THREE.Vector3(...p)));
  malla(new THREE.TubeGeometry(manguera, 24, 0.016, 8), M.negro, extintor);
  malla(new THREE.CylinderGeometry(0.087, 0.087, 0.14, 20, 1, true, -2.3, 1.6), new THREE.MeshStandardMaterial({ color: 0xf2f2ee }), extintor);
  extintor.position.set(X - 0.12, 1.05, Z - 1.95);
  escena.add(extintor);

  // botiquín rojo colgado
  const botiquin = new THREE.Group();
  malla(redonda(0.11, 0.38, 0.3, 0.05), M.tela, botiquin);
  malla(redonda(0.05, 0.2, 0.25, 0.022), M.tela, botiquin, 0.07, -0.07, 0);
  malla(new THREE.TorusGeometry(0.15, 0.012, 6, 24, Math.PI), M.negro, botiquin, 0, -0.15, 0).rotation.set(0, Math.PI / 2, Math.PI);
  malla(new THREE.TorusGeometry(0.05, 0.008, 6, 16), M.tela, botiquin, 0, 0.22, 0).rotation.y = Math.PI / 2;
  botiquin.position.set(-X + 0.07, 1.55, -Z + 0.65);
  escena.add(botiquin);

  // crucifijo
  const madera = new THREE.MeshStandardMaterial({ color: 0x3a2014, roughness: 0.5 });
  const bronce = new THREE.MeshStandardMaterial({ color: 0xb59a5b, roughness: 0.35, metalness: 0.8 });
  const cruz = new THREE.Group();
  malla(caja(0.045, 0.36, 0.02), madera, cruz);
  malla(caja(0.22, 0.045, 0.021), madera, cruz, 0, 0.08, 0);
  malla(new THREE.CapsuleGeometry(0.014, 0.09, 4, 8), bronce, cruz, 0, 0.02, 0.022);
  malla(new THREE.SphereGeometry(0.018, 10, 8), bronce, cruz, 0.006, 0.1, 0.024);
  malla(caja(0.17, 0.012, 0.012), bronce, cruz, 0, 0.082, 0.018);
  cruz.position.set(0, 3.58, -Z + 0.02);
  escena.add(cruz);

  // luz de emergencia
  malla(redonda(0.09, 0.15, 0.3), M.blanco, escena, -X + 0.05, 3.15, 0.38);
  for (const dz of [-0.09, 0.09]) malla(redonda(0.07, 0.09, 0.12, 0.02), M.negro, escena, -X + 0.1, 3.3, 0.38 + dz);

  return { control, extintor, botiquin };
}
