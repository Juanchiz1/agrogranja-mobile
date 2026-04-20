# AgroGranja Mobile 📱🌱

App móvil para **AgroGranja** — gestión completa de finca colombiana. Funciona **100% offline** con SQLite local y sincroniza con el servidor Laravel cuando hay conexión.

---

## ⚡ Requisitos previos

| Herramienta | Versión mínima |
|---|---|
| Node.js | 18 o superior |
| npm | 9 o superior |
| Expo CLI | Incluido (npx) |
| Android Studio | Para emulador Android |
| Xcode (macOS) | Para iOS |

---

## 🚀 Instalación paso a paso

### 1. Instalar dependencias

```bash
cd agrogranja-mobile
npm install
```

### 2. Instalar Expo CLI global (opcional pero recomendado)

```bash
npm install -g expo-cli eas-cli
```

### 3. Iniciar el servidor de desarrollo

```bash
npx expo start
```

Se abrirá el **Expo Dev Tools** en el navegador. Desde ahí puedes:

- Presionar `a` → abrir en emulador Android
- Presionar `i` → abrir en simulador iOS (solo macOS)
- Escanear el QR con la app **Expo Go** en tu celular real

---

## 📱 Probar en celular físico (recomendado)

1. Instala **Expo Go** desde Play Store o App Store
2. Asegúrate que el celular y el PC estén en la **misma red WiFi**
3. Ejecuta `npx expo start`
4. Escanea el código QR con Expo Go (Android) o la cámara (iOS)

---

## 🏗️ Compilar APK para Android

### Opción A: Build local (requiere Android Studio)

```bash
# Instalar EAS CLI
npm install -g eas-cli

# Iniciar sesión en Expo
eas login

# Configurar el build (solo primera vez)
eas build:configure

# Build APK para Android
eas build --platform android --profile preview
```

### Opción B: APK de desarrollo rápido (sin cuenta Expo)

```bash
npx expo run:android
```
> Requiere Android Studio + emulador configurado o dispositivo físico con depuración USB.

### Opción C: Expo prebuild + Gradle

```bash
npx expo prebuild --platform android
cd android
./gradlew assembleRelease
```

El APK quedará en: `android/app/build/outputs/apk/release/app-release.apk`

---

## 🍎 Compilar para iOS

```bash
eas build --platform ios --profile preview
```
> Requiere cuenta Apple Developer ($99/año) y macOS con Xcode.

---

## 🔧 Configuración de sincronización

Para conectar la app con tu servidor Laravel:

1. Abre la app → **Más** → **Mi perfil** → **Sincronización**
2. Ingresa la URL de tu servidor: `http://TU_IP_LOCAL:8000`
3. Ingresa tu **Token de Sanctum** (obtenido desde el panel web)
4. Toca **Guardar configuración**

La sincronización ocurre automáticamente al detectar conexión a internet.

---

## 🗄️ Base de datos local

La app usa **SQLite** vía `expo-sqlite`. Los datos se almacenan en:
- Android: `/data/data/com.agrogranja.app/databases/agrogranja.db`
- iOS: `[Documents]/agrogranja.db`

Tablas incluidas:
- `usuarios`, `cultivos`, `cultivo_eventos`, `cultivo_fotos`
- `animales`, `animal_eventos`, `animal_fotos`, `animal_pesos`, `animal_produccion`
- `cosechas`, `gastos`, `gastos_recurrentes`, `ingresos`
- `inventario`, `inventario_movimientos`
- `personas`, `persona_labores`, `persona_pagos`
- `tareas`, `sync_log`

---

## 📷 Cámara y fotos

Las fotos se guardan **localmente** en el dispositivo:
- Directorio: `[DocumentDirectory]/fotos/`
- Formato: JPEG comprimido al 80%

Al sincronizar, las fotos se suben al servidor Laravel.

---

## 🔄 Flujo offline/online

```
[Registrar dato] → [Guarda en SQLite local] → [pendiente_sync = 1]
                                                        ↓
                                         [Detección de WiFi/internet]
                                                        ↓
                                         [syncAll() envía al servidor]
                                                        ↓
                                              [pendiente_sync = 0]
```

---

## 📁 Estructura del proyecto

```
agrogranja-mobile/
├── App.js                    # Entry point
├── app.json                  # Configuración Expo
├── package.json
├── babel.config.js
├── assets/
│   └── logo.png
└── src/
    ├── database/
    │   ├── db.js             # SQLite - todas las tablas
    │   └── sync.js           # Sincronización con Laravel
    ├── context/
    │   ├── AuthContext.js    # Sesión de usuario
    │   └── SyncContext.js    # Estado online/offline
    ├── navigation/
    │   ├── AppNavigator.js   # Tabs + stacks
    │   └── AuthNavigator.js  # Login/Register
    ├── screens/
    │   ├── auth/             # Login, Register
    │   ├── dashboard/        # Pantalla principal
    │   ├── cultivos/         # Lista, Detalle, Formulario
    │   ├── animales/         # Lista, Detalle, Formulario
    │   ├── cosechas/         # Lista, Formulario
    │   ├── gastos/           # Lista, Formulario
    │   ├── ingresos/         # Lista, Formulario
    │   ├── inventario/       # Lista, Detalle, Formulario
    │   ├── tareas/           # Lista, Formulario
    │   ├── personas/         # Lista, Detalle, Formulario
    │   ├── reportes/         # Análisis financiero
    │   ├── perfil/           # Perfil + Sync config
    │   └── MasScreen.js      # Menú secundario
    ├── components/
    │   ├── common/           # Card, Button, Input, etc.
    │   └── sync/             # SyncBar
    └── utils/
        ├── theme.js          # Colores, tipografía, espaciado
        └── helpers.js        # Formateadores, helpers
```

---

## 🛠️ Solución de problemas comunes

### "Metro bundler no inicia"
```bash
npx expo start --clear
```

### "No se puede conectar al servidor de desarrollo"
- Verifica que el celular y PC estén en la misma red WiFi
- Desactiva el firewall temporalmente
- Usa `npx expo start --tunnel` (requiere ngrok)

### "Error de módulos nativos"
```bash
rm -rf node_modules
npm install
npx expo start --clear
```

### "expo-sqlite error en iOS"
Agrega en `app.json` bajo `ios.infoPlist`:
```json
"NSFaceIDUsageDescription": "AgroGranja uses Face ID"
```

---

## 👨‍💻 Desarrollado para AgroGranja
Versión móvil complementaria al sistema web en Laravel PHP.
