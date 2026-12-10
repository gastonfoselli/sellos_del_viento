# Prueba manual — Fase 1 (pendiente de aceptación)

Abrí `?screen=gestures` desde la raíz del sitio o pulsá **Laboratorio de gestos**.
Usá Chrome estable en Windows 11, HTTPS o localhost.

## Catálogo v2 — manos separadas

| Tecla | Sello | Manos | Postura |
| --- | --- | --- | --- |
| 1 | Tigre | 1 | Índice y medio en V; demás dedos cerrados. |
| 2 | Buey | 2 | Izquierda en puño; derecha con índice y pulgar formando una L. |
| 3 | Perro | 1 | Solo índice arriba; demás dedos cerrados. |
| 4 | Pájaro | 1 | Cinco dedos extendidos y separados. |
| 5 | Carnero | 2 | Dos puños separados, pulgares arriba. |
| 6 | Serpiente | 2 | Solo ambos índices arriba, demás dedos cerrados. |

Mostrá las palmas hacia la cámara. Nunca superpongas o entrelaces las manos.
Para una mano, podés usar cualquiera y mantené la otra fuera del encuadre.
Para Buey, izquierda/derecha son tus manos físicas, aunque la vista esté espejada.
«Ninguno» se graba con una o dos manos en posturas ajenas a los seis sellos.

Los JSON anteriores y el modelo v1 no son compatibles. Conservá los archivos como
respaldo: no se borran ni se convierten automáticamente. Grabá un conjunto nuevo
v2 y entrená de nuevo. Los nuevos archivos se llaman `sellos-puntos-v2.json`.

## Sin cámara

1. Presioná 1–6. Deben confirmarse los seis sellos con origen «teclado».
2. Escribí números en el alias del participante: no deben generar sellos.
3. Comprobá que la cámara no se solicita hasta pulsar **Activar cámara**.

## Cámara y grabación (requiere una persona)

1. Activá la cámara y autorizá el permiso. Verificá vista espejada y contador de manos.
2. Apagala: la vista debe detenerse y el indicador de Chrome debe liberar la cámara.
3. Probá denegar el permiso y recuperarte habilitándolo en Chrome.
4. Elegí un alias y una etiqueta. Pulsá **Iniciar toma**, mostrá la cantidad de manos indicada y luego **Detener toma**. Si la cantidad no coincide, la toma espera y explica por qué.
5. Repetí para los seis sellos y para «Ninguno», mostrando posturas diferentes y transiciones. El grabador admite una o dos manos según la etiqueta y captura hasta 10 muestras/segundo.
6. Objetivo: 300 muestras por clase y persona, en tomas variadas. Recomendado: al menos tres personas.
7. Exportá JSON antes de recargar o cerrar. Las muestras permanecen en memoria hasta exportarlas; el archivo solo contiene características de puntos y metadatos, sin imágenes.

## Entrenamiento y evaluación

1. Importá los JSON de las personas (los identificadores repetidos se deduplican).
2. Reservá una persona completa para evaluación. No debe haber muestras suyas bajo otro alias en entrenamiento.
3. Entrená. El mínimo técnico es 10 muestras por clase en ambos conjuntos; no sustituye la meta de 300.
4. Revisá el porcentaje por sello en la persona excluida: meta ≥90 % en cada sello. Las predicciones con confianza ≤0,85 cuentan como fallo.
5. El modelo se guarda en IndexedDB del navegador. Recargá, activá la cámara y comprobá que se recupera. Borrar los datos del sitio elimina el modelo.
6. No optimices repetidamente usando la persona de evaluación: si ajustás posturas o parámetros con sus resultados, reservá una nueva persona para la evaluación final.

Comprobaciones específicas de v2: Tigre debe sumar muestras con una mano; con dos
debe esperar. Buey debe esperar si solo aparece una mano. Importar un JSON v1 debe
mostrar «catálogo anterior» sin modificar el conjunto actual. Si faltan muestras,
el mensaje de entrenamiento debe indicar conjunto, participante, clase y cantidad.

## Metas en vivo (no verificadas por el agente)

- Latencia: medí desde que la postura queda formada hasta la confirmación visible, en ensayos repetidos por sello; objetivo <300 ms. El número «detección e inferencia» excluye adquisición, espera de estabilidad y presentación, y no acredita esta meta.
- Falsas activaciones: durante 5 minutos mové las manos sin realizar sellos válidos; contá confirmaciones con origen «cámara». Dividí por 5; meta <1 por minuto.
- Anotá equipo, iluminación, distancia, sello, cantidad de intentos, aciertos y tiempos. No guardes video mediante el juego.

La fase permanece abierta hasta contar con esta evidencia. El laboratorio no incluye combate ni lanzamiento de jutsus (fase 2).
