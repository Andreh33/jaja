# Vegas Bajas en Reflejo

Edición revisada el 21 de diciembre de 2026. La conexión con el Distrito por el Puente de Levante es ficticia. La extensión utiliza ETRS89 / UTM 29N y una unidad de juego por metro en planta. Las plazas de España distan unos 1,72 km en línea recta. Los 4.258 tramos incluyen caminos sin nombre en ambos términos municipales. El callejero agrupa tramos y permite viajar a 502 destinos, incluidas 10 sedes comerciales de 8 proyectos. El terreno es plano. Se estiman anchos, alturas, materiales, escaparates y parte del mobiliario. Los edificios de la extensión usan colisión fija. Los inmuebles destructibles se encuentran en el Distrito.

## Comprobar cambios

Desde la raíz del proyecto en PowerShell, con Python 3.13, se puede preparar el entorno y ejecutar las dos comprobaciones independientes.

```powershell
python -m venv .local/vega/env
$python = ".local/vega/env/Scripts/python.exe"
& $python -m pip install "shapely>=2.1" numpy pyproj lxml requests mapbox_earcut
& $python -X utf8 scripts/reflejo-vegabaja/revisar-locales.py
& $python -X utf8 scripts/reflejo-vegabaja/revisar-cartografia.py
```

[El revisor comercial](revisar-locales.md) comprueba las direcciones e indicios de nuevas imágenes. El segundo comando reconstruye el mapa en `.local/vega/revision-cartografia` desde los servicios públicos y compara su huella con la del juego en el proyecto. El código de salida es 0 si coincide, 1 si hay diferencias y 2 si falla la comprobación. En caso de error se conservan los archivos distribuidos. Incluso si la huella coincide, hay que contrastar anuncios de obras, ediciones de las fuentes y referencias de las fachadas. Una reforma interior o un cambio de rótulo puede no dejar rastro en la planta.

## Actualizar el juego tras revisar el candidato

```powershell
& $python -X utf8 scripts/reflejo-vegabaja/buildings.py --refresh
& $python -X utf8 scripts/reflejo-vegabaja/roads.py --refresh
& $python -X utf8 scripts/reflejo-vegabaja/compile.py --refresh
node node_modules/tsx/dist/cli.mjs --require ./tests/register-assets.cjs --test tests/reflejo-vega.test.ts tests/reflejo-callejero.test.ts
```

Sin `--refresh` los scripts aprovechan la caché local. Los JSON de esta carpeta describen los modelos especiales. Las plazas usan puntos UTM y las tiendas usan coordenadas del juego. En `partners.json`, `edge` identifica el centro y la anchura del muro, `offset` y `span` delimitan el local y `approx` marca el portal estimado. El centro de cada pieza puede cambiar al actualizar el Catastro. El compilador corta la generación si pierde una referencia comprobada o una visual de entrada. La opción de autoría `--record` sobrescribe anclajes con los borradores locales, por lo que se reserva para editar la escena.

Revisar las dos plazas, las entradas, los enlaces y el puente en el navegador. Actualizar fechas y créditos en el mapa. Publicar juntos los cambios de geometría, `public/district/reflejo/vega/valle.json` y `src/components/reflejo/vega/edition.ts`. Mantener fuera del repositorio las descargas, el catastro de direcciones y los archivos intermedios de `.local`. El juego distribuye una escena transformada con colisiones, triangulaciones y destinos públicos, sin identificadores catastrales, datos de titulares ni imágenes de las fuentes.

## Fuentes y precisión

- [Dirección General del Catastro, Ministerio de Hacienda](https://www.catastro.hacienda.gob.es/webinspire/), autora y titular de la información original. Edificios de 21 de agosto de 2026. Recreación sin validez oficial.
- Obra derivada de [IGR-RT 2026](https://centrodedescargas.cnig.es/CentroDescargas/redes-transporte) CC-BY 4.0 scne.es y de [BDLJE](https://api-features.ign.es/collections/administrativeunit) CC-BY 4.0 ign.es. Ejes recortados, proyectados y adaptados para el juego. [Licencia](https://creativecommons.org/licenses/by/4.0/deed.es).
- Referencias visuales de las plazas a partir de ortofotos del PNOA del Instituto Geográfico Nacional y vistas de los municipios. La plaza de la Constitución de Montijo interpreta el proyecto de 2026.
- Exteriores modelados a partir de vistas de [Zona Sport](https://zonasportpuebla.com/), [González del Viejo en Sánchez Rivera](https://www.ferrokey.eu/ferreteria-gonzalez-del-viejo) y [Ágora en Puebla](https://autoescuelaagora.com/#sedes), esta última de archivo de 2022. Los demás son propuestas visuales de cada marca. Los portales de JDC, 05 Maquinaria tienda y Ágora son aproximados. La sede de Ágora en Montijo espera confirmación de dirección pública.
