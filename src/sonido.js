// Sonidos sintetizados: no hace falta ningún archivo de audio.
let ctx, ruido, zumbido, chorro, crepitar, sirena, alerta, medidor;

export function iniciarSonido() {
  if (ctx) return ctx.resume();
  ctx = new AudioContext();
  ruido = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = ruido.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  zumbido = continuo(240, 'lowpass');
  chorro = continuo(2600, 'highpass');
  crepitar = continuo(900, 'lowpass');
  sirena = crearSirena();
}

// alarma de incendios: sirena que sube y baja + bocina de dos tonos + campana
// todo pasa por un compresor para que suene fuerte sin distorsionar
function crearSirena() {
  const compresor = ctx.createDynamicsCompressor();
  compresor.threshold.value = -14;
  compresor.ratio.value = 12;
  medidor = ctx.createAnalyser();
  const tope = ctx.createGain();
  tope.gain.value = 0.75; // margen para que no sature
  compresor.connect(tope).connect(medidor).connect(ctx.destination);
  alerta = compresor;

  const volumen = ctx.createGain();
  volumen.gain.value = 0;
  volumen.connect(compresor);

  const oscilador = (tipo, hz) => {
    const o = ctx.createOscillator();
    o.type = tipo;
    o.frequency.value = hz;
    o.start();
    return o;
  };
  const ganancia = (valor, destino) => {
    const g = ctx.createGain();
    g.gain.value = valor;
    g.connect(destino);
    return g;
  };

  // sirena
  const sube = oscilador('sawtooth', 960);
  oscilador('triangle', 0.9).connect(ganancia(420, sube.frequency));
  sube.connect(ganancia(0.42, volumen));
  // bocina
  const bocina = oscilador('square', 740);
  oscilador('square', 2).connect(ganancia(150, bocina.frequency));
  bocina.connect(ganancia(0.2, volumen));
  // campana de colegio: golpes metálicos muy seguidos
  const campana = ganancia(0.16, volumen);
  oscilador('square', 14).connect(ganancia(0.16, campana.gain));
  for (const hz of [1568, 2217, 3136]) oscilador('sine', hz).connect(campana);

  return volumen.gain;
}

/** Pitido seco y fuerte por el canal de alerta. */
function pitido(hz, dur, volumen = 0.5, retraso = 0, tipo = 'square') {
  if (!ctx) return;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  const t = ctx.currentTime + retraso;
  o.type = tipo;
  o.frequency.value = hz;
  g.gain.setValueAtTime(volumen, t);
  g.gain.setValueAtTime(volumen, t + dur * 0.8);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(alerta);
  o.start(t);
  o.stop(t + dur);
}

/** Voz de alerta con la voz en español del equipo. */
function hablar(texto) {
  if (!window.speechSynthesis) return;
  speechSynthesis.cancel();
  const frase = new SpeechSynthesisUtterance(texto);
  frase.lang = 'es-ES';
  frase.voice = speechSynthesis.getVoices().find((v) => v.lang.startsWith('es')) ?? null;
  frase.rate = 1.15;
  frase.pitch = 1.1;
  frase.volume = 1;
  speechSynthesis.speak(frase);
}

/** Ruido continuo filtrado (ventilador, chorro, fuego); arranca en silencio. */
function continuo(frecuencia, tipo) {
  const src = ctx.createBufferSource();
  src.buffer = ruido;
  src.loop = true;
  const f = ctx.createBiquadFilter();
  f.type = tipo;
  f.frequency.value = frecuencia;
  const g = ctx.createGain();
  g.gain.value = 0;
  src.connect(f).connect(g).connect(ctx.destination);
  src.start();
  return g.gain;
}

function golpe(frecuencia, dur, volumen, q = 1) {
  if (!ctx) return;
  const src = ctx.createBufferSource();
  src.buffer = ruido;
  const f = ctx.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = frecuencia;
  f.Q.value = q;
  const g = ctx.createGain();
  g.gain.setValueAtTime(volumen, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
  src.connect(f).connect(g).connect(ctx.destination);
  src.start(0, Math.random());
  src.stop(ctx.currentTime + dur);
}

function tono(hz, dur, volumen = 0.08, retraso = 0) {
  if (!ctx) return;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  const t = ctx.currentTime + retraso;
  o.frequency.value = hz;
  g.gain.setValueAtTime(volumen, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(ctx.destination);
  o.start(t);
  o.stop(t + dur);
}

export const sonido = {
  paso: () => golpe(300 + Math.random() * 200, 0.09, 0.22),
  clic: () => golpe(3200, 0.04, 0.5, 4),
  puerta: () => { golpe(180, 0.5, 0.5, 8); tono(90, 0.35, 0.07, 0.35); },
  tela: () => golpe(1800, 0.45, 0.18, 0.5),
  encender: () => [523, 659, 784].forEach((f, i) => tono(f, 0.35, 0.05, i * 0.12)),
  logro: () => [784, 1047].forEach((f, i) => tono(f, 0.3, 0.06, i * 0.1)),
  sorbo: () => [0, 1, 2].forEach((i) => tono(260 + i * 60, 0.09, 0.09, i * 0.17)),
  ventilador: (nivel) => zumbido?.setTargetAtTime(nivel * 0.022, ctx.currentTime, 0.6),
  extintor: (activo) => chorro?.setTargetAtTime(activo ? 0.25 : 0, ctx.currentTime, 0.05),
  alarma: (activa) => sirena?.setTargetAtTime(activa ? 0.75 : 0, ctx.currentTime, 0.03),
  // tres bocinazos al empezar el incendio
  arranque: () => [0, 0.22, 0.44].forEach((r) => { pitido(520, 0.16, 0.8, r, 'sawtooth'); pitido(1040, 0.16, 0.45, r); }),
  // cuenta regresiva: más aguda y fuerte cuanto menos tiempo queda
  cuenta: (restante) => pitido(restante < 3 ? 2350 : restante < 6 ? 1850 : 1500, 0.09, restante < 3 ? 0.75 : 0.5),
  chispazo: () => { golpe(5200, 0.07, 0.9, 2); golpe(140, 0.12, 0.7, 3); },
  voz: hablar,
  callar: () => window.speechSynthesis?.cancel(),
  victoria: () => [523, 659, 784, 1047].forEach((f, i) => pitido(f, i === 3 ? 0.6 : 0.14, 0.25, i * 0.13, 'triangle')),
  medidor: () => medidor,
  fuego: (fuerza) => crepitar?.setTargetAtTime(fuerza * 0.35, ctx.currentTime, 0.1),
  susto: () => {
    golpe(150, 0.7, 1.4, 0.6);
    golpe(2500, 0.25, 0.9, 2);
    tono(1500, 0.35, 0.18);
    tono(1580, 0.35, 0.18);
  },
  explosion: (zumbidoOido) => {
    golpe(90, 2.4, 3, 0.4);
    golpe(400, 1.2, 1.8, 0.5);
    golpe(2400, 0.5, 1.2, 0.3);
    tono(45, 1.8, 0.9);
    tono(30, 2.2, 0.7);
    // cristales y chapas que caen
    for (let i = 0; i < 14; i++) setTimeout(() => golpe(2500 + Math.random() * 4000, 0.12, 0.35, 12), 250 + Math.random() * 1400);
    tono(3900, zumbidoOido, 0.07, 0.25); // pitido en los oídos
  },
};
