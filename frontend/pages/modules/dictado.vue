<template>
  <main class="bento-container dictation-page">
    <header class="dictation-header material-card z-depth-1 mb-4">
      <div>
        <span class="badge-moss">Herramienta en Vivo</span>
        <h1 class="page-title">Dictado y Transcripción Médica</h1>
        <p class="page-subtitle">Transcribe la consulta médica en tiempo real con separación automática de interlocutores por IA.</p>
      </div>
    </header>

    <div v-if="statusMessage" class="workspace-message" :class="{ 'workspace-message-error': isError }">
      {{ statusMessage }}
    </div>

    <div class="grid-layout">
      <!-- Panel de Control Principal & Grabadora Digital -->
      <section class="control-card">
        <div class="card-header">
          <h2>Configuración de Sesión</h2>
          <span class="recording-indicator" :class="{ 'is-active': isRecording }">
            <span class="dot"></span>
            {{ isRecording ? 'GRABANDO' : 'LISTO' }}
          </span>
        </div>

        <div class="form-body">
          <!-- Selector de Idioma -->
          <div class="field-group">
            <label for="dictation-language" class="lang-selector-label">🌐 Idioma de dictado</label>
            <select id="dictation-language" v-model="selectedLanguage" class="browser-default option-select" :disabled="isRecording">
              <option value="es">Español (es)</option>
              <option value="en">English (en)</option>
              <option value="pt">Português (pt)</option>
              <option value="fr">Français (fr)</option>
              <option value="de">Deutsch (de)</option>
              <option value="it">Italiano (it)</option>
            </select>
          </div>

          <!-- Mapeo de Participantes -->
          <div class="field-group">
            <label>Participantes de la Consulta</label>
            <div class="speaker-mapping-grid">
              <div class="mapping-chip tone-moss">
                <span class="chip-code">Hablante 1</span>
                <input v-model="speakerNames['S1']" class="speaker-name-input" placeholder="Médico" />
              </div>
              <div class="mapping-chip tone-clay">
                <span class="chip-code">Hablante 2</span>
                <input v-model="speakerNames['S2']" class="speaker-name-input" placeholder="Paciente" />
              </div>
            </div>
          </div>

          <!-- Título de la Sesión -->
          <div class="field-group">
            <label for="dictation-title">Título o referencia de la sesión</label>
            <input
              id="dictation-title"
              v-model="sessionTitle"
              type="text"
              placeholder="ej: Consulta Cardiología #402"
            />
          </div>

          <!-- Grabadora Digital & Señal de Audio (SOLO VISIBLE MIENTRAS SE GRABA) -->
          <div v-if="isRecording" class="audio-recorder-deck is-active mt-3">
            <div class="recorder-top-bar">
              <div class="recording-time">
                <span class="record-dot blinking"></span>
                <span class="time-display">{{ formatDuration(recordingDuration) }}</span>
              </div>
              <div class="audio-level-info">
                <span class="meter-label">Señal: <strong>{{ audioLevel }}%</strong> | Paquetes WS: <strong>{{ sentFramesCount }}</strong> | Audio: <strong>{{ (recordedBytes / 1024).toFixed(0) }} KB</strong></span>
              </div>
            </div>

            <!-- Vúmetro de Entrada de Audio -->
            <div class="meter-bar-container">
              <div class="meter-bar-fill" :style="{ width: audioLevel + '%' }" :class="getMeterColorClass(audioLevel)"></div>
            </div>

            <!-- Visualizador Canvas de Onda de Frecuencia / Espectro -->
            <div class="waveform-wrapper">
              <canvas ref="waveformCanvas" class="waveform-canvas" width="340" height="42"></canvas>
            </div>
          </div>
        </div>

        <!-- Botones de Acción de Grabación -->
        <div class="action-bar">
          <button
            v-if="!isRecording"
            type="button"
            class="btn-md-primary btn-record"
            :disabled="connecting"
            @click="startSpeechmaticsDictation"
          >
            <span class="btn-icon">🎙️</span> {{ connecting ? 'Conectando...' : 'Iniciar Dictado' }}
          </button>

          <button
            v-else
            type="button"
            class="btn-md-danger btn-stop"
            @click="stopSpeechmaticsDictation"
          >
            <span class="btn-icon">⏹️</span> Detener Dictado
          </button>

          <button
            type="button"
            class="btn-md-secondary"
            :disabled="blocks.length === 0"
            @click="clearBlocks"
          >
            🗑️ Vaciar
          </button>
        </div>
      </section>

      <!-- Panel Transcripción en Vivo -->
      <section class="transcript-card">
        <div class="card-header">
          <div>
            <h2>Transcripción</h2>
            <p class="section-desc">Intervenciones detectadas en tiempo real:</p>
          </div>
          <span class="block-count">{{ blocks.length }} bloque(s)</span>
        </div>

        <!-- Texto Interino en tiempo real -->
        <div v-if="interimText" class="interim-box">
          <span class="speaker-badge tone-moss">Escuchando...</span>
          <p class="interim-text">{{ interimText }}</p>
        </div>

        <!-- Lista de Bloques Transcritos por Hablante -->
        <div v-if="blocks.length === 0 && !interimText" class="empty-state">
          <span class="empty-icon">🎧</span>
          <p>Haz clic en <strong>"Iniciar Dictado"</strong> para comenzar a grabar y transcribir la consulta médica.</p>
        </div>

        <div v-else ref="transcriptContainerRef" class="blocks-container">
          <article
            v-for="(block, index) in blocks"
            :key="block.id"
            class="transcript-block"
            :class="[getSpeakerStyleClass(block.speakerCode), block.speakerCode === 'S2' ? 'align-right' : 'align-left']"
          >
            <div class="bubble-meta">
              <strong class="bubble-speaker">{{ getDisplayName(block.speakerCode) }}</strong>
              <time class="block-time">{{ block.timestamp }}</time>
            </div>
            <p class="bubble-text">{{ block.text }}</p>
          </article>

          <!-- Texto parcial mientras llega el siguiente AddTranscript -->
          <div v-if="interimText" class="interim-bubble">
            <span class="interim-dot">&#8226;</span> {{ interimText }}
          </div>
        </div>

        <!-- Botones de Guardar / Exportar -->
        <footer v-if="blocks.length > 0" class="transcript-footer">
          <button
            type="button"
            class="btn btn-record"
            :disabled="saving"
            @click="saveDictationSession"
          >
            {{ saving ? 'Guardando...' : '💾 Guardar Sesión' }}
          </button>

          <button
            type="button"
            class="btn btn-secondary-outline"
            @click="copyTranscript"
          >
            📋 Copiar
          </button>

          <button
            type="button"
            class="btn btn-secondary-outline"
            @click="downloadTxt"
          >
            ⬇️ Descargar .TXT
          </button>
        </footer>
      </section>
    </div>
  </main>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, onUnmounted, watch, nextTick } from 'vue';

// Ref del contenedor para auto-scroll
const transcriptContainerRef = ref<HTMLElement | null>(null);

interface DictationBlock {
  id: string;
  speakerCode: string;
  speaker: string;
  text: string;
  timestamp: string;
}

const userProfile = ref<any>(null);
const userToken = ref<string>('');

const connecting = ref(false);
const isRecording = ref(false);
const statusMessage = ref('');
const isError = ref(false);
const saving = ref(false);

const sessionTitle = ref('');
const selectedLanguage = ref('es');
const interimText = ref('');

const audioLevel = ref(0);
const recordingDuration = ref(0);
const recordedBytes = ref(0);
const sentFramesCount = ref(0);
const audioPreviewUrl = ref(''); // kept for compatibility but not displayed
let durationInterval: any = null;
let animationFrameId: number | null = null;
let analyserNode: AnalyserNode | null = null;

const waveformCanvas = ref<HTMLCanvasElement | null>(null);

const speakerNames = reactive<Record<string, string>>({
  S1: 'Médico',
  S2: 'Paciente',
  S3: 'Acompañante',
  S4: 'Hablante 4',
});

const blocks = ref<DictationBlock[]>([]);

// Auto-scroll al fondo cuando llega nuevo bloque
watch(
  () => blocks.value.length,
  async () => {
    await nextTick();
    if (transcriptContainerRef.value) {
      transcriptContainerRef.value.scrollTop = transcriptContainerRef.value.scrollHeight;
    }
  }
);

// También auto-scroll cuando el último bloque crece (mismo hablante)
watch(
  () => blocks.value[blocks.value.length - 1]?.text,
  async () => {
    await nextTick();
    if (transcriptContainerRef.value) {
      transcriptContainerRef.value.scrollTop = transcriptContainerRef.value.scrollHeight;
    }
  }
);

let socket: WebSocket | null = null;
let audioContext: AudioContext | null = null;
let mediaStream: MediaStream | null = null;
let audioSource: MediaStreamAudioSourceNode | null = null;
let processorNode: ScriptProcessorNode | null = null;
let mediaRecorder: MediaRecorder | null = null;
const recordedAudioChunks = ref<Blob[]>([]);

const getApiBaseUrl = () => {
  const config = useRuntimeConfig();
  return (config.public.apiBaseUrl as string) || 'http://localhost:3333/dev';
};

const getDisplayName = (code: string) => {
  return speakerNames[code] || `Hablante (${code})`;
};

const getSpeakerStyleClass = (code: string) => {
  if (code === 'S1') return 'tone-moss';
  if (code === 'S2') return 'tone-clay';
  return 'tone-ink';
};

const setMessage = (msg: string, error = false) => {
  statusMessage.value = msg;
  isError.value = error;
};

const formatDuration = (seconds: number) => {
  const mins = Math.floor(seconds / 60).toString().padStart(2, '0');
  const secs = (seconds % 60).toString().padStart(2, '0');
  return `${mins}:${secs}`;
};

const getMeterColorClass = (level: number) => {
  if (level > 80) return 'meter-high';
  if (level > 40) return 'meter-med';
  return 'meter-low';
};

if (import.meta.client) {
  const storedSession = localStorage.getItem('invox-session');
  if (!storedSession) {
    navigateTo('/');
  } else {
    try {
      const session = JSON.parse(storedSession);
      userProfile.value = session.profile || null;
      userToken.value = session.token || '';
    } catch {
      navigateTo('/');
    }
  }
}

onMounted(() => {
  if (!userToken.value) {
    navigateTo('/');
  }
});

onUnmounted(() => {
  stopSpeechmaticsDictation();
});

const startSpeechmaticsDictation = async () => {
  connecting.value = true;
  setMessage('');
  recordedAudioChunks.value = [];
  recordingDuration.value = 0;
  recordedBytes.value = 0;
  sentFramesCount.value = 0;
  audioPreviewUrl.value = '';

  // 1. Activar micrófono e iniciar grabación local en el dispositivo inmediatamente
  try {
    mediaStream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
    });

    let mimeType = 'audio/webm';
    if (MediaRecorder.isTypeSupported('audio/webm;codecs=opus')) {
      mimeType = 'audio/webm;codecs=opus';
    } else if (MediaRecorder.isTypeSupported('audio/mp4')) {
      mimeType = 'audio/mp4';
    }

    try {
      mediaRecorder = new MediaRecorder(mediaStream, { mimeType });
    } catch {
      mediaRecorder = new MediaRecorder(mediaStream);
    }

    mediaRecorder.ondataavailable = (e) => {
      if (e.data.size > 0) {
        recordedAudioChunks.value.push(e.data);
        recordedBytes.value += e.data.size;
        console.log(`🎤 [Microphone] Recorded chunk: ${e.data.size} bytes. Total: ${recordedBytes.value} bytes`);
      }
    };
    mediaRecorder.start(1000);

    // Preparar procesador de AudioContext con frecuencia nativa del hardware
    audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    if (audioContext.state === 'suspended') {
      await audioContext.resume();
    }

    audioSource = audioContext.createMediaStreamSource(mediaStream);

    analyserNode = audioContext.createAnalyser();
    analyserNode.fftSize = 256;
    analyserNode.smoothingTimeConstant = 0.3;

    processorNode = audioContext.createScriptProcessor(4096, 1, 1);

    const nativeSampleRate = audioContext.sampleRate || 44100;
    const sampleRateRatio = nativeSampleRate / 16000;

    processorNode.onaudioprocess = (e) => {
      if (!isRecording.value) return;

      const float32Data = e.inputBuffer.getChannelData(0);

      // Calcular el nivel de volumen instantáneo (0-100%) directamente de las muestras del micrófono
      let maxVal = 0;
      for (let i = 0; i < float32Data.length; i++) {
        const abs = Math.abs(float32Data[i]);
        if (abs > maxVal) maxVal = abs;
      }
      audioLevel.value = Math.min(100, Math.round(maxVal * 250));

      // Si el WebSocket está abierto, enviar audio resampleado a 16kHz
      if (socket && socket.readyState === WebSocket.OPEN) {
        const targetLength = Math.round(float32Data.length / sampleRateRatio);
        const int16Data = new Int16Array(targetLength);
        for (let i = 0; i < targetLength; i++) {
          const origIndex = Math.floor(i * sampleRateRatio);
          const sample = Math.max(-1, Math.min(1, float32Data[origIndex] || 0));
          int16Data[i] = sample < 0 ? sample * 0x8000 : sample * 0x7fff;
        }
        socket.send(int16Data.buffer);
        sentFramesCount.value++;
        if (sentFramesCount.value === 1) {
          console.log('✅ [WebSocket] First audio frame sent! bytes:', int16Data.buffer.byteLength);
        }
      } else if (socket) {
        // Log once every ~5s to avoid spam (processorNode fires every 4096 samples ≈ 0.09s)
        if (sentFramesCount.value === 0 && (Date.now() % 5000 < 93)) {
          console.log(`⏳ [WebSocket] socket exists but readyState=${socket.readyState} - not OPEN yet, audio frame dropped`);
        }
      }
    };

    // Conectar en cadena activa: audioSource -> analyserNode -> processorNode -> destination
    audioSource.connect(analyserNode);
    analyserNode.connect(processorNode);
    processorNode.connect(audioContext.destination);

    // Iniciar loop de renderizado de vúmetro y osciloscopio
    startAudioMeterLoop();

    // Iniciar cronómetro de duración de grabación
    durationInterval = setInterval(() => {
      if (isRecording.value) {
        recordingDuration.value++;
      }
    }, 1000);

    isRecording.value = true;
    setMessage('Micrófono activo y transmitiendo audio PCM...');
  } catch (err: any) {
    connecting.value = false;
    isRecording.value = false;
    setMessage(`Error al acceder al micrófono: ${err.message}`, true);
    return;
  }

  // 2. Solicitar token temporal a NestJS backend y conectar WebSocket
  try {
    const tokenRes = await $fetch<any>(`${getApiBaseUrl()}/speechmatics/token`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${userToken.value}`,
      },
    });

    const token = tokenRes.token || '';
    const wsUrl = tokenRes.endpoint || 'wss://eu.rt.speechmatics.com/v2';
    const tokenType = tokenRes.type || 'unknown';

    console.log(`🔑 [Token] type=${tokenType}, token_preview=${token.substring(0, 20)}...`);
    if (tokenType === 'direct_api_key_fallback' || tokenType === 'ephemeral_public_token') {
      console.warn('⚠️ [Token] WARNING: Token is NOT a valid Speechmatics temporary JWT - WS auth WILL FAIL!');
    }

    const fullWsUrl = `${wsUrl}?jwt=${token}`;
    console.log(`🌐 [WebSocket] Connecting to: ${fullWsUrl.replace(token, token.substring(0, 12) + '...')}`);
    socket = new WebSocket(fullWsUrl);
    socket.binaryType = 'arraybuffer';
    console.log(`🔌 [WebSocket] readyState after new WebSocket(): ${socket.readyState} (0=CONNECTING, 1=OPEN, 3=CLOSED)`);

    socket.onopen = () => {
      setMessage('Dictado en vivo conectado con Speechmatics API.');
      connecting.value = false;
      isRecording.value = true;
      console.log('🔌 [WebSocket] Connected to Speechmatics. Sending StartRecognition...');

      const startMsg = {
        message: 'StartRecognition',
        audio_format: {
          type: 'raw',
          encoding: 'pcm_s16le',
          sample_rate: 16000,
        },
        transcription_config: {
          language: selectedLanguage.value,
          diarization: 'speaker',
          operating_point: 'enhanced',
        },
      };
      socket?.send(JSON.stringify(startMsg));
    };

    socket.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        console.log('📩 [Speechmatics WS Response]:', data.message, data);

        if (data.message === 'RecognitionStarted') {
          setMessage('Speechmatics reconocido. Listo para transcribir.', false);
        } else if (data.message === 'AddTranscript') {
          processSpeechmaticsResults(data);
        } else if (data.message === 'AddPartialTranscript') {
          processPartialResults(data);
        } else if (data.message === 'Error') {
          if (data.reason === 'Not Authorized' || data.reason?.includes('Authorized')) {
            setMessage('Sin clave válida de Speechmatics. Modo de dictado local activo.', false);
            initSpeechRecognitionFallback();
          } else {
            setMessage(`Aviso de transcripción: ${data.reason || 'Error en reconocimiento'}`, true);
          }
        }
      } catch {}
    };

    socket.onerror = (event) => {
      console.error('❌ [WebSocket] onerror fired:', event);
      setMessage('Dictado en vivo activo en el navegador.', false);
      connecting.value = false;
      isRecording.value = true;
      initSpeechRecognitionFallback();
    };

    socket.onclose = (event) => {
      console.warn(`⚠️ [WebSocket] onclose fired. code=${event.code}, reason='${event.reason}', wasClean=${event.wasClean}`);
      if (isRecording.value) {
        connecting.value = false;
      }
    };
  } catch (err: any) {
    connecting.value = false;
    isRecording.value = true;
    setMessage('Dictado y grabación local activos.', false);
    initSpeechRecognitionFallback();
  }
};

const startAudioMeterLoop = () => {
  if (!analyserNode) return;
  analyserNode.fftSize = 256;
  const bufferLength = analyserNode.frequencyBinCount;
  const timeData = new Uint8Array(bufferLength);
  const freqData = new Uint8Array(bufferLength);

  const updateMeter = () => {
    if (!isRecording.value || !analyserNode) {
      audioLevel.value = 0;
      drawWaveform(new Uint8Array(0));
      return;
    }

    analyserNode.getByteTimeDomainData(timeData);
    analyserNode.getByteFrequencyData(freqData);

    let maxAmp = 0;
    for (let i = 0; i < bufferLength; i++) {
      const v = Math.abs(timeData[i] - 128);
      if (v > maxAmp) maxAmp = v;
    }
    audioLevel.value = Math.min(100, Math.round((maxAmp / 128) * 100));

    drawWaveform(freqData);
    animationFrameId = requestAnimationFrame(updateMeter);
  };

  updateMeter();
};

const drawWaveform = (dataArray: Uint8Array) => {
  const canvas = waveformCanvas.value;
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const width = canvas.width;
  const height = canvas.height;
  ctx.clearRect(0, 0, width, height);

  if (!isRecording.value || dataArray.length === 0) {
    ctx.beginPath();
    ctx.strokeStyle = '#d1d5db';
    ctx.lineWidth = 2;
    ctx.moveTo(0, height / 2);
    ctx.lineTo(width, height / 2);
    ctx.stroke();
    return;
  }

  const barWidth = (width / dataArray.length);
  let x = 0;

  for (let i = 0; i < dataArray.length; i++) {
    const barHeight = (dataArray[i] / 255) * height * 0.9;
    const y = (height - barHeight) / 2;

    ctx.fillStyle = '#2e7d32';
    ctx.fillRect(x, y, barWidth - 1, Math.max(2, barHeight));

    x += barWidth;
  }
};

const processSpeechmaticsResults = (data: any) => {
  let currentSpeaker = 'S1';
  let sentence = '';

  if (data.metadata?.transcript) {
    sentence = data.metadata.transcript;
  }

  if (data.results && data.results.length > 0) {
    let wordText = '';
    for (const item of data.results) {
      const alternative = item.alternatives?.[0];
      if (alternative) {
        if (alternative.speaker) {
          currentSpeaker = alternative.speaker;
        }
        if (alternative.content) {
          wordText += alternative.content + ' ';
        }
      }
    }
    if (wordText.trim()) {
      sentence = wordText.trim();
    }
  }

  const cleanText = sentence.trim();
  if (cleanText) {
    interimText.value = '';

    const lastBlock = blocks.value[blocks.value.length - 1];
    if (lastBlock && lastBlock.speakerCode === currentSpeaker) {
      // Mismo hablante: acumular texto en la burbuja existente
      lastBlock.text = lastBlock.text + ' ' + cleanText;
    } else {
      // Nuevo hablante: crear burbuja nueva
      blocks.value.push({
        id: `sm_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
        speakerCode: currentSpeaker,
        speaker: getDisplayName(currentSpeaker),
        text: cleanText,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      });
    }
  }
};

const processPartialResults = (data: any) => {
  if (data.metadata?.transcript) {
    interimText.value = data.metadata.transcript;
  } else if (data.results && data.results.length > 0) {
    let partial = '';
    for (const item of data.results) {
      const alternative = item.alternatives?.[0];
      if (alternative?.content) {
        partial += alternative.content + ' ';
      }
    }
    interimText.value = partial.trim();
  }
};

const initSpeechRecognitionFallback = () => {
  const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
  if (SpeechRecognition) {
    try {
      const sr = new SpeechRecognition();
      sr.continuous = true;
      sr.interimResults = true;
      sr.lang = selectedLanguage.value;

      let speakerIndex = 0;
      const speakerCodes = ['S1', 'S2'];

      sr.onresult = (e: any) => {
        for (let i = e.resultIndex; i < e.results.length; ++i) {
          if (e.results[i].isFinal) {
            const text = e.results[i][0].transcript.trim();
            if (text) {
              const code = speakerCodes[speakerIndex % speakerCodes.length];
              const lastBlock = blocks.value[blocks.value.length - 1];
              if (lastBlock && lastBlock.speakerCode === code) {
                // Mismo hablante: acumular
                lastBlock.text = lastBlock.text + ' ' + text;
              } else {
                // Nuevo hablante: burbuja nueva
                speakerIndex++;
                blocks.value.push({
                  id: `fb_${Date.now()}`,
                  speakerCode: code,
                  speaker: getDisplayName(code),
                  text,
                  timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
                });
              }
            }
          } else {
            interimText.value = e.results[i][0].transcript;
          }
        }
      };

      sr.start();
      return;
    } catch {}
  }

  setMessage('Grabación de micrófono activa. Habla al micrófono y guarda la sesión al terminar.');
};

const stopSpeechmaticsDictation = () => {
  isRecording.value = false;
  connecting.value = false;
  interimText.value = '';
  audioLevel.value = 0;

  if (durationInterval) {
    clearInterval(durationInterval);
    durationInterval = null;
  }

  if (animationFrameId) {
    cancelAnimationFrame(animationFrameId);
    animationFrameId = null;
  }

  if (mediaRecorder && mediaRecorder.state !== 'inactive') {
    try { mediaRecorder.stop(); } catch {}
  }

  if (recordedAudioChunks.value.length > 0) {
    const audioBlob = new Blob(recordedAudioChunks.value, { type: 'audio/webm' });
    audioPreviewUrl.value = URL.createObjectURL(audioBlob);
    console.log(`✅ [Microphone Test] Audio recording stopped. Created preview player for ${audioBlob.size} bytes.`);
  }

  if (socket) {
    if (socket.readyState === WebSocket.OPEN) {
      try {
        socket.send(JSON.stringify({ message: 'EndOfStream', last_seq_no: sentFramesCount.value }));
      } catch {}
    }
    try { socket.close(); } catch {}
    socket = null;
  }

  if (processorNode) {
    try { processorNode.disconnect(); } catch {}
    processorNode = null;
  }

  if (analyserNode) {
    try { analyserNode.disconnect(); } catch {}
    analyserNode = null;
  }

  if (audioSource) {
    try { audioSource.disconnect(); } catch {}
    audioSource = null;
  }

  if (audioContext) {
    try { audioContext.close(); } catch {}
    audioContext = null;
  }

  if (mediaStream) {
    mediaStream.getTracks().forEach((track) => track.stop());
    mediaStream = null;
  }

  setMessage('Dictado finalizado.');
};

const clearBlocks = () => {
  if (confirm('¿Deseas vaciar la transcripción actual?')) {
    blocks.value = [];
    interimText.value = '';
    recordedAudioChunks.value = [];
    setMessage('Transcripción vaciada.');
  }
};

const removeBlock = (index: number) => {
  blocks.value.splice(index, 1);
};

const copyTranscript = () => {
  const fullText = blocks.value.map((b) => `[${getDisplayName(b.speakerCode)}] (${b.timestamp}): ${b.text}`).join('\n\n');
  navigator.clipboard.writeText(fullText);
  setMessage('Transcripción copiada al portapapeles.');
};

const downloadTxt = () => {
  const fullText = blocks.value.map((b) => `[${getDisplayName(b.speakerCode)}] (${b.timestamp}): ${b.text}`).join('\n\n');
  const blob = new Blob([fullText], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${sessionTitle.value || 'dictado_medico'}_${Date.now()}.txt`;
  link.click();
  URL.revokeObjectURL(url);
};

const blobToBase64 = (blob: Blob): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
};

const saveDictationSession = async () => {
  if (blocks.value.length === 0) {
    setMessage('No hay intervenciones para guardar.', true);
    return;
  }

  saving.value = true;
  setMessage('');
  try {
    const title = sessionTitle.value.trim() || `Dictado ${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    const apiBase = getApiBaseUrl();
    const authHeader = { Authorization: `Bearer ${userToken.value}` };

    // ── Paso 1: Guardar transcripción en DynamoDB ────────────────────────
    setMessage('Guardando transcripción...');
    const saveRes = await $fetch<any>(`${apiBase}/dictation`, {
      method: 'POST',
      headers: authHeader,
      body: {
        title,
        language: selectedLanguage.value,
        speaker1Name: speakerNames['S1'] || 'Médico',
        speaker2Name: speakerNames['S2'] || 'Paciente',
        blocks: blocks.value.map((b) => ({
          id: b.id,
          speaker: getDisplayName(b.speakerCode),
          speakerCode: b.speakerCode,
          text: b.text,
          timestamp: b.timestamp,
        })),
      },
    });

    const transcriptionId: string = saveRes.transcriptionId;
    setMessage('Transcripción guardada. Subiendo audio...');

    // ── Paso 2 + 3: Subir audio directamente a S3 si hay grabación ───────
    if (recordedAudioChunks.value.length > 0) {
      const audioBlob = new Blob(recordedAudioChunks.value, { type: 'audio/webm' });
      const mimeType = audioBlob.type || 'audio/webm';

      // Solicitar URL firmada al backend
      const urlRes = await $fetch<any>(
        `${apiBase}/dictation/${transcriptionId}/audio-upload-url?mimeType=${encodeURIComponent(mimeType)}`,
        { method: 'GET', headers: authHeader },
      );

      // Subir el audio directamente a S3 con la URL firmada (sin pasar por la Lambda)
      const uploadRes = await fetch(urlRes.uploadUrl, {
        method: 'PUT',
        headers: { 'Content-Type': mimeType },
        body: audioBlob,
      });

      if (!uploadRes.ok) {
        console.warn(`[S3 Upload] Error al subir audio: ${uploadRes.status} ${uploadRes.statusText}`);
        setMessage('Transcripción guardada. No se pudo subir el audio.', true);
      } else {
        console.log(`[S3 Upload] Audio subido correctamente: ${urlRes.s3Key}`);
        setMessage('Sesión guardada correctamente con audio.');
      }
    } else {
      setMessage('Sesión guardada correctamente.');
    }
  } catch (err: any) {
    setMessage(`Error al guardar: ${err.message}`, true);
  } finally {
    saving.value = false;
  }
};
</script>

<style scoped>
.dictation-page {
  padding: 24px 16px;
  max-width: 1200px;
  margin: 0 auto;
}

.dictation-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  border-bottom: 1px solid #e0e0e0;
  padding-bottom: 16px;
  margin-bottom: 20px;
}

.back-link {
  display: inline-block;
  font-size: 0.88rem;
  color: #2e7d32;
  text-decoration: none;
  font-weight: 600;
  margin-bottom: 8px;
}

.page-title {
  font-size: 1.6rem;
  font-weight: 800;
  color: #121612;
  margin: 6px 0 4px;
}

.page-subtitle {
  color: #555;
  font-size: 0.9rem;
  margin: 0;
}

.user-badge-chip {
  background: #f1f8f6;
  border: 1px solid #c8e6c9;
  padding: 8px 14px;
  border-radius: 12px;
  text-align: right;
  font-size: 0.85rem;
}

.grid-layout {
  display: grid;
  grid-template-columns: 1fr 1.3fr;
  gap: 24px;
}

@media (max-width: 900px) {
  .grid-layout {
    grid-template-columns: 1fr;
  }
}

.control-card, .transcript-card {
  background: #ffffff;
  border: 1px solid #e5e7eb;
  border-radius: 16px;
  padding: 20px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.04);
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.card-header h2 {
  font-size: 1.15rem;
  font-weight: 700;
  margin: 0;
}

/* Grabadora Digital & Vúmetro Deck */
.audio-recorder-deck {
  background: #1e293b;
  color: #ffffff;
  border-radius: 14px;
  padding: 16px;
  margin-bottom: 16px;
  box-shadow: inset 0 2px 6px rgba(0, 0, 0, 0.2);
}

.recorder-top-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
}

.recording-time {
  display: flex;
  align-items: center;
  gap: 8px;
}

.record-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: #64748b;
}

.record-dot.blinking {
  background: #ef4444;
  animation: pulse-red 1s infinite;
}

@keyframes pulse-red {
  0% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.3; transform: scale(1.2); }
  100% { opacity: 1; transform: scale(1); }
}

.time-display {
  font-family: monospace;
  font-size: 1.2rem;
  font-weight: 700;
  letter-spacing: 1px;
  color: #38bdf8;
}

.audio-level-info {
  font-size: 0.8rem;
  color: #94a3b8;
}

.meter-bar-container {
  width: 100%;
  height: 8px;
  background: #334155;
  border-radius: 4px;
  overflow: hidden;
  margin-bottom: 12px;
}

.meter-bar-fill {
  height: 100%;
  transition: width 0.08s ease-out;
}

.meter-low { background: #22c55e; }
.meter-med { background: #eab308; }
.meter-high { background: #ef4444; }

.waveform-wrapper {
  background: #0f172a;
  border-radius: 8px;
  padding: 4px;
  display: flex;
  justify-content: center;
  align-items: center;
}

.waveform-canvas {
  width: 100%;
  height: 42px;
}

.form-body {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.field-group {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.field-group label {
  font-weight: 600;
  font-size: 0.82rem;
  color: #374151;
}

.speaker-mapping-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.mapping-chip {
  padding: 8px 10px;
  border-radius: 8px;
  border: 1px solid #e5e7eb;
}

.mapping-chip.tone-moss { background: #f1f8e9; border-color: #c8e6c9; }
.mapping-chip.tone-clay { background: #fff8e1; border-color: #ffe082; }

.chip-code {
  display: block;
  font-size: 0.72rem;
  font-weight: 700;
  color: #555;
  margin-bottom: 4px;
}

.speaker-name-input {
  width: 100%;
  padding: 4px 8px;
  font-size: 0.85rem;
  border: 1px solid #ccc;
  border-radius: 6px;
  background: #fff;
  margin: 0;
  height: 32px;
  box-sizing: border-box;
}

.recording-indicator {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 0.72rem;
  font-weight: 700;
  padding: 4px 10px;
  border-radius: 20px;
  background: #f3f4f6;
  color: #6b7280;
}

.recording-indicator.is-active {
  background: #e8f5e9;
  color: #2e7d32;
}

.recording-indicator .dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #9ca3af;
}

.recording-indicator.is-active .dot {
  background: #2e7d32;
  animation: pulse 1.2s infinite;
}

.action-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: center;
  margin-top: 20px;
  padding-top: 14px;
  border-top: 1px solid #eee;
}

.btn-record {
  background: #2e7d32 !important;
  color: #fff !important;
  height: 42px !important;
  line-height: 40px !important;
  padding: 0 18px !important;
  border-radius: 10px !important;
  font-weight: 700 !important;
  text-transform: none !important;
  box-shadow: 0 2px 6px rgba(46, 125, 50, 0.25) !important;
  display: inline-flex !important;
  align-items: center !important;
  gap: 8px !important;
}

.btn-stop {
  background: #c62828 !important;
  color: #fff !important;
  height: 42px !important;
  line-height: 40px !important;
  padding: 0 18px !important;
  border-radius: 10px !important;
  font-weight: 700 !important;
  text-transform: none !important;
  box-shadow: 0 2px 6px rgba(198, 40, 40, 0.25) !important;
  display: inline-flex !important;
  align-items: center !important;
  gap: 8px !important;
}

.btn-secondary-outline {
  background: #f3f4f6 !important;
  color: #374151 !important;
  border: 1px solid #d1d5db !important;
  border-radius: 10px !important;
  font-weight: 600 !important;
  font-size: 0.88rem !important;
  text-transform: none !important;
  box-shadow: none !important;
  height: 42px !important;
  line-height: 40px !important;
  padding: 0 16px !important;
  display: inline-flex !important;
  align-items: center !important;
  gap: 6px !important;
  cursor: pointer;
  transition: all 0.2s ease;
}

.btn-secondary-outline:hover:not(:disabled) {
  background: #e5e7eb !important;
  border-color: #9ca3af !important;
  color: #111827 !important;
}

.btn-secondary-outline:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.interim-box {
  background: #e8f5e9;
  border: 1px dashed #a5d6a7;
  border-radius: 12px;
  padding: 10px 14px;
  margin-bottom: 14px;
}

.empty-state {
  text-align: center;
  padding: 36px 16px;
  background: #f9fafb;
  border-radius: 12px;
  border: 1px dashed #d1d5db;
}

.empty-icon {
  font-size: 2.2rem;
  display: block;
  margin-bottom: 8px;
}

.blocks-container {
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-height: 420px;
  overflow-y: auto;
  padding: 4px 6px;
  scroll-behavior: smooth;
}

.transcript-block {
  display: flex;
  flex-direction: column;
  max-width: 72%;
  border-radius: 14px;
  padding: 8px 12px;
  border: 1px solid #e5e7eb;
}

/* Izquierda: S1 / Médico */
.transcript-block.align-left {
  align-self: flex-start;
  border-bottom-left-radius: 3px;
}

/* Derecha: S2 / Paciente */
.transcript-block.align-right {
  align-self: flex-end;
  border-bottom-right-radius: 3px;
  text-align: right;
}
.transcript-block.align-right .bubble-meta {
  flex-direction: row-reverse;
}

.transcript-block.tone-moss { background: #f1f8e9; border-color: #c8e6c9; }
.transcript-block.tone-clay { background: #fff8e1; border-color: #ffe082; }
.transcript-block.tone-ink  { background: #e8eaf6; border-color: #c5cae9; }

.bubble-meta {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 3px;
}

.bubble-speaker {
  font-size: 0.75rem;
  font-weight: 700;
  color: #424242;
}

.bubble-text {
  margin: 0;
  font-size: 0.92rem;
  line-height: 1.45;
  color: #212121;
  white-space: pre-wrap;
  word-break: break-word;
  user-select: text;
}

.interim-bubble {
  align-self: flex-start;
  background: #f5f5f5;
  border: 1px dashed #bdbdbd;
  border-radius: 12px;
  padding: 6px 12px;
  font-size: 0.85rem;
  color: #757575;
  font-style: italic;
  max-width: 70%;
  animation: pulse-interim 1.2s ease-in-out infinite;
}

@keyframes pulse-interim {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.5; }
}

.interim-dot {
  color: #43a047;
  font-size: 1.1rem;
}

.transcript-footer {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 16px;
  padding-top: 12px;
  border-top: 1px solid #eee;
}

.audio-test-player-container {
  background: #f0fdf4;
  border: 1px solid #bbf7d0;
  border-radius: 12px;
  padding: 12px 14px;
}

.audio-test-label {
  display: block;
  font-size: 0.8rem;
  font-weight: 700;
  color: #166534;
  margin-bottom: 6px;
}

.audio-test-player {
  width: 100%;
  height: 38px;
  border-radius: 8px;
}
</style>
