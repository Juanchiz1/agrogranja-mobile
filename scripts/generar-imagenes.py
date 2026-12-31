"""Genera las imágenes de la app y de la tienda desde los originales de arte/.

Uso: pip install opencv-python-headless playwright && playwright install chromium
     python scripts/generar-imagenes.py
Para cambiar a Flor, reemplaza los originales (fondo blanco) y vuelve a correrlo.
"""
import base64
import math
import os
from pathlib import Path

import cv2
import numpy as np
from playwright.sync_api import sync_playwright

RAIZ = Path(__file__).resolve().parent.parent
FONDO = '#0D3320'
EXPRESIONES = [['normal', 'feliz', 'pensando'], ['preocupada', 'sorprendida', 'guino']]


def leer(nombre):
    return cv2.imread(str(RAIZ / 'arte' / nombre))


def guardar(ruta, imagen, *opciones):
    destino = RAIZ / ruta
    destino.parent.mkdir(parents=True, exist_ok=True)
    cv2.imwrite(str(destino), imagen, list(opciones))


def recortar(imagen, encoger):
    """Quita el fondo blanco que toca el borde. Los pétalos quedan porque su contorno gris los separa."""
    claro = (imagen.min(axis=2) > 232).astype(np.uint8)
    _, zonas = cv2.connectedComponents(claro, connectivity=4)
    borde = set(np.concatenate([zonas[0], zonas[-1], zonas[:, 0], zonas[:, -1]])) - {0}
    figura = 1 - np.isin(zonas, list(borde)).astype(np.uint8)
    _, zonas, datos, _ = cv2.connectedComponentsWithStats(figura, connectivity=8)
    figura = (zonas == 1 + np.argmax(datos[1:, 4])).astype(np.uint8)
    figura = cv2.erode(figura, np.ones((3, 3), np.uint8), iterations=encoger)
    alfa = cv2.GaussianBlur(figura.astype(np.float32), (0, 0), 1)
    ys, xs = np.where(figura)
    completa = np.dstack([imagen, (alfa * 255).astype(np.uint8)])
    return completa[ys.min():ys.max() + 1, xs.min():xs.max() + 1]


def centrar(figura, ancho, alto, escala=1.0, fondo=None):
    """Figura centrada en un lienzo. El color se mezcla con el alfa para que no quede un halo blanco."""
    h, w = figura.shape[:2]
    k = min(ancho / w, alto / h) * escala
    f = figura.astype(np.float32)
    f[..., :3] *= f[..., 3:] / 255
    f = cv2.resize(f, (round(w * k), round(h * k)), interpolation=cv2.INTER_AREA)
    lienzo = np.zeros((alto, ancho, 4), np.float32)
    y, x = (alto - f.shape[0]) // 2, (ancho - f.shape[1]) // 2
    lienzo[y:y + f.shape[0], x:x + f.shape[1]] = f
    alfa = lienzo[..., 3:]
    if fondo:
        bgr = np.array([int(fondo[i:i + 2], 16) for i in (5, 3, 1)], np.float32)
        return np.clip(lienzo[..., :3] + bgr * (1 - alfa / 255), 0, 255).astype(np.uint8)
    lienzo[..., :3] = np.where(alfa > 0.5, lienzo[..., :3] * 255 / np.maximum(alfa, 1e-3), 0)
    return np.clip(lienzo, 0, 255).astype(np.uint8)


def silueta(figura):
    """Una sola tinta para el ícono temático de Android: ojos, nariz, boca y contorno de la flor van calados."""
    b, g, r, a = [c.astype(int) for c in cv2.split(figura)]
    maximo, minimo = np.maximum(np.maximum(r, g), b), np.minimum(np.minimum(r, g), b)
    ojos = (maximo < 110).astype(np.uint8)
    h, w = a.shape
    flor = (((maximo - minimo < 40) & (maximo > 150)) | ((r > 225) & (g > 160) & (b < 90))).astype(np.uint8)
    flor[int(h * .35):] = 0
    flor[:, int(w * .45):] = 0
    flor = cv2.morphologyEx(flor, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
    grosor = max(3, w // 45)
    aro = cv2.dilate(flor, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * grosor + 1,) * 2)) - flor
    nariz = ((r > 150) & (r < 215) & (g < 135) & (b > 60) & (b < 115)).astype(np.uint8)
    nariz[:int(h * .6)] = 0
    nariz = cv2.dilate(cv2.morphologyEx(nariz, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)), np.ones((5, 5), np.uint8))
    calado = np.clip(ojos + aro + nariz, 0, 1).astype(np.float32)
    alfa = a * (1 - cv2.GaussianBlur(calado, (0, 0), 1.2))
    return np.dstack([np.full((h, w, 3), 255, np.uint8), np.clip(alfa, 0, 255).astype(np.uint8)])


def margarita(lado):
    grande = lado * 8
    m = np.zeros((grande, grande), np.uint8)
    for i in range(8):
        t = math.radians(45 * i)
        centro = (round(grande / 2 + grande * .29 * math.cos(t)), round(grande / 2 + grande * .29 * math.sin(t)))
        cv2.ellipse(m, centro, (round(grande * .17), round(grande * .1)), 45 * i, 0, 360, 255, -1)
    m = cv2.resize(m, (lado, lado), interpolation=cv2.INTER_AREA)
    return np.dstack([np.full((lado, lado, 3), 255, np.uint8), m])


def destacado():
    fondo = base64.b64encode((RAIZ / 'arte/destacado.jpg').read_bytes()).decode()
    html = f'''<body style="margin:0"><div style="width:1024px;height:500px;background:url(data:image/jpeg;base64,{fondo}) 0 62%/1024px auto;font-family:Inter,Roboto,Arial,sans-serif;color:#fff">
<div style="position:absolute;left:560px;top:150px;width:430px"><div style="font-size:72px;font-weight:800;letter-spacing:-2px">AgroGranja</div>
<div style="font-size:31px;line-height:1.3;color:#A8E6C3;margin-top:8px">Cuéntale a Flor lo que pasó<br>en la finca y ella lo anota</div></div></div></body>'''
    with sync_playwright() as p:
        navegador = p.chromium.launch(executable_path=os.environ.get('CHROME'), args=['--no-sandbox'])
        pagina = navegador.new_page(viewport={'width': 1024, 'height': 500})
        pagina.set_content(html)
        pagina.screenshot(path=str(RAIZ / 'store/grafico-destacado-1024x500.png'))
        navegador.close()


cabeza = recortar(leer('cabeza.jpg'), 3)
guardar('assets/icon.png', centrar(cabeza, 1024, 1024, .84, FONDO))
guardar('store/icono-512.png', centrar(cabeza, 512, 512, .84, FONDO))
guardar('assets/adaptive-foreground.png', centrar(cabeza, 1024, 1024, .58))
guardar('assets/adaptive-monochrome.png', centrar(silueta(cabeza), 1024, 1024, .58))
guardar('assets/splash.png', centrar(cabeza, 512, 512, .96))
guardar('assets/notificacion.png', margarita(96))

hoja = leer('expresiones.jpg')
alto, ancho = hoja.shape[0] // 2, hoja.shape[1] // 3
for fila, nombres in enumerate(EXPRESIONES):
    for columna, nombre in enumerate(nombres):
        trozo = hoja[fila * alto:(fila + 1) * alto, columna * ancho:(columna + 1) * ancho]
        guardar(f'assets/flor/{nombre}.webp', centrar(recortar(trozo, 2), 256, 256), cv2.IMWRITE_WEBP_QUALITY, 90)

guardar('assets/flor/cuerpo.webp', centrar(recortar(leer('cuerpo.jpg'), 3), 540, 720), cv2.IMWRITE_WEBP_QUALITY, 88)
escena = leer('bienvenida.jpg')[800:2350]
guardar('assets/bienvenida.jpg', cv2.resize(escena, (1080, round(1080 * escena.shape[0] / escena.shape[1])), interpolation=cv2.INTER_AREA), cv2.IMWRITE_JPEG_QUALITY, 82)
destacado()
