"""Recorta y endereza texturas desde las fotos del aula.
Las coordenadas son (x, y) medidas sobre la foto reducida; 'f' es el factor a tamaño real.
"""
import random
from pathlib import Path
from PIL import Image, ImageOps, ImageFilter, ImageStat, ImageDraw

RAIZ = Path(__file__).resolve().parents[2]
LAB = RAIZ / "laboratorio"
NEW = RAIZ / "imagenes que pediste"
OUT = Path(__file__).resolve().parents[1] / "public" / "tex"
OUT.mkdir(parents=True, exist_ok=True)
_cache = {}


def foto(path):
    if path not in _cache:
        _cache[path] = ImageOps.exif_transpose(Image.open(path)).convert("RGB")
    return _cache[path]


def lab(hora):
    return LAB / f"20261128_{hora}.jpg.jpeg"


def new(hora):
    return NEW / f"20261128_{hora}.jpg"


def quad(path, f, pts, size):
    """pts: sup-izq, sup-der, inf-der, inf-izq."""
    tl, tr, br, bl = [(x * f, y * f) for x, y in pts]
    data = (*tl, *bl, *br, *tr)
    big = (size[0] * 2, size[1] * 2)
    return foto(path).transform(big, Image.QUAD, data, Image.BICUBIC).resize(size, Image.LANCZOS)


def rect(x0, y0, x1, y1):
    return [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]


def guardar(img, nombre):
    img.save(OUT / f"{nombre}.jpg", quality=90)
    print(nombre, img.size)


# ---------- carteles ----------
S = [
    ("zona_segura", new("182830"), 4, rect(490, 473, 585, 612), (256, 376)),
    ("salida", lab("181332"), 2, [(512, 92), (1255, 236), (1283, 688), (472, 626)], (512, 340)),
    ("aforo", lab("181218"), 2, [(470, 287), (1022, 313), (1033, 675), (458, 662)], (512, 350)),
    ("iperc", lab("181218"), 2, [(1047, 316), (1418, 332), (1453, 855), (1056, 846)], (362, 512)),
    ("halux1", lab("181218"), 2, rect(398, 868, 596, 1145), (256, 358)),
    ("halux2", lab("181218"), 2, rect(607, 866, 800, 1140), (256, 358)),
    ("halux3", lab("181218"), 2, rect(810, 868, 998, 1140), (256, 358)),
    ("politica", lab("181218"), 2, rect(632, 1198, 1072, 1866), (512, 768)),
    ("interruptor", lab("181332"), 2, rect(588, 1135, 858, 1560), (192, 300)),
    ("elec", new("182832"), 4, rect(460, 738, 514, 826), (160, 256)),
    ("nopasar", new("182832"), 4, rect(525, 740, 607, 798), (256, 180)),
    ("plano", lab("181321"), 4.88, rect(68, 62, 392, 296), (768, 556)),
    ("botiquin", lab("181126"), 4.22, [(1466, 170), (1555, 97), (1620, 238), (1502, 306)], (300, 420)),
    ("agua", new("182843"), 4, rect(1668, 1142, 1862, 1236), (384, 186)),
]
for nombre, path, f, pts, size in S:
    guardar(quad(path, f, pts, size), nombre)

# números de emergencia: contiene celulares personales -> se difumina
em = quad(lab("181218"), 2, rect(75, 1208, 545, 1882), (512, 736))
cuerpo = em.crop((0, 56, 512, 736)).filter(ImageFilter.GaussianBlur(7))
em.paste(cuerpo, (0, 56))
guardar(em, "emergencia")

# fundas de los monitores
guardar(quad(LAB / "SESIÓN 01.jpeg", 2, [(48, 700), (1465, 678), (1425, 1400), (95, 1400)], (1024, 580)), "funda_texto")

# ---------- maderas ----------
def aplanar(img):
    """Quita el degradado de luz de la foto para que la textura repita mejor."""
    luz = img.filter(ImageFilter.GaussianBlur(img.width // 6))
    media = tuple(int(v) for v in ImageStat.Stat(img).mean)
    pi, pl = img.load(), luz.load()
    for y in range(img.height):
        for x in range(img.width):
            pi[x, y] = tuple(max(0, min(255, pi[x, y][c] - pl[x, y][c] + media[c])) for c in range(3))
    return img


def sin_costura(img):
    """Espejado 2x2: repite sin bordes visibles (bien para vetas de madera)."""
    w, h = img.size
    out = Image.new("RGB", (w * 2, h * 2))
    out.paste(img, (0, 0))
    out.paste(ImageOps.mirror(img), (w, 0))
    out.paste(ImageOps.flip(img), (0, h))
    out.paste(ImageOps.flip(ImageOps.mirror(img)), (w, h))
    return out


mesa = quad(lab("181408"), 2, rect(150, 1660, 1250, 1970), (512, 256))
guardar(sin_costura(aplanar(mesa)), "madera_mesa")
mueble = quad(new("182832"), 4, [(60, 1420), (620, 1320), (620, 1780), (60, 1880)], (384, 512))
guardar(sin_costura(aplanar(mueble)), "madera_mueble")
caoba = quad(lab("181352"), 2, rect(820, 700, 1440, 1850), (384, 640))
guardar(sin_costura(aplanar(caoba)), "madera_caoba")

# ---------- piso de cemento: mosaico de parches reales, sin repetición visible ----------
fuentes = [
    quad(new("182822"), 4, [(560, 1300), (1020, 1300), (1150, 1960), (360, 1960)], (700, 900)),
    quad(new("182836"), 4, [(330, 1420), (1130, 1420), (1180, 1960), (60, 1960)], (900, 800)),
]
fuentes = [aplanar(f.resize((f.width // 2, f.height // 2))) for f in fuentes]
objetivo = (122, 116, 106)
for i, img in enumerate(fuentes):
    media = ImageStat.Stat(img).mean
    fuentes[i] = Image.merge("RGB", [
        img.split()[c].point(lambda v, c=c: int(max(0, min(255, (v - media[c]) * 1.0 + objetivo[c]))))
        for c in range(3)
    ])

random.seed(7)
W, H = 1434, 2662  # 7 m x 13 m
piso = Image.new("RGB", (W, H), objetivo)
P = 300
mascara = Image.new("L", (P, P), 0)
ImageDraw.Draw(mascara).ellipse((30, 30, P - 30, P - 30), fill=255)
mascara = mascara.filter(ImageFilter.GaussianBlur(24))
for paso in (170, 230):
    for y in range(-100, H, paso):
        for x in range(-100, W, paso):
            src = random.choice(fuentes)
            lado = random.randint(210, min(src.size))
            sx, sy = random.randint(0, src.width - lado), random.randint(0, src.height - lado)
            parche = src.crop((sx, sy, sx + lado, sy + lado)).resize((P, P))
            parche = parche.rotate(random.choice((0, 90, 180, 270)))
            piso.paste(parche, (x + random.randint(-40, 40), y + random.randint(-40, 40)), mascara)
piso = piso.filter(ImageFilter.UnsharpMask(2, 80, 2))
guardar(piso, "piso")

# ---------- horario del pasillo: se difuminan las celdas (tienen nombres de docentes) ----------
FUERA = RAIZ / "Imágenes de afuera y dimensiones con una persona apra que tengas mas noción de los espacios"
k = 15.0  # factor de la hoja de contacto a la foto original
pts = [(x * k, (y - 1478) * k) for x, y in [(23, 1612), (366, 1602), (361, 1880), (8, 1852)]]
h = quad(FUERA / "20261128_184944.jpg.jpeg", 1, pts, (1000, 720))
cuerpo = h.crop((0, 130, 1000, 720)).filter(ImageFilter.GaussianBlur(5))
h.paste(cuerpo, (0, 130))
guardar(h, "horario")


# ---------- datos de terceros que no deben publicarse ----------
def difuminar(nombre, caja, radio=7):
    img = Image.open(OUT / f"{nombre}.jpg").convert("RGB")
    img.paste(img.crop(caja).filter(ImageFilter.GaussianBlur(radio)), caja[:2])
    guardar(img, nombre)


difuminar("politica", (226, 694, 420, 762))  # firma digital: nombre y RUC
difuminar("agua", (0, 34, 96, 112))          # teléfonos del proveedor
difuminar("iperc", (112, 258, 252, 406), 9)  # código QR
