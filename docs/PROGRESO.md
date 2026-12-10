# Progreso

## Revisión activa — 2026-12-10

La fase 1 sigue pendiente de aceptación real. A pedido del responsable se cambia
al catálogo v2: Tigre, Perro y Pájaro de una mano; Buey, Carnero y Serpiente de dos
manos separadas. Grabador, normalización y clasificador se adaptaron al nuevo
esquema; es necesario grabar nuevas muestras y reentrenar. Los resultados del
catálogo anterior no acreditan el reconocimiento de v2.

Se preservan los JSON y el modelo anterior, pero no se cargan como v2. La guía
manual incluye las nuevas posturas, compatibilidad y controles de cantidad.

Verificación v2: typecheck y build aprobados, 23 pruebas unitarias y 7 pruebas de
Chrome aprobadas. Se verificaron normalización de una/dos manos, reflexión de una
mano, independencia de distancia entre muñecas, rechazo de muestras v1, errores
de conteo detallados, importación/entrenamiento v2 y cámara sintética. Esto no
demuestra precisión, latencia física ni falsos positivos del nuevo catálogo.

## Fase 0 — Base

Estado: **aprobada**.

### Alcance aprobado

- Proyecto Vite con TypeScript estricto.
- Escena de prueba con Three.js, WebGPURenderer y TSL.
- WebGPU preferido y WebGL 2 forzable.
- HUD técnico con backend y FPS.
- Tests unitarios y smoke tests.
- Build y despliegue por GitHub Pages.

### Avance

- [x] Especificación guardada en `docs/SPEC.md`.
- [x] Dudas y contradicciones revisadas con el responsable del proyecto.
- [x] Plataforma objetivo y hosting acordados.
- [x] Documentación oficial y versiones de fase 0 revisadas.
- [x] Proyecto base configurado.
- [x] Escena y HUD implementados.
- [x] Tests automatizados implementados.
- [x] Build, typecheck y tests ejecutados sin errores.
- [x] Despliegue de GitHub Pages verificado.
- [x] Prueba manual en Chrome realizada por el responsable del proyecto.

### Evidencia automática

- TypeScript estricto: `npm run typecheck` sin errores.
- Tests unitarios: 2 archivos y 5 casos aprobados con Vitest.
- Smoke tests: 3 casos aprobados en Google Chrome estable con Playwright.
- Build de producción: generado correctamente con Vite.
- GitHub Actions: workflow aprobado con build, typecheck, tests y despliegue.
- Sitio HTTPS: `https://gastonfoselli.github.io/sellos_del_viento/`.
- En la comprobación del sitio publicado, la selección automática activó WebGPU y `?renderer=webgl` activó WebGL 2; ambos modos quedaron operativos sin errores de consola.

### Verificación manual — 2026-12-09

El responsable probó el sitio publicado en Chrome sobre Windows 11 y confirmó:

- La selección automática activó WebGPU.
- El botón **Forzar WebGL 2** activó WebGL 2.
- La escena continuó animada y sin parpadeos, geometrías faltantes ni pantalla de error.
- FPS y tiempo de cuadro se actualizaron en ambos modos.
- WebGL 2 mostró un rendimiento algo menor que WebGPU, sin impedir la prueba.
- La animación se reinició al cambiar de modo porque la navegación reconstruye el renderer; este comportamiento se acepta para la fase 0.

Resultado: **fase 0 aprobada por el responsable del proyecto**.

## Fase 1 — Gestos

Estado: **en desarrollo**.

### Alcance

- Cámara iniciada únicamente por una acción explícita del usuario.
- MediaPipe Hand Landmarker para dos manos dentro de un Web Worker.
- Normalización de puntos y clasificador pequeño con TensorFlow.js.
- Grabador que conserva solamente puntos de las manos y metadatos de la muestra.
- Simulación completa de los seis sellos con las teclas `1` a `6`.
- Banco de pruebas para precisión, latencia y activaciones falsas.

### Plan de trabajo

- [x] Revisar la documentación vigente y fijar versiones exactas.
- [x] Definir sellos, tipos de mensajes y normalización como datos y lógica pura.
- [x] Implementar cámara, worker e inferencia sin subir ni guardar video.
- [x] Implementar grabación local, importación y exportación de muestras.
- [x] Implementar entrenamiento, persistencia local y evaluación por persona excluida.
- [x] Implementar pantalla de prueba y alternativa por teclado.
- [ ] Completar tests, build, documentación y publicación.
- [ ] Validar con cámara y manos reales las tres metas medibles.

### Dependencias revisadas

- `@mediapipe/tasks-vision` 1.3.0.
- `@tensorflow/tfjs` 4.22.0.

### Implementación disponible

- Catálogo JSON, normalización de 129 características y filtro de estabilidad.
- Cámara, worker de MediaPipe con delegado CPU y clasificador TensorFlow.js.
- Laboratorio con seis teclas, grabador en memoria, exportación/importación JSON y entrenamiento local.
- Evaluación por participante excluido y modelo persistido en IndexedDB.
- Instructivo: `docs/PRUEBA_MANUAL_FASE_1.md`.

La fase **no está aprobada**: faltan muestras humanas y evidencia de las tres metas de reconocimiento. No se atribuye precisión real a las pruebas sintéticas.

### Verificación técnica — 2026-12-09

- Typecheck y build aprobados.
- 18 pruebas unitarias aprobadas.
- 6 pruebas de Chrome aprobadas en GitHub Actions: renderer, teclado, formulario adaptable, worker con cámara sintética y entrenamiento/persistencia con puntos sintéticos.
- El primer despliegue de este incremento falló al buscar el artefacto `github-pages`; una consulta posterior confirmó que sí existía y no estaba vencido. Se vuelve a ejecutar la publicación con este registro documental.
- Vite informa tamaños grandes del worker y de TensorFlow.js. MediaPipe emite mensajes informativos de XNNPACK y advertencias internas; no impidieron procesar la cámara sintética.

La documentación consultada fue la guía web vigente de Hand Landmarker, las guías
de modelos, entrenamiento y persistencia de TensorFlow.js, y las referencias web
de `getUserMedia`, `requestVideoFrameCallback` y objetos transferibles.


