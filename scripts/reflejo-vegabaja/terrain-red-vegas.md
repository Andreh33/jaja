# Relieve, cauces y patrimonio de las Vegas Bajas

## Créditos

- Obra derivada de MDT05-cob1 2008-2015 CC-BY 4.0 scne.es. [Ficha CNIG de la cobertura de 5 m](https://centrodedescargas.cnig.es/CentroDescargas/modelo-digital-terreno-mdt05-primera-cobertura).
- Obra derivada de MDT25-cob1 2008-2015 CC-BY 4.0 scne.es. [Ficha CNIG de la cobertura de 25 m](https://centrodedescargas.cnig.es/CentroDescargas/modelo-digital-terreno-mdt25-primera-cobertura).
- Obra derivada de IGR_HIDROGRAFIA v1 2023 CC-BY 4.0 scne.es. [Ficha CNIG de la demarcación ES040](https://centrodedescargas.cnig.es/CentroDescargas/detalleArchivo?sec=12300471).
- [Licencia Creative Commons Reconocimiento 4.0](https://creativecommons.org/licenses/by/4.0/deed.es). Las transformaciones, recortes y modelos 3D del juego son propios.

El generador lee las alturas del [WCS del IGN](https://servicios.idee.es/wcs-inspire/mdt?request=GetCapabilities&service=WCS&version=2.0.1) y las geometrías del [WFS de hidrografía](https://servicios.idee.es/wfs-inspire/hidrografia?service=WFS&version=2.0.0&request=GetCapabilities). Las ediciones se pueden contrastar con el [catálogo de coberturas](https://api-coverages.idee.es/collections?f=json) y los [productos PNOA-LiDAR](https://pnoa.ign.es/pnoa-lidar/productos-a-descarga).

## Reproducción desde la raíz del proyecto

Usar Python 3.11 o posterior con NumPy, pyproj, requests, lxml y Shapely 2. La caché intermedia queda bajo `.local/vega`. Los dos comandos siguientes comprueban que el cálculo reproduce los datos publicados. La primera ejecución necesita conexión a los servicios del IGN.

```powershell
python -B scripts/reflejo-vegabaja/terrain.py --check
python -B scripts/reflejo-vegabaja/terrain-water.py --check
```

Para generar los archivos, omitir `--check`. Con `--refresh` se actualizan las consultas. Para revisar una nueva cobertura, primero guardar una candidata separada.

```powershell
python -B scripts/reflejo-vegabaja/terrain.py --refresh --accept-update --output .local/vega/candidate.bin
python -B scripts/reflejo-vegabaja/terrain-water.py --refresh --output .local/vega/candidate-cauces.json
```

Verificar el cambio de huellas numéricas, las versiones de las fuentes, las pruebas de las dos capas y los cruces con carreteras antes de sustituir la edición. Si se acepta, revisar las huellas en el script y la versión en las URL de los clientes.

## Escala y representación

El terreno de referencia regional abarca 31,25 × 32,25 km con celdas de 25 m. Montijo, Puebla de la Calzada y Barbaño tienen dos ventanas adicionales de 5 m en total. El cálculo reproyecta valores del huso 30 al sistema del juego ETRS89 / UTM 29N, EPSG 25829. En metros, X = Este − 703200 y Z = 4308633 − Norte. Las cotas son ortométricas.

`altimetry.ts` interpola cotas y pendientes sobre los datos originales reproyectados. El relieve visible en `contours.ts` suaviza el perfil y desplaza verticalmente los vértices respecto al jugador. La transición al Distrito Latech conserva su explanada. Las alturas físicas locales del personaje siguen la referencia del juego. La topografía tiene resolución limitada para elementos pequeños como bordillos y escalones.

Se recortan y simplifican cauces, aguas estancadas y drenajes a partir del servicio WFS y de los contornos de edificios y viales de `valle.json`. El lecho visible, la vegetación y el caudal son una interpretación artística. Las referencias del puente sobre el arroyo Cabrillas incluyen la [ortofoto PNOA Máxima Actualidad](https://www.ign.es/wms-inspire/pnoa-ma?service=WMS&version=1.3.0&request=GetMap&layers=OI.OrthoimageCoverage&crs=EPSG:25829&bbox=706160,4308150,706370,4308339&width=1280&height=1152&styles=&format=image/jpeg).

## Barbaño

Se mantienen los identificadores de cuatro huellas catastrales. El ayuntamiento y la torre corresponden a 13927 y 13928, la parroquia y sus anexos a 13911, y la ermita a 13993. La dirección del portal de [Vasco Núñez, 11](https://horariosmisas.com/badajoz/montijo/parroquia-de-nuestra-senora-de-barbano-montijo/) se distingue de la huella de la nave, situada frente a la [plaza peatonal visible en la ortofoto del IGN](https://www.ign.es/wms-inspire/pnoa-ma?service=WMS&version=1.3.0&request=GetMap&layers=OI.OrthoimageCoverage&crs=EPSG:25829&bbox=709298,4305433,709418,4305553&width=1080&height=1080&styles=&format=image/jpeg). El modelo aproxima volúmenes y ornamentación exterior. Los motivos de la vidriera son propios.

- [Arquitectura de las iglesias de colonización de las Vegas Bajas, Universidad de Extremadura](https://dehesa.unex.es/server/api/core/bitstreams/3c9917fd-6c2c-417a-87f4-24a6b9604118/content#page=4). El proyecto parroquial de 1962 se distingue del santuario histórico.
- [La Casa de la Arquitectura, poblado de Barbaño](https://lacasadelaarquitectura.es/recurso/poblado-de-colonizacion-de-barbao/171874f9-5f93-445f-9785-ed265ebd79d6).
- [Diputación de Badajoz, monumentos de Montijo](https://www.dip-badajoz.es/municipios/municipio_dinamico/monumentos/index_monumentos.php?codigo=103) y [Cuadernos de viaje, página 171](https://cdiex.es/storage/files/2025_10/jdtAyEgJwl8oAiY71ysSWmTEACXRYIzMSF3zcENn.pdf#page=171). El pórtico de siete arcos, balcón, espadaña, pozo y palmeras pertenecen al santuario.
- [Ayuntamiento de Barbaño, bandera](https://barbano.es/plantilla.php?enlace=bandera).

## Rasantes de las plazas

La ventana de presentación conserva el MDT original y mezcla el plano de cada plaza con el relieve comarcal a lo largo de 55 m. En Montijo la pendiente aproximada del entorno del quiosco es de −0,34 % hacia el este y −1,16 % hacia el sur. En Puebla y Barbaño se usa una calzada de referencia de 191 m. La plataforma de Puebla se construye por separado para evitar duplicar el desnivel que muestra la cuadrícula del IGN.

Los suelos transitables, las llegadas a pie y los peatones comparten las cotas locales del modelo. La ortofoto y las fotografías orientan la forma del pavimento. Las alturas de contrahuellas, bordillos, rampas y tarimas se han estimado porque su escala es inferior al paso del MDT05.
