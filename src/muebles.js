import * as THREE from 'three';
import { X, Z } from './sala.js';
import { tex } from './materiales.js';
import { malla } from './geometria.js';

function pupitre(b, M, x, z) {
  b.en(x, 0, z, 0, () => {
    b.redonda(M.mesa, 0.698, 0.028, 0.55, 0, 0.756, 0, 0.004);
    b.caja(M.canto, 0.699, 0.008, 0.552, 0, 0.738, 0);
    b.caja(M.mesa, 0.62, 0.15, 0.018, 0, 0.66, -0.25); // faldón hacia la pizarra
    for (const px of [-0.32, 0.32]) {
      for (const pz of [-0.24, 0.22]) b.caja(M.metal, 0.035, 0.74, 0.035, px, 0.37, pz);
      b.caja(M.metal, 0.03, 0.03, 0.46, px, 0.12, -0.01);
      b.caja(M.mesa, 0.018, 0.15, 0.46, px, 0.66, -0.01);
    }
    b.caja(M.mesa, 0.55, 0.018, 0.24, 0, 0.6, 0.17); // bandeja del teclado
    b.redonda(M.negro, 0.43, 0.022, 0.15, 0, 0.62, 0.18);
    b.redonda(M.negro, 0.17, 0.39, 0.4, 0.19, 0.325, -0.04); // CPU
    b.caja(M.mesa, 0.24, 0.018, 0.44, 0.18, 0.115, -0.03);
    b.cilindro(M.naranja, 0.032, 0.004, 0.27, 0.772, -0.2); // pasacables
    b.tubo(M.negro, [[0.02, 0.85, -0.14], [0.16, 0.775, -0.18], [0.27, 0.77, -0.2], [0.27, 0.45, -0.22], [0.2, 0.3, -0.24]], 0.004, 0.5);
    b.geo(new THREE.SphereGeometry(0.035, 16, 8).scale(0.9, 0.55, 1.45), M.negro, 0.24, 0.782, 0.12);
  });
}

function geoSilla(b, M) {
  b.redonda(M.silla, 0.39, 0.022, 0.37, 0, 0.45, 0, 0.01);
  b.redonda(M.silla, 0.38, 0.2, 0.02, 0, 0.8, 0.2, 0.009, 0.08);
  for (const s of [-1, 1]) {
    b.tubo(M.metal, [[s * 0.19, 0, 0.23], [s * 0.17, 0.42, 0.15], [s * 0.15, 0.66, 0.19], [s * 0.14, 0.86, 0.22]]);
    b.tubo(M.metal, [[s * 0.19, 0, -0.2], [s * 0.17, 0.4, -0.14], [s * 0.17, 0.43, 0], [s * 0.17, 0.42, 0.15]]);
  }
}

function geoBanco(b, M) {
  b.cilindro(M.mueble, 0.17, 0.03, 0, 0.64, 0, 0, 0, 0, 24);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.tubo(M.metal, [[sx * 0.17, 0, sz * 0.17], [sx * 0.12, 0.63, sz * 0.12]]);
  b.geo(new THREE.TorusGeometry(0.2, 0.01, 6, 28), M.metal, 0, 0.2, 0, Math.PI / 2);
  b.tubo(M.metal, [[-0.13, 0.62, 0.13], [-0.13, 0.95, 0.17], [0, 1.04, 0.18], [0.13, 0.95, 0.17], [0.13, 0.62, 0.13]], 0.012, 0.5);
  b.redonda(M.mueble, 0.24, 0.12, 0.015, 0, 0.9, 0.17);
}

function geoTaburete(b, M) {
  b.cilindro(M.negro, 0.17, 0.05, 0, 0.74, 0, 0, 0, 0, 24);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.tubo(M.negro, [[sx * 0.18, 0, sz * 0.18], [sx * 0.12, 0.72, sz * 0.12]], 0.015);
  for (const s of [-0.15, 0.15]) {
    b.caja(M.negro, 0.3, 0.02, 0.02, 0, 0.22, s);
    b.caja(M.negro, 0.02, 0.02, 0.3, s, 0.22, 0);
  }
}

function geoMonitor(b, M) {
  b.redonda(M.negro, 0.24, 0.014, 0.19, 0, 0.777, 0);
  b.caja(M.negro, 0.05, 0.14, 0.025, 0, 0.85, -0.035);
  b.redonda(M.negro, 0.56, 0.335, 0.032, 0, 1.03, 0, 0.006);
}

/** Funda de espuma translúcida con el texto de advertencia, recortada de la foto real. */
function fundaTexto() {
  return new THREE.MeshStandardMaterial({ map: tex('funda_texto'), roughness: 0.55, transparent: true, opacity: 0.96 });
}

function geoFunda() {
  const g = new THREE.BoxGeometry(0.62, 0.41, 0.09, 16, 8, 1);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const arruga = Math.sin(x * 31 + y * 9) * 0.004 + Math.sin(y * 60) * 0.002;
    p.setZ(i, z * (1.15 - (y + 0.205) * 1.3) + arruga); // más ancha abajo
  }
  g.computeVertexNormals();
  return g;
}

export function construirMuebles(escena, b, M) {
  const puestos = [], asientos = [], obstaculos = [];
  const materialFunda = fundaTexto();
  const forma = geoFunda();

  // 24 puestos: 3 filas x 4 mesas a cada lado del pasillo central
  const filas = [-3.6, -1.7, 0.2]; // 1.9 m entre filas
  let n = 0;
  for (const z of filas) {
    for (const lado of [-1, 1]) {
      const centro = lado * (X - 1.44);
      for (let i = 0; i < 4; i++) {
        const x = centro + (i - 1.5) * 0.7;
        pupitre(b, M, x, z);
        b.en(x, 0, z - 0.1, 0, () => geoMonitor(b, M));

        const pantalla = new THREE.MeshBasicMaterial({ color: 0x07090d });
        const vidrio = malla(new THREE.PlaneGeometry(0.535, 0.3), pantalla, escena, x, 1.037, z - 0.1 + 0.0175);
        vidrio.castShadow = false;

        const funda = malla(forma, materialFunda, escena, x, 1.0, z - 0.1);
        puestos.push({ n: ++n, x, z, funda, vidrio, encendida: false });
      }
      obstaculos.push([centro - 1.4, centro + 1.4, z - 0.28, z + 0.28]);
    }
    for (const lado of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        const x = lado * (X - 1.44) + (i - 1.5) * 0.7 + (Math.random() - 0.5) * 0.08;
        asientos.push({ tipo: 'silla', x, z: z + 0.5 + Math.random() * 0.08, giro: (Math.random() - 0.5) * 0.2, alto: 1.15 });
      }
    }
  }
  for (const [x, z, giro] of [[-2.6, 4.0, 1.7], [-2.6, 5.2, 1.5], [-1.3, 3.4, 0], [-0.5, Z - 0.8, 3.1], [1.0, Z - 0.8, 3.2]]) {
    asientos.push({ tipo: 'banco', x, z, giro, alto: 1.32 });
  }

  // silla del equipo 5: corrida al pasillo y girada hacia el sitio del docente
  const delCinco = asientos.filter((a) => a.tipo === 'silla')[4];
  Object.assign(delCinco, { x: 0.5, z: filas[0] + 0.62 });
  delCinco.giro = Math.atan2(delCinco.x - (-X + 0.7), delCinco.z - (-Z + 0.75));

  // mostradores del fondo y mueble divisorio
  const mueble = (x0, x1, z0, z1, alto, frente) => {
    const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    b.caja(M.gris, w - 0.04, 0.09, d - 0.04, cx, 0.045, cz);
    b.caja(M.mueble, w, alto - 0.12, d, cx, 0.09 + (alto - 0.12) / 2, cz);
    b.redonda(M.mesa, w + 0.02, 0.03, d + 0.02, cx, alto - 0.015, cz, 0.005);
    if (frente) {
      const [eje, pos] = frente;
      const largo = eje === 'z' ? w : d;
      const hojas = Math.max(1, Math.round(largo / 0.7));
      for (let i = 0; i <= hojas; i++) {
        const t = (eje === 'z' ? x0 : z0) + (largo * i) / hojas;
        const u = t - 0.06;
        if (eje === 'z') {
          b.caja(M.negro, 0.006, alto - 0.14, 0.004, t, alto / 2 + 0.02, pos);
          if (i) b.caja(M.aluminio, 0.012, 0.13, 0.02, u, alto - 0.22, pos);
        } else {
          b.caja(M.negro, 0.004, alto - 0.14, 0.006, pos, alto / 2 + 0.02, t);
          if (i) b.caja(M.aluminio, 0.02, 0.13, 0.012, pos, alto - 0.22, u);
        }
      }
    }
    obstaculos.push([x0, x1, z0, z1]);
  };
  mueble(-2.3, 2.2, Z - 0.5, Z, 0.92, ['z', Z - 0.5]);
  mueble(-X, -X + 0.5, 3.05, Z - 0.55, 0.92, ['x', -X + 0.5]);
  mueble(-X, -0.35, 2.55, 3.05, 1.07);
  mueble(-X, -X + 1.2, Z - 0.52, Z, 2.05, ['z', Z - 0.52]); // armario eléctrico

  for (const x of [-1.9, -0.7, 0.5, 1.7]) {
    b.redonda(M.naranja, 0.13, 0.08, 0.02, x, 1.12, Z - 0.015);
    for (const dx of [-0.025, 0.025]) b.caja(M.negro, 0.008, 0.025, 0.004, x + dx, 1.12, Z - 0.027);
  }
  b.caja(M.blanco, 4.2, 0.04, 0.02, -0.1, 1.12, Z - 0.01);

  // carteles y rejillas del armario
  const frenteArmario = Z - 0.527;
  for (const [nombre, w, h, x] of [['elec', 0.18, 0.29, -2.74], ['nopasar', 0.29, 0.2, -3.1]]) {
    const c = malla(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex(nombre), roughness: 0.4 }), escena, x, 1.45, frenteArmario);
    c.rotation.y = Math.PI;
  }
  for (const x of [-3.2, -2.6]) for (let i = 0; i < 6; i++) b.caja(M.blanco, 0.17, 0.014, 0.012, x, 1.7 + i * 0.026, frenteArmario);

  // laptop y archivador
  b.redonda(M.negro, 0.24, 0.016, 0.34, -X + 0.26, 0.93, 4.5);
  b.redonda(M.negro, 0.012, 0.23, 0.34, -X + 0.12, 1.04, 4.5, 0.004, 0, 0, 0.18);
  b.redonda(M.naranja, 0.32, 0.055, 0.25, -1.9, 0.95, Z - 0.26);

  // pupitre del docente: de espaldas a la pizarra, mirando a los alumnos
  const dx = -X + 0.5, dz = -Z + 1.5;
  b.en(dx, 0, dz, Math.PI, () => {
    // en local, -z es el frente que ven los alumnos y +z el lado del docente
    b.caja(M.caoba, 0.8, 1.1, 0.04, 0, 0.55, -0.34);
    for (const s of [-0.38, 0.38]) b.caja(M.caoba, 0.04, 1.18, 0.72, s, 0.59, 0);
    b.caja(M.caoba, 0.76, 0.035, 0.68, 0, 1.1, 0);
    b.caja(M.caoba, 0.76, 0.1, 0.03, 0, 1.16, -0.33);
    b.caja(M.caoba, 0.7, 0.02, 0.28, 0, 0.98, 0.26); // bandeja del teclado
    b.redonda(M.negro, 0.43, 0.022, 0.15, 0, 1.0, 0.28);
    b.en(0, 0.35, -0.15, 0, () => geoMonitor(b, M));
    b.geo(new THREE.PlaneGeometry(0.535, 0.3), M.pantalla, 0, 1.387, -0.132);
    b.geo(new THREE.SphereGeometry(0.035, 16, 8).scale(0.9, 0.55, 1.45), M.negro, 0.25, 1.135, 0.1);
  });
  asientos.push({ tipo: 'taburete', x: dx + 0.2, z: dz - 0.75, giro: 0, alto: 1.45 });
  obstaculos.push([dx - 0.42, dx + 0.42, dz - 0.38, dz + 0.38]);

  // mesa blanca con bidón de agua
  const mx = X - 0.33, mz = 3.5; // en el fondo, lejos de las sillas
  b.redonda(M.blanco, 0.6, 0.035, 0.95, mx, 0.76, mz);
  for (const sx of [-0.25, 0.25]) for (const sz of [-0.42, 0.42]) b.caja(M.negro, 0.05, 0.74, 0.05, mx + sx, 0.37, mz + sz);
  obstaculos.push([mx - 0.3, X, mz - 0.48, mz + 0.48]);
  const perfil = [[0, 0], [0.125, 0], [0.14, 0.03], [0.13, 0.1], [0.14, 0.17], [0.13, 0.24], [0.14, 0.31], [0.12, 0.38], [0.04, 0.43], [0.032, 0.5], [0, 0.5]].map((p) => new THREE.Vector2(...p));
  const bidon = malla(new THREE.LatheGeometry(perfil, 28), M.agua, escena, mx, 0.78, mz);
  const etiqueta = malla(
    new THREE.CylinderGeometry(0.142, 0.142, 0.11, 28, 1, true, -2.6, 2),
    new THREE.MeshStandardMaterial({ map: tex('agua'), roughness: 0.4 }), escena, mx, 0.96, mz,
  );

  return { puestos, asientos, obstaculos, bidon: [bidon, etiqueta] };
}

/** Sillas y bancos sueltos: cada uno es un grupo para poder sentarse. */
export function crearAsientos(escena, Constructor, M, asientos) {
  const moldes = {};
  for (const [tipo, dibujar] of [['silla', geoSilla], ['banco', geoBanco], ['taburete', geoTaburete]]) {
    const molde = new THREE.Group();
    const b = new Constructor(molde);
    dibujar(b, M);
    b.terminar();
    moldes[tipo] = molde;
  }
  return asientos.map((a) => {
    const g = moldes[a.tipo].clone();
    g.position.set(a.x, 0, a.z);
    g.rotation.y = a.giro;
    escena.add(g);
    return { ...a, grupo: g };
  });
}
