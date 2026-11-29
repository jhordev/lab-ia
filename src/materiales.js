import * as THREE from 'three';

const cargador = new THREE.TextureLoader();
export const gestor = THREE.DefaultLoadingManager;

export function tex(nombre, { repetir } = {}) {
  const t = cargador.load(`tex/${nombre}.jpg`);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repetir) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(...repetir);
  }
  return t;
}

export function lienzo(w, h, dibujar) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  dibujar(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Mapa de relieve a partir de ruido: da el grano del cemento pintado. */
function relieve(tam, granos, radio, repetir) {
  const alturas = new Float32Array(tam * tam);
  for (let i = 0; i < granos; i++) {
    const cx = Math.random() * tam, cy = Math.random() * tam;
    const r = 1 + Math.random() * radio, a = (Math.random() - 0.5) * r;
    for (let y = -Math.ceil(r); y <= r; y++) {
      for (let x = -Math.ceil(r); x <= r; x++) {
        const d = Math.hypot(x, y) / r;
        if (d < 1) alturas[((cy + y + tam) | 0) % tam * tam + (((cx + x + tam) | 0) % tam)] += a * (1 - d * d);
      }
    }
  }
  const datos = new Uint8Array(tam * tam * 4);
  const h = (x, y) => alturas[((y + tam) % tam) * tam + ((x + tam) % tam)];
  const n = new THREE.Vector3();
  for (let y = 0; y < tam; y++) {
    for (let x = 0; x < tam; x++) {
      n.set((h(x - 1, y) - h(x + 1, y)) * 0.35, (h(x, y - 1) - h(x, y + 1)) * 0.35, 1).normalize();
      datos.set([n.x * 127 + 128, n.y * 127 + 128, n.z * 127 + 128, 255], (y * tam + x) * 4);
    }
  }
  const t = new THREE.DataTexture(datos, tam, tam);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(...repetir);
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}

const std = (o) => new THREE.MeshStandardMaterial(o);

export function crearMateriales() {
  const grano = relieve(256, 5000, 3, [1, 1]);
  const pisoRelieve = relieve(256, 1400, 6, [7, 13]);
  return {
    piso: std({ map: tex('piso'), color: 0x8f8a82, roughness: 0.42, metalness: 0.02, normalMap: pisoRelieve, normalScale: new THREE.Vector2(0.06, 0.06) }),
    pared: std({ color: 0xdfe2df, roughness: 0.92, normalMap: grano, normalScale: new THREE.Vector2(0.18, 0.18) }),
    zocalo: std({ color: 0x7f878d, roughness: 0.7, normalMap: grano }),
    techo: std({ color: 0xd9d6cc, roughness: 0.95 }),
    viga: std({ color: 0xf1efe8, roughness: 0.6 }),
    mesa: std({ map: tex('madera_mesa'), roughness: 0.42 }),
    mueble: std({ map: tex('madera_mueble'), roughness: 0.5 }),
    caoba: std({ map: tex('madera_caoba'), color: 0xc98a6a, roughness: 0.4 }),
    silla: std({ map: tex('madera_mesa'), color: 0xe3a64a, roughness: 0.35 }),
    canto: std({ color: 0xb9a45f, roughness: 0.5 }),
    metal: std({ color: 0x8d949a, roughness: 0.35, metalness: 0.75 }),
    aluminio: std({ color: 0xd5d9dc, roughness: 0.3, metalness: 0.7 }),
    negro: std({ color: 0x121316, roughness: 0.45 }),
    pantalla: std({ color: 0x05070a, roughness: 0.12, metalness: 0.3 }),
    blanco: std({ color: 0xeeece4, roughness: 0.5 }),
    marco: std({ map: tex('madera_mueble'), color: 0xf0a458, roughness: 0.45 }),
    puerta: std({ color: 0x7a1f1a, roughness: 0.3, metalness: 0.25 }),
    rojo: std({ color: 0xb8161b, roughness: 0.35, metalness: 0.2 }),
    tela: std({ color: 0xb91420, roughness: 0.85, normalMap: grano }),
    naranja: std({ color: 0xd4481c, roughness: 0.5 }),
    gris: std({ color: 0xc9cdce, roughness: 0.6 }),
    agua: new THREE.MeshPhysicalMaterial({ color: 0x4d8fe0, roughness: 0.08, transparent: true, opacity: 0.55 }),
  };
}
