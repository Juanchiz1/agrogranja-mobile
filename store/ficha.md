# Ficha de Google Play

## Textos

**Nombre** (máximo 30): AgroGranja: cuentas de finca

**Descripción corta** (máximo 80): Cuéntale a Flor qué pasó en la finca y ella lo anota. Funciona sin internet.

**Descripción completa**

Dile a Flor del Campo "gasté 85 mil en abono" y ella lo anota. Pregúntale "¿cómo voy este mes?" y te responde con tus cuentas. Todo pasa dentro de tu celular, sin internet.

FLOR DEL CAMPO, TU ASISTENTE
• Escribe o dicta con el teclado: gastos, ventas, leche, huevos, partos, jornales, lluvia, tareas
• Siempre te muestra lo que entendió antes de guardar, y puedes deshacerlo
• Te avisa si una vaca baja la leche, si un gasto se disparó o si alguien no te ha pagado
• Lee sus respuestas en voz alta

CUENTAS CLARAS
• Registra un gasto con el valor y un dibujo: abono, jornales, concentrado, veterinario
• Mira en qué se va la plata y compara los meses
• Lleva los fiados: quién te debe, a quién le debes y cuánto han abonado
• Al vender una cosecha, el ingreso queda anotado de una vez
• Comparte el reporte en PDF

GANADO EN COMPAÑÍA
• Para lotes con un socio que pone la plata y otro que cuida los animales
• Anota compras por kilo, fletes, sal, muertes, conteos y traslados
• Mira cuánto va costando cada animal
• Al vender, la app saca la utilidad y lo que le toca a cada uno
• Comparte el cuadre con tu socio en PDF

ANIMALES Y CULTIVOS
• Leche por ordeño, huevos por día y pesos
• Montas, preñez y partos, con aviso cuando se acerca la fecha
• Vacunas y purgas con recordatorio de la próxima dosis
• Historial de cada cultivo, desde la siembra hasta la cosecha
• Inventario con aviso de lo que se está acabando
• Tareas con recordatorios, y lo que le debes a cada trabajador
• Lluvia por mes y fases de la luna para programar la siembra

TUS DATOS SON TUYOS
• Funciona sin internet
• No pide crear una cuenta
• Todo se guarda en tu celular
• Puedes guardar una copia en un archivo y restaurarla en otro celular
• Puedes bloquear la app con la huella o el PIN del celular

Flor no da diagnósticos ni dosis para los animales: para eso consulta a un veterinario.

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
