# Fuentes públicas de Bruno

Al publicar un cambio en `main` que toque el catálogo, los reportes o los módulos de Bruno, [Datos públicos de Bruno](../../.github/workflows/bruno-reportes.yml) reúne la información del mismo checkout. La validación produce un solo `datos.json` para la rama `bruno-datos-publicos`. El botón inicia la lectura de ese archivo y la carga del motor al abrir el panel. Estas lecturas locales no usan un proveedor de modelos.

## Alta de un reporte

1. Añadir la tarjeta en `_data/reportes.yml` con título, descripción, ruta `/reportes/<identificador>/` y fechas editoriales ISO. Publicar `index.html` en el directorio indicado. Mantener la fecha de actualización al día. La ficha ya se identifica por nombre, identificador y por el selector del panel.
2. Para una ficha en la guía general, usar un encabezado único `### identificador` en la sección **Fichas de los reportes públicos** de `reportes/definiciones/report.md`. Incluir **Pregunta que responde.**, **Naturaleza.**, **Unidad y grano.** y **Consulta.** con la URL canónica del informe. Las ediciones históricas se excluyen. Si falta el corte se informa por separado junto con la fecha editorial.
3. Para una metodología propia se admite un párrafo público en `## Metodología` de `report.md`. Añadir `metadatos.json` en el mismo directorio con `slug`, `updated_at` igual a la tarjeta, `status` publicado, `data_cut` como fecha ISO del dato, `unidad`, `fuente`, `alcance` y `sha256` con las huellas hexadecimales de `index.html` y `report.md`. Deben corresponder a los bytes publicados. El método de la guía tiene prioridad para altas genéricas. Presupuesto 2027 y Diésel usan sus documentos y comprobaciones específicas.
4. Para una definición general, mantener el mismo nombre y significado en la tabla **Diccionario** y el `DefinedTermSet` de la página de definiciones. Las entradas nuevas coinciden por su nombre completo. Los sinónimos adicionales se revisan en `_includes/bruno/diccionario.js`.
5. Para responder con cifras se requiere además un extractor que contraste el período, la unidad, la población, los controles y el enlace. Una ficha editorial no habilita cifras. Las muestras solo permiten sus celdas verificadas. No se completan series ni se extrapolan filas.

El bloque `knowledge` separa términos, fichas, huellas y avisos de las tablas numéricas. Las fichas con datos remiten a la huella y al período de las series o muestras. Un término en conflicto, un método ausente o una muestra dañada se marcan por separado. La lista `knowledge.issues` y las advertencias del generador permiten revisar omisiones. Si una fecha del catálogo se adelanta al extracto, la tarjeta afectada queda pendiente de la edición nueva. Un fallo estructural de las series obligatorias, la ausencia de un informe ya dependiente del motor o una respuesta `en_revision` conservan el mecanismo general de navegación sin cifras. Una caída de transporte solo admite el respaldo estático si pasa los controles de vigencia.

## Pruebas sin red desde la raíz del sitio

```bash
set -eu
salida=$(mktemp -d)
python3 -IB -m unittest discover -s scripts/bruno -p 'test_*.py'
python3 -IB scripts/bruno/extraer.py --root . --out "$salida/datos.json"
for suite in edicion orientacion vistas muestras actualizacion diccionario descarga
do
  node "tests/bruno/$suite.cjs" "$salida/datos.json"
done
JEKYLL_ENV=production jekyll build --destination "$salida/sitio"
cp "$salida/datos.json" "$salida/sitio/assets/datos/bruno.json"
node --check "$salida/sitio/assets/js/abrir-bruno.js"
node --check "$salida/sitio/assets/js/bruno-reportes.js"
```

En Chromium, servir el sitio compilado en un origen local de bucle invertido y abrir `/reportes/#bruno`. El código usa el JSON de ese mismo sitio en localhost. Para una prueba sin tráfico externo, interceptar las solicitudes con archivos locales y desactivar el resto de orígenes. La opción histórica `--corte-20261228` de la prueba del diccionario comprueba las 20 fichas y las 16 definiciones de esa edición. No fija el tamaño del catálogo futuro.
