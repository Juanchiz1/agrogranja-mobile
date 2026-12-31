# Ficha de Google Play

## Textos

**Nombre** (máximo 30): AgroGranja: cuentas de finca

**Descripción corta** (máximo 80): Gastos, ingresos, animales y cultivos de tu finca. Sin internet y sin cuentas.

**Descripción completa**

Anota lo que gastas y lo que vendes en la finca y mira cuánto te va quedando cada mes.

CUENTAS CLARAS
• Registra un gasto con el valor y un dibujo: abono, jornales, concentrado, veterinario
• Mira en qué se va la plata y compara los meses
• Al vender una cosecha, el ingreso queda anotado de una vez
• Comparte el reporte en PDF

ANIMALES Y CULTIVOS
• Leche por ordeño, huevos por día, camadas, pesos, vacunas y partos
• Historial de cada cultivo, desde la siembra hasta la cosecha
• Inventario con aviso de lo que se está acabando
• Tareas, jornales y pagos de los trabajadores

TUS DATOS SON TUYOS
• Funciona sin internet
• No pide crear una cuenta
• Todo se guarda en tu celular
• Puedes guardar una copia en un archivo y restaurarla en otro celular
• Puedes bloquear la app con la huella o el PIN del celular

Incluye una finca de ejemplo para conocer la app antes de anotar tus datos.

## Imágenes

| Campo en Play Console | Archivo |
|---|---|
| Ícono | `store/icono-512.png` |
| Gráfico destacado | `store/grafico-destacado-1024x500.png` |
| Capturas de teléfono | `store/capturas/` |

## Formularios

| Pregunta | Respuesta |
|---|---|
| Categoría | Productividad |
| Política de privacidad | URL pública de `docs/privacidad.html` |
| ¿Recopila o comparte datos? | No. Nada sale del celular y la versión publicada no tiene permiso de internet |
| ¿Tiene anuncios? | No |
| Acceso a la app | Todo está disponible sin iniciar sesión |
| Público objetivo | 18 años o más |

## Pasos para publicar

1. En GitHub, activar Pages: Settings > Pages > rama `master`, carpeta `/docs`. La política queda en `https://juanchiz1.github.io/agrogranja-mobile/privacidad.html`.
2. Crear la cuenta de desarrollador en Play Console.
3. Probar la app en un celular con `npx eas-cli build -p android --profile preview` (genera un APK).
4. Generar el archivo de la tienda con `npx eas-cli build -p android --profile production` (genera un AAB).
5. Crear la app en Play Console, llenar la ficha y los formularios, y subir el AAB.
6. Las cuentas personales creadas después del 13 de noviembre de 2023 necesitan una prueba cerrada con 12 personas inscritas durante 14 días seguidos antes de pedir el acceso a producción.
