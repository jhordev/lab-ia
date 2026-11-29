import * as THREE from 'three';
import { malla } from './geometria.js';
import { tex, lienzo } from './materiales.js';

// 7 m en la pared de la pizarra (medido). Largo: 13 m, ajustado para que las personas
// quepan como en las fotos de referencia (la primera medida dada fue 10 m).
export const ANCHO = 7, LARGO = 13, ALERO = 3.6, CUMBRERA = 4.6;
export const X = ANCHO / 2, Z = LARGO / 2;

// Puertas en la pared derecha (x = +X)
export const PUERTA_1 = [-Z + 0.15, -Z + 1.1];
export const PUERTA_2 = [Z - 1.5, Z - 0.55];
const ALTO_PUERTA = 2.2;

export const VENTANAS = {
  izq: [[-Z + 1.1, -0.2, 2.1, 3.1], [0.3, Z - 0.4, 2.1, 3.1]],
  der: [[-Z + 2.0, -0.2, 2.1, 3.15], [0.3, Z - 2.0, 2.1, 3.15], [-Z + 0.15, -Z + 1.45, 2.35, 3.15], [Z - 1.65, Z - 0.25, 2.35, 3.15]],
};

export const alturaTecho = (x) => CUMBRERA - (Math.abs(x) / X) * (CUMBRERA - ALERO);

function paredLateral(escena, M, x, huecos) {
  // contorno en el plano (z, y) con huecos reales para ventanas y puertas
  const forma = new THREE.Shape([[-Z, 0], [Z, 0], [Z, ALERO], [-Z, ALERO]].map((p) => new THREE.Vector2(...p)));
  const lado = x < 0 ? 1 : -1; // el giro en Y invierte el eje z
  for (const [z0, z1, y0, y1] of huecos) {
    const a = Math.min(-z0 * lado, -z1 * lado), b = Math.max(-z0 * lado, -z1 * lado);
    const h = new THREE.Path();
    h.moveTo(a, y0); h.lineTo(b, y0); h.lineTo(b, y1); h.lineTo(a, y1);
    forma.holes.push(h);
  }
  const pared = malla(new THREE.ShapeGeometry(forma), M.pared, escena, x, 0, 0);
  pared.rotation.y = (Math.PI / 2) * lado;
}

function ventana(b, M, lado, [z0, z1, y0, y1]) {
  const x = lado * (X + 0.02);
  const w = z1 - z0, h = y1 - y0, cz = (z0 + z1) / 2, cy = (y0 + y1) / 2;
  const columnas = Math.max(2, Math.round(w / 0.6));
  for (let i = 0; i <= columnas; i++) b.caja(M.marco, 0.12, h, 0.055, x, cy, z0 + (w * i) / columnas);
  for (const y of [y0, cy, y1]) b.caja(M.marco, 0.125, 0.055, w + 0.055, x, y, cz);
  for (let z = z0 + 0.07; z < z1; z += 0.125) b.cilindro(M.metal, 0.012, h, x + lado * 0.07, cy, z, 0, 0, 0, 6);
}

export function construirSala(escena, b, M) {
  // piso de cemento pulido
  const piso = malla(new THREE.PlaneGeometry(ANCHO, LARGO), M.piso, escena);
  piso.rotation.x = -Math.PI / 2;
  piso.castShadow = false;

  // paredes de cemento pintado de blanco
  paredLateral(escena, M, -X, VENTANAS.izq);
  paredLateral(escena, M, X, [...VENTANAS.der, [...PUERTA_1, 0, ALTO_PUERTA], [...PUERTA_2, 0, ALTO_PUERTA]]);
  const hastial = new THREE.Shape([[-X, 0], [X, 0], [X, ALERO], [0, CUMBRERA], [-X, ALERO]].map((p) => new THREE.Vector2(...p)));
  malla(new THREE.ShapeGeometry(hastial), M.pared, escena, 0, 0, -Z);
  malla(new THREE.ShapeGeometry(hastial), M.pared, escena, 0, 0, Z).rotation.y = Math.PI;

  // zócalo gris y canaletas
  for (const z of [-Z, Z]) b.caja(M.zocalo, ANCHO, 0.17, 0.02, 0, 0.085, z);
  b.caja(M.zocalo, 0.02, 0.17, LARGO, -X, 0.085, 0);
  for (const [a, c] of [[-Z, PUERTA_1[0]], [PUERTA_1[1], PUERTA_2[0]], [PUERTA_2[1], Z]]) {
    b.caja(M.zocalo, 0.02, 0.17, c - a, X, 0.085, (a + c) / 2);
  }
  for (const y of [0.42, 0.68]) {
    b.caja(M.gris, 0.035, 0.055, LARGO - 0.1, -X + 0.02, y, 0);
    b.caja(M.gris, 0.035, 0.055, PUERTA_2[0] - PUERTA_1[1] - 0.2, X - 0.02, y, (PUERTA_1[1] + PUERTA_2[0]) / 2);
  }

  for (const v of VENTANAS.izq) ventana(b, M, -1, v);
  for (const v of VENTANAS.der) ventana(b, M, 1, v);

  // techo a dos aguas con calamina, vigas y correas
  const pendiente = Math.atan2(CUMBRERA - ALERO, X);
  const falda = Math.hypot(X, CUMBRERA - ALERO);
  for (const s of [-1, 1]) {
    const p = malla(new THREE.PlaneGeometry(falda, LARGO), M.techo, escena, (s * X) / 2, (ALERO + CUMBRERA) / 2, 0);
    p.rotation.set(Math.PI / 2, 0, 0);
    p.rotateY(-s * pendiente);
    for (let i = 0; i <= 4; i++) {
      const x = s * (X * i) / 4.05;
      b.caja(M.viga, 0.06, 0.07, LARGO, x, alturaTecho(x) - 0.045, 0, 0, 0, -s * pendiente);
    }
    for (let z = -Z + 0.04; z <= Z; z += 1.65) {
      b.caja(M.viga, falda, 0.1, 0.07, (s * X) / 2, (ALERO + CUMBRERA) / 2 - 0.1, Math.min(z, Z - 0.04), 0, 0, -s * pendiente);
    }
    b.cilindro(M.viga, 0.025, LARGO, s * (X - 0.05), ALERO - 0.06, 0, Math.PI / 2);
  }
}

/** Carteles pegados a la pared; se pueden leer de cerca. */
export function carteles(escena, interactivos, leer) {
  const foto = (nombre) => tex(nombre);
  const prohibido = (rojo, lineas) => lienzo(256, 470, (g) => {
    g.fillStyle = '#f4f4f2'; g.fillRect(0, 0, 256, 470);
    if (rojo) { g.fillStyle = '#c8202a'; g.fillRect(8, 250, 240, 212); }
    g.strokeStyle = '#c8202a'; g.lineWidth = 20;
    g.beginPath(); g.arc(128, 128, 96, 0, 7); g.moveTo(60, 60); g.lineTo(196, 196); g.stroke();
    g.textAlign = 'center';
    g.font = '80px system-ui'; g.fillStyle = '#111'; g.fillText(rojo ? '🚬' : '🍔', 128, 155);
    g.fillStyle = rojo ? '#fff' : '#222'; g.font = 'bold 40px Arial';
    lineas.forEach((l, i) => g.fillText(l, 128, 312 + i * 46));
  });
  const emergencias = lienzo(256, 300, (g) => {
    g.fillStyle = '#c4262c'; g.fillRect(0, 0, 256, 300);
    g.strokeStyle = '#fff'; g.lineWidth = 8; g.strokeRect(48, 40, 160, 110);
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = 'bold 30px Arial';
    g.fillText('LUCES DE', 128, 215); g.fillText('EMERGENCIA', 128, 252);
  });

  const lista = [
    // [título, textura, ancho, alto, x, y, z, giro]
    ['Aforo: 21 personas', foto('aforo'), 0.38, 0.26, 2.04, 1.95, -Z, 0],
    ['Matriz IPERC', foto('iperc'), 0.21, 0.3, 2.37, 1.93, -Z, 0],
    ['Números de emergencia (datos personales ocultos)', foto('emergencia'), 0.27, 0.39, 2.0, 1.15, -Z, 0],
    ['Política de seguridad y salud', foto('politica'), 0.27, 0.4, 2.34, 1.15, -Z, 0],
    ['Prohibido comer o beber', prohibido(false, ['PROHIBIDO', 'COMER', 'O BEBER']), 0.23, 0.42, -2.82, 1.72, -Z, 0],
    ['Prohibido fumar', prohibido(true, ['PROHIBIDO', 'FUMAR']), 0.23, 0.42, -2.55, 1.72, -Z, 0],
    ['Zona segura en caso de sismo', foto('zona_segura'), 0.2, 0.29, -X, 1.65, -0.0, Math.PI / 2],
    ['Zona segura en caso de sismo', foto('zona_segura'), 0.2, 0.29, X, 1.65, 0.05, -Math.PI / 2],
    ['Botiquín de primeros auxilios', foto('botiquin'), 0.2, 0.28, -X, 2.0, -Z + 0.65, Math.PI / 2],
    ['Salida', foto('salida'), 0.36, 0.24, X, 1.9, -Z + 1.45, -Math.PI / 2],
    ['Salida', foto('salida'), 0.36, 0.24, 2.55, 1.85, Z, Math.PI],
    ['Plano de evacuación', foto('plano'), 0.52, 0.38, 3.07, 1.58, Z, Math.PI],
    ['Luces de emergencia', emergencias, 0.2, 0.24, -X, 3.28, 0.05, Math.PI / 2],
  ];
  for (const [titulo, map, w, h, x, y, z, giro] of lista) {
    const c = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map, roughness: 0.35 }));
    c.position.set(x, y, z);
    c.rotation.y = giro;
    c.translateZ(0.012);
    c.receiveShadow = true;
    escena.add(c);
    interactivos.agregar(c, () => `Leer: ${titulo}`, () => leer(titulo, map.image));
  }
}
