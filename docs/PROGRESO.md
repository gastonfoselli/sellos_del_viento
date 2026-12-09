# Progreso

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


