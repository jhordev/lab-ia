import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

/** Junta toda la geometría fija por material (muchas menos llamadas de dibujo). */
export class Constructor {
  constructor(escena) {
    this.escena = escena;
    this.lotes = new Map();
    this.base = new THREE.Matrix4();
  }

  /** Dibuja dentro de un origen local: posición + giro en Y. */
  en(x, y, z, giro, fn) {
    const previa = this.base.clone();
    this.base.multiply(new THREE.Matrix4().makeRotationY(giro).setPosition(x, y, z));
    fn();
    this.base.copy(previa);
  }

  geo(geometria, material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    const g = geometria.index ? geometria.toNonIndexed() : geometria;
    const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z);
    g.applyMatrix4(m.premultiply(this.base));
    if (!this.lotes.has(material)) this.lotes.set(material, []);
    this.lotes.get(material).push(g);
  }

  caja(material, w, h, d, x, y, z, rx, ry, rz) {
    const g = new THREE.BoxGeometry(w, h, d);
    escalarUV(g, w, h, d);
    this.geo(g, material, x, y, z, rx, ry, rz);
  }

  redonda(material, w, h, d, x, y, z, r = 0.008, rx, ry, rz) {
    this.geo(new RoundedBoxGeometry(w, h, d, 2, r), material, x, y, z, rx, ry, rz);
  }

  cilindro(material, r, h, x, y, z, rx, ry, rz, seg = 12) {
    this.geo(new THREE.CylinderGeometry(r, r, h, seg), material, x, y, z, rx, ry, rz);
  }

  /** Tubo entre puntos [x,y,z]. */
  tubo(material, puntos, r = 0.012, tension = 0.1) {
    const curva = new THREE.CatmullRomCurve3(puntos.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', tension);
    this.geo(new THREE.TubeGeometry(curva, puntos.length * 8, r, 8), material);
  }

  terminar() {
    for (const [material, lista] of this.lotes) {
      const malla = new THREE.Mesh(mergeGeometries(lista), material);
      malla.castShadow = malla.receiveShadow = true;
      this.escena.add(malla);
    }
    this.lotes.clear();
  }
}

/** UV en metros (1 unidad de textura ≈ 1.2 m) para que la veta no se estire. */
function escalarUV(g, w, h, d) {
  const uv = g.attributes.uv;
  const tam = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let i = 0; i < uv.count; i++) {
    const [a, b] = tam[Math.floor(i / 4)];
    uv.setXY(i, (uv.getX(i) * a) / 1.2, (uv.getY(i) * b) / 1.2);
  }
}

export function malla(geometria, material, padre, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geometria, material);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  padre.add(m);
  return m;
}
