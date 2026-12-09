# Sellos del Viento

Prototipo de un juego web original en primera persona donde las técnicas se activarán mediante sellos de manos frente a la webcam. La fase 0 valida la base gráfica con Three.js, WebGPURenderer y TSL.

## Requisitos

- Windows 11 para la plataforma objetivo.
- Google Chrome estable actualizado.
- Node.js 24.x; la automatización usa 24.16.0.
- npm 11.13.0.

## Desarrollo local

```powershell
npm ci
npm run dev
```

Vite mostrará la URL local con la ruta `/sellos_del_viento/`.

- Selección automática: `http://localhost:5173/sellos_del_viento/`
- WebGL 2 forzado: `http://localhost:5173/sellos_del_viento/?renderer=webgl`

## Verificación

```powershell
npm run typecheck
npm run test:unit
npm run build
npm run test:e2e
```

`test:e2e` abre el Google Chrome estable instalado y necesita acceso al servidor local de Vite.

La guía humana de aceptación está en [docs/PRUEBA_MANUAL_FASE_0.md](docs/PRUEBA_MANUAL_FASE_0.md).

## Publicación

La rama `main` se verifica y publica mediante GitHub Actions en:

`https://gastonfoselli.github.io/sellos_del_viento/`

En la configuración del repositorio, GitHub Pages debe usar **GitHub Actions** como fuente de publicación.

## Privacidad

El laboratorio de fase 1 se abre con `?screen=gestures`. Solicita cámara mediante un botón; procesa video localmente, sin guardarlo ni subirlo. Los puntos se exportan a JSON por acción explícita y el modelo entrenado se guarda en IndexedDB. Instrucciones en [docs/PRUEBA_MANUAL_FASE_1.md](docs/PRUEBA_MANUAL_FASE_1.md).

El detector descarga su modelo base y WASM desde Google Storage y jsDelivr con versiones fijadas; necesita conectividad para la primera carga.

