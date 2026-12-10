# Decisiones técnicas

## 2026-12-10 — Revisión de posturas en fase 1

### D-015 — Catálogo v2 de manos separadas

- Por solicitud del responsable tras las pruebas reales, tres sellos usan una mano y tres usan dos manos separadas; se eliminan contacto, cruce y entrelazado.
- El JSON declara `handCount` por sello. Grabación e inferencia comprueban la cantidad; el teclado conserva las teclas 1–6.
- El vector v2 tiene 128 valores: dos formas normalizadas de 63 valores y dos indicadores de presencia. Se elimina la distancia entre muñecas para que separar las manos no cambie la clase.
- Una sola mano ocupa siempre el primer bloque; se refleja el eje horizontal de la izquierda para usar una convención común. La equivalencia en manos reales sigue pendiente de prueba.
- El esquema `separated-v2` y la clave IndexedDB `sellos-separated-v2-128` impiden mezclar muestras o cargar el modelo antiguo. Los archivos del usuario y el modelo v1 se conservan.
- El informe de datos insuficientes identifica conjunto, persona(s), clase y conteo. Esto corrige el mensaje ambiguo observado durante la grabación anterior.
- Se revisaron nuevamente las guías oficiales de Hand Landmarker y de persistencia TensorFlow.js; no cambian las versiones de dependencias.

Este registro conserva las decisiones que afectan al alcance o a la arquitectura. Las fechas usan la zona horaria de Buenos Aires.

## 2026-12-09 — Fase 0

### D-001 — Plataforma inicial

- El objetivo de compatibilidad es Windows 11 con la versión estable vigente de Google Chrome.
- No se exige un modelo mínimo de GPU. La aplicación detectará capacidades en tiempo de ejecución.
- WebGPU es el backend preferido y WebGL 2 es el respaldo obligatorio.

### D-002 — Selección del renderer

- Se usará `WebGPURenderer` de Three.js tanto para WebGPU como para el respaldo WebGL 2.
- El modo WebGL 2 se podrá forzar con `?renderer=webgl` para probarlo de forma reproducible.
- El backend solicitado y el backend efectivo se mostrarán en el HUD técnico.
- La aplicación no usará `EffectComposer`, `ShaderMaterial` ni `RawShaderMaterial`.

### D-003 — Dependencias y herramientas

- El gestor del proyecto será npm y se conservará `package-lock.json`.
- Todas las dependencias directas tendrán versiones exactas, sin rangos ni la etiqueta `latest`.
- Se instalarán las librerías a medida que una fase las necesite. Rapier, MediaPipe y TensorFlow.js no forman parte de la fase 0.
- La fase 0 usa TypeScript 7.0.2, Vite 8.4.2, Three.js 0.187.0, `@types/three` 0.187.0, Vitest 5.1.2 y Playwright 1.65.1.

### D-004 — Publicación

- El hosting será GitHub Pages mediante GitHub Actions.
- La ruta base de producción será `/sellos_del_viento/`.
- La publicación se ejecutará desde la rama `main` después de superar typecheck, tests y build.

### D-005 — Jutsus definidos como datos

- Las definiciones declararán identificador, secuencia, parámetros y claves de efectos.
- Los efectos reutilizables vivirán en un registro de implementaciones.
- Crear una variante con efectos existentes será una operación de datos; un comportamiento completamente nuevo podrá requerir una implementación nueva.

### D-006 — Identidad original

- Ningún elemento público usará nombres, personajes, logos, música o imágenes de franquicias existentes.
- Las referencias comparativas de la especificación son documentación interna, no material del juego ni de su promoción.

### D-007 — Evidencia de pruebas

- Las verificaciones automatizadas cubrirán lógica pura, build y smoke tests del navegador.
- El uso real de WebGPU, cámara y manos deberá ser verificado por una persona en el hardware objetivo.
- Nunca se marcará como probada una capacidad física que el entorno automático no pueda observar.

### D-008 — Rendimiento en la fase 0

- El HUD mostrará FPS estabilizados, pero la fase 0 no impondrá un umbral de aprobación asociado a una GPU concreta.
- La escena limitará el pixel ratio para evitar carga innecesaria en pantallas de alta densidad.

### D-009 — Cambio de backend en la fase 0

- El selector de backend navega a una URL con o sin `?renderer=webgl` y reinicializa la aplicación.
- El reinicio de la animación al cambiar de backend es esperado y se acepta en la fase 0.
- No se implementará un cambio de backend en caliente mientras no exista una necesidad de experiencia de usuario que justifique esa complejidad.

## 2026-12-09 — Fase 1

### D-010 — Ejecución local de visión

- La cámara se solicita solo después de pulsar un control explícito y se detiene al salir o al pedirlo.
- El hilo principal convierte cada cuadro nuevo en un `ImageBitmap` transferible y mantiene como máximo un cuadro en vuelo.
- MediaPipe Hand Landmarker ejecuta detección para dos manos en un Web Worker con CPU para no exigir GPU y no bloquear el render del juego.
- El worker no recibe ni conoce ninguna URL de servidor a la que pueda enviar cuadros.

### D-011 — Privacidad y persistencia

- Ningún cuadro de video se guarda, descarga o sube.
- El grabador solo persiste puntos normalizados, etiqueta, identificador de participante y marcas de tiempo.
- Las muestras se mantienen en memoria y se exportan a JSON por acción explícita. El modelo se conserva en IndexedDB del origen. La pantalla avisa que se deben exportar las muestras antes de cerrar.
- Los binarios WASM y el modelo base de MediaPipe se descargan desde URLs oficiales o de distribución con versión fijada. Esa descarga no contiene datos de la cámara.

### D-012 — Clasificador y evaluación

- TensorFlow.js 4.22.0 implementará una red densa pequeña con una salida para los seis sellos y otra para `ninguno`.
- El entrenamiento separará obligatoriamente una persona completa como conjunto de evaluación; no se mezclan muestras de esa persona en entrenamiento.
- El modelo entrenado se guarda en IndexedDB y el worker hace la inferencia.
- El filtro inicial exige confianza superior a 0,85 durante 200 ms, tolera pérdidas breves y reinicia la secuencia a los 3 segundos.

### D-013 — Controles sin cámara

- Las teclas `1` a `6` y controles visibles equivalentes simulan los seis sellos.
- La simulación recorre el mismo canal de eventos estables que la clasificación real para poder probar la experiencia sin cámara.

### D-014 — Laboratorio independiente

- El laboratorio se abre con `?screen=gestures`; la escena gráfica de fase 0 sigue accesible en la raíz.
- El entrenamiento usa CPU y pausa la cámara. La inferencia se ejecuta en el worker.
- La prueba automatizada de cámara usa el dispositivo sintético de Chrome y no demuestra reconocimiento de manos reales.
- Referencias consultadas: [Hand Landmarker](https://developers.google.com/edge/mediapipe/solutions/vision/hand_landmarker?tab=Web), [entrenamiento TensorFlow.js](https://www.tensorflow.org/js/guide/train_models), [persistencia](https://www.tensorflow.org/js/guide/save_load), [getUserMedia](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia).


