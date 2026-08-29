<template>
  <main class="historial-page bento-container">
    <!-- ── CABECERA ───────────────────────────────────────────────────────── -->
    <header class="page-header material-card z-depth-1 mb-4">
      <div class="header-content">
        <span class="badge-moss">Registro Central</span>
        <h1 class="page-title">
          <span class="title-icon">📂</span>
          Historial de Sesiones
        </h1>
        <p class="page-subtitle">
          Consulta tu historial completo de dictados en tiempo real y transcripciones de archivos. Descarga transcripciones en texto o audios de S3.
        </p>
      </div>
      <div class="header-actions">
        <button class="btn-md-secondary" :disabled="loading" @click="fetchHistory">
          {{ loading ? '⏳ Cargando...' : '🔄 Actualizar' }}
        </button>
        <button class="btn-md-danger" :disabled="loading || items.length === 0" @click="clearAllHistory">
          🗑️ Limpiar todo
        </button>
      </div>
    </header>

    <!-- ── BARRA DE FILTROS ────────────────────────────────────────────────── -->
    <section class="filters-card">
      <div class="filters-grid">
        <!-- Búsqueda por texto / título -->
        <div class="filter-group search-group">
          <label for="search-input">🔍 Buscar por título o contenido</label>
          <input
            id="search-input"
            v-model="searchQuery"
            type="text"
            placeholder="Escribe para buscar..."
            class="filter-input"
          />
        </div>

        <!-- Fecha Desde -->
        <div class="filter-group">
          <label for="start-date">📅 Fecha Desde</label>
          <input
            id="start-date"
            v-model="filterStartDate"
            type="date"
            class="filter-input"
          />
        </div>

        <!-- Fecha Hasta -->
        <div class="filter-group">
          <label for="end-date">📅 Fecha Hasta</label>
          <input
            id="end-date"
            v-model="filterEndDate"
            type="date"
            class="filter-input"
          />
        </div>

        <!-- Tipo de sesión -->
        <div class="filter-group">
          <label for="type-filter">📂 Tipo de módulo</label>
          <select id="type-filter" v-model="filterType" class="filter-select browser-default">
            <option value="all">Todos los tipos</option>
            <option value="dictation">🎙️ Dictado en tiempo real</option>
            <option value="manual">🎵 Transcripción de archivo</option>
          </select>
        </div>

        <!-- Estado -->
        <div class="filter-group">
          <label for="status-filter">⚡ Estado</label>
          <select id="status-filter" v-model="filterStatus" class="filter-select browser-default">
            <option value="all">Todos los estados</option>
            <option value="done">✅ Finalizado</option>
            <option value="pending">⏳ Pendiente / En proceso</option>
            <option value="error">❌ Error</option>
          </select>
        </div>

        <!-- Registros por página -->
        <div class="filter-group">
          <label for="per-page-filter">📄 Por página</label>
          <select id="per-page-filter" v-model="itemsPerPage" class="filter-select browser-default" @change="currentPage = 1">
            <option :value="10">10 por página</option>
            <option :value="20">20 por página</option>
            <option :value="50">50 por página</option>
          </select>
        </div>
      </div>

      <div v-if="hasActiveFilters" class="filters-reset-bar">
        <button class="btn-reset-filters" @click="resetFilters">
          🧹 Limpiar filtros
        </button>
      </div>
    </section>

    <!-- ── TABLA DE RESULTADOS ─────────────────────────────────────────────── -->
    <section class="table-section">
      <div v-if="loading && items.length === 0" class="state-card">
        <div class="spinner"></div>
        <p>Cargando historial de sesiones...</p>
      </div>

      <div v-else-if="filteredItems.length === 0" class="state-card empty-card">
        <span class="empty-icon">📂</span>
        <h3>No se encontraron sesiones</h3>
        <p>Prueba a modificar los filtros o inicia un nuevo dictado o transcripción de archivo.</p>
      </div>

      <div v-else class="table-container">
        <table class="history-table">
          <thead>
            <tr>
              <th class="col-date">Fecha y Hora</th>
              <th class="col-title">Título / Detalles</th>
              <th class="col-type">Tipo</th>
              <th class="col-speakers">Hablantes</th>
              <th class="col-status">Estado</th>
              <th class="col-actions text-right">Acciones</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in paginatedItems" :key="item.id || item.createdAt">
              <td class="col-date">
                <div class="date-wrapper">
                  <span class="date-text">{{ formatDate(item.createdAt) }}</span>
                  <span class="time-text">{{ formatTime(item.createdAt) }}</span>
                </div>
              </td>
              <td class="col-title">
                <div class="title-wrapper">
                  <strong class="title-text">{{ item.title || 'Sin título' }}</strong>
                  <span class="id-subtext">{{ item.id }}</span>
                </div>
              </td>
              <td class="col-type">
                <span class="badge-type" :class="isDictation(item) ? 'badge-dictation' : 'badge-file'">
                  {{ isDictation(item) ? '🎙️ Dictado' : '🎵 Archivo' }}
                </span>
              </td>
              <td class="col-speakers">
                <span class="speakers-count">
                  {{ item.speakerCount || (item.blocks?.length ? 'Diarizado' : '1 persona') }}
                </span>
              </td>
              <td class="col-status">
                <span class="status-pill" :class="getStatusClass(item.status, item)">
                  {{ getStatusLabel(item.status, item) }}
                </span>
              </td>
              <td class="col-actions text-right">
                <div class="actions-wrapper">
                  <!-- Ver detalles / Transcripción -->
                  <button
                    class="btn-action btn-view"
                    title="Ver transcripción completa"
                    @click="openDetailModal(item)"
                  >
                    👁️ Ver
                  </button>

                  <!-- Descargar Transcripción (.TXT) -->
                  <button
                    class="btn-action btn-download-txt"
                    :disabled="!item.blocks || item.blocks.length === 0"
                    title="Descargar transcripción en texto"
                    @click="downloadTxt(item)"
                  >
                    📄 Texto
                  </button>

                  <!-- Descargar Audio Original S3 -->
                  <button
                    class="btn-action btn-download-audio"
                    :disabled="!item.s3AudioKey"
                    title="Descargar audio subido desde S3"
                    @click="downloadAudio(item)"
                  >
                    🎵 Audio
                  </button>

                  <!-- Eliminar sesión individual -->
                  <button
                    class="btn-action btn-delete-item"
                    title="Eliminar esta sesión"
                    @click="deleteSession(item)"
                  >
                    🗑️
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- ── PAGINACIÓN ─────────────────────────────────────────────────────── -->
      <footer v-if="filteredItems.length > 0" class="pagination-footer">
        <div class="pagination-info">
          Mostrando {{ paginationStart }} - {{ paginationEnd }} de {{ filteredItems.length }} registros
        </div>

        <div class="pagination-controls">
          <button
            class="btn-page"
            :disabled="currentPage === 1"
            @click="currentPage--"
          >
            ← Anterior
          </button>

          <span class="page-indicator">Página {{ currentPage }} de {{ totalPages }}</span>

          <button
            class="btn-page"
            :disabled="currentPage >= totalPages"
            @click="currentPage++"
          >
            Siguiente →
          </button>
        </div>
      </footer>
    </section>

    <!-- ── MODAL DETALLE DE TRANSCRIPCIÓN ──────────────────────────────────── -->
    <div v-if="showModal && modalItem" class="modal-overlay" @click.self="closeModal">
      <div class="modal-card">
        <header class="modal-header">
          <div class="modal-title-group">
            <span class="modal-icon">{{ isDictation(modalItem) ? '🎙️' : '🎵' }}</span>
            <div>
              <h2 class="modal-title">{{ modalItem.title || 'Detalle de la Sesión' }}</h2>
              <p class="modal-subtitle">{{ formatDate(modalItem.createdAt) }} — {{ formatTime(modalItem.createdAt) }}</p>
            </div>
          </div>
          <button class="btn-close" @click="closeModal">✕</button>
        </header>

        <div class="modal-body">
          <div v-if="!modalItem.blocks || modalItem.blocks.length === 0" class="no-blocks-msg">
            <p>No hay bloques de texto disponibles para esta sesión (Estado: {{ getStatusLabel(modalItem.status) }}).</p>
          </div>

          <div v-else class="transcript-bubbles">
            <div
              v-for="(b, idx) in modalItem.blocks"
              :key="b.id || idx"
              class="speech-bubble"
              :class="getBubbleClass(b.speakerCode || b.speaker)"
            >
              <div class="bubble-header">
                <span class="speaker-name">{{ getSpeakerDisplayName(b, modalItem) }}</span>
                <span class="speaker-time">{{ b.timestamp || '' }}</span>
              </div>
              <p class="bubble-text">{{ b.text }}</p>
            </div>
          </div>
        </div>

        <footer class="modal-footer">
          <button class="btn btn-outline" @click="copyTranscriptText(modalItem)">
            📋 Copiar texto
          </button>
          <button class="btn btn-secondary" :disabled="!modalItem.blocks?.length" @click="downloadTxt(modalItem)">
            📄 Descargar .TXT
          </button>
          <button class="btn btn-primary" :disabled="!modalItem.s3AudioKey" @click="downloadAudio(modalItem)">
            🎵 Descargar Audio
          </button>
        </footer>
      </div>
    </div>
  </main>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue';

function getApiBaseUrl() {
  const config = useRuntimeConfig();
  return (config.public.apiBaseUrl as string) || 'http://localhost:3333/dev';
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
      if (val.startsWith('eyJ') && val.length > 50) return val;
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

// ── ESTADO REACTIVO ──────────────────────────────────────────────────────────
const items = ref<any[]>([]);
const loading = ref(false);

const searchQuery = ref('');
const filterType = ref('all');
const filterStatus = ref('all');
const filterStartDate = ref('');
const filterEndDate = ref('');
const itemsPerPage = ref(10);
const currentPage = ref(1);

const showModal = ref(false);
const modalItem = ref<any>(null);

const hasActiveFilters = computed(() => {
  return (
    searchQuery.value.trim() !== '' ||
    filterType.value !== 'all' ||
    filterStatus.value !== 'all' ||
    filterStartDate.value !== '' ||
    filterEndDate.value !== ''
  );
});

function resetFilters() {
  searchQuery.value = '';
  filterType.value = 'all';
  filterStatus.value = 'all';
  filterStartDate.value = '';
  filterEndDate.value = '';
  currentPage.value = 1;
}

// ── PETICIÓN AL BACKEND ──────────────────────────────────────────────────────
async function fetchHistory() {
  loading.value = true;
  try {
    const res = await fetchWithAuth(`${getApiBaseUrl()}/transcription/history`);
    if (res.ok) {
      const data = await res.json();
      items.value = Array.isArray(data) ? data : [];
    }
  } catch (err) {
    console.error('Error cargando historial:', err);
  } finally {
    loading.value = false;
  }
}

onMounted(async () => {
  const token = getToken();
  if (!token) {
    handleUnauthorized();
    return;
  }
  await fetchHistory();
});

// ── FILTRADO Y PAGINACIÓN COMPUTADA ──────────────────────────────────────────
const filteredItems = computed(() => {
  return items.value.filter((item) => {
    // Tipo
    if (filterType.value === 'dictation' && !isDictation(item)) return false;
    if (filterType.value === 'manual' && isDictation(item)) return false;

    // Estado
    if (filterStatus.value !== 'all') {
      if (filterStatus.value === 'done' && item.status !== 'done') return false;
      if (filterStatus.value === 'pending' && item.status !== 'pending' && item.status !== 'running') return false;
      if (filterStatus.value === 'error' && item.status !== 'error') return false;
    }

    // Fecha Desde
    if (filterStartDate.value && item.createdAt) {
      const itemTime = new Date(item.createdAt).getTime();
      const startTime = new Date(`${filterStartDate.value}T00:00:00`).getTime();
      if (itemTime < startTime) return false;
    }

    // Fecha Hasta
    if (filterEndDate.value && item.createdAt) {
      const itemTime = new Date(item.createdAt).getTime();
      const endTime = new Date(`${filterEndDate.value}T23:59:59.999`).getTime();
      if (itemTime > endTime) return false;
    }

    // Búsqueda por texto / título
    if (searchQuery.value.trim()) {
      const q = searchQuery.value.toLowerCase().trim();
      const titleMatch = item.title?.toLowerCase().includes(q);
      const textMatch = item.blocks?.some((b: any) => b.text?.toLowerCase().includes(q));
      if (!titleMatch && !textMatch) return false;
    }

    return true;
  });
});

watch([searchQuery, filterType, filterStatus, filterStartDate, filterEndDate], () => {
  currentPage.value = 1;
});

const totalPages = computed(() => {
  return Math.ceil(filteredItems.value.length / itemsPerPage.value) || 1;
});

const paginatedItems = computed(() => {
  const start = (currentPage.value - 1) * itemsPerPage.value;
  return filteredItems.value.slice(start, start + itemsPerPage.value);
});

const paginationStart = computed(() => {
  if (filteredItems.value.length === 0) return 0;
  return (currentPage.value - 1) * itemsPerPage.value + 1;
});

const paginationEnd = computed(() => {
  const end = currentPage.value * itemsPerPage.value;
  return end > filteredItems.value.length ? filteredItems.value.length : end;
});

// ── HELPERS FORMATO ──────────────────────────────────────────────────────────
function isDictation(item: any): boolean {
  return item.type === 'dictation' || (item.id && item.id.startsWith('dict_'));
}

function formatDate(iso: string): string {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    return d.toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' });
  } catch {
    return iso;
  }
}

function formatTime(iso: string): string {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    return d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

function getStatusLabel(status: string, item?: any): string {
  if (status === 'saved') return 'Guardado';
  if (status === 'done') return isDictation(item) ? 'Guardado' : 'Finalizado';
  if (status === 'pending' || status === 'running') return 'En proceso';
  if (status === 'error') return 'Error';
  if (isDictation(item)) return 'Guardado';
  return status || 'Finalizado';
}

function getStatusClass(status: string, item?: any): string {
  if (status === 'error') return 'status-error';
  if (status === 'pending' || status === 'running') return 'status-pending';
  return 'status-done';
}

function getSpeakerDisplayName(block: any, item: any): string {
  const code = block.speakerCode || block.speaker || 'S1';
  if (code === 'S1' && item?.speaker1Name) return item.speaker1Name;
  if (code === 'S2' && item?.speaker2Name) return item.speaker2Name;
  if (code === 'S3' && item?.speaker3Name) return item.speaker3Name;
  if (code === 'S4' && item?.speaker4Name) return item.speaker4Name;
  return block.speaker || code;
}

function getBubbleClass(speakerCode: string): string {
  const map: Record<string, string> = { S1: 'tone-s1', S2: 'tone-s2', S3: 'tone-s3', S4: 'tone-s4' };
  return map[speakerCode] || 'tone-s1';
}

// ── ACCIONES ─────────────────────────────────────────────────────────────────
function openDetailModal(item: any) {
  modalItem.value = item;
  showModal.value = true;
}

function closeModal() {
  showModal.value = false;
  modalItem.value = null;
}

function downloadTxt(item: any) {
  if (!item.blocks || item.blocks.length === 0) return;
  const lines = item.blocks.map(
    (b: any) => `[${b.timestamp || '00:00'}] ${getSpeakerDisplayName(b, item)}: ${b.text}`,
  );
  const content = `TRANSCRIPCIÓN: ${item.title || 'Sesión'}\nFecha: ${formatDate(item.createdAt)} ${formatTime(item.createdAt)}\n\n${lines.join('\n\n')}`;

  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${(item.title || 'transcripcion').replace(/[^a-z0-9_-]/gi, '_')}.txt`;
  a.click();
  URL.revokeObjectURL(url);
}

async function downloadAudio(item: any) {
  try {
    const res = await fetchWithAuth(`${getApiBaseUrl()}/transcription/history/${item.id}/download-audio`);
    if (res.ok) {
      const data = await res.json();
      if (data.downloadUrl) {
        const a = document.createElement('a');
        a.href = data.downloadUrl;
        a.download = data.filename || 'audio.mp3';
        a.click();
      }
    } else {
      alert('No se pudo generar el enlace de descarga del audio.');
    }
  } catch (err: any) {
    alert(`Error descargando audio: ${err.message}`);
  }
}

function copyTranscriptText(item: any) {
  if (!item.blocks || item.blocks.length === 0) return;
  const text = item.blocks
    .map((b: any) => `${getSpeakerDisplayName(b, item)}: ${b.text}`)
    .join('\n\n');
  navigator.clipboard.writeText(text);
  alert('¡Texto copiado al portapapeles!');
}

async function clearAllHistory() {
  if (!confirm('¿Estás seguro de que deseas eliminar permanentemente todas tus sesiones del historial? Esta acción no se puede deshacer.')) {
    return;
  }

  loading.value = true;
  try {
    const res = await fetchWithAuth(`${getApiBaseUrl()}/transcription/history/clear-all`, {
      method: 'POST',
    });
    if (res.ok) {
      items.value = [];
      alert('Se ha limpiado todo el historial correctamente.');
    } else {
      alert('Error al limpiar el historial.');
    }
  } catch (err: any) {
    alert(`Error: ${err.message}`);
  } finally {
    loading.value = false;
  }
}

async function deleteSession(item: any) {
  const targetId = item.id || item.createdAt;
  if (!targetId) return;

  if (!confirm(`¿Estás seguro de que deseas eliminar la sesión "${item.title || 'Sin título'}"?`)) {
    return;
  }

  try {
    const res = await fetchWithAuth(`${getApiBaseUrl()}/transcription/history/${encodeURIComponent(targetId)}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      items.value = items.value.filter((i) => i.id !== targetId && i.createdAt !== targetId);
      if (modalItem.value?.id === targetId || modalItem.value?.createdAt === targetId) closeModal();
    } else {
      const data = await res.json().catch(() => ({}));
      alert(`Error al eliminar la sesión: ${data.message || res.statusText}`);
    }
  } catch (err: any) {
    alert(`Error: ${err.message}`);
  }
}
</script>

<style scoped>
.historial-page {
  padding: 24px 16px;
  max-width: 1100px;
  margin: 0 auto;
  min-height: 100vh;
}

/* ── HEADER ── */
.page-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 24px;
  gap: 16px;
}
.back-link {
  display: inline-block;
  font-size: 0.85rem;
  color: #6366f1;
  text-decoration: none;
  font-weight: 600;
  margin-bottom: 8px;
}
.back-link:hover { text-decoration: underline; }
.page-title {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 1.8rem;
  font-weight: 800;
  color: #1f2937;
  margin: 0 0 6px;
}
.page-subtitle {
  font-size: 0.95rem;
  color: #6b7280;
  margin: 0;
  max-width: 680px;
}

/* ── FILTROS ── */
.filters-card {
  background: #ffffff;
  border: 1px solid #e5e7eb;
  border-radius: 16px;
  padding: 20px;
  margin-bottom: 24px;
  box-shadow: 0 2px 8px rgba(0,0,0,0.04);
}
.filters-grid {
  display: grid;
  grid-template-columns: 2fr 1fr 1fr 1fr 1fr 1fr;
  gap: 14px;
}
@media (max-width: 1024px) {
  .filters-grid { grid-template-columns: 1fr 1fr 1fr; }
}
@media (max-width: 640px) {
  .filters-grid { grid-template-columns: 1fr; }
}
.filters-reset-bar {
  display: flex;
  justify-content: flex-end;
  margin-top: 14px;
  padding-top: 12px;
  border-top: 1px dashed #e5e7eb;
}
.btn-reset-filters {
  background: #f3f4f6;
  border: 1px solid #d1d5db;
  color: #4b5563;
  padding: 6px 12px;
  border-radius: 6px;
  font-size: 0.8rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
}
.btn-reset-filters:hover {
  background: #fee2e2;
  color: #b91c1c;
  border-color: #fca5a5;
}
.filter-group { display: flex; flex-direction: column; gap: 6px; }
.filter-group label { font-size: 0.78rem; font-weight: 700; color: #4b5563; text-transform: uppercase; letter-spacing: 0.03em; }
.filter-input, select.filter-select.browser-default {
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
.filter-input:focus, select.filter-select.browser-default:focus {
  outline: none;
  border-color: #6366f1;
  background-color: #fff;
}

/* ── TABLA ── */
.table-section {
  background: #ffffff;
  border: 1px solid #e5e7eb;
  border-radius: 16px;
  overflow: hidden;
  box-shadow: 0 2px 10px rgba(0,0,0,0.04);
}
.table-container {
  overflow-x: auto;
  width: 100%;
}
.history-table {
  width: 100%;
  border-collapse: collapse;
  table-layout: fixed;
  text-align: left;
  min-width: 820px;
}
.history-table th {
  background: #f9fafb;
  padding: 14px 16px;
  font-size: 0.78rem;
  font-weight: 700;
  color: #4b5563;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  border-bottom: 1px solid #e5e7eb;
  box-sizing: border-box;
}
.history-table td {
  padding: 14px 16px;
  border-bottom: 1px solid #f3f4f6;
  font-size: 0.9rem;
  color: #374151;
  vertical-align: middle;
  box-sizing: border-box;
}
.history-table tr:hover td { background-color: #f9fafb; }
.text-right { text-align: right !important; }

/* Anchos fijos alineados para cada columna */
.col-date { width: 135px; }
.col-title { width: auto; }
.col-type { width: 135px; }
.col-speakers { width: 110px; }
.col-status { width: 125px; }
.col-actions { width: 260px; text-align: right; }

.date-wrapper { display: flex; flex-direction: column; gap: 2px; }
.date-text { font-weight: 600; color: #111827; }
.time-text { font-size: 0.78rem; color: #6b7280; }

.title-wrapper { display: flex; flex-direction: column; gap: 2px; }
.title-text { font-size: 0.95rem; color: #1f2937; word-break: break-word; }
.id-subtext { font-size: 0.75rem; color: #9ca3af; font-family: monospace; word-break: break-all; }

.badge-type {
  display: inline-flex;
  align-items: center;
  padding: 4px 10px;
  border-radius: 20px;
  font-size: 0.8rem;
  font-weight: 600;
}
.badge-dictation { background: #e0f2fe; color: #0369a1; }
.badge-file { background: #f3e8ff; color: #7e22ce; }

.speakers-count { font-size: 0.85rem; color: #4b5563; }

.status-pill {
  display: inline-flex;
  align-items: center;
  padding: 4px 10px;
  border-radius: 20px;
  font-size: 0.78rem;
  font-weight: 700;
}
.status-done { background: #dcfce7; color: #15803d; }
.status-pending { background: #fef9c3; color: #a16207; }
.status-error { background: #fee2e2; color: #b91c1c; }

/* ── BOTONES DE ACCIÓN ── */
.actions-wrapper { display: flex; justify-content: flex-end; gap: 6px; }
.btn-action {
  padding: 6px 10px;
  border-radius: 6px;
  font-size: 0.78rem;
  font-weight: 600;
  border: 1px solid #d1d5db;
  background: #ffffff;
  color: #374151;
  cursor: pointer;
  transition: all 0.2s;
}
.btn-action:hover:not(:disabled) { background: #f3f4f6; border-color: #9ca3af; }
.btn-action:disabled { opacity: 0.4; cursor: not-allowed; }
.btn-view:hover:not(:disabled) { background: #e0e7ff; color: #4338ca; border-color: #818cf8; }
.btn-download-txt:hover:not(:disabled) { background: #dcfce7; color: #15803d; border-color: #86efac; }
.btn-download-audio:hover:not(:disabled) { background: #fae8ff; color: #86198f; border-color: #f0abfc; }
.btn-delete-item:hover:not(:disabled) { background: #fee2e2; color: #b91c1c; border-color: #fca5a5; }

/* ── ESTADOS VACÍO / CARGA ── */
.state-card {
  padding: 48px 24px;
  text-align: center;
  color: #6b7280;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
}
.empty-icon { font-size: 3rem; }
.spinner {
  width: 32px;
  height: 32px;
  border: 3px solid #e5e7eb;
  border-top-color: #6366f1;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}
@keyframes spin { to { transform: rotate(360deg); } }

/* ── PAGINACIÓN ── */
.pagination-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 20px;
  background: #f9fafb;
  border-top: 1px solid #e5e7eb;
}
.pagination-info { font-size: 0.85rem; color: #6b7280; }
.pagination-controls { display: flex; align-items: center; gap: 12px; }
.btn-page {
  padding: 6px 14px;
  border-radius: 6px;
  font-size: 0.85rem;
  font-weight: 600;
  border: 1px solid #d1d5db;
  background: #fff;
  color: #374151;
  cursor: pointer;
}
.btn-page:hover:not(:disabled) { background: #f3f4f6; }
.btn-page:disabled { opacity: 0.4; cursor: not-allowed; }
.page-indicator { font-size: 0.85rem; font-weight: 600; color: #374151; }

/* ── MODAL ── */
.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.5);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 9999;
  padding: 16px;
}
.modal-card {
  background: #ffffff;
  border-radius: 20px;
  width: 100%;
  max-width: 720px;
  max-height: 85vh;
  display: flex;
  flex-direction: column;
  box-shadow: 0 20px 40px rgba(0,0,0,0.2);
  overflow: hidden;
}
.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px 24px;
  border-bottom: 1px solid #e5e7eb;
}
.modal-title-group { display: flex; align-items: center; gap: 12px; }
.modal-icon { font-size: 2rem; }
.modal-title { font-size: 1.2rem; font-weight: 700; color: #111827; margin: 0; }
.modal-subtitle { font-size: 0.8rem; color: #6b7280; margin: 0; }
.btn-close {
  background: none;
  border: none;
  font-size: 1.2rem;
  color: #9ca3af;
  cursor: pointer;
  padding: 4px 8px;
}
.modal-body {
  padding: 24px;
  overflow-y: auto;
  flex: 1;
  background: #fafafa;
}
.no-blocks-msg { text-align: center; color: #6b7280; padding: 24px; }

.transcript-bubbles { display: flex; flex-direction: column; gap: 12px; }
.speech-bubble {
  background: #fff;
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  padding: 12px 16px;
}
.tone-s1 { border-left: 4px solid #6366f1; }
.tone-s2 { border-left: 4px solid #10b981; }
.tone-s3 { border-left: 4px solid #f59e0b; }
.tone-s4 { border-left: 4px solid #ec4899; }

.bubble-header { display: flex; justify-content: space-between; margin-bottom: 4px; }
.speaker-name { font-size: 0.8rem; font-weight: 700; color: #374151; }
.speaker-time { font-size: 0.75rem; color: #9ca3af; }
.bubble-text { font-size: 0.95rem; color: #1f2937; margin: 0; line-height: 1.5; }

.modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  padding: 16px 24px;
  border-top: 1px solid #e5e7eb;
  background: #ffffff;
}

/* ── BOTONES GENERALES ── */
.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  height: 40px;
  padding: 8px 18px;
  border-radius: 8px;
  font-size: 0.9rem;
  font-weight: 600;
  cursor: pointer;
  border: none;
}
.btn:disabled { opacity: 0.5; cursor: not-allowed; }
.btn-primary { background: linear-gradient(135deg, #6366f1, #8b5cf6); color: #fff; }
.btn-secondary { background: #f3f4f6; color: #374151; border: 1px solid #d1d5db; }
.btn-outline { background: transparent; color: #4b5563; border: 1px solid #d1d5db; }
.btn-danger-outline { background: #fff; color: #dc2626; border: 1px solid #fca5a5; }
.btn-danger-outline:hover:not(:disabled) { background: #fee2e2; border-color: #ef4444; }
</style>
