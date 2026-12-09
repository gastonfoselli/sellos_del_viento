# Decisiones técnicas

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


