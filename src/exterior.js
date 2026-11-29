import * as THREE from 'three';
import { Constructor, malla } from './geometria.js';
import { lienzo, tex } from './materiales.js';
import { X, Z, ANCHO, LARGO, ALERO, CUMBRERA, PUERTA_1, PUERTA_2, VENTANAS } from './sala.js';

// Disposición vista en las fotos: pasillo techado -> jardín -> vereda -> pabellón de enfrente
const BORDE = X + 2.35; // fin del pasillo del laboratorio
const VEREDA = [9.4, 11.2];
const FRENTE = 11.2;
const FIN = 17; // largo visible hacia cada lado
const SENDA = (PUERTA_1[0] + PUERTA_1[1]) / 2; // frente a la puerta principal

/** Zonas por donde se puede caminar afuera: [x0, x1, z0, z1]. */
export const ZONAS = [
  [X + 0.12, BORDE, -FIN + 1, FIN - 1],
  [BORDE - 0.1, VEREDA[0] + 0.1, SENDA - 0.65, SENDA + 0.65], // senda que cruza el jardín
  [VEREDA[0], VEREDA[1] - 0.15, -FIN + 1, FIN - 1],
];

const ruidoTex = (base, motas, n, repetir) => {
  const t = lienzo(256, 256, (g) => {
    g.fillStyle = base;
    g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < n; i++) {
      g.fillStyle = motas[i % motas.length];
      g.beginPath();
      g.arc(Math.random() * 256, Math.random() * 256, Math.random() * 2.6, 0, 7);
      g.fill();
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(...repetir);
  return t;
};

/** Cielo de noche: estrellas y luna. */
export function cieloNoche() {
  const t = lienzo(2048, 1024, (g, w, h) => {
    const d = g.createLinearGradient(0, 0, 0, h);
    d.addColorStop(0, '#03050d');
    d.addColorStop(0.42, '#0c1636');
    d.addColorStop(0.5, '#1b2650');
    d.addColorStop(0.52, '#070b09');
    d.addColorStop(1, '#030504');
    g.fillStyle = d;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) {
      g.fillStyle = `rgba(255,255,${200 + Math.random() * 55},${0.25 + Math.random() * 0.75})`;
      g.fillRect(Math.random() * w, Math.random() * h * 0.5, 1 + Math.random() * 1.6, 1 + Math.random() * 1.6);
    }
    const halo = g.createRadialGradient(w * 0.72, h * 0.2, 0, w * 0.72, h * 0.2, 190);
    halo.addColorStop(0, 'rgba(190,210,255,.5)');
    halo.addColorStop(1, 'rgba(190,210,255,0)');
    g.fillStyle = halo;
    g.fillRect(w * 0.72 - 200, h * 0.2 - 200, 400, 400);
    g.fillStyle = '#f4f1e0';
    g.beginPath();
    g.arc(w * 0.72, h * 0.2, 44, 0, 7);
    g.fill();
  });
  t.mapping = THREE.EquirectangularReflectionMapping;
  return t;
}

export function cielo() {
  const t = lienzo(2048, 1024, (g, w, h) => {
    const d = g.createLinearGradient(0, 0, 0, h);
    d.addColorStop(0, '#3f7fd0');
    d.addColorStop(0.42, '#9cc6ee');
    d.addColorStop(0.5, '#dbe9f4');
    d.addColorStop(0.52, '#7d9270');
    d.addColorStop(1, '#4d5a40');
    g.fillStyle = d;
    g.fillRect(0, 0, w, h);
    for (let n = 0; n < 45; n++) {
      const cx = Math.random() * w, cy = h * (0.18 + Math.random() * 0.27), r = 30 + Math.random() * 70;
      for (let i = 0; i < 14; i++) {
        const x = cx + (Math.random() - 0.5) * r * 3, y = cy + (Math.random() - 0.5) * r * 0.6;
        const nube = g.createRadialGradient(x, y, 0, x, y, r * 0.8);
        nube.addColorStop(0, 'rgba(255,255,255,.28)');
        nube.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = nube;
        g.fillRect(x - r, y - r, r * 2, r * 2);
      }
    }
  });
  t.mapping = THREE.EquirectangularReflectionMapping;
  return t;
}

/** Follaje: muchas hojas instanciadas dentro de un volumen. */
function follaje(escena, cajas, porM3, tam) {
  const hoja = new THREE.CircleGeometry(tam, 5).scale(1, 0.6, 1);
  const material = new THREE.MeshStandardMaterial({ roughness: 0.7, side: THREE.DoubleSide });
  const total = cajas.reduce((s, [x0, x1, y0, y1, z0, z1]) => s + Math.ceil((x1 - x0) * (y1 - y0) * (z1 - z0) * porM3), 0);
  const nube = new THREE.InstancedMesh(hoja, material, total);
  const o = new THREE.Object3D(), color = new THREE.Color();
  let k = 0;
  for (const [x0, x1, y0, y1, z0, z1] of cajas) {
    const n = Math.ceil((x1 - x0) * (y1 - y0) * (z1 - z0) * porM3);
    for (let i = 0; i < n; i++, k++) {
      o.position.set(x0 + Math.random() * (x1 - x0), y0 + Math.random() * (y1 - y0), z0 + Math.random() * (z1 - z0));
      o.rotation.set(Math.random() * 3, Math.random() * 6, Math.random() * 3);
      o.scale.setScalar(0.6 + Math.random() * 0.8);
      o.updateMatrix();
      nube.setMatrixAt(k, o.matrix);
      nube.setColorAt(k, color.setHSL(0.24 + Math.random() * 0.08, 0.55, 0.16 + Math.random() * 0.2));
    }
  }
  nube.castShadow = nube.receiveShadow = true;
  nube.userData.noRayo = true;
  escena.add(nube);
}

export function construirExterior(escena, M, interactivos, leer) {
  const grupo = new THREE.Group();
  escena.add(grupo);
  const b = new Constructor(grupo);
  const std = (o) => new THREE.MeshStandardMaterial(o);
  const E = {
    muro: std({ color: 0xb4936d, roughness: 0.9 }),
    zocalo: std({ color: 0x7d4a38, roughness: 0.8 }),
    vereda: std({ map: ruidoTex('#a9a8a2', ['#8d8c87', '#bdbcb6', '#95948e'], 2600, [3, 30]), roughness: 0.85 }),
    senda: std({ map: ruidoTex('#a9a8a2', ['#8d8c87', '#bdbcb6'], 2600, [3, 1]), roughness: 0.85 }),
    pasto: std({ map: ruidoTex('#4c6b2c', ['#3b5622', '#6a8a3a', '#7b7a45'], 3500, [30, 30]), roughness: 1 }),
    tierra: std({ color: 0x4a3a2a, roughness: 1 }),
    reja: std({ color: 0x5d666d, roughness: 0.4, metalness: 0.7 }),
    calamina: std({ color: 0xb9bcbd, roughness: 0.55, metalness: 0.4 }),
    cielorraso: std({ color: 0xe6e3da, roughness: 0.9 }),
    seto: std({ color: 0x27401a, roughness: 1 }),
    cactus: std({ color: 0x4f7a3a, roughness: 0.75 }),
    oscuro: std({ color: 0x1b2226, roughness: 0.15, metalness: 0.5 }),
  };

  // ---------- suelo ----------
  const suelo = malla(new THREE.PlaneGeometry(90, 90), E.pasto, grupo, 0, -0.07, 0);
  suelo.rotation.x = -Math.PI / 2;
  suelo.castShadow = false;
  b.caja(E.vereda, BORDE - X - 0.01, 0.06, FIN * 2, (X + BORDE) / 2, -0.032, 0);
  b.caja(E.vereda, VEREDA[1] - VEREDA[0], 0.06, FIN * 2, (VEREDA[0] + VEREDA[1]) / 2, -0.032, 0);
  b.caja(E.senda, VEREDA[0] - BORDE, 0.06, 1.3, (BORDE + VEREDA[0]) / 2, -0.034, SENDA);

  // ---------- pared exterior del pabellón del laboratorio ----------
  const huecos = [...VENTANAS.der, [...PUERTA_1, 0, 2.2], [...PUERTA_2, 0, 2.2]];
  const forma = new THREE.Shape([[-Z, 0], [Z, 0], [Z, ALERO], [-Z, ALERO]].map((p) => new THREE.Vector2(...p)));
  for (const [z0, z1, y0, y1] of huecos) {
    const h = new THREE.Path();
    h.moveTo(z0, y0); h.lineTo(z1, y0); h.lineTo(z1, y1); h.lineTo(z0, y1);
    forma.holes.push(h);
  }
  malla(new THREE.ShapeGeometry(forma), E.muro, grupo, X + 0.12, 0, 0).rotation.y = Math.PI / 2;
  // (el giro en Y invierte z)
  grupo.children.at(-1).scale.x = -1;
  grupo.children.at(-1).material = E.muro.clone();
  grupo.children.at(-1).material.side = THREE.DoubleSide;
  for (const [z0, z1] of [PUERTA_1, PUERTA_2]) {
    for (const z of [z0, z1]) b.caja(E.reja, 0.1, 2.24, 0.06, X + 0.13, 1.12, z);
    b.caja(E.reja, 0.1, 0.07, z1 - z0 + 0.06, X + 0.13, 2.23, (z0 + z1) / 2);
    b.caja(E.senda, 0.12, 0.05, z1 - z0, X + 0.06, -0.027, (z0 + z1) / 2); // umbral
  }
  // rejas sobre las ventanas
  for (const [a, c, base] of VENTANAS.der) {
    const z0 = a - 0.05, z1 = c + 0.05, y0 = base - 0.03;
    for (const y of [y0, 2.76, 3.18]) b.caja(E.reja, 0.03, 0.045, z1 - z0, X + 0.17, y, (z0 + z1) / 2);
    for (let z = z0; z <= z1 + 0.001; z += 0.13) b.caja(E.reja, 0.022, 3.18 - y0, 0.022, X + 0.17, (3.18 + y0) / 2, z);
  }

  // aulas vecinas a ambos lados
  for (const s of [-1, 1]) {
    const largo = FIN - Z, cz = s * (Z + largo / 2);
    b.caja(E.muro, 0.14, ALERO, largo, X + 0.06, ALERO / 2, cz);
    b.caja(E.zocalo, 0.02, 0.3, largo, X + 0.14, 0.15, cz);
    for (let z = Z + 1.2; z < FIN - 1; z += 3.6) {
      b.caja(M.puerta, 0.04, 2.15, 0.95, X + 0.14, 1.07, s * z);
      b.caja(E.oscuro, 0.02, 0.8, 1.9, X + 0.14, 2.75, s * (z + 0.9));
      for (let k = 0; k <= 8; k++) b.caja(M.marco, 0.04, 0.86, 0.045, X + 0.16, 2.75, s * (z - 0.05 + k * 0.2375));
      for (const y of [2.33, 2.75, 3.17]) b.caja(M.marco, 0.045, 0.05, 1.95, X + 0.16, y, s * (z + 0.9));
    }
  }
  // zócalo del laboratorio (sin tapar las puertas)
  for (const [a, c] of [[-Z, PUERTA_1[0]], [PUERTA_1[1], PUERTA_2[0]], [PUERTA_2[1], Z]]) {
    b.caja(E.zocalo, 0.02, 0.3, c - a, X + 0.14, 0.15, (a + c) / 2);
  }

  // ---------- techos ----------
  b.caja(E.calamina, BORDE - X + 0.35, 0.05, FIN * 2, (X + BORDE + 0.35) / 2, 3.42, 0, 0, 0, -0.07);
  b.caja(E.cielorraso, BORDE - X + 0.3, 0.02, FIN * 2, (X + BORDE + 0.3) / 2, 3.385, 0, 0, 0, -0.07);
  for (let z = -FIN + 1; z < FIN; z += 2.2) {
    b.caja(M.viga, BORDE - X + 0.2, 0.09, 0.07, (X + BORDE) / 2 + 0.1, 3.33, z, 0, 0, -0.07);
    b.caja(M.blanco, 0.12, 0.05, 1.15, X + 1.2, 3.27, z + 1.1);
  }
  for (const z of [-12.5, -8.5, -3.4, 2.2, 8, 12.5]) b.cilindro(E.reja, 0.045, 3.25, BORDE - 0.08, 1.62, z);
  // calamina sobre el aula (visible desde el jardín)
  const p = Math.atan2(CUMBRERA - ALERO, X);
  for (const s of [-1, 1]) {
    b.caja(E.calamina, Math.hypot(X, CUMBRERA - ALERO) + 0.2, 0.05, LARGO + 0.3, (s * ANCHO) / 4, (ALERO + CUMBRERA) / 2 + 0.14, 0, 0, 0, -s * p);
  }

  // ---------- extintor, tachos, letrero y horario ----------
  b.geo(new THREE.CapsuleGeometry(0.085, 0.36, 6, 16), M.rojo, X + 0.27, 1.15, -1.5);
  b.cilindro(E.oscuro, 0.025, 0.1, X + 0.27, 1.47, -1.5);
  const tachos = [[0xe8e8e4, 0.2], [0x1e55b8, 0.65], [0xc0262c, 1.1]];
  for (const [color, z] of tachos) {
    const m = std({ color, roughness: 0.4 });
    b.redonda(m, 0.34, 0.62, 0.36, X + 0.35, 0.31, z, 0.04);
    b.redonda(E.reja, 0.36, 0.07, 0.38, X + 0.35, 0.66, z, 0.02);
  }

  const rotulo = lienzo(1024, 192, (g) => {
    g.fillStyle = '#39434d'; g.fillRect(0, 0, 1024, 192);
    g.fillStyle = '#f2f4f5'; g.textAlign = 'center'; g.font = 'bold 66px Arial';
    g.fillText('LABORATORIO DE', 512, 80);
    g.fillText('INTELIGENCIA ARTIFICIAL', 512, 156);
  });
  const letrero = malla(new THREE.PlaneGeometry(0.95, 0.18), std({ map: rotulo }), grupo, X + 0.2, 2.5, SENDA);
  letrero.rotation.y = Math.PI / 2;

  const horarioTex = tex('horario');
  const horario = malla(new THREE.PlaneGeometry(0.5, 0.36), std({ map: horarioTex, roughness: 0.2 }), grupo, X + 0.15, 1.55, PUERTA_1[1] + 1.2);
  horario.rotation.y = Math.PI / 2;
  interactivos.agregar(horario, () => 'Leer: Horario del laboratorio', () => leer('Horario del laboratorio (nombres ocultos)', horarioTex.image));

  // ---------- pabellón de enfrente ----------
  b.caja(E.muro, 0.3, 3.5, FIN * 2, FRENTE + 0.15, 1.75, 0);
  b.caja(E.zocalo, 0.02, 0.35, FIN * 2, FRENTE - 0.01, 0.175, 0);
  for (let z = -FIN + 2; z < FIN - 2; z += 3.8) {
    b.caja(M.puerta, 0.05, 2.15, 0.95, FRENTE, 1.07, z);
    b.caja(E.oscuro, 0.04, 0.85, 2.3, FRENTE, 2.6, z + 1.85);
    for (let k = 0; k <= 8; k++) b.caja(M.marco, 0.05, 0.9, 0.05, FRENTE - 0.02, 2.6, z + 0.7 + k * 0.2875);
    for (const y of [2.17, 2.6, 3.03]) b.caja(M.marco, 0.06, 0.05, 2.35, FRENTE - 0.02, y, z + 1.85);
  }
  b.caja(E.calamina, 3.6, 0.06, FIN * 2, FRENTE + 0.4, 3.75, 0, 0, 0, 0.12);
  for (const z of [-11, -6.6, -2.2, 2.2, 6.6, 11]) b.cilindro(E.reja, 0.045, 3.4, VEREDA[0] + 0.12, 1.7, z);
  // muros que cierran los extremos
  for (const s of [-1, 1]) b.caja(E.muro, FRENTE - X, 3.3, 0.2, (X + FRENTE) / 2, 1.65, s * (FIN + 0.1));

  // ---------- jardín ----------
  const setos = [];
  for (const [z0, z1] of [[-FIN + 0.5, SENDA - 0.75], [SENDA + 0.75, FIN - 0.5]]) {
    for (const x of [BORDE + 0.5, VEREDA[0] - 0.5]) {
      b.caja(E.tierra, 0.7, 0.12, z1 - z0, x, -0.02, (z0 + z1) / 2);
      setos.push([x - 0.3, x + 0.3, 0.1, 0.55, z0, z1]);
      b.redonda(E.seto, 0.46, 0.42, z1 - z0, x, 0.24, (z0 + z1) / 2, 0.15);
    }
    b.caja(E.senda, 0.1, 0.1, z1 - z0, BORDE + 0.05, 0, (z0 + z1) / 2); // sardinel
  }
  follaje(grupo, setos, 1000, 0.055);

  const estrella = new THREE.Shape();
  for (let i = 0; i <= 14; i++) {
    const a = (i / 14) * Math.PI * 2, r = i % 2 ? 0.075 : 0.12;
    estrella[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
  }
  for (const [x, z, h] of [[7.6, -2.6, 3.1], [7.82, -2.45, 2.2], [7.4, -2.8, 1.6]]) {
    const g = new THREE.ExtrudeGeometry(estrella, { depth: h, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.05 });
    b.geo(g.rotateX(-Math.PI / 2), E.cactus, x, 0, z);
  }

  // árboles detrás de los pabellones
  const copas = [];
  for (let z = -16; z <= 16; z += 4) {
    for (const x of [-7.5 - Math.random() * 2, 15.5 + Math.random() * 2]) {
      b.cilindro(E.tierra, 0.16, 3, x, 1.4, z);
      copas.push([x - 1.4, x + 1.4, 2.2, 4.8, z - 1.6, z + 1.6]);
    }
  }
  follaje(grupo, copas, 22, 0.22);

  b.terminar();

  // ---------- reja de la puerta principal (se abre hacia el pasillo) ----------
  const ancho = PUERTA_1[1] - PUERTA_1[0];
  const bisagra = new THREE.Group();
  bisagra.position.set(X + 0.2, 0, PUERTA_1[1]);
  grupo.add(bisagra);
  const hoja = new THREE.Group();
  bisagra.add(hoja);
  const barra = (h, a, y, z) => malla(new THREE.BoxGeometry(0.035, h, a), E.reja, hoja, 0, y, -z);
  for (const z of [0.02, ancho - 0.03]) barra(2.16, 0.05, 1.09, z);
  for (const y of [0.03, 0.55, 1.1, 1.65, 2.16]) barra(0.045, ancho - 0.05, y, ancho / 2);
  for (const z of [0.2, 0.39, 0.58, 0.76]) barra(2.12, 0.022, 1.09, z);
  barra(0.14, 0.16, 1.02, ancho - 0.1);
  // giro negativo: barre solo por el pasillo y queda junto a la pared, por fuera
  const reja = { grupo: bisagra, hoja, abierta: true, giro: -2.95, abiertaEn: -2.95 };
  bisagra.rotation.y = reja.giro;

  return { reja, tachos: [X + 0.12, X + 0.55, 0, 1.3] };
}
