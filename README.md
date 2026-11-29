# Laboratorio de Inteligencia Artificial · Recorrido 3D

Recorrido en primera persona, estilo videojuego, por el Laboratorio de Inteligencia Artificial
de la UCSS en Nueva Cajamarca. Funciona en el navegador con [Three.js](https://threejs.org/) y
[Vite](https://vite.dev/). El aula está modelada por código y usa texturas sacadas de fotos reales.

> **Aviso:** contiene sustos repentinos, ruidos fuertes y destellos. No es recomendable para
> personas sensibles a las luces intermitentes. Si usas audífonos, empieza con volumen moderado.

Creado por **[@jhordev.ing](https://www.instagram.com/jhordev.ing)**.

## Cómo ejecutarlo

Necesitas [Node.js](https://nodejs.org/) 20.19 o superior (o 22.12 o superior) y un navegador de
escritorio con WebGL 2. Se juega con teclado y mouse; todavía no funciona en celular.

```bash
npm install
npm run dev
```

En Windows también puedes hacer doble clic en `INICIAR.bat`.

Para generar la versión de publicación:

```bash
npm run build     # deja el sitio listo en dist/
npm run preview   # lo prueba en local
```

## Controles

| Tecla | Acción |
|---|---|
| `W` `A` `S` `D` | Caminar |
| Mouse | Mirar |
| `E` o clic | Usar lo que señalas |
| `Shift` | Correr |
| `C` | Agacharse |
| `Q` | Soltar lo que llevas |
| `F` | Pantalla completa |
| `Esc` | Menú |

## Qué se puede hacer

**Misión "Sesión 01"**

1. Prender las luces.
2. Encender un ventilador con los reguladores.
3. Quitar la funda de un monitor.
4. Encender la PC y entrenar una pequeña red neuronal.
5. Proyectar la clase con el control Epson (prende al tercer clic).
6. Escribir en la pizarra.
7. Salir por la puerta.

**Además:** sentarse, abrir puertas y la reja, subir o bajar el ecran, borrar la pizarra, leer
carteles, usar el extintor, revisar el botiquín, tomar agua y salir al pasillo y al jardín.

<details>
<summary><b>Secretos (contiene spoilers)</b></summary>

- **Incendio:** la primera vez que intentas tomar agua, se prende el gabinete eléctrico. Tienes
  10 segundos para apagarlo con el extintor, o explota y quedas mareado. Para repetirlo, recarga
  la página.
- **El alumno del equipo 5:** siéntate en el banco del docente y mira a la clase.
- **A tu lado:** siéntate en la silla del equipo 5 y mira a la derecha.

</details>

## Estructura

```
index.html          interfaz (menú, misión, ventanas)
src/
  main.js           motor, jugador, interacciones y bucle principal
  sala.js           paredes, piso, techo, ventanas y carteles
  muebles.js        mesas, sillas, mostradores y pupitre del docente
  equipos.js        puertas, ventiladores, luces, pizarra, proyector y accesorios
  exterior.js       cielo, pasillo, jardín y pabellón de enfrente
  incendio.js       minijuego del incendio
  fantasma.js       sustos
  sonido.js         sonidos sintetizados (sin archivos de audio)
  materiales.js     materiales y texturas
  geometria.js      utilidades para unir geometría
  pc.js             práctica de IA dentro de la computadora
  barra.js          pantalla completa e Instagram
public/tex/         texturas
tools/texturas.py   genera las texturas desde las fotos
```

## Medidas

El aula mide 7 m en la pared de la pizarra. El largo se fijó en 13 m para que los espacios se
sientan como en las fotos (la primera medida tomada fue 10 m). Las alturas, la posición de los
muebles y el exterior son aproximados.

## Texturas y privacidad

Las fotos originales **no** están en el repositorio, porque contienen datos personales. Las
texturas ya generadas están en `public/tex/`, así que no necesitas las fotos para ejecutar el
proyecto. `tools/texturas.py` (Python con Pillow) solo sirve si tienes las fotos en las carpetas
junto a este proyecto.

Los números de emergencia, el detalle del horario, una firma, unos teléfonos y un código QR
están difuminados. Los nombres, logotipos y
carteles de la universidad pertenecen a sus titulares.
