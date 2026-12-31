# Cómo está organizado el código

```
pantalla  ->  src/datos (servicio)  ->  src/database/db  ->  SQLite
    \->  components/common (piezas de la interfaz)
```

Las pantallas no tienen SQL. Piden y guardan con una función de `src/datos`, y ESLint falla si una pantalla importa la base de datos.

## Dónde se cambia cada cosa

| Quiero | Archivo |
|---|---|
| Agregar una categoría, una especie, un tipo de tarea o cualquier opción de una lista | `src/datos/catalogos.js` |
| Cambiar el dibujo de una categoría, especie o cultivo | `src/utils/iconos.js` |
| Agregar un dibujo nuevo | `scripts/generar-ilustraciones.js` y `node scripts/generar-ilustraciones.js` |
| Cambiar los días de gestación o qué se le registra a una especie | `FAMILIAS` en `src/datos/catalogos.js` |
| Cambiar cómo se reparte el ganado en compañía | `src/datos/cuadre.js` |
| Cambiar colores, espacios o bordes | `src/utils/theme.js` |
| Cambiar las imágenes de Flor, el ícono o la portada | `arte/` y `python3 scripts/generar-imagenes.py` |
| Cambiar qué se recuerda y a qué hora | `src/utils/avisosAgenda.js` |
| Cambiar los PDF | `src/utils/reportePdf.js` |
| Cambiar los datos de la finca de ejemplo | `src/database/demo.js` |

## Agregar una tabla

1. Defínela en `TABLAS`, en `src/database/esquema.js`.
2. Agrega `crearTablas` al final de `MIGRACIONES`. Si la tabla ya existe y solo cambia, pon la columna en `COLUMNAS_NUEVAS`. Una migración publicada no se edita: se agrega otra.
3. Inclúyela en `src/database/respaldo.js` para que entre en la copia, con sus relaciones.
4. Si depende de otra, agrégala en `DEPENDIENTES`, en `src/database/db.js`, para que se borre con ella.
5. Crea o amplía el servicio en `src/datos` y su prueba en `__tests__/servicios.test.js`.

## Agregar una pantalla

Una lista usa `PantallaLista` y `Tarjeta`; un detalle usa `Encabezado`, `Datos`, `Cifras` y `Registros`; un formulario usa `PantallaFormulario` con los campos de `Registro.js`.

```jsx
const [animales, recargar] = useDatos(useCallback(() => listarAnimales(uid, { estado }), [uid, estado]));
const { form, set } = useFormulario({ nombre: '' });

if (!form.nombre.trim()) return faltaDato('Falta el nombre', 'Escribe cómo se llama.');
if (await intentar(() => guardarAnimal(uid, id, form))) navigation.goBack();
```

- `useDatos` carga al entrar y al volver, y descarta las respuestas que llegan tarde.
- `intentar` guarda, y si falla avisa y devuelve `false`.
- `confirmar` pregunta antes de borrar.

La ruta se agrega en `src/navigation/AppNavigator.js` y, si va en el menú, en `src/screens/MasScreen.js`.

## Enseñarle algo a Flor

Para que **anote** algo nuevo:

1. `src/flor/entender.js`: reconoce la frase y devuelve `{ clase, datos, falta }`.
2. `src/flor/registrar.js`: agrega la clase en `describir` (la tarjeta), `GUARDAR` (llama al servicio y devuelve cómo deshacer) y `LISTO` (la respuesta).
3. Agrega la frase en `__tests__/entender.test.js`.

Para que **conteste** algo nuevo: reconoce el tema en `temaDe` (`entender.js`) y responde en `TEMAS` (`responder.js`).

Para que **avise** sola: agrega una regla en `observar` (`responder.js`). Cada aviso debe salir de datos anotados; si no hay historia suficiente, no opina.

## Reglas que conviene mantener

- Las claves de los catálogos se guardan en la base de datos. Cambiar la etiqueta es libre; cambiar la clave necesita una migración.
- Las fechas son texto `AAAA-MM-DD` en hora local. Se usan las funciones de `src/utils/fechas.js` y no `new Date('2026-01-31')`, que en Colombia da el día anterior.
- Todo número escrito por la persona pasa por `parseNumero`.
- Si un registro crea un gasto o un ingreso, guarda su id y lo borra cuando se borra el registro.
