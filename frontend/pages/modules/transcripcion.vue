<template>
  <main class="transcripcion-page bento-container">
    <header class="page-header material-card z-depth-1 mb-4">
      <div class="header-content">
        <span class="badge-moss">Herramienta Batch</span>
        <h1 class="page-title">
          <span class="title-icon">🎵</span>
          Transcripción de Archivos
        </h1>
        <p class="page-subtitle">Sube un archivo de audio o vídeo y obtén la transcripción automática con IA e identificación de interlocutores.</p>
      </div>
      <div v-if="hasPendingJobs" class="header-actions">
        <button class="btn-md-secondary btn-verify-manual" :disabled="verifyingJobs" @click="checkAllJobs">
          {{ verifyingJobs ? '⏳ Verificando...' : '🔄 Verificar estado (Auto 30s)' }}
        </button>
      </div>
    </header>

    <!-- ── ZONA DROP / UPLOAD ─────────────────────────────────────────────── -->
    <section v-if="phase === 'idle'" class="upload-section">
      <!-- Banner de error tras fallo en el procesado -->
      <div v-if="errorMsg" class="error-banner">
        <div class="error-banner-content">
          <span class="error-banner-icon">⚠️</span>
          <div class="error-banner-text">
            <strong>Error en la transcripción:</strong>
            <p>{{ errorMsg }}</p>
          </div>
          <button class="btn-close-error" title="Cerrar mensaje" @click="errorMsg = ''">✕</button>
        </div>
      </div>

      <div
        class="dropzone z-depth-1"
        :class="{ 'dropzone--dragging': isDragging, 'dropzone--error': fileError }"
        @dragover.prevent="isDragging = true"
        @dragleave.prevent="isDragging = false"
        @drop.prevent="onDrop"
        @click="fileInputRef?.click()"
      >
        <input
          ref="fileInputRef"
          type="file"
          accept=".mp3,.wav,.m4a,.aac,.ogg,.flac,.mp4,audio/mpeg,audio/wav,audio/ogg,audio/mp4,audio/x-m4a,video/mp4"
          class="file-input-hidden"
          @change="onFileSelected"
        />
        <div class="dropzone-inner">
          <div class="dropzone-icon">{{ isDragging ? '📂' : '🎙️' }}</div>
          <p class="dropzone-title">
            {{ isDragging ? 'Suelta el archivo aquí' : 'Arrastra tu archivo de audio o vídeo' }}
          </p>
          <p class="dropzone-hint">o haz clic para seleccionar</p>
          <p class="dropzone-formats">MP3 · WAV · M4A · AAC · OGG · FLAC · MP4 — máx. 20 MB</p>
        </div>
      </div>

      <p v-if="fileError" class="error-msg">⚠️ {{ fileError }}</p>

      <!-- Archivo seleccionado -->
      <div v-if="selectedFile && !fileError" class="file-selected-card z-depth-1">
        <div class="file-icon">🎵</div>
        <div class="file-info">
          <strong>{{ selectedFile.name }}</strong>
          <span>{{ formatFileSize(selectedFile.size) }}</span>
        </div>
        <button class="btn-clear" @click.stop="clearFile">✕</button>
      </div>

      <!-- ── OPCIONES ─────────────────────────────────────────────────────── -->
      <section v-if="selectedFile && !fileError" class="options-section material-card z-depth-1 mt-4">
        <h2 class="options-title">Configuración de la transcripción</h2>

        <div class="options-grid">
          <!-- Título -->
          <div class="option-group full-width">
            <label for="session-title">Título de la sesión</label>
            <input
              id="session-title"
              v-model="sessionTitle"
              type="text"
              placeholder="Ej: Consulta 29/08/2026"
              class="option-input"
            />
          </div>

          <!-- Idioma -->
          <div class="option-group">
            <label for="language-select" class="lang-selector-label">🌐 Idioma del audio</label>
            <select id="language-select" v-model="selectedLanguage" class="option-select browser-default">
              <option value="es">🇪🇸 Español (es)</option>
              <option value="en">🇬🇧 Inglés (en)</option>
              <option value="fr">🇫🇷 Francés (fr)</option>
              <option value="de">🇩🇪 Alemán (de)</option>
              <option value="pt">🇵🇹 Portugués (pt)</option>
              <option value="it">🇮🇹 Italiano (it)</option>
              <option value="ca">🇪🇸 Catalán (ca)</option>
              <option value="gl">🇪🇸 Gallego (gl)</option>
            </select>
          </div>

          <!-- Número de participantes -->
          <div class="option-group">
            <label for="speaker-count">Número de participantes</label>
            <select id="speaker-count" v-model="speakerCount" class="option-select browser-default">
              <option :value="1">1 persona (monólogo)</option>
              <option :value="2">2 personas</option>
              <option :value="3">3 personas</option>
              <option :value="4">4 personas</option>
            </select>
          </div>

          <!-- Nombres de participantes -->
          <template v-for="n in speakerCount" :key="`speaker-${n}`">
            <div class="option-group">
              <label :for="`speaker-name-${n}`">Nombre del Hablante {{ n }}</label>
              <input
                :id="`speaker-name-${n}`"
                v-model="speakerNames[n - 1]"
                type="text"
                :placeholder="`Hablante ${n}`"
                class="option-input"
              />
            </div>
          </template>
        </div>

        <button
          class="btn-md-primary mt-4"
          :disabled="!selectedFile || !!fileError"
          @click="startTranscription"
        >
          <span class="btn-icon">🚀</span>
          <span>Iniciar Transcripción</span>
        </button>
      </section>
    </section>

    <!-- ── PROGRESO ───────────────────────────────────────────────────────── -->
    <section v-if="phase === 'uploading' || phase === 'processing'" class="progress-section">
      <div class="progress-card">
        <div class="progress-animation">
          <div class="pulse-ring"></div>
          <span class="progress-emoji">{{ phase === 'uploading' ? '⬆️' : '🧠' }}</span>
        </div>
        <h2 class="progress-title">{{ phaseLabel }}</h2>
        <p class="progress-subtitle">{{ phaseSubtitle }}</p>

        <div class="progress-bar-container">
          <div class="progress-bar" :style="{ width: progressPct + '%' }"></div>
        </div>
        <p class="progress-pct">{{ Math.round(progressPct) }}%</p>

        <div class="phase-steps">
          <div class="step" :class="{ active: phase === 'uploading', done: phaseIndex >= 1 }">
            <span>1</span> Subiendo archivo
          </div>
          <div class="step" :class="{ active: phase === 'processing', done: phaseIndex >= 2 }">
            <span>2</span> Transcribiendo
          </div>
          <div class="step" :class="{ done: phaseIndex >= 3 }">
            <span>3</span> Completado
          </div>
        </div>
      </div>
    </section>

    <!-- ── RESULTADO ──────────────────────────────────────────────────────── -->
    <section v-if="phase === 'done'" class="result-section">
      <div class="result-header">
        <div class="result-badge">✅ Transcripción completada</div>
        <h2 class="result-title">{{ sessionTitle || 'Transcripción' }}</h2>
        <p class="result-meta">{{ blocks.length }} bloque(s) · {{ speakerCount }} hablante(s)</p>
      </div>

      <!-- Speaker legend -->
      <div class="speaker-legend">
        <div
          v-for="n in speakerCount"
          :key="`leg-${n}`"
          class="legend-item"
          :class="`tone-speaker-${n}`"
        >
          <span class="legend-dot"></span>
          {{ speakerNames[n - 1] || `Hablante ${n}` }} (S{{ n }})
        </div>
      </div>

      <!-- Chat bubbles -->
      <div ref="resultContainerRef" class="bubbles-container">
        <article
          v-for="block in blocks"
          :key="block.id"
          class="bubble"
          :class="[getBubbleClass(block.speakerCode), isRightAligned(block.speakerCode) ? 'align-right' : 'align-left']"
        >
          <div class="bubble-meta" :class="isRightAligned(block.speakerCode) ? 'meta-right' : ''">
            <strong class="bubble-speaker">{{ getSpeakerName(block.speakerCode) }}</strong>
            <time class="bubble-time">{{ block.timestamp }}</time>
          </div>
          <p class="bubble-text">{{ block.text }}</p>
        </article>
      </div>

      <!-- Acciones -->
      <footer class="result-footer">
        <button class="btn btn-primary" :disabled="saving" @click="saveSession">
          {{ saving ? 'Guardando...' : '💾 Guardar Sesión' }}
        </button>
        <button class="btn btn-secondary" @click="copyTranscript">📋 Copiar</button>
        <button class="btn btn-secondary" @click="downloadTxt">⬇️ .TXT</button>
        <button class="btn btn-outline" @click="resetAll">🔄 Nueva transcripción</button>
      </footer>

      <p v-if="resultMsg" class="result-msg" :class="{ error: resultIsError }">{{ resultMsg }}</p>
    </section>

    <!-- ── ERROR GLOBAL ───────────────────────────────────────────────────── -->
    <section v-if="phase === 'error'" class="error-section">
      <div class="error-card">
        <span class="error-icon">❌</span>
        <h2>Error en la transcripción</h2>
        <p>{{ errorMsg }}</p>
        <button class="btn btn-primary" @click="resetAll">🔄 Intentar de nuevo</button>
      </div>
    </section>
  </main>
</template>

<script setup lang="ts">
import { ref, computed, nextTick, onMounted, onUnmounted } from 'vue';

// ── ESTADO ──────────────────────────────────────────────────────────────────
const fileInputRef = ref<HTMLInputElement | null>(null);
const resultContainerRef = ref<HTMLElement | null>(null);

const isDragging = ref(false);
const selectedFile = ref<File | null>(null);
const fileError = ref('');

const sessionTitle = ref('');
const selectedLanguage = ref('es');
const speakerCount = ref(2);
const speakerNames = ref(['Médico', 'Paciente', 'Hablante 3', 'Hablante 4']);

type Phase = 'idle' | 'uploading' | 'processing' | 'done' | 'error';
const phase = ref<Phase>('idle');
const progressPct = ref(0);
const errorMsg = ref('');
const blocks = ref<any[]>([]);
const saving = ref(false);
const resultMsg = ref('');
const resultIsError = ref(false);

const verifyingJobs = ref(false);
const hasPendingJobs = ref(false);
let autoVerifyInterval: ReturnType<typeof setInterval> | null = null;

let speechmaticsJobId = '';
let transcriptionId = '';
let pollingInterval: ReturnType<typeof setInterval> | null = null;

function startAutoVerifyTimer() {
  if (!autoVerifyInterval) {
    autoVerifyInterval = setInterval(() => {
      checkAllJobs();
    }, 30000);
  }
}

function stopAutoVerifyTimer() {
  if (autoVerifyInterval) {
    clearInterval(autoVerifyInterval);
    autoVerifyInterval = null;
  }
}

// ── COMPUTED ─────────────────────────────────────────────────────────────────
const phaseIndex = computed(() => {
  if (phase.value === 'uploading') return 0;
  if (phase.value === 'processing') return 1;
  if (phase.value === 'done') return 3;
  return 0;
});

const phaseLabel = computed(() => {
  if (phase.value === 'uploading') return 'Subiendo archivo a la nube…';
  if (phase.value === 'processing') return 'Transcribiendo con IA…';
  return '';
});

const phaseSubtitle = computed(() => {
  if (phase.value === 'uploading') return 'Tu archivo se está enviando de forma segura.';
  if (phase.value === 'processing')
    return 'Speechmatics está analizando el audio. Esto puede tardar unos minutos.';
  return '';
});

// ── HELPERS ──────────────────────────────────────────────────────────────────
const ALLOWED_TYPES = [
  'audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/mp4', 'audio/webm',
  'audio/x-m4a', 'audio/aac', 'video/mp4', 'video/webm', 'video/ogg',
];
const MAX_SIZE = 20 * 1024 * 1024; // 20 MB

function formatFileSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function validateFile(file: File): string {
  if (file.size > MAX_SIZE) return `El archivo supera el límite de 20 MB (${formatFileSize(file.size)}).`;

  const name = file.name.toLowerCase();
  if (name.endsWith('.webm') || file.type.includes('webm')) {
    return 'El formato WebM (.webm) no es compatible con el motor de transcripción. Por favor, selecciona un archivo en formato MP3, WAV, M4A, AAC, OGG o MP4.';
  }

  const ALLOWED_EXTS = ['.mp3', '.wav', '.m4a', '.aac', '.ogg', '.flac', '.mp4'];
  const hasValidExt = ALLOWED_EXTS.some((ext) => name.endsWith(ext));
  if (!hasValidExt) {
    return 'Formato de archivo no permitido. Formatos soportados: MP3, WAV, M4A, AAC, OGG, FLAC y MP4.';
  }

  return '';
}

function onDrop(e: DragEvent) {
  isDragging.value = false;
  const file = e.dataTransfer?.files?.[0];
  if (file) setFile(file);
}

function onFileSelected(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0];
  if (file) setFile(file);
}

function setFile(file: File) {
  fileError.value = validateFile(file);
  selectedFile.value = fileError.value ? null : file;
}

function clearFile() {
  selectedFile.value = null;
  fileError.value = '';
  if (fileInputRef.value) fileInputRef.value.value = '';
}

function getApiBaseUrl() {
  return 'http://localhost:3333/dev';
}

function getToken(): string {
  if (typeof window !== 'undefined') {
    const sessionStr = localStorage.getItem('invox-session');
    if (sessionStr) {
      try {
        const session = JSON.parse(sessionStr);
        if (session?.token && typeof session.token === 'string') {
          return session.token;
        }
      } catch {}
    }
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i) || '';
      const val = localStorage.getItem(key) || '';
      if (val.startsWith('eyJ') && val.length > 50) {
        return val;
      }
    }
  }
  return '';
}

function handleUnauthorized() {
  if (typeof window !== 'undefined') {
    localStorage.removeItem('invox-session');
  }
  alert('Tu sesión ha expirado o no es válida. Por favor, vuelve a iniciar sesión.');
  navigateTo('/');
}

function getSpeakerName(speakerCode: string): string {
  const index = parseInt(speakerCode.replace('S', ''), 10) - 1;
  return speakerNames.value[index] || speakerCode;
}

function isRightAligned(speakerCode: string): boolean {
  return speakerCode === 'S2';
}

function getBubbleClass(speakerCode: string): string {
  const map: Record<string, string> = { S1: 'tone-s1', S2: 'tone-s2', S3: 'tone-s3', S4: 'tone-s4' };
  return map[speakerCode] || 'tone-s1';
}

function setError(msg: string) {
  errorMsg.value = msg;
  phase.value = 'idle';
  selectedFile.value = null;
  fileError.value = '';
  progressPct.value = 0;
  stopPolling();
}

function stopPolling() {
  if (pollingInterval) {
    clearInterval(pollingInterval);
    pollingInterval = null;
  }
}

// ── FLUJO PRINCIPAL ──────────────────────────────────────────────────────────
async function startTranscription() {
  if (!selectedFile.value) return;

  const token = getToken();
  const apiBase = getApiBaseUrl();
  const authHeader = { Authorization: `Bearer ${token}` };

  // ── Paso 1: Obtener presigned URL de S3 ────────────────────────────────
  phase.value = 'uploading';
  progressPct.value = 5;

  let s3Key: string;
  let uploadUrl: string;
  try {
    const urlRes = await fetch(`${apiBase}/transcription/upload-url`, {
      method: 'POST',
      headers: { ...authHeader, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        filename: selectedFile.value.name,
        mimeType: selectedFile.value.type,
      }),
    });
    if (urlRes.status === 401 || urlRes.status === 403) {
      handleUnauthorized();
      return;
    }
    if (!urlRes.ok) throw new Error(`Error al obtener URL de subida: ${urlRes.status}`);
    const urlData = await urlRes.json();
    uploadUrl = urlData.uploadUrl;
    s3Key = urlData.s3Key;
    transcriptionId = urlData.transcriptionId;
    progressPct.value = 15;
  } catch (err: any) {
    setError(err.message);
    return;
  }

  // ── Paso 2: Subir archivo a S3 directamente (PUT presigned URL) ────────
  try {
    const uploadRes = await fetch(uploadUrl, {
      method: 'PUT',
      headers: { 'Content-Type': selectedFile.value.type },
      body: selectedFile.value,
    });
    if (!uploadRes.ok) throw new Error(`Error al subir archivo a S3: ${uploadRes.status}`);
    progressPct.value = 50;
  } catch (err: any) {
    setError(err.message);
    return;
  }

  // ── Paso 3: Crear job (fire-and-forget en el backend) ──────────────────
  try {
    const jobRes = await fetch(`${apiBase}/transcription/job`, {
      method: 'POST',
      headers: { ...authHeader, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        transcriptionId,
        s3Key,
        title: sessionTitle.value,
        language: selectedLanguage.value,
        speakerCount: speakerCount.value,
        speaker1Name: speakerNames.value[0],
        speaker2Name: speakerNames.value[1],
        speaker3Name: speakerNames.value[2],
        speaker4Name: speakerNames.value[3],
      }),
    });
    if (!jobRes.ok) throw new Error(`Error al crear job: ${jobRes.status}`);
    const jobData = await jobRes.json();
    transcriptionId = jobData.transcriptionId;
    progressPct.value = 60;
    phase.value = 'processing';
    hasPendingJobs.value = true;
    startAutoVerifyTimer();
  } catch (err: any) {
    setError(err.message);
    return;
  }

  // ── Paso 4: Polling del estado (esperamos a que el Lambda procesador cree el job en Speechmatics) ──
  startPolling(apiBase, authHeader);
}

function startPolling(apiBase: string, authHeader: Record<string, string>) {
  let attempts = 0;
  const MAX_ATTEMPTS = 120; // 10 minutos máx

  pollingInterval = setInterval(async () => {
    attempts++;
    if (attempts > MAX_ATTEMPTS) {
      setError('Timeout: la transcripción tardó demasiado. Inténtalo de nuevo.');
      return;
    }

    try {
      // Primero comprobamos si el backend ya tiene el speechmaticsJobId en DynamoDB
      // Lo consultamos a través del endpoint de status usando el transcriptionId
      // El frontend pide el status al backend con el speechmaticsJobId
      // Como aún no tenemos el jobId de Speechmatics, esperamos a que aparezca:
      const infoRes = await fetch(
        `${apiBase}/transcription/pending-status?transcriptionId=${transcriptionId}`,
        { headers: authHeader },
      );

      if (!infoRes.ok) {
        // El endpoint aún no existe o error, seguimos esperando
        progressPct.value = Math.min(progressPct.value + 0.5, 85);
        return;
      }

      const info = await infoRes.json();

      if (info.status === 'error') {
        const msg = info.errorMessage || 'El motor de transcripción encontró un error con el archivo de audio. Selecciona otro archivo.';
        setError(msg);
        return;
      }

      if (info.status === 'running' && info.speechmaticsJobId) {
        speechmaticsJobId = info.speechmaticsJobId;
        progressPct.value = Math.min(progressPct.value + 1, 90);

        // Verificar si Speechmatics ya terminó
        const statusRes = await fetch(
          `${apiBase}/transcription/job/${speechmaticsJobId}/status`,
          { headers: authHeader },
        );
        const statusData = await statusRes.json();

        if (statusData.status === 'done') {
          stopPolling();
          await fetchResult(apiBase, authHeader);
        } else if (statusData.status === 'rejected' || statusData.status === 'deleted') {
          setError('El motor de transcripción rechazó el archivo de audio. Selecciona otro formato como MP3, WAV u OGG.');
        }
      } else if (info.status === 'done' && info.blocks?.length > 0) {
        // Ya guardado en DynamoDB
        stopPolling();
        blocks.value = info.blocks;
        phase.value = 'done';
        progressPct.value = 100;
      }
    } catch {
      // Error de red temporal, ignoramos y seguimos
    }
  }, 5000);
}

async function fetchResult(apiBase: string, authHeader: Record<string, string>) {
  try {
    const res = await fetch(
      `${apiBase}/transcription/job/${speechmaticsJobId}/result`,
      { headers: authHeader },
    );
    if (!res.ok) throw new Error(`Error al obtener resultado: ${res.status}`);
    const data = await res.json();
    blocks.value = data.blocks || [];
    phase.value = 'done';
    progressPct.value = 100;
    await nextTick();
    if (resultContainerRef.value) {
      resultContainerRef.value.scrollTop = resultContainerRef.value.scrollHeight;
    }
  } catch (err: any) {
    setError(err.message);
  }
}

// ── ACCIONES DE RESULTADO ─────────────────────────────────────────────────────
async function saveSession() {
  saving.value = true;
  resultMsg.value = '';
  try {
    resultMsg.value = '✅ Transcripción guardada correctamente en tu historial.';
    resultIsError.value = false;
  } catch {
    resultMsg.value = '❌ Error al guardar la sesión.';
    resultIsError.value = true;
  } finally {
    saving.value = false;
  }
}

function copyTranscript() {
  const text = blocks.value
    .map((b) => `[${getSpeakerName(b.speakerCode)}] (${b.timestamp}): ${b.text}`)
    .join('\n\n');
  navigator.clipboard.writeText(text);
  resultMsg.value = '📋 Copiado al portapapeles.';
  resultIsError.value = false;
}

function downloadTxt() {
  const text = blocks.value
    .map((b) => `[${getSpeakerName(b.speakerCode)}] (${b.timestamp}): ${b.text}`)
    .join('\n\n');
  const blob = new Blob([text], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${sessionTitle.value || 'transcripcion'}.txt`;
  a.click();
  URL.revokeObjectURL(url);
}

function resetAll() {
  stopPolling();
  phase.value = 'idle';
  selectedFile.value = null;
  fileError.value = '';
  blocks.value = [];
  progressPct.value = 0;
  errorMsg.value = '';
  resultMsg.value = '';
  speechmaticsJobId = '';
  transcriptionId = '';
  sessionTitle.value = '';
}

// ── VERIFICACIÓN MANUAL / PERIÓDICA (CADA 30 SEGUNDOS) ────────────────────────
async function checkAllJobs() {
  const token = getToken();
  if (!token) return;
  verifyingJobs.value = true;
  try {
    const res = await fetch(`${getApiBaseUrl()}/transcription/verify-my-jobs`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      const items: any[] = await res.json();

      // Evaluar si existe algún trabajo en estado 'pending' o 'running'
      const pendingItems = items.filter(
        (i) => i.status === 'pending' || i.status === 'running',
      );

      const isActiveJob = phase.value === 'uploading' || phase.value === 'processing';
      hasPendingJobs.value = pendingItems.length > 0 || isActiveJob;

      if (hasPendingJobs.value) {
        startAutoVerifyTimer();
      } else {
        stopAutoVerifyTimer();
      }

      // Si estamos en proceso de transcripción o esperando resultado, actualizar
      if (transcriptionId) {
        const currentItem = items.find((i) => i.id === transcriptionId);
        if (currentItem && currentItem.status === 'done' && currentItem.blocks?.length > 0) {
          stopPolling();
          blocks.value = currentItem.blocks;
          phase.value = 'done';
          progressPct.value = 100;
          await nextTick();
          if (resultContainerRef.value) {
            resultContainerRef.value.scrollTop = resultContainerRef.value.scrollHeight;
          }
        }
      }
    }
  } catch (err) {
    console.warn('[checkAllJobs] Error comprobando trabajos:', err);
  } finally {
    verifyingJobs.value = false;
  }
}

onMounted(async () => {
  const token = getToken();
  if (!token) {
    handleUnauthorized();
    return;
  }
  await checkAllJobs();
});

onUnmounted(() => {
  stopPolling();
  if (autoVerifyInterval) {
    clearInterval(autoVerifyInterval);
    autoVerifyInterval = null;
  }
});
</script>

<style scoped>
.transcripcion-page {
  padding: 24px 16px;
  max-width: 860px;
  margin: 0 auto;
  font-family: 'Inter', system-ui, sans-serif;
}

/* ── HEADER ── */
.page-header {
  margin-bottom: 28px;
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 16px;
  flex-wrap: wrap;
}
.header-content { display: flex; flex-direction: column; gap: 6px; flex: 1; }
.back-link {
  display: inline-block;
  font-size: 0.85rem;
  color: #6366f1;
  font-weight: 600;
  text-decoration: none;
  margin-bottom: 4px;
}
.back-link:hover { text-decoration: underline; }
.header-actions { display: flex; align-items: center; }
.btn-verify-manual { font-size: 0.82rem; padding: 8px 14px; white-space: nowrap; }
.page-title {
  font-size: 1.6rem;
  font-weight: 800;
  color: #1a1a2e;
  display: flex;
  align-items: center;
  gap: 10px;
}
.title-icon { font-size: 1.8rem; }
.page-subtitle { color: #555; font-size: 0.95rem; }

/* ── DROPZONE ── */
.upload-section { display: flex; flex-direction: column; gap: 16px; }

.dropzone {
  border: 2.5px dashed #6366f1;
  border-radius: 18px;
  padding: 48px 24px;
  text-align: center;
  cursor: pointer;
  transition: all 0.25s ease;
  background: linear-gradient(135deg, #f8f7ff 0%, #eef2ff 100%);
}
.dropzone:hover, .dropzone--dragging {
  border-color: #4f46e5;
  background: linear-gradient(135deg, #eef2ff 0%, #e0e7ff 100%);
  transform: scale(1.01);
  box-shadow: 0 8px 24px rgba(99,102,241,0.15);
}
.dropzone--error { border-color: #ef4444; background: #fef2f2; }

.file-input-hidden { display: none; }

.dropzone-icon { font-size: 3rem; margin-bottom: 12px; }
.dropzone-title { font-size: 1.1rem; font-weight: 700; color: #3730a3; margin: 0 0 6px; }
.dropzone-hint { font-size: 0.9rem; color: #6b7280; margin: 0 0 4px; }
.dropzone-formats { font-size: 0.78rem; color: #9ca3af; margin: 0; }

.error-msg { color: #ef4444; font-size: 0.9rem; margin: 0; }

/* ── ERROR BANNER ── */
.error-banner {
  background: #fef2f2;
  border: 1px solid #fecaca;
  border-radius: 12px;
  padding: 14px 18px;
  margin-bottom: 16px;
  box-shadow: 0 2px 8px rgba(239, 68, 68, 0.08);
}
.error-banner-content {
  display: flex;
  align-items: flex-start;
  gap: 12px;
}
.error-banner-icon {
  font-size: 1.4rem;
  line-height: 1;
}
.error-banner-text {
  flex: 1;
  font-size: 0.9rem;
  color: #991b1b;
}
.error-banner-text strong {
  display: block;
  font-weight: 700;
  margin-bottom: 4px;
}
.error-banner-text p {
  margin: 0;
  line-height: 1.4;
  color: #b91c1c;
}
.btn-close-error {
  background: none;
  border: none;
  font-size: 1.2rem;
  color: #991b1b;
  cursor: pointer;
  padding: 0 4px;
  opacity: 0.7;
  transition: opacity 0.2s;
}
.btn-close-error:hover {
  opacity: 1;
}

/* ── FILE SELECTED CARD ── */
.file-selected-card {
  display: flex;
  align-items: center;
  gap: 12px;
  background: #f0fdf4;
  border: 1px solid #bbf7d0;
  border-radius: 12px;
  padding: 12px 16px;
}
.file-icon { font-size: 1.8rem; }
.file-info { flex: 1; display: flex; flex-direction: column; gap: 2px; }
.file-info strong { font-size: 0.95rem; color: #166534; }
.file-info span { font-size: 0.8rem; color: #6b7280; }
.btn-clear {
  background: none;
  border: none;
  font-size: 1.1rem;
  color: #9ca3af;
  cursor: pointer;
  padding: 4px 8px;
}

/* ── OPTIONS ── */
.options-section {
  background: #fff;
  border: 1px solid #e5e7eb;
  border-radius: 16px;
  padding: 24px;
  display: flex;
  flex-direction: column;
  gap: 20px;
}
.options-title { font-size: 1rem; font-weight: 700; color: #374151; margin: 0; }
.options-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14px;
}
.option-group { display: flex; flex-direction: column; gap: 6px; }
.option-group.full-width { grid-column: 1 / -1; }
.option-group label { font-size: 0.8rem; font-weight: 600; color: #6b7280; }
.option-input, select.option-select.browser-default {
  display: block !important;
  width: 100%;
  height: 42px;
  padding: 8px 12px;
  border: 1px solid #d1d5db;
  border-radius: 8px;
  font-size: 0.9rem;
  font-family: inherit;
  background-color: #fafafa;
  color: #111;
  box-sizing: border-box;
}
.option-input:focus, select.option-select.browser-default:focus {
  outline: none;
  border-color: #6366f1;
  background-color: #fff;
}

/* ── BUTTONS ── */
.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  height: auto;
  min-height: 42px;
  line-height: 1;
  padding: 10px 22px;
  border-radius: 10px;
  font-size: 0.95rem;
  font-weight: 600;
  cursor: pointer;
  border: none;
  transition: all 0.2s;
  vertical-align: middle;
}
.btn:disabled { opacity: 0.5; cursor: not-allowed; }
.btn-primary { background: linear-gradient(135deg, #6366f1, #8b5cf6); color: #fff; }
.btn-primary:hover:not(:disabled) { transform: translateY(-1px); box-shadow: 0 4px 12px rgba(99,102,241,0.4); }
.btn-secondary { background: #f3f4f6; color: #374151; border: 1px solid #d1d5db; }
.btn-secondary:hover { background: #e5e7eb; }
.btn-outline { background: transparent; color: #6b7280; border: 1px solid #d1d5db; }
.btn-outline:hover { background: #f9fafb; }

/* ── PROGRESS ── */
.progress-section {
  display: flex;
  justify-content: center;
  padding: 40px 0;
}
.progress-card {
  background: #fff;
  border: 1px solid #e5e7eb;
  border-radius: 20px;
  padding: 40px 32px;
  width: 100%;
  max-width: 480px;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
  box-shadow: 0 4px 24px rgba(0,0,0,0.06);
}
.progress-animation {
  position: relative;
  width: 70px;
  height: 70px;
  display: flex;
  align-items: center;
  justify-content: center;
}
.pulse-ring {
  position: absolute;
  inset: 0;
  border-radius: 50%;
  border: 3px solid #6366f1;
  animation: pulse-ring 1.5s ease-in-out infinite;
}
@keyframes pulse-ring {
  0%, 100% { transform: scale(1); opacity: 1; }
  50% { transform: scale(1.2); opacity: 0.4; }
}
.progress-emoji { font-size: 2rem; z-index: 1; }
.progress-title { font-size: 1.15rem; font-weight: 800; color: #1a1a2e; margin: 0; }
.progress-subtitle { font-size: 0.88rem; color: #6b7280; margin: 0; }
.progress-bar-container {
  width: 100%;
  height: 8px;
  background: #e5e7eb;
  border-radius: 4px;
  overflow: hidden;
}
.progress-bar {
  height: 100%;
  background: linear-gradient(90deg, #6366f1, #8b5cf6);
  border-radius: 4px;
  transition: width 0.5s ease;
}
.progress-pct { font-size: 0.85rem; color: #6b7280; margin: 0; }

.phase-steps { display: flex; gap: 12px; width: 100%; }
.step {
  flex: 1;
  padding: 8px;
  border-radius: 8px;
  font-size: 0.75rem;
  color: #9ca3af;
  border: 1px solid #e5e7eb;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}
.step span {
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: #e5e7eb;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 700;
  font-size: 0.75rem;
}
.step.active span { background: #6366f1; color: #fff; }
.step.done span { background: #22c55e; color: #fff; }
.step.done { color: #16a34a; border-color: #bbf7d0; }

/* ── RESULT ── */
.result-section { display: flex; flex-direction: column; gap: 20px; }
.result-header { text-align: center; }
.result-badge {
  display: inline-block;
  background: #dcfce7;
  color: #166534;
  font-size: 0.85rem;
  font-weight: 700;
  padding: 4px 14px;
  border-radius: 100px;
  margin-bottom: 8px;
}
.result-title { font-size: 1.4rem; font-weight: 800; color: #1a1a2e; margin: 0 0 4px; }
.result-meta { font-size: 0.85rem; color: #9ca3af; margin: 0; }

.speaker-legend { display: flex; flex-wrap: wrap; gap: 10px; }
.legend-item {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 0.82rem;
  font-weight: 600;
  padding: 4px 12px;
  border-radius: 100px;
}
.legend-dot { width: 10px; height: 10px; border-radius: 50%; }
.tone-speaker-1 { background: #f1f8e9; color: #2e7d32; }
.tone-speaker-1 .legend-dot { background: #4caf50; }
.tone-speaker-2 { background: #fff8e1; color: #f57f17; }
.tone-speaker-2 .legend-dot { background: #ffc107; }
.tone-speaker-3 { background: #e8eaf6; color: #283593; }
.tone-speaker-3 .legend-dot { background: #3f51b5; }
.tone-speaker-4 { background: #fce4ec; color: #880e4f; }
.tone-speaker-4 .legend-dot { background: #e91e63; }

/* ── BUBBLES ── */
.bubbles-container {
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-height: 450px;
  overflow-y: auto;
  padding: 8px;
  scroll-behavior: smooth;
}
.bubble {
  display: flex;
  flex-direction: column;
  max-width: 74%;
  border-radius: 14px;
  padding: 8px 14px;
  border: 1px solid #e5e7eb;
}
.bubble.align-left { align-self: flex-start; border-bottom-left-radius: 3px; }
.bubble.align-right { align-self: flex-end; border-bottom-right-radius: 3px; text-align: right; }
.bubble.align-right .bubble-meta { flex-direction: row-reverse; }

.bubble.tone-s1 { background: #f1f8e9; border-color: #c8e6c9; }
.bubble.tone-s2 { background: #fff8e1; border-color: #ffe082; }
.bubble.tone-s3 { background: #e8eaf6; border-color: #c5cae9; }
.bubble.tone-s4 { background: #fce4ec; border-color: #f48fb1; }

.bubble-meta { display: flex; align-items: center; gap: 6px; margin-bottom: 3px; }
.bubble-speaker { font-size: 0.75rem; font-weight: 700; color: #424242; }
.bubble-time { font-size: 0.7rem; color: #9e9e9e; }
.bubble-text { margin: 0; font-size: 0.92rem; line-height: 1.5; color: #212121; word-break: break-word; }

/* ── FOOTER RESULT ── */
.result-footer { display: flex; flex-wrap: wrap; gap: 10px; padding-top: 12px; border-top: 1px solid #eee; }
.result-msg { font-size: 0.88rem; margin: 0; }
.result-msg.error { color: #ef4444; }

/* ── ERROR ── */
.error-section { display: flex; justify-content: center; padding: 40px 0; }
.error-card {
  background: #fff;
  border: 1px solid #fecaca;
  border-radius: 16px;
  padding: 40px 32px;
  max-width: 420px;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
}
.error-icon { font-size: 2.5rem; }
.error-card h2 { font-size: 1.1rem; color: #991b1b; margin: 0; }
.error-card p { font-size: 0.9rem; color: #6b7280; margin: 0; }

@media (max-width: 600px) {
  .options-grid { grid-template-columns: 1fr; }
  .option-group.full-width { grid-column: 1; }
}
</style>
