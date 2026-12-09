# Prueba manual de la fase 0

Esta verificación debe realizarla una persona en Windows 11 con Google Chrome estable actualizado. No necesita cámara.

## Preparación

1. Abrí PowerShell en la raíz del repositorio.
2. Ejecutá `npm ci`.
3. Ejecutá `npm run dev`.
4. Abrí la URL que informa Vite, normalmente `http://localhost:5173/sellos_del_viento/`.

## Caso A — Selección automática

1. Confirmá que aparece la escena titulada **Sellos del Viento**.
2. Esperá a que el estado cambie de **Inicializando** a **Operativo**.
3. Verificá que **Backend activo** muestra `WebGPU` o `WebGL 2`.
4. Si tu equipo admite WebGPU, el valor esperado es `WebGPU`. Si aparece `WebGL 2`, Chrome o el controlador gráfico pueden haber elegido el respaldo.
5. Confirmá que el núcleo, el halo, los fragmentos y los anillos se ven correctamente y se animan.
6. Confirmá que FPS y tiempo de cuadro cambian con el tiempo.

## Caso B — WebGL 2 forzado

1. Pulsá **Forzar WebGL 2** o abrí `?renderer=webgl` al final de la URL.
2. Confirmá que **Solicitud** muestra `WebGL 2 forzado`.
3. Confirmá que **Backend activo** muestra exactamente `WebGL 2`.
4. Verificá que la escena conserva materiales, iluminación y animación sin errores visibles.
5. Pulsá **Probar selección automática** y confirmá que vuelve al modo inicial.

## Caso C — Interfaz y recuperación

1. Cambiá el tamaño de la ventana y comprobá que el HUD permanece visible sin desborde horizontal.
2. Navegá con `Tab` hasta el selector de renderer y confirmá que el foco es claramente visible.
3. Si Windows tiene activado **Mostrar animaciones**, la escena debe moverse. Si la preferencia de movimiento reducido está activa, el núcleo debe permanecer quieto.
4. Recargá ambos modos y confirmá que no aparece la pantalla de error.

## Resultado a informar

Anotá:

- Versión de Chrome.
- Backend activo en selección automática.
- Backend activo con WebGL 2 forzado.
- Rango aproximado de FPS observado en cada modo.
- Cualquier parpadeo, geometría faltante, texto cortado o error visible.

La fase 0 no se considera validada en WebGPU real hasta recibir este resultado manual.
