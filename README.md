# AgroGranja

[![CI](https://github.com/Juanchiz1/agrogranja-mobile/actions/workflows/ci.yml/badge.svg)](https://github.com/Juanchiz1/agrogranja-mobile/actions/workflows/ci.yml)

App Android para llevar las cuentas, los animales y los cultivos de una finca. Se maneja hablándole a **Flor del Campo**, una asistente que entiende frases como "gasté 85 mil en abono" o "¿quién me debe?". Funciona sin internet y sin crear cuentas: todo se guarda en el celular.

<p>
  <img src="store/capturas/1-inicio.png" width="190" alt="Inicio con el resultado del mes">
  <img src="store/capturas/2-flor.png" width="190" alt="Flor del Campo anota un gasto">
  <img src="store/capturas/3-flor-responde.png" width="190" alt="Flor del Campo responde cuánto queda en el mes">
  <img src="store/capturas/6-compania.png" width="190" alt="Ganado en compañía con el costo por animal">
</p>

## Qué hace

- **Flor del Campo:** anota gastos, ventas, ordeños, huevos, pesos, partos, muertes, jornales, lluvias, tareas y fiados; responde preguntas y avisa cuando algo cambia, por ejemplo si una vaca baja la leche. Muestra lo que entendió antes de guardar y todo se puede deshacer.
- **Cuentas:** gastos e ingresos por mes, en qué se va la plata, cuánto deja cada cultivo y reporte en PDF.
- **Registro rápido:** primero el valor, luego un dibujo para la categoría. Sugiere lo que ya se compró antes y puede sumar la compra al inventario.
- **Animales:** ordeños, postura, pesos y vacunas con su próxima dosis. Sigue la monta, la preñez y el parto, y al vender o perder animales ajusta el lote.
- **Ganado en compañía:** para lotes con un socio que pone la plata y otro que cuida. Lleva compras por kilo, costos, muertes, conteos y traslados, y en cada venta calcula lo invertido, la utilidad y la parte de cada uno.
- **Cultivos y cosechas:** eventos por cultivo; al vender una cosecha se crea el ingreso.
- **Fiados:** quién debe, a quién se le debe y los abonos. La plata entra a las cuentas cuando se paga, no cuando se fía.
- **Finca:** inventario con aviso de existencias bajas, tareas con recordatorios y lo que se le debe a cada trabajador.
- **Lluvia y luna:** milímetros por mes y fases de la luna calculadas en el celular.
- **Copia local:** un archivo con los datos y las fotos, que se restaura en el mismo celular o en otro.
- **Bloqueo opcional** con la huella o el PIN del celular.

## Cómo entiende Flor

No usa un modelo de lenguaje ni un servicio externo. Es un analizador de español de Colombia escrito para este dominio, en `src/flor`:

1. `texto.js` lee cantidades (`ochenta y cinco mil`, `un millón doscientos`, `$85.000`), fechas (`antier`, `el lunes`), horas y períodos.
2. `entender.js` decide la intención con el contexto de la finca: nombres de animales, cultivos, productos y personas. Si falta un dato, lo pregunta, y acepta correcciones como "no, fueron 90 mil".
3. `registrar.js` arma la tarjeta de confirmación, guarda con los servicios de `src/datos` y deja lista la forma de deshacer.
4. `responder.js` contesta con los datos guardados y busca cambios que valga la pena avisar.

Las preguntas sobre enfermedades y dosis no las responde: ofrece crear la tarea de llamar al veterinario.

## Decisiones técnicas

- **Sin servidor.** La versión que se instala bloquea el permiso `INTERNET` en el manifiesto (`app.config.js`), así que Android impide que la app envíe datos. También se desactiva la copia automática de Android.
- **Las pantallas no tienen SQL.** Todo pasa por los servicios de `src/datos`, y una regla de ESLint lo exige.
- **El cuadre del ganado en compañía es una función pura** (`src/datos/cuadre.js`): solo se guardan los movimientos y las cuentas se recalculan. Corregir una compra vieja corrige todo lo que vino después.
- **Migraciones con `PRAGMA user_version`** dentro de una transacción. Una de ellas rehace la tabla de usuarios para eliminar las contraseñas que guardaban las primeras versiones.
- **La restauración asigna ids nuevos** y reconstruye las relaciones, por lo que una copia nunca pisa los datos que ya existen. El archivo se valida y solo se aceptan columnas conocidas.
- **Números en formato colombiano.** `85.000` es ochenta y cinco mil y `2,5` es dos y medio; `parseFloat` leería 85 y 2.
- **Recordatorios del propio celular**, sin notificaciones remotas. Se importan solo los módulos locales de `expo-notifications`.
- **Fases de la luna** con el método de Meeus. Las pruebas las comparan con eclipses conocidos, con un margen de 10 minutos.
- **Gráficos propios** con `react-native-svg`, sin librería de gráficos.

## Estructura

```
src/
  components/common/   Piezas de la interfaz: listas, detalles, formularios y gráficos
  context/             Finca abierta y bloqueo
  database/            Conexión, esquema, migraciones, copia y finca de ejemplo
  datos/               Servicios: un archivo por tema, y catalogos.js con todas las listas
  flor/                Asistente: entiende, registra y responde
  hooks/               Carga de datos y formularios
  navigation/          Pestañas y pantallas
  screens/             Una carpeta por módulo
  utils/               Fechas, números, avisos, archivos y PDF
__tests__/             Pruebas con SQLite real de Node
arte/                  Ilustraciones originales de Flor
scripts/               Generan los dibujos y las imágenes de la app y la tienda
store/                 Textos, capturas y pasos para Google Play
docs/                  Arquitectura y política de privacidad
```

[docs/arquitectura.md](docs/arquitectura.md) explica dónde se cambia cada cosa y cómo agregar una tabla, una pantalla o una frase de Flor.

Hecho con Expo SDK 58, React Native 0.88, React Navigation 7 y SQLite.

## Ejecutar

Requiere Node 22.13 o superior.

```bash
git clone https://github.com/Juanchiz1/agrogranja-mobile.git
cd agrogranja-mobile
npm install
npx expo start
```

Abre el proyecto con Expo Go (SDK 58) o presiona `a` con un celular conectado por USB. En la primera pantalla, **Ver finca de ejemplo** carga datos de prueba.

## Pruebas

```bash
npm run lint
npm test
```

Las pruebas cubren más de 100 frases de Flor, la lectura de números y fechas, los fiados, los jornales, los partos, el cuadre del ganado en compañía, las migraciones, el borrado con historial y la copia completa de una finca. GitHub Actions las corre en cada push y compila el paquete de Android.

## Compilar

```bash
npx eas-cli build -p android --profile preview      # APK para probar
npx eas-cli build -p android --profile production   # AAB para Google Play
```

Los pasos de publicación están en [store/ficha.md](store/ficha.md).

## Créditos

Dibujos de [Fluent Emoji](https://github.com/microsoft/fluentui-emoji), de Microsoft, con licencia MIT. Flor del Campo y la escena de la finca se ilustraron con Gemini a partir de instrucciones propias.
