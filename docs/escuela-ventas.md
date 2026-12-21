# Taller de ventas de Latech

El taller abre en `/cursos/ventas` tras identificarse en `/cursos`. Las seis clases enlazan con ejercicios del taller. El usuario puede practicar sin completar las clases y sin modificar sus notas.

## Cómo usarlo en una sesión de equipo

1. Elige la presentación que encaje con el tiempo disponible. Ensaya sin leer y escucha la grabación. Explica qué quieres comprobar, quién participa y qué harías si te dicen que no.
2. En Prospección, recorre la primera semana y resuelve las doce decisiones. Revisa las condiciones del canal y los avisos internos aplicables. La simulación no contacta a nadie. Usa cifras de ejemplo para comparar visitas, horas y cobros.
3. En Conversaciones, elige un encargo. Pausa la visita modelo antes de cada intervención o intenta primero las cinco decisiones. Compara los errores iniciales con los que quedan después de ensayar. El repaso guarda decisiones numéricas en este navegador, bajo una clave específica del perfil. Desde la guía puedes borrarlas.
4. En Demostraciones, muestra el caso, cambia una condición y deja que otra persona lo repita. Presentar abre una copia limpia y separada. No conecta a bancos, programas de gestión ni inventarios reales.
5. En Dudas y objeciones, contrasta una oferta, una salida o un cambio de proveedor. Consulta siempre las condiciones del encargo concreto. Los importes de los ejemplos vienen del catálogo de propuestas.
6. Imprime solo las fichas que vayas a utilizar. El manual tiene 13 páginas, la guía de prospección dos y cada prueba su propia hoja de aceptación. No uses documentación privada de un cliente para un ejercicio.

En la guía de contacto se enlazan los criterios de la [AEPD](https://www.aepd.es/areas-de-actuacion/publicidad-no-deseada), las reglas sobre [comunicaciones electrónicas](https://www.boe.es/buscar/act.php?id=BOE-A-2002-13758#a21) y las indicaciones sobre [numeración comercial](https://www.cnmc.es/sectores-que-regulamos/telecomunicaciones/llamadas-comerciales). Para actualizar la guía, revisar las fuentes y referencias de `prospeccion/field-guide.ts`.

## Mantenimiento técnico

- En `src/lib/ventas`, los casos y las dudas son el guion. Los cambios en las frases locutadas requieren actualizar las pistas y comprobar su manifiesto. En `scripts/course/ventas-voz.py` están las huellas de los modelos, los roles, los ajustes de pronunciación, la ecualización y la verificación de señal. El archivo requiere Python, Piper, NumPy y FFmpeg. Las pistas y modelos locales quedan fuera de Git.
- Las voces sintéticas de los diálogos se generaron con [DaveFX](https://huggingface.co/rhasspy/piper-voices/blob/main/es/es_ES/davefx/medium/MODEL_CARD) y [Sharvard](https://huggingface.co/rhasspy/piper-voices/blob/main/es/es_ES/sharvard/medium/MODEL_CARD). [Sharvard_IJA](https://doi.org/10.7488/ds/75) de Vincent Aubanel, Maria Luisa Garcia Lecumberri y Martin Cooke, LISTA Consortium, 2014, tiene licencia [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). Se han sintetizado frases nuevas, ajustado su ritmo y procesado la señal. Los créditos están también al pie del taller.
- Antes de activar un manifiesto, provisionar los MP3 en el almacén privado de la academia según la ruta de `clipEntry`. Verificar longitud, SHA-256, lectura de rangos y denegación anónima. No incluir los binarios en la carpeta pública. Cada pista se pide al pulsar el reproductor. El servidor valida sesión, ruta y rango.
- El material audiovisual de la edición r4 y las reglas de puntuación de los intentos previos siguen disponibles. Las nuevas prácticas se distinguen mediante la versión de su rúbrica.
- Ejecutar `npm test`. Para pruebas de navegador usar la base de datos de ensayo local en el puerto 3028 y los scripts `scripts/ui-course-sales.mjs` y `scripts/ui-course-player.mjs`. Los dos aceptan el paquete local mediante `LOCAL_COURSE_PLAYWRIGHT`. El perfil de ensayo está desactivado en Vercel.
