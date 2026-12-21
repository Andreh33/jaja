# Revisar cambios en las tiendas de Vegas Bajas

Desde la raíz del proyecto en PowerShell, con el entorno local de Python que incluye `requests` y `lxml`, ejecuta

```powershell
& .local/vega/env/Scripts/python.exe scripts/reflejo-vegabaja/revisar-locales.py
```

La primera lectura completa guarda una referencia en `.local/vega/revision-locales/referencia.json`. En las siguientes ejecuciones revisa los mensajes `CAMBIO` y abre las fichas públicas afectadas. El archivo `ultima.json` muestra el estado por sede y `diferencias.json` indica qué referencias se han añadido o retirado. Los tres archivos quedan fuera de Git.

Para dar por revisados los cambios, repite el comando añadiendo `--aceptar`. Esta opción sustituye la referencia tras una lectura completa si todas las direcciones coinciden. Las marcas sin ficha en `SOURCES` generan un aviso y bloquean la aceptación. Ninguna ejecución modifica las fachadas, `partners.json` o producción.

- Salida `0` para una comprobación satisfactoria.
- Salida `1` si se detectan cambios o hay alguna dirección sin confirmar frente a `partners.json`.
- Salida `2` si falla la lectura. Se conserva la referencia incluso con `--aceptar`.

La revisión abarca diez locales de ocho marcas. Consulta el HTML público de las fichas indicadas en `SOURCES` y compara la vía y el número, las imágenes de local declaradas en `src`, `srcset` y sus variantes diferidas, el texto alternativo y `og:image`. Guarda firmas de esos datos. No descarga fotos, ejecuta JavaScript, abre mapas ni sigue redirecciones.

Para detectar sustituciones en una misma URL también consulta las cuatro fotos públicas de `PHOTOS` mediante `HEAD` sin redirecciones. Guarda únicamente la firma del `ETag` de cada foto e ignora `Last-Modified`. Vigila Zona Sport, González del Viejo y las dos fachadas de Ágora. La foto de Montijo queda pendiente de confirmar la calle y no añade una sede al mapa.

El aviso `coincide` confirma la vía y el número incluso si la ubicación en 3D es aproximada. Un nuevo `ETag` puede indicar una recompresión y una portada nueva puede corresponder a una campaña. Las demás fotos o una sustitución que conserve el mismo `ETag` pueden pasar inadvertidas si el HTML tampoco cambia. Comprueba visualmente la ficha antes de modificar el modelo.
