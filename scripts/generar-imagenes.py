"""Genera los íconos y las imágenes de la tienda desde scripts/flor.svg.
Uso: pip install playwright && playwright install chromium && python scripts/generar-imagenes.py"""
import os
import re
from pathlib import Path
from playwright.sync_api import sync_playwright

RAIZ = Path(__file__).resolve().parent.parent
SVG = (RAIZ / 'scripts/flor.svg').read_text()
FONDO = '#0D3320'


def parte(nombre):
    return re.search(rf'<g id="{nombre}"[^>]*>(.*?)</g>', SVG, re.S).group(1)


FLOR = parte('base') + parte('normal')


def dibujo(lado, escala, fondo='none', contenido=FLOR):
    margen = 256 - 256 * escala
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{lado}" height="{lado}" viewBox="0 0 512 512">'
            f'<rect width="512" height="512" fill="{fondo}"/>'
            f'<g transform="translate({margen} {margen}) scale({escala})">{contenido}</g></svg>')


DESTACADO = f'''<div style="width:1024px;height:500px;background:{FONDO};display:flex;align-items:center;gap:36px;padding:0 56px;box-sizing:border-box;font-family:Inter,Roboto,Arial,sans-serif;color:#fff">
{dibujo(390, 1)}<div><div style="font-size:74px;font-weight:800;letter-spacing:-2px">AgroGranja</div>
<div style="font-size:32px;line-height:1.3;color:#A8E6C3;margin-top:8px">Cuéntale a Flor lo que pasó<br>en la finca y ella lo anota</div></div></div>'''

IMAGENES = {
    'assets/icon.png': (1024, 1024, dibujo(1024, 0.86, FONDO)),
    'assets/adaptive-foreground.png': (1024, 1024, dibujo(1024, 0.56)),
    'assets/adaptive-monochrome.png': (1024, 1024, dibujo(1024, 0.56, contenido=parte('mono'))),
    'assets/splash.png': (512, 512, dibujo(512, 0.95)),
    'assets/logo-marca.png': (256, 256, dibujo(256, 1)),
    'assets/notificacion.png': (96, 96, dibujo(96, 0.95, contenido=parte('florecita'))),
    'store/icono-512.png': (512, 512, dibujo(512, 0.86, FONDO)),
    'store/grafico-destacado-1024x500.png': (1024, 500, DESTACADO),
}

with sync_playwright() as p:
    navegador = p.chromium.launch(executable_path=os.environ.get('CHROME'), args=['--no-sandbox'])
    for ruta, (ancho, alto, contenido) in IMAGENES.items():
        pagina = navegador.new_page(viewport={'width': ancho, 'height': alto})
        pagina.set_content(f'<body style="margin:0">{contenido}</body>')
        opaca = ruta.startswith('store') or ruta.endswith('icon.png')
        pagina.screenshot(path=str(RAIZ / ruta), omit_background=not opaca)
        pagina.close()
    navegador.close()
