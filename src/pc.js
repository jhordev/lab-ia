// Mini práctica de IA que se abre al usar una computadora: un perceptrón real.
const lienzo = document.getElementById('red');
const g = lienzo.getContext('2d');
const salida = document.getElementById('metrica');
const { width: W, height: H } = lienzo;

let puntos, peso, epoca, reloj, alPrecision;

function nuevosDatos() {
  clearInterval(reloj);
  const a = Math.random() * 1.6 - 0.8, b = Math.random() * 0.8 - 0.4;
  puntos = Array.from({ length: 140 }, () => {
    const x = Math.random() * 2 - 1, y = Math.random() * 2 - 1;
    return { x, y, clase: y > a * x + b ? 1 : 0 };
  });
  peso = [Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5];
  epoca = 0;
  dibujar();
}

const predecir = (p) => 1 / (1 + Math.exp(-(peso[0] * p.x + peso[1] * p.y + peso[2])));

function paso() {
  const g_ = [0, 0, 0];
  for (const p of puntos) {
    const e = predecir(p) - p.clase;
    g_[0] += e * p.x; g_[1] += e * p.y; g_[2] += e;
  }
  peso = peso.map((w, i) => w - (6 * g_[i]) / puntos.length);
  epoca++;
  dibujar();
  if (epoca >= 120) clearInterval(reloj);
}

function dibujar() {
  for (let i = 0; i < W; i += 10) {
    for (let j = 0; j < H; j += 10) {
      const v = predecir({ x: (i / W) * 2 - 1, y: 1 - (j / H) * 2 });
      g.fillStyle = v > 0.5 ? `rgba(47,140,255,${(v - 0.5) * 0.6 + 0.05})` : `rgba(255,150,60,${(0.5 - v) * 0.6 + 0.05})`;
      g.clearRect(i, j, 10, 10);
      g.fillRect(i, j, 10, 10);
    }
  }
  let bien = 0;
  for (const p of puntos) {
    if ((predecir(p) > 0.5) === (p.clase === 1)) bien++;
    g.fillStyle = p.clase ? '#6fb6ff' : '#ffa45c';
    g.beginPath();
    g.arc(((p.x + 1) / 2) * W, ((1 - p.y) / 2) * H, 4, 0, 7);
    g.fill();
  }
  salida.textContent = `Época ${epoca} · precisión ${Math.round((bien / puntos.length) * 100)} %`;
  // modelo bien entrenado: la estación entrega su pista
  if (epoca >= 40 && bien / puntos.length >= 0.9) {
    const texto = alPrecision?.();
    if (texto) document.getElementById('pistaPc').textContent = texto;
  }
}

export function iniciarPc(alEntrenar, alCerrar, alLograrPrecision) {
  alPrecision = alLograrPrecision;
  document.getElementById('entrenar').onclick = () => {
    clearInterval(reloj);
    reloj = setInterval(paso, 40);
    alEntrenar();
  };
  document.getElementById('datos').onclick = nuevosDatos;
  document.getElementById('cerrarPc').onclick = alCerrar;
  nuevosDatos();
}
