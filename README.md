# AgroGranja

[![CI](https://github.com/Juanchiz1/agrogranja-mobile/actions/workflows/ci.yml/badge.svg)](https://github.com/Juanchiz1/agrogranja-mobile/actions/workflows/ci.yml)

App Android para llevar las cuentas, los animales y los cultivos de una finca. Funciona sin internet y sin crear cuentas: todo se guarda en el celular.

<p>
  <img src="store/capturas/1-inicio.png" width="190" alt="Inicio con el resultado del mes">
  <img src="store/capturas/3-registrar-gasto.png" width="190" alt="Registro de un gasto">
  <img src="store/capturas/4-reportes.png" width="190" alt="Reporte de ingresos y gastos por mes">
  <img src="store/capturas/6-leche.png" width="190" alt="Producción de leche por día">
</p>

## Qué hace

- **Cuentas:** gastos e ingresos por mes, en qué se va la plata, cuánto deja cada cultivo y reporte en PDF.
- **Registro rápido:** primero el valor, luego un dibujo para la categoría. Sugiere lo que ya se compró antes y puede sumar la compra al inventario.
- **Animales:** ordeños, postura, camadas, pesos, vacunas, partos e historial de cada animal.
- **Cultivos y cosechas:** eventos por cultivo; al vender una cosecha se crea el ingreso.
- **Finca:** inventario con aviso de existencias bajas, tareas, jornales y pagos.
- **Copia local:** un archivo con los datos y las fotos, que se restaura en el mismo celular o en otro.
- **Bloqueo opcional** con la huella o el PIN del celular.

## Decisiones técnicas

- **Sin servidor.** La versión que se instala bloquea el permiso `INTERNET` en el manifiesto (`app.config.js`), así que Android impide que la app envíe datos. También se desactiva la copia automática de Android.
- **Migraciones con `PRAGMA user_version`** dentro de una transacción. Una de ellas rehace la tabla de usuarios para eliminar las contraseñas que guardaban las primeras versiones.
- **La restauración asigna ids nuevos** y reconstruye las relaciones, por lo que una copia nunca pisa los datos que ya existen. El archivo se valida y solo se aceptan columnas conocidas.
- **Números en formato colombiano.** `85.000` es ochenta y cinco mil y `2,5` es dos y medio; `parseFloat` leería 85 y 2.
- **Gráficos propios** con `react-native-svg`, sin librería de gráficos.

## Estructura

```
src/
  components/common/   Botones, gráficos, íconos y piezas de los formularios
  context/             Finca abierta y bloqueo
  database/            Conexión, esquema, migraciones, copia y finca de ejemplo
  navigation/          Pestañas y pantallas
  screens/             Una carpeta por módulo
  utils/               Fechas, números, archivos y PDF
__tests__/             Pruebas con SQLite real de Node
scripts/               Generan los dibujos y las imágenes de la marca
store/                 Textos, capturas y pasos para Google Play
docs/                  Política de privacidad
```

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

Las pruebas cubren la lectura de números y fechas, las migraciones, el borrado con historial y la copia completa de una finca. GitHub Actions las corre en cada push y compila el paquete de Android.

## Compilar

```bash
npx eas-cli build -p android --profile preview      # APK para probar
npx eas-cli build -p android --profile production   # AAB para Google Play
```

Los pasos de publicación están en [store/ficha.md](store/ficha.md).

## Créditos

Dibujos de [Fluent Emoji](https://github.com/microsoft/fluentui-emoji), de Microsoft, con licencia MIT.
