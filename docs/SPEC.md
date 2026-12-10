# Juego de jutsus por webcam: plan del MVP

> Enmienda aprobada por el responsable (2026-12-10): las posturas originales de
> sellos se reemplazan por el catálogo v2 de una mano o dos manos separadas.
> La tabla vigente está en `docs/PRUEBA_MANUAL_FASE_1.md` y los datos ejecutables
> en `src/jutsu/data/seals.json`. El resto de este documento conserva la propuesta
> original como referencia; las posturas antiguas no deben usarse para nuevas tomas.

Dec 8, 2026 · @Gaston

## Visión y alcance del MVP

El MVP prueba una sola cosa: que hacer sellos con las manos frente a la webcam y lanzar un jutsu en primera persona se sienta bien. Todo lo demás se subordina a eso.

**Entra en el MVP**

- Una zona explorable chica: aldea en ruinas y bosque, de unos 200 × 200 m.
- Movimiento en primera persona con teclado y mouse.
- 6 sellos reconocidos por webcam y 3 jutsus: bola de fuego, ráfaga de viento y muro de tierra.
- 1 jutsu aprendido en el tutorial y 2 en papiros escondidos.
- Muñecos de entrenamiento, 1 enemigo simple y un obstáculo que cada jutsu resuelva.
- Calibración de manos, grimorio de jutsus y guardado local.

**Queda afuera**: multijugador, historia, inventario, celulares, mundo abierto grande y más enemigos.

**Bucle de juego**: explorar → encontrar un papiro → practicar sus sellos → usar el jutsu para abrir camino o pelear.

**Cómo se lanza un jutsu**

1. El jugador toca la tecla F para concentrar chakra. El tiempo se ralentiza y se fija el objetivo que está en la mira.
2. Suelta teclado y mouse y hace la secuencia de sellos.
3. La pantalla muestra cada sello reconocido.
4. Al completar la secuencia, el jutsu sale solo hacia el objetivo y el modo se cierra.

F funciona como interruptor (otro toque cancela) porque el jugador necesita las dos manos libres. Fuera de este modo no se reconocen gestos, así se evitan disparos accidentales.

## Stack técnico y arquitectura

El juego corre entero en el navegador, sin servidor, y el video de la webcam nunca sale de la computadora.

| Pieza | Elección | Motivo |
| --- | --- | --- |
| Lenguaje y build | TypeScript + Vite | Errores detectados temprano y recarga rápida |
| Gráficos | [Three.js](https://threejs.org/manual/en/webgpurenderer) con WebGPURenderer, versión fijada | Usa WebGPU y cae a WebGL 2 si no está disponible |
| Shaders y efectos | TSL y el post-procesado nuevo de Three.js | EffectComposer y ShaderMaterial no funcionan con este renderer |
| Física | Rapier (WASM) | Colisiones, personaje y proyectiles |
| Manos | [MediaPipe Hand Landmarker](https://developers.google.com/edge/mediapipe/solutions/vision/hand_landmarker/web_js), 2 manos | Entrega 21 puntos por mano |
| Clasificador de sellos | Red chica en TensorFlow.js | Se entrena con muestras propias |
| Interfaz | HTML y CSS sobre el canvas | Simple de iterar |
| Audio | Web Audio API | Sonido posicional |
| Guardado | localStorage | Suficiente para el MVP |
| Pruebas | Vitest y Playwright | Verificación automática por el agente |

Three.js advierte que WebGPURenderer todavía es experimental. Por eso la versión queda fija y la fase 0 prueba la escena en ambos modos.

La detección de manos bloquea el hilo donde corre, así que va en un Web Worker aparte del juego.

**Flujo de un gesto**: webcam → worker (puntos de las manos → clasificador) → filtro de estabilidad → motor de secuencias → jutsu → efectos y física.

**Estructura de carpetas**

- `src/engine`: renderer, bucle, entrada, física, carga de assets.
- `src/vision`: cámara, worker, normalización, clasificador, calibración.
- `src/jutsu`: definiciones en JSON, motor de secuencias, efectos.
- `src/world`: terreno, vegetación, papiros, enemigos.
- `src/ui`: HUD, grimorio, menús.
- `tools/recorder`: pantalla para grabar muestras de sellos.

Cada jutsu se define como dato (id, nombre, secuencia, daño, efecto, texto del papiro). Agregar uno nuevo no debe requerir tocar el motor.

## Reconocimiento de gestos y jutsus

Los sellos del anime no se pueden copiar tal cual: muchos entrelazan los dedos, y una mano [tapa a la otra](https://github.com/alvingnwns/naruto-ai) frente a una sola cámara. El MVP usa sellos inspirados en ellos, con dedos visibles y siluetas bien distintas.

| Sello | Postura propuesta |
| --- | --- |
| Tigre | Índice y medio de ambas manos arriba, manos juntas sin entrelazar |
| Buey | Una mano horizontal delante de la otra vertical, dedos abiertos |
| Perro | Puño de una mano bajo la palma abierta de la otra |
| Pájaro | Puntas de índices y pulgares unidas formando un triángulo |
| Carnero | Dos puños separados, pulgares arriba |
| Serpiente | Palmas abiertas enfrentadas, sin tocarse |

| Jutsu | Secuencia | Cómo se aprende | Uso en el mundo |
| --- | --- | --- | --- |
| Bola de fuego | Serpiente → Tigre | Tutorial | Quemar barricadas |
| Ráfaga de viento | Pájaro → Carnero → Perro | Papiro en el bosque | Apagar fuego y empujar enemigos |
| Muro de tierra | Buey → Perro → Tigre | Papiro en las ruinas | Bloquear ataques y usarlo de escalón |

**Cómo reconocer**

1. Normalizar los puntos: origen en la muñeca, escala por tamaño de mano, más la posición relativa entre ambas manos.
2. Clasificar con una red chica, con una clase extra “ninguno”.
3. Aceptar un sello solo con confianza mayor a 0,85 sostenida unos 200 ms.
4. Tolerar pérdidas de detección breves cuando las manos se superponen.
5. Reiniciar la secuencia si pasan más de 3 segundos sin un sello válido.

Esos umbrales son valores iniciales y se ajustan al probar.

**Entrenamiento**: la herramienta de grabación captura unas 300 muestras por sello y por persona, con distintas distancias, ángulos y luces. Conviene grabar al menos 3 personas. Esta parte la hacés vos: el agente no tiene manos ni cámara.

**Metas medibles**: 90 % de aciertos por sello con una persona no usada en el entrenamiento, menos de 300 ms entre gesto y confirmación, y menos de 1 activación falsa por minuto.

**Accesibilidad y depuración**: las teclas 1 a 6 simulan sellos. Así se puede jugar y testear sin cámara.

## Gráficos, mundo y rendimiento

La mejor calidad alcanzable viene de un estilo anime estilizado, no del fotorrealismo. Se ve coherente con pocos assets y deja GPU libre para el reconocimiento de manos.

**Dirección visual**

- Cel shading con contornos suaves, cielo de atardecer y niebla atmosférica.
- Sombras en cascada, bloom, oclusión ambiental, antialiasing y corrección de color.
- Pasto y árboles instanciados que se mueven con el viento.
- Partículas calculadas en GPU para fuego, viento y polvo.
- Manos del jugador en primera persona que replican el sello detectado con animaciones prearmadas.
- Impacto: sacudida de cámara, destello, luz dinámica y sonido.

**Assets**: solo con licencia clara. Fuentes sugeridas: Poly Haven y ambientCG (texturas y cielos), Quaternius y Kenney (modelos). Formato glTF con compresión de geometría y texturas KTX2. Cada asset se anota en `CREDITS.md`.

**Presupuesto de rendimiento** (objetivo propuesto)

| Perfil | Resolución | Cuadros por segundo | Efectos |
| --- | --- | --- | --- |
| Alto (GPU dedicada media) | 1080p | 60 | Todos |
| Medio | 900p | 60 | Sin oclusión ambiental, menos pasto |
| Bajo (gráficos integrados) | 720p | 30 o más | Sombras simples, sin post-procesado salvo bloom |

El juego elige el perfil al iniciar y permite cambiarlo. La cámara se procesa a 640 × 480 y hasta 30 veces por segundo, solo en modo chakra.

## Fases de trabajo con criterios de aceptación

Son 6 fases en orden, y el riesgo mayor (los gestos) se resuelve antes de invertir en gráficos. El agente no avanza sin que apruebes cada una.

| Fase | Entregable | Se aprueba si |
| --- | --- | --- |
| 0. Base | Proyecto, escena de prueba, medidor de FPS, publicación web | Abre en Chrome con WebGPU y con WebGL 2 forzado |
| 1. Gestos | Cámara, worker, grabador, clasificador, pantalla de prueba | Se cumplen las 3 metas medibles de reconocimiento |
| 2. Combate gris | Primera persona, modo chakra, 3 jutsus con formas simples, muñecos | Lanzás los 3 jutsus con la webcam 8 de cada 10 intentos |
| 3. Mundo y progreso | Terreno, papiros, grimorio, práctica guiada, enemigo, guardado | Partida completa de principio a fin y el progreso persiste al recargar |
| 4. Gráficos | Cel shading, vegetación, partículas, post-procesado, audio, perfiles | Se cumple el presupuesto de rendimiento en tu equipo |
| 5. Pulido | Tutorial, calibración, mensajes de error, balance | 3 personas lo terminan sin que les expliques nada |

**Tu tarea entre fases**: probar con la webcam, grabar muestras en la fase 1 y anotar qué sellos fallan y qué se siente lento o confuso.

## Instrucciones para el agente

Copiá el bloque siguiente en tu agente y adjuntale este documento completo, exportado a Markdown.

```text
Sos el desarrollador principal de un juego web en primera persona donde se lanzan
jutsus haciendo sellos con las manos frente a la webcam. La especificación completa
está en el documento adjunto; guardalo como docs/SPEC.md.

Forma de trabajo
1. Antes de programar, leé la especificación, listá dudas y contradicciones y
   proponé el plan de la fase 0.
2. Trabajá una fase por vez. Al terminar, detenete y esperá mi aprobación.
3. Consultá la documentación vigente de cada librería antes de usar su API.
   Fijá las versiones exactas en package.json. No uses @latest.
4. Commits chicos y descriptivos. Mantené docs/PROGRESO.md y docs/DECISIONES.md.
5. Al cerrar cada fase: build, typecheck y tests sin errores, y un instructivo de
   cómo probarla a mano.
6. No declares como probado nada que requiera una cámara o manos reales. Decime
   qué tengo que verificar yo.

Reglas técnicas
- TypeScript estricto, Vite, Three.js WebGPURenderer con TSL, Rapier,
  MediaPipe tasks-vision en un Web Worker, TensorFlow.js.
- No usar EffectComposer ni ShaderMaterial.
- El video nunca se sube ni se guarda; solo se guardan puntos de las manos
  cuando uso el grabador.
- Todo debe poder jugarse con las teclas 1 a 6 sin cámara.
- Jutsus y sellos definidos en archivos de datos.
- Solo assets con licencia que permita su uso, registrados en CREDITS.md.
- No usar nombres, personajes, música, logos ni imágenes de Naruto.
- Publicación en un hosting estático con HTTPS (la cámara lo requiere fuera de
  localhost).

Empezá por el punto 1.
```

## Riesgos, mejoras futuras y decisiones abiertas

El riesgo principal es que el reconocimiento falle con ciertas manos, luces o cámaras.

| Riesgo | Respuesta |
| --- | --- |
| Sellos confundidos entre sí | Cambiar la postura; reducir a 4 o 5 sellos si hace falta |
| Mala luz o encuadre | Calibración inicial con avisos claros |
| GPU compartida entre juego y visión | Reducir efectos en modo chakra y bajar la frecuencia de detección |
| WebGPURenderer inestable | Versión fija y respaldo WebGL 2 |
| Cansancio de brazos | Secuencias de 2 o 3 sellos |
| Marca registrada | Es un juego inspirado en Naruto, con nombre y arte propios, sobre todo si se publica |

**Después del MVP**: más jutsus y elementos, barra de chakra y puntaje por velocidad, enemigos y jefes, misiones, apuntado con la cabeza o las manos, duelos online.

**Decisiones abiertas** (se asume la opción indicada)

- [ ] Equipo de prueba: PC de escritorio o notebook, y qué placa de video tiene. Supuesto: GPU dedicada media.
- [ ] Estilo visual: anime estilizado.
- [ ] Idioma del juego: español.
- [ ] Uso: proyecto personal, con posibilidad de publicarlo.
- [ ] Quién graba las muestras además de vos.

**Fuentes**: [manual de WebGPURenderer](https://threejs.org/manual/en/webgpurenderer) · [guía web de Hand Landmarker](https://developers.google.com/edge/mediapipe/solutions/vision/hand_landmarker/web_js) · [proyecto similar y sus límites](https://github.com/alvingnwns/naruto-ai)


