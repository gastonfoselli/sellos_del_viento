import { sealDefinitions, getSealDefinition, isGestureLabel, GESTURE_SCHEMA } from '../jutsu/seal-catalog';
import type { SealId } from '../jutsu/seal-catalog';
import { CameraPipeline } from '../vision/camera-pipeline';
import { GestureStabilityFilter } from '../vision/stability-filter';
import { labels, parseDataset, acceptsHandCount } from '../vision/dataset';
import type { GestureSample } from '../vision/types';

export function createGestureLab(root: HTMLElement): () => void {
  document.body.classList.add('lab-page');
  root.innerHTML = `<main class="lab-shell">
    <header><p class="eyebrow">Fase 1 · Laboratorio de gestos</p><h1>Sellos del Viento</h1>
    <p>Practicá con las teclas 1–6 o prepará el reconocimiento con tus manos.</p><a href="?">Ver campo de prueba gráfico</a></header>
    <p role="note">Catálogo v2: manos separadas. Hay sellos de una mano y de dos. Necesitás grabar muestras nuevas y volver a entrenar; los archivos y modelos anteriores no se usan ni se borran.</p>
    <section class="lab-panel"><h2>1. Cámara y reconocimiento</h2>
    <p>El video se procesa en tu equipo. Solo se conservan puntos cuando activás el grabador. No se pide micrófono.</p>
    <video muted playsinline aria-label="Vista local de la cámara"></video>
    <div class="lab-actions"><button id="start-camera">Activar cámara</button><button id="stop-camera" disabled>Apagar cámara</button></div>
    <p id="camera-status" role="status">Cámara apagada</p><p id="camera-error" role="alert"></p>
    <dl><dt>Manos visibles (máximo 2)</dt><dd id="hands">0</dd><dt>Detección e inferencia</dt><dd id="processing">—</dd></dl>
    <p id="prediction">Sin modelo entrenado</p><p id="accepted" role="status">Esperando un sello</p>
    <div class="seal-grid">${sealDefinitions.map(s => `<button data-seal="${s.id}" title="${s.description}"><kbd>${s.key}</kbd> ${s.name}<small>${s.description}</small></button>`).join('')}</div>
    <p>El teclado es una simulación y no cuenta como evidencia de reconocimiento.</p></section>
    <section class="lab-panel"><h2>2. Grabar puntos</h2>
    <p>Usá un alias por persona (sin nombre real). Cambiá distancia, ángulo e iluminación entre tomas. Meta: 300 muestras por clase y persona, incluyendo «Ninguno».</p>
    <label>Participante <input id="subject" value="persona-1" maxlength="40" pattern="[a-zA-Z0-9_-]+"></label>
    <label>Etiqueta <select id="label">${labels.map(l => `<option value="${l}">${l === 'none' ? 'Ninguno · posturas ajenas a los sellos' : getSealDefinition(l).name}</option>`).join('')}</select></label>
    <p id="pose-guide"></p><p>En los sellos de una mano podés usar cualquiera: mantené la otra fuera de cámara. En Buey, izquierda y derecha se refieren a tus manos, aunque la vista esté espejada.</p>
    <div class="lab-actions"><button id="record" disabled>Iniciar toma</button><button id="export">Exportar puntos JSON</button></div>
    <label>Importar puntos JSON <input id="import" type="file" accept="application/json,.json"></label>
    <p id="record-status" role="status">No se están grabando puntos.</p><p id="counts"></p>
    </section><section class="lab-panel"><h2>3. Entrenar y evaluar</h2>
    <label>Participante reservado para evaluación <select id="holdout"></select></label>
    <button id="train">Entrenar modelo local</button><p id="training-status" role="status">Necesitás muestras de al menos dos personas, de las siete clases.</p>
    <pre id="report"></pre><p>La aprobación requiere además medir menos de 300 ms desde el gesto hasta su confirmación y menos de una activación falsa por minuto con cámara real. El tiempo de procesamiento mostrado arriba no incluye toda esa latencia.</p>
    </section></main>`;
  const el = <T extends HTMLElement>(id: string): T => {
    const found = root.querySelector<T>(`#${id}`); if (!found) throw new Error(`Falta ${id}`); return found;
  };
  const status = (id: string, value: string) => { el(id).textContent = value; };
  const updatePose = () => {
    const label = el<HTMLSelectElement>('label').value;
    if (!isGestureLabel(label)) return;
    status('pose-guide', label === 'none' ? 'Una o dos manos visibles con posturas que no sean sellos. Grabá ejemplos de ambas cantidades.' : `${getSealDefinition(label).handCount} mano(s). ${getSealDefinition(label).description}`);
  };
  el('label').onchange = updatePose; updatePose();
  const video = root.querySelector('video'); if (!video) throw new Error('Falta video');
  const filter = new GestureStabilityFilter();
  let recording = false;
  let lastRecorded = -Infinity;
  let samples: GestureSample[] = [];
  let training = false;
  let disposed = false;
  const updateCounts = () => {
    status('counts', `${samples.length} muestras en memoria. ${labels.map(l => `${l}: ${samples.filter(s => s.label === l).length}`).join(' · ')}`);
    const select = el<HTMLSelectElement>('holdout');
    const previous = select.value;
    select.replaceChildren(...Array.from(new Set(samples.map(s => s.subjectId))).map(subject => new Option(subject, subject)));
    if (Array.from(select.options).some(o => o.value === previous)) select.value = previous;
  };
  const stopRecording = () => {
    recording = false; el('record').textContent = 'Iniciar toma';
    el<HTMLInputElement>('subject').disabled = false; el<HTMLSelectElement>('label').disabled = false;
    status('record-status', 'Toma detenida. Exportá los puntos antes de cerrar esta página.');
  };
  const accepted = (id: SealId, source: string) => status('accepted', `${getSealDefinition(id).name} confirmado · ${source}`);
  const pipeline = new CameraPipeline(video, {
    onStatus(state, message) {
      status('camera-status', message);
      el<HTMLButtonElement>('start-camera').disabled = state !== 'stopped' || training;
      el<HTMLButtonElement>('stop-camera').disabled = state === 'stopped';
      el<HTMLButtonElement>('record').disabled = state !== 'running';
      if (state === 'stopped') { stopRecording(); filter.reset(); status('hands', '0'); status('prediction', 'Cámara apagada'); }
    },
    onError(message) { status('camera-error', message); },
    onResult(result) {
      status('hands', `${result.frame.hands.length}`);
      status('processing', `${result.processingMs.toFixed(1)} ms`);
      status('prediction', result.prediction ? `${result.prediction.label}: ${(result.prediction.confidence * 100).toFixed(1)} %` : result.features ? 'Sin modelo v2 entrenado' : 'Sin manos válidas');
      const stable = filter.update(result.prediction, result.frame.timestampMs);
      if (stable) accepted(stable.sealId, 'cámara');
      if (recording) {
        const selected = el<HTMLSelectElement>('label').value;
        if (isGestureLabel(selected)) status('record-status', result.features && acceptsHandCount(selected, result.frame.hands.length) ? 'Grabando puntos · hasta 10 muestras por segundo.' : `Toma en espera: ${selected === 'none' ? 'mostrá una o dos manos' : `este sello necesita ${getSealDefinition(selected).handCount} mano(s) visibles`}.`);
      }
      if (recording && result.features && result.frame.timestampMs - lastRecorded >= 100 && samples.length < 30000) {
        const label = el<HTMLSelectElement>('label').value;
        if (!isGestureLabel(label) || !acceptsHandCount(label, result.frame.hands.length)) return;
        samples.push({ schema: GESTURE_SCHEMA, id: crypto.randomUUID(), subjectId: el<HTMLInputElement>('subject').value, label, features: result.features, recordedAt: new Date().toISOString() });
        lastRecorded = result.frame.timestampMs; updateCounts();
      }
    },
  });
  el('start-camera').onclick = () => { status('camera-error', ''); void pipeline.start(); };
  el('stop-camera').onclick = () => pipeline.stop();
  el('record').onclick = () => {
    if (recording) { stopRecording(); return; }
    if (!/^[a-zA-Z0-9_-]{1,40}$/.test(el<HTMLInputElement>('subject').value)) { status('record-status', 'Usá un alias de 1–40 letras, números, guiones o guiones bajos.'); return; }
    recording = true; el('record').textContent = 'Detener toma';
    el<HTMLInputElement>('subject').disabled = true; el<HTMLSelectElement>('label').disabled = true;
    status('record-status', 'Preparando toma: mostrá la cantidad de manos indicada para el sello.');
  };
  el('export').onclick = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(samples)], { type: 'application/json' }));
    const link = document.createElement('a'); link.href = url; link.download = 'sellos-puntos-v2.json'; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  el<HTMLInputElement>('import').onchange = async event => {
    const input = event.target as HTMLInputElement; const file = input.files?.[0]; if (!file) return;
    try {
      if (file.size > 60_000_000) throw new Error('El archivo supera 60 MB.');
      const incoming = parseDataset(JSON.parse(await file.text()) as unknown);
      const merged = new Map(samples.map(s => [s.id, s])); incoming.forEach(s => merged.set(s.id, s));
      samples = parseDataset(Array.from(merged.values())); updateCounts(); status('record-status', 'Puntos importados localmente.');
    } catch (error: unknown) { status('record-status', error instanceof Error ? error.message : 'No se pudo importar.'); }
    input.value = '';
  };
  el('train').onclick = async () => {
    training = true; pipeline.stop(); el<HTMLButtonElement>('train').disabled = true;
    try {
      const { trainClassifier } = await import('../vision/classifier');
      const report = await trainClassifier(samples, el<HTMLSelectElement>('holdout').value, epoch => status('training-status', `Entrenando: época ${epoch} / 50`));
      if (disposed) return;
      pipeline.reloadClassifier();
      status('report', report.map(r => `${r.label}: ${r.correct}/${r.total} · ${(r.accuracy * 100).toFixed(1)} %`).join('\n'));
      status('training-status', 'Modelo guardado localmente. Activá la cámara para probarlo.');
    } catch (error: unknown) { status('training-status', error instanceof Error ? error.message : 'Falló el entrenamiento.'); }
    finally { training = false; el<HTMLButtonElement>('train').disabled = false; el<HTMLButtonElement>('start-camera').disabled = false; }
  };
  const onKey = (event: KeyboardEvent) => {
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey || (event.target instanceof HTMLElement && event.target.matches('input,select,textarea,[contenteditable]'))) return;
    const seal = sealDefinitions.find(s => s.key === event.key); if (seal) accepted(seal.id, 'teclado');
  };
  root.querySelectorAll<HTMLButtonElement>('[data-seal]').forEach(button => {
    button.onclick = () => { const id = button.dataset.seal; if (id && isGestureLabel(id) && id !== 'none') accepted(id, 'teclado'); };
  });
  const onHidden = () => { if (document.hidden) pipeline.stop(); };
  document.addEventListener('visibilitychange', onHidden);
  window.addEventListener('keydown', onKey); updateCounts();
  return () => { disposed = true; pipeline.dispose(); window.removeEventListener('keydown', onKey); document.removeEventListener('visibilitychange', onHidden); };
}
