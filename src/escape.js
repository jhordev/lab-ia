// Juego de escape: la puerta se cierra, hay que reunir pistas, sobrevivir a la sobrecarga
// del gabinete y pedirle ayuda a Claude (guionizado) para encontrar la llave.
import * as THREE from 'three';
import { lienzo } from './materiales.js';
import { X, Z } from './sala.js';
import { sonido } from './sonido.js';

export const CODIGO = [3, 8, 1, 5];                          // A B C D
const CLAVE_BOTIQUIN = [CODIGO[2], CODIGO[1], CODIGO[0]];    // C B A
const CLAVE_LAPTOP = '21';                                   // aforo del cartel
const UMBRAL = 20;                                           // carga acumulada para la sobrecarga
const PUERTOS_VIVOS = 5;                                     // P5..P8 funcionan

const $ = (id) => document.getElementById(id);
const normalizar = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

const PISTAS_CLAUDE = [
  'Revisé el plano de evacuación 🗺️: la salida principal solo abre con la llave maestra. El docente nunca la deja a la vista: la guarda donde guarda lo esencial para las emergencias… ¿qué cuelga de la pared, es rojo y lleva una cruz?',
  'Te ayudo un poco más: el botiquín rojo, junto a la pizarra, tiene un candado de 3 dígitos 🔐. Ábrelo y mira qué hay detrás de las gasas.',
  'El candado usa tus propias pistas de la caja fuerte, pero al revés: primero C, luego B y por último A. Con eso el botiquín te dará la llave 🔑 y la puerta principal se abrirá. ¡Tú puedes!',
];

export function crearEscape(ctx) {
  const {
    escena, interactivos, M, mob, puertas, reja, sala, proyector, ventiladores, reguladores, camara,
    decir, lograr, setPaso, abrirModal, cerrarModal, tomar, soltar, enMano, leer, ponerLuces, lucesOn, brillo, cosas,
  } = ctx;

  const est = {
    encerrado: false, liberado: false,
    caja: false, linterna: false, destornillador: false, llaveGabinete: false, llavePuerta: false,
    armado: false, carga: 0, disparo: false, apagon: false,
    gabinete: false, red: false, login: false,
    nivelPista: 0, botiquin: false,
    t0: 0, finalizado: false,
  };
  const digitos = {};      // a b c d descubiertos
  const notas = [];        // libreta de pistas
  let parpadeo = 0;

  // ---------- libreta e inventario ----------
  function pista(id, icono, texto) {
    if (notas.some((n) => n.id === id)) return false;
    notas.push({ id, icono, texto });
    sonido.logro();
    decir(`📓 Pista anotada: ${texto}`, 5000);
    return true;
  }
  function digito(letra, valor, texto) {
    if (digitos[letra] !== undefined) return;
    digitos[letra] = valor;
    pista(letra, '🔢', texto);
    const n = Object.keys(digitos).length;
    setPaso('pistas', `(${n}/4)`);
    if (n === 4) {
      lograr('pistas');
      decir('📓 ¡Tienes las 4 pistas! Prueba el código en la caja fuerte (mostrador del fondo).', 6000);
    }
  }
  const inventario = document.createElement('div');
  inventario.id = 'inventario';
  document.body.append(inventario);
  function pintarInventario() {
    const items = [
      [est.linterna, '🔦 Linterna'], [est.destornillador, '🪛 Destornillador'],
      [est.llaveGabinete, '🗝️ Llave del gabinete'], [est.llavePuerta, '🔑 Llave maestra'],
    ];
    inventario.innerHTML = items.filter(([t]) => t).map(([, txt]) => `<span>${txt}</span>`).join('');
  }
  const hud = document.createElement('div');
  hud.id = 'carga';
  hud.className = 'oculto';
  hud.innerHTML = '<span>⚡ Sobrecarga eléctrica: ¡el armario zumba!</span><i></i>';
  document.body.append(hud);

  function abrirLibreta() {
    $('lbCodigo').innerHTML = 'ABCD'.split('').map((l, i) => `<b title="${l}">${digitos[l.toLowerCase()] ?? '?'}</b>`).join('');
    $('lbLista').innerHTML = notas.length
      ? notas.map((n) => `<li>${n.icono} ${n.texto}</li>`).join('')
      : '<li>Todavía no has anotado nada. Busca notas, diapositivas y pistas por el aula.</li>';
    abrirModal('libreta');
  }
  $('cerrarLibreta').onclick = cerrarModal;
  const bLibreta = document.createElement('button');
  bLibreta.id = 'b-libreta';
  bLibreta.type = 'button';
  bLibreta.textContent = '📓';
  bLibreta.title = 'Pistas (N)';
  bLibreta.onclick = () => { if (!ctx.hayModal()) abrirLibreta(); };
  $('barra')?.prepend(bLibreta);

  // ---------- teclado numérico (caja fuerte y botiquín) ----------
  let candado = null;
  function pintarCandado() {
    $('cdPantalla').innerHTML = Array.from({ length: candado.codigo.length }, (_, i) => `<b>${candado.entrada[i] ?? '·'}</b>`).join('');
  }
  function probarCandado() {
    if (candado.entrada.length < candado.codigo.length) return;
    if (candado.entrada.join('') === candado.codigo.join('')) {
      const alAbrir = candado.alAbrir;
      candado = null;
      cerrarModal();
      alAbrir();
    } else {
      $('cdMsg').textContent = 'Código incorrecto';
      sonido.puerta();
      candado.entrada = [];
      pintarCandado();
      const caja = $('cdPantalla');
      caja.classList.remove('shake');
      void caja.offsetWidth;
      caja.classList.add('shake');
    }
  }
  function teclaCandado(t) {
    if (!candado) return;
    sonido.clic();
    $('cdMsg').textContent = '';
    if (t === '←') candado.entrada.pop();
    else if (t === '✔') return probarCandado();
    else if (candado.entrada.length < candado.codigo.length) candado.entrada.push(t);
    pintarCandado();
    if (candado.entrada.length === candado.codigo.length) setTimeout(probarCandado, 150);
  }
  $('cdTeclas').innerHTML = [1, 2, 3, 4, 5, 6, 7, 8, 9, '←', 0, '✔'].map((t) => `<button type="button">${t}</button>`).join('');
  $('cdTeclas').querySelectorAll('button').forEach((b) => { b.onclick = () => teclaCandado(b.textContent); });
  $('cdCerrar').onclick = () => { candado = null; cerrarModal(); };
  addEventListener('keydown', (e) => {
    if (!candado) return;
    if (/^\d$/.test(e.key)) teclaCandado(e.key);
    else if (e.key === 'Backspace') teclaCandado('←');
    else if (e.key === 'Enter') teclaCandado('✔');
  });
  function abrirCandado(titulo, codigo, alAbrir) {
    candado = { codigo, entrada: [], alAbrir };
    $('cdTitulo').textContent = titulo;
    $('cdMsg').textContent = '';
    pintarCandado();
    abrirModal('candado');
  }

  // ---------- pista A: nota adhesiva sobre la funda del equipo 9 ----------
  const puesto9 = mob.puestos[8];
  const notaTex = lienzo(512, 512, (g) => {
    g.fillStyle = '#ffe45c'; g.fillRect(0, 0, 512, 512);
    g.fillStyle = '#e8cb3c'; g.fillRect(0, 440, 512, 72);
    g.fillStyle = '#2a2a2a'; g.textAlign = 'center';
    g.font = 'bold 54px "Comic Sans MS", cursive, sans-serif';
    g.fillText('Pista A', 256, 120);
    g.font = 'bold 150px "Comic Sans MS", cursive, sans-serif';
    g.fillText(`A = ${CODIGO[0]}`, 256, 320);
    g.font = '34px "Comic Sans MS", cursive, sans-serif';
    g.fillText('¡no se lo cuentes a nadie!', 256, 420);
  });
  const nota = new THREE.Mesh(new THREE.PlaneGeometry(0.13, 0.13), new THREE.MeshBasicMaterial({ map: notaTex }));
  nota.position.set(puesto9.x + 0.12, 0.93, puesto9.z - 0.1 + 0.056);
  nota.rotation.z = 0.12;
  escena.add(nota);
  interactivos.agregar(nota, () => 'Leer la nota amarilla', () => {
    leer('Nota adhesiva', notaTex.image);
    digito('a', CODIGO[0], `Nota amarilla del equipo 9: A = ${CODIGO[0]}`);
  });
  function alQuitarFunda(p) {
    if (p !== puesto9) return;
    nota.position.set(p.x + 0.1, 0.775, p.z + 0.12); // cae sobre el escritorio
    nota.rotation.set(-Math.PI / 2, 0, 0.3);
  }

  // ---------- pista B: diapositiva ----------
  const verDiapositiva = () => {
    if (proyector.encendido && proyector.indice === 4) digito('b', CODIGO[1], `Diapositiva del proyector: B = ${CODIGO[1]}`);
  };

  // ---------- pista C: bajo lo borrado de la pizarra ----------
  const ctxP = sala.ctx;
  ctxP.fillStyle = '#8a9aa5';
  ctxP.font = '60px "Comic Sans MS", cursive, sans-serif';
  ctxP.fillText('Examen: Redes neuronales', 150, 150);
  ctxP.fillText('Entregar el viernes ✍', 150, 240);
  ctxP.font = 'bold 40px "Comic Sans MS", cursive, sans-serif';
  ctxP.fillStyle = '#6b7a85';
  ctxP.fillText('(no borrar)', 1150, 440);
  sala.pizarraTex.needsUpdate = true;
  function borrarPizarra() {
    sala.limpiar();
    // bajo lo borrado quedó una marca de marcador permanente
    ctxP.fillStyle = '#7a2a2a';
    ctxP.font = 'bold 170px "Comic Sans MS", cursive, sans-serif';
    ctxP.textAlign = 'center';
    ctxP.fillText(`C = ${CODIGO[2]}`, 800, 290);
    ctxP.textAlign = 'start';
    sala.pizarraTex.needsUpdate = true;
    digito('c', CODIGO[2], `Marcador permanente bajo lo borrado en la pizarra: C = ${CODIGO[2]}`);
  }

  // ---------- pista D: la PC entrenada ----------
  function alPrecision() {
    digito('d', CODIGO[3], `Estación de trabajo, red entrenada: D = ${CODIGO[3]}`);
    return `🔓 Modelo aprobado · Pista D = ${CODIGO[3]}`;
  }

  // ---------- caja fuerte ----------
  const metal = new THREE.MeshStandardMaterial({ color: 0x3a4048, roughness: 0.45, metalness: 0.8 });
  const caja = new THREE.Group();
  caja.position.set(1.15, 0.935 + 0.16, Z - 0.3);
  caja.rotation.y = Math.PI; // el frente mira hacia el aula
  escena.add(caja);
  const cuerpo = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.32, 0.3), metal);
  cuerpo.castShadow = cuerpo.receiveShadow = true;
  caja.add(cuerpo);
  const interior = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.26, 0.02), new THREE.MeshStandardMaterial({ color: 0x101214 }));
  interior.position.z = 0.151;
  caja.add(interior);
  const bisagra = new THREE.Group();
  bisagra.position.set(-0.21, 0, 0.152);
  caja.add(bisagra);
  const panelTex = lienzo(256, 256, (g) => {
    g.fillStyle = '#4a525c'; g.fillRect(0, 0, 256, 256);
    g.fillStyle = '#06100a'; g.fillRect(40, 20, 176, 50);
    g.fillStyle = '#7dffb0'; g.font = 'bold 36px monospace'; g.textAlign = 'center'; g.fillText('_ _ _ _', 128, 56);
    g.fillStyle = '#1b1f24';
    for (let f = 0; f < 4; f++) for (let c = 0; c < 3; c++) g.fillRect(52 + c * 50, 88 + f * 38, 40, 30);
    g.fillStyle = '#ddd'; g.font = '20px monospace';
    '123456789*0#'.split('').forEach((t, i) => g.fillText(t, 72 + (i % 3) * 50, 110 + Math.floor(i / 3) * 38));
  });
  const puerta = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.3, 0.025), [metal, metal, metal, metal, new THREE.MeshStandardMaterial({ map: panelTex, roughness: 0.4 }), metal]);
  puerta.position.set(0.2, 0, 0.012);
  puerta.castShadow = true;
  bisagra.add(puerta);
  const objetosCaja = [cuerpo, puerta, interior];
  const cosasDentro = new THREE.Group();
  cosasDentro.visible = false;
  caja.add(cosasDentro);
  const lintTub = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.16, 12), new THREE.MeshStandardMaterial({ color: 0xd4481c }));
  lintTub.rotation.z = Math.PI / 2;
  lintTub.position.set(-0.08, -0.08, 0.1);
  const llaveMesh = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.008, 8, 16), new THREE.MeshStandardMaterial({ color: 0xd9b84a, metalness: 0.8, roughness: 0.3 }));
  llaveMesh.position.set(0.08, -0.08, 0.1);
  cosasDentro.add(lintTub, llaveMesh);
  interactivos.agregar(objetosCaja, () => (est.caja ? 'Caja fuerte (vacía)' : 'Caja fuerte · código de 4 dígitos'), () => {
    if (est.caja) return decir('La caja fuerte está vacía.');
    abrirCandado('Caja fuerte · A B C D', CODIGO, () => {
      est.caja = true;
      est.linterna = est.destornillador = est.llaveGabinete = true;
      cosasDentro.visible = true;
      bisagra.rotation.y = -1.9;
      sonido.puerta();
      sonido.encender();
      pintarInventario();
      lograr('caja');
      decir('🔓 ¡Caja abierta! Tomaste una linterna, un destornillador y la llave del gabinete eléctrico.', 6500);
      pista('caja', '🗄️', 'Caja fuerte abierta: linterna, destornillador y llave del gabinete.');
      est.armado = true; // desde aquí, la sobrecarga corre por tu cuenta
      setTimeout(() => decir('⚠️ Todo está encendido a la vez… el armario eléctrico empieza a zumbar.', 6000), 6800);
    });
  });

  // ---------- gabinete de red ----------
  const frente = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.9), new THREE.MeshBasicMaterial({ visible: false }));
  frente.position.set(-X + 0.6, 1.05, Z - 0.535);
  frente.rotation.y = Math.PI;
  escena.add(frente);
  $('puertosSw').innerHTML = Array.from({ length: 8 }, (_, i) => {
    const vivo = i + 1 >= PUERTOS_VIVOS;
    const x = 22 + i * 46;
    return `<rect x="${x}" y="40" width="38" height="34" rx="3" fill="${vivo ? '#0e1b14' : '#000'}" stroke="${vivo ? '#2b4a37' : '#5a2a22'}"/>
      <circle cx="${x + 19}" cy="82" r="4" fill="${vivo ? '#46ff8a' : '#2a1410'}"/>
      <text x="${x + 19}" y="62" fill="${vivo ? '#9fd0b0' : '#6a3a30'}" font-size="12" text-anchor="middle" font-family="monospace">P${i + 1}</text>`;
  }).join('');
  $('cerrarGabinete').onclick = cerrarModal;
  interactivos.agregar(frente, () => {
    if (!est.apagon) return 'Armario eléctrico';
    if (est.gabinete) return 'Ver el gabinete de red';
    return est.llaveGabinete && est.destornillador ? 'Abrir el gabinete (llave + destornillador)' : 'Armario trabado';
  }, () => {
    if (!est.apagon) return decir('El armario eléctrico zumba y está caliente. Mejor no tocarlo.');
    if (!est.llaveGabinete || !est.destornillador) return decir('Está trabado. Necesitas la llave y un destornillador.');
    if (!est.gabinete) {
      est.gabinete = true;
      sonido.puerta();
      lograr('gabinete');
      pista('gabinete', '🖧', 'Gabinete: la mitad del switch se quemó. Los puertos 5–8 funcionan. Cada PC del primer pupitre tiene su cable (P1–P8).');
    }
    abrirModal('gabinete');
  });

  // ---------- cables de red en las 8 primeras PC ----------
  const cableMat = new THREE.MeshStandardMaterial({ color: 0x1c6ef2, roughness: 0.5 });
  const cables = mob.puestos.slice(0, 8).map((p, i) => {
    const puerto = i + 1;
    const g = new THREE.Group();
    const curva = new THREE.CatmullRomCurve3([[0, 0, 0], [0.05, 0.012, 0.04], [0.12, 0.004, 0.02], [0.14, 0.012, -0.05], [0.07, 0.006, -0.1]].map((v) => new THREE.Vector3(...v)));
    const tubo = new THREE.Mesh(new THREE.TubeGeometry(curva, 20, 0.006, 6), cableMat);
    const enchufe = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.014, 0.026), new THREE.MeshStandardMaterial({ color: 0xdfe6ea, roughness: 0.3 }));
    enchufe.position.set(0.07, 0.006, -0.12);
    const etiquetaTex = lienzo(128, 64, (c) => {
      c.fillStyle = '#fffbe0'; c.fillRect(0, 0, 128, 64);
      c.strokeStyle = '#1c6ef2'; c.lineWidth = 6; c.strokeRect(3, 3, 122, 58);
      c.fillStyle = '#111'; c.font = 'bold 44px Arial'; c.textAlign = 'center'; c.fillText(`P${puerto}`, 64, 47);
    });
    const etiqueta = new THREE.Mesh(new THREE.PlaneGeometry(0.075, 0.038), new THREE.MeshBasicMaterial({ map: etiquetaTex }));
    etiqueta.rotation.x = -Math.PI / 2;
    etiqueta.position.set(0.0, 0.013, 0.07);
    const toque = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.05, 0.2), new THREE.MeshBasicMaterial({ visible: false }));
    toque.position.set(0.07, 0.02, -0.02);
    g.add(tubo, enchufe, etiqueta, toque);
    g.position.set(p.x + 0.2, 0.775, p.z + 0.02);
    escena.add(g);
    const c = { g, puerto, p };
    interactivos.agregar(g.children, () => (enMano() ? '' : `Cable de red · puerto P${puerto}`), () => {
      if (enMano()) return;
      soltar();
      const copia = g.clone();
      copia.children.forEach((h) => { h.userData = {}; });
      copia.position.set(0, 0, 0);
      escena.add(copia);
      tomar('cable', copia, 1.3, [0.5, 0.3, 0]);
      const mano = enMano();
      mano.padre = new THREE.Group();
      mano.puerto = puerto;
      mano.origen = c;
      g.visible = false;
      sonido.clic();
      decir(`🔌 Desconectaste el cable del puerto P${puerto}. Llévalo a la laptop (Q para devolverlo).`, 4500);
    });
    return c;
  });
  function alSoltar(previo) {
    if (previo?.tipo === 'cable' && previo.origen && !previo.conectado) previo.origen.g.visible = true;
  }

  // ---------- laptop ----------
  const pantallaLaptop = new THREE.Group();
  pantallaLaptop.position.set(-X + 0.12, 1.04, 4.5);
  pantallaLaptop.rotation.z = 0.18;
  escena.add(pantallaLaptop);
  const lapTex = lienzo(256, 170, (g) => {
    g.fillStyle = '#10151c'; g.fillRect(0, 0, 256, 170);
    g.fillStyle = '#2f8cff'; g.font = 'bold 22px system-ui'; g.textAlign = 'center'; g.fillText('Laptop del docente', 128, 82);
    g.fillStyle = '#7d8a99'; g.font = '14px system-ui'; g.fillText('sesión bloqueada', 128, 108);
  });
  const lapPlano = new THREE.Mesh(new THREE.PlaneGeometry(0.31, 0.2), new THREE.MeshBasicMaterial({ map: lapTex, color: 0x888888 }));
  lapPlano.rotation.y = Math.PI / 2;
  lapPlano.position.x = 0.0075;
  pantallaLaptop.add(lapPlano);

  function mensajeChat(texto, quien) {
    const p = document.createElement('p');
    p.className = quien;
    p.textContent = texto;
    $('lpMensajes').append(p);
    $('lpMensajes').scrollTop = 1e6;
  }
  function pintarRed() {
    $('lpEstado').className = est.red ? 'bien' : 'mal';
    $('lpEstado').textContent = est.red ? '🌐 Conectado por cable (puerto vivo) · Claude en línea' : '⚠️ Sin conexión a internet: el gabinete de red se quemó. Conecta un cable de un puerto vivo.';
    $('lpChat').classList.toggle('sinred', !est.red);
  }
  function chips() {
    const opciones = est.llavePuerta ? ['¿Ya puedo salir?'] : ['¿Cómo salgo de aquí?', 'Dame una pista', '¿Qué pasó con el gabinete?'];
    $('lpChips').innerHTML = '';
    for (const o of opciones) {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = o;
      b.onclick = () => preguntar(o);
      $('lpChips').append(b);
    }
  }
  function responder(texto) {
    const t = normalizar(texto);
    if (/gracias/.test(t)) return '¡De nada! Ahora… ¡a escapar! 😄';
    if (/(^|\s)(hola|buenas|hey|quien eres|que eres)/.test(t)) return 'Hola, soy Claude 🤖. Estoy contigo en el laboratorio por la conexión de emergencia. Pregúntame cómo salir y te daré pistas.';
    if (/gabinete|switch|internet|red\b|cable|conexion/.test(t)) return 'Buen trabajo con el cable 🔌: los puertos 5 al 8 del switch aguantaron el incendio y por eso tienes conexión. Ahora concéntrate en la salida.';
    if (/fuego|incendio|sobrecarga|extintor|quemo/.test(t)) return 'La sobrecarga ocurrió porque había luces, proyector y computadoras encendidos a la vez en un armario sin protección. En incendios eléctricos nunca uses agua: extintor de CO₂ o de polvo químico 🧯.';
    if (/codigo|clave|caja|contrasena|candado/.test(t)) {
      return est.nivelPista >= 2
        ? 'El candado del botiquín usa tus pistas de la caja fuerte al revés: C, B, A. 🔐'
        : 'Las 4 pistas (A, B, C, D) ya te sirvieron para la caja fuerte. Pregúntame cómo salir y seguimos.';
    }
    if (/salir|salgo|salida|escap|llave|puerta|ayuda|pista|atasc|que hago|como|donde/.test(t)) {
      if (est.llavePuerta) return '¡Ya tienes la llave maestra! 🔑 Úsala en la puerta principal (la que está junto a la pizarra, con la reja).';
      const r = PISTAS_CLAUDE[Math.min(est.nivelPista, PISTAS_CLAUDE.length - 1)];
      if (est.nivelPista < PISTAS_CLAUDE.length) {
        est.nivelPista++;
        est.pistasUsadas = (est.pistasUsadas ?? 0) + 1;
        pista(`claude${est.nivelPista}`, '🤖', `Claude: ${r}`);
      } else {
        return 'Ya te dije todo: botiquín (C, B, A) → llave → puerta principal. 🚪';
      }
      return r;
    }
    return 'Solo puedo ayudarte con tu escape 😉. Prueba con: «¿Cómo salgo de aquí?».';
  }
  let escribiendo = false;
  function preguntar(texto) {
    if (!est.red || escribiendo || !texto.trim()) return;
    mensajeChat(texto, 'yo');
    $('lpTexto').value = '';
    escribiendo = true;
    const espera = document.createElement('p');
    espera.className = 'ia';
    espera.textContent = 'Claude está escribiendo…';
    $('lpMensajes').append(espera);
    $('lpMensajes').scrollTop = 1e6;
    setTimeout(() => {
      espera.remove();
      mensajeChat(responder(texto), 'ia');
      escribiendo = false;
      lograr('claude');
    }, 800 + Math.random() * 600);
  }
  $('lpEnviar').onsubmit = (e) => { e.preventDefault(); preguntar($('lpTexto').value); };
  $('lpForm').onsubmit = (e) => {
    e.preventDefault();
    if ($('lpClave').value.trim() === CLAVE_LAPTOP) {
      est.login = true;
      $('lpLogin').hidden = true;
      $('lpChat').hidden = false;
      pintarRed();
      chips();
      if (est.red && !$('lpMensajes').children.length) mensajeChat('¡Hola! Soy Claude. Veo que lograste conectarte desde el laboratorio. ¿En qué te ayudo?', 'ia');
    } else {
      $('lpError').textContent = 'Contraseña incorrecta. Busca el cartel del aforo.';
      sonido.puerta();
    }
  };
  $('cerrarLaptop').onclick = cerrarModal;
  function abrirLaptop() {
    $('lpLogin').hidden = est.login;
    $('lpChat').hidden = !est.login;
    $('lpError').textContent = '';
    if (est.login) { pintarRed(); chips(); }
    abrirModal('laptop');
  }
  function conectarCable() {
    const m = enMano();
    if (m.puerto < PUERTOS_VIVOS) {
      sonido.chispazo();
      return decir(`Conectaste el cable del puerto P${m.puerto}… sin señal. Ese puerto se quemó. Prueba con otro.`, 5000);
    }
    m.conectado = true;
    est.red = true;
    soltar();
    sonido.encender();
    lograr('cable');
    pista('cable', '🔌', `Cable del puerto P${m.puerto} conectado a la laptop: hay internet.`);
    decir('🌐 ¡Conexión establecida! La laptop ya tiene internet.', 4000);
    if (est.login) { pintarRed(); chips(); if (!$('lpMensajes').children.length) mensajeChat('¡Hola! Soy Claude. Veo que lograste conectarte desde el laboratorio. ¿En qué te ayudo?', 'ia'); }
    abrirLaptop();
  }
  interactivos.agregar(lapPlano, () => {
    if (!est.apagon) return 'Laptop del docente';
    if (!est.red && enMano()?.tipo === 'cable') return 'Conectar el cable a la laptop';
    return est.red ? 'Usar la laptop' : 'Usar la laptop (sin internet)';
  }, () => {
    if (!est.apagon) return decir('La laptop está apagada y sin batería. Más tarde, quizá.');
    if (!est.red && enMano()?.tipo === 'cable') return conectarCable();
    abrirLaptop();
  });

  // ---------- botiquín con la llave ----------
  interactivos.agregar(cosas.botiquin.children, () => (est.llavePuerta ? 'Botiquín (vacío)' : 'Revisar el botiquín'), () => {
    if (est.llavePuerta) return decir('Solo quedan gasas y vendas.');
    if (est.nivelPista < 1) return decir('Botiquín: gasas, vendas, alcohol, guantes y curitas. Nada que sirva para salir… por ahora.', 4500);
    abrirCandado('Botiquín · 3 dígitos', CLAVE_BOTIQUIN, () => {
      est.botiquin = true;
      est.llavePuerta = true;
      sonido.puerta();
      sonido.encender();
      pintarInventario();
      lograr('botiquin');
      pista('llave', '🔑', 'Llave maestra encontrada en el botiquín. ¡A la puerta principal!');
      decir('🔑 ¡Detrás de las gasas estaba la llave maestra! Ve a la puerta principal.', 6000);
    });
  });

  // ---------- puertas ----------
  const principal = puertas[0], trasera = puertas[1];
  const cerrada = () => est.encerrado && !est.liberado;
  function usarPrincipal() {
    if (cerrada()) {
      if (!est.llavePuerta) {
        sonido.puerta();
        return decir('🔒 La puerta está cerrada con llave. Hay que encontrarla.');
      }
      est.liberado = true;
      principal.abierta = true;
      reja.abierta = true;
      sonido.puerta();
      sonido.encender();
      decir('🔓 ¡Giraste la llave! La puerta y la reja se abren. ¡Sal!', 5000);
      return;
    }
    principal.abierta = !principal.abierta;
    sonido.puerta();
  }
  const textoPrincipal = () => (cerrada() ? (est.llavePuerta ? 'Abrir con la llave maestra' : 'Puerta cerrada con llave') : `${principal.abierta ? 'Cerrar' : 'Abrir'} puerta`);
  interactivos.agregar(principal.hoja, textoPrincipal, usarPrincipal);
  interactivos.agregar(reja.hoja.children, () => (cerrada() ? textoPrincipal() : `${reja.abierta ? 'Cerrar' : 'Abrir'} la reja`), () => {
    if (cerrada()) return usarPrincipal();
    reja.abierta = !reja.abierta;
    sonido.puerta();
  });
  interactivos.agregar(trasera.hoja, () => 'Puerta trabada', () => {
    sonido.puerta();
    decir('Esta puerta está trabada y no cede. Solo la entrada principal tiene cerradura con llave.', 4500);
  });

  // luz del pasillo de entrada (se apaga cuando la puerta se cierra)
  const luzPasillo = new THREE.PointLight(0xffd9a0, 7, 11, 1.4);
  luzPasillo.position.set(X + 1.5, 3.0, -4.6);
  escena.add(luzPasillo);

  function encerrar() {
    if (est.encerrado) return;
    est.encerrado = true;
    est.t0 = performance.now();
    principal.abierta = false;
    reja.abierta = false;
    sonido.puerta();
    setTimeout(() => sonido.puerta(), 220);
    sonido.susto();
    luzPasillo.intensity = 0;
    decir('🚪 ¡La puerta se cerró de golpe! Está con llave. Prende las luces y busca la manera de salir.', 7000);
    pista('puerta', '🚪', 'La puerta principal se cerró con llave. Hay que encontrar la llave maestra.');
  }

  // ---------- apagón tras el incendio ----------
  function apagon() {
    if (est.apagon) return;
    est.apagon = true;
    ponerLuces(false);
    ventiladores.forEach((v) => { v.nivel = 0; });
    reguladores.forEach((r) => { r.perilla.rotation.z = 0; });
    sonido.ventilador(0);
    proyector.encendido = false;
    proyector.led.material.color.set(0xff7a00);
    for (const p of mob.puestos) {
      p.encendida = false;
      p.vidrio.material.map = null;
      p.vidrio.material.color.set(0x07090d);
      p.vidrio.material.needsUpdate = true;
    }
    lapPlano.material.color.set(0xffffff);
    lograr('fuego');
    sonido.puerta();
    setTimeout(() => decir('💡 Se fue la luz. El gabinete quedó dañado: no hay energía ni internet. Tu linterna es lo único que alumbra.', 8000), 2500);
    setTimeout(() => decir('Idea: el gabinete de red tiene una parte que quizá aún sirva (necesitas la llave y el destornillador).', 7000), 11000);
  }

  // ---------- final ----------
  function fin() {
    if (est.finalizado) return;
    est.finalizado = true;
    const seg = Math.round((performance.now() - est.t0) / 1000);
    $('fnDatos').textContent = `Tiempo: ${Math.floor(seg / 60)} min ${seg % 60} s · Pistas pedidas a Claude: ${est.pistasUsadas ?? 0}. El lab sobrevivió… el gabinete no.`;
    sonido.victoria();
    sonido.voz('¡Escapaste del laboratorio!');
    abrirModal('final');
  }
  $('fnOtra').onclick = () => location.reload();

  // ---------- linterna ----------
  const linterna = new THREE.SpotLight(0xfff1d6, 0, 14, 0.42, 0.7, 1.6);
  linterna.position.set(0.12, -0.08, 0);
  linterna.target.position.set(0, 0, -6);
  camara.add(linterna, linterna.target);

  // ---------- cada cuadro ----------
  function carga() {
    let c = 1; // base: el aula siempre consume
    if (lucesOn()) c++;
    if (proyector.encendido) c++;
    if (mob.puestos.some((p) => p.encendida)) c++;
    if (ventiladores.some((v) => v.nivel > 0)) c++;
    return c;
  }
  function actualizar(dt, { incendio }) {
    linterna.intensity = est.linterna && !lucesOn() ? 9 : 0;
    document.body.classList.toggle('fuego', incendio.estado === 'ardiendo');
    verDiapositiva();

    if (est.armado && !est.disparo) {
      est.carga += dt * carga();
      const k = Math.min(1, est.carga / UMBRAL);
      hud.classList.remove('oculto');
      hud.querySelector('i').style.width = `${k * 100}%`;
      // las luces parpadean y chisporrotea el armario
      parpadeo -= dt;
      if (parpadeo <= 0) {
        if (lucesOn()) brillo(Math.random() < 0.5 ? 0.15 + Math.random() * 0.4 : 1);
        if (Math.random() < 0.35) sonido.chispazo();
        parpadeo = 0.15 + Math.random() * (1.2 - k);
      }
      if (est.carga >= UMBRAL) {
        est.disparo = true;
        hud.classList.add('oculto');
        if (lucesOn()) brillo(1);
      }
    } else if (est.disparo) {
      hud.classList.add('oculto');
    }
  }

  return {
    estado: est,
    get disparo() { return est.disparo; },
    actualizar, encerrar, apagon, fin, alQuitarFunda, alPrecision, borrarPizarra, alSoltar,
    abrirLibreta,
  };
}
