"""Genera los íconos y las imágenes de la tienda desde scripts/logo.svg.
Uso: pip install playwright && playwright install chromium && python scripts/generar-imagenes.py"""
import os
import re
from pathlib import Path
from playwright.sync_api import sync_playwright

RAIZ = Path(__file__).resolve().parent.parent
MARCA = re.search(r'<g id="marca">.*?</g>', (RAIZ / 'scripts/logo.svg').read_text(), re.S).group(0)
FONDO = '#0D3320'


def logo(lado, escala, fondo='none', mono=False):
    marca = re.sub(r'#[0-9A-F]{6}', '#FFFFFF', MARCA) if mono else MARCA
    margen = 256 - 256 * escala
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{lado}" height="{lado}" viewBox="0 0 512 512">'
            f'<rect width="512" height="512" fill="{fondo}"/>'
            f'<g transform="translate({margen} {margen + 6}) scale({escala})">{marca}</g></svg>')


DESTACADO = f'''<div style="width:1024px;height:500px;background:{FONDO};display:flex;align-items:center;gap:44px;padding:0 72px;box-sizing:border-box;font-family:Inter,Roboto,Arial,sans-serif;color:#fff">
{logo(300, 1.05)}<div><div style="font-size:76px;font-weight:800;letter-spacing:-2px">AgroGranja</div>
<div style="font-size:33px;line-height:1.3;color:#A8E6C3;margin-top:10px">Las cuentas de tu finca,<br>en tu bolsillo y sin internet</div></div></div>'''

IMAGENES = {
    'assets/icon.png': (1024, 1024, logo(1024, 0.92, FONDO)),
    'assets/adaptive-foreground.png': (1024, 1024, logo(1024, 0.62)),
    'assets/adaptive-monochrome.png': (1024, 1024, logo(1024, 0.62, mono=True)),
    'assets/splash.png': (512, 512, logo(512, 0.9)),
    'assets/logo-marca.png': (256, 256, logo(256, 1.2)),
    'store/icono-512.png': (512, 512, logo(512, 0.92, FONDO)),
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
