<template>
  <div class="bento-container">
    <!-- ── PANTALLA DE CARGA INICIAL (Verificación de sesión) ──────────────── -->
    <div v-if="isCheckingAuth" class="initial-loading-screen">
      <div class="loading-card z-depth-2">
        <div class="loading-logo-wrapper">
          <span class="loading-icon">🎙️</span>
          <div class="loading-spinner"></div>
        </div>
        <h2 class="loading-title">Invox Medical AI</h2>
        <p class="loading-subtitle">Verificando sesión de usuario...</p>
      </div>
    </div>

    <template v-else>
      <!-- ── USUARIO NO AUTENTICADO: FORMULARIO AUTENTICACIÓN COGNITO ───────── -->
      <div v-if="!userProfile" class="auth-screen">
        <div class="auth-card material-card z-depth-2">
          <div class="auth-brand">
            <span class="badge-moss">Plataforma Médica IA</span>
            <h2 class="auth-title">Invox Medical</h2>
            <p class="auth-lede">Inicia sesión o crea tu cuenta para acceder a las herramientas de transcripción.</p>
          </div>

          <div v-if="statusMessage" class="workspace-message" :class="{ 'workspace-message-error': isError }">
            {{ statusMessage }}
          </div>

          <!-- LOGIN -->
          <form v-if="activeTab === 'login'" class="auth-form" @submit.prevent="handleLogin">
            <label class="auth-label" for="login-email">Correo electrónico</label>
            <input
              id="login-email"
              v-model="loginForm.email"
              type="email"
              required
              placeholder="ejemplo@hospital.com"
            />

            <label class="auth-label" for="login-password">Contraseña</label>
            <input
              id="login-password"
              v-model="loginForm.password"
              type="password"
              required
              placeholder="••••••••"
            />

            <label class="auth-remember">
              <input v-model="rememberMe" type="checkbox" />
              <span>Recordarme en este navegador</span>
            </label>

            <button type="submit" class="btn-md-primary width-100 mt-3" :disabled="loading">
              <span>{{ loading ? 'Iniciando sesión...' : 'Iniciar Sesión' }}</span>
              <span>➔</span>
            </button>

            <div class="auth-links">
              <button type="button" class="auth-link" @click="openForgotPassword">¿Olvidaste tu contraseña?</button>
            </div>

            <hr class="auth-divider" />

            <button type="button" class="btn-md-secondary width-100" @click="activeTab = 'register'">
              Crear una cuenta nueva
            </button>
          </form>

          <!-- REGISTER -->
          <form v-else-if="activeTab === 'register'" class="auth-form" @submit.prevent="handleRegister">
            <p class="auth-lede">Crea tu identidad en Cognito y tu perfil en DynamoDB.</p>

            <label class="auth-label" for="reg-email">Correo electrónico *</label>
            <input id="reg-email" v-model="registerForm.email" type="email" required placeholder="doctor@clinica.es" />

            <label class="auth-label" for="reg-password">Contraseña (mín. 8 caracteres) *</label>
            <input id="reg-password" v-model="registerForm.password" type="password" required placeholder="••••••••" />

            <label class="auth-label" for="reg-fullname">Nombre y apellidos *</label>
            <input id="reg-fullname" v-model="registerForm.fullName" type="text" required placeholder="Dr. Carlos Mendoza" />

            <label class="auth-label" for="reg-organization">Centro / Empresa *</label>
            <input id="reg-organization" v-model="registerForm.organization" type="text" required placeholder="Hospital San Rafael" />

            <label class="auth-label" for="reg-specialty">Especialidad / Rol *</label>
            <select id="reg-specialty" v-model="registerForm.specialty" class="browser-default option-select" required>
              <option value="" disabled>Selecciona tu especialidad</option>
              <option value="Radiología">Radiología</option>
              <option value="Cardiología">Cardiología</option>
              <option value="Anatomía Patológica">Anatomía Patológica</option>
              <option value="Oncología">Oncología</option>
              <option value="Medicina Interna">Medicina Interna</option>
              <option value="Cirugía General">Cirugía General</option>
              <option value="Transcriptor">Transcriptor</option>
              <option value="Otro">Otro / General</option>
            </select>

            <label class="auth-label" for="reg-language">Idioma principal *</label>
            <select id="reg-language" v-model="registerForm.preferredLanguage" class="browser-default option-select" required>
              <option value="es">Español (España) [es]</option>
              <option value="en">English [en]</option>
              <option value="pt">Português [pt]</option>
              <option value="fr">Français [fr]</option>
              <option value="de">Deutsch [de]</option>
              <option value="it">Italiano [it]</option>
            </select>

            <button type="submit" class="btn-md-primary width-100 mt-3" :disabled="loading">
              <span>{{ loading ? 'Registrando...' : 'Completar registro' }}</span>
            </button>

            <button type="button" class="btn-md-secondary width-100 mt-2" @click="activeTab = 'login'">
              ← Volver al inicio de sesión
            </button>
          </form>

          <!-- CONFIRM CODE -->
          <form v-else-if="activeTab === 'confirm'" class="auth-form" @submit.prevent="handleConfirm">
            <p class="auth-lede">Ingresa el código enviado a tu correo para verificar la cuenta.</p>

            <label class="auth-label" for="conf-email">Correo electrónico</label>
            <input id="conf-email" v-model="confirmForm.email" type="email" required />

            <label class="auth-label" for="conf-code">Código de confirmación</label>
            <input id="conf-code" v-model="confirmForm.code" type="text" placeholder="123456" required />

            <button type="submit" class="btn-md-primary width-100 mt-3" :disabled="loading">
              Confirmar cuenta
            </button>

            <button type="button" class="btn-md-secondary width-100 mt-2" @click="activeTab = 'login'">
              ← Volver al inicio de sesión
            </button>
          </form>

          <!-- FORGOT PASSWORD -->
          <form v-else-if="activeTab === 'forgot'" class="auth-form" @submit.prevent="handleRequestReset">
            <p class="auth-lede">Introduce tu correo de acceso para recibir el código de restablecimiento.</p>

            <label class="auth-label" for="forgot-email">Correo electrónico</label>
            <input id="forgot-email" v-model="forgotForm.email" type="email" required placeholder="ejemplo@hospital.com" />

            <button type="submit" class="btn-md-primary width-100 mt-3" :disabled="loading">
              {{ loading ? 'Enviando código...' : 'Enviar código de restablecimiento' }}
            </button>

            <button type="button" class="btn-md-secondary width-100 mt-2" @click="activeTab = 'login'">
              ← Volver al inicio de sesión
            </button>
          </form>

          <!-- RESET CONFIRM -->
          <form v-else-if="activeTab === 'reset'" class="auth-form" @submit.prevent="handleConfirmReset">
            <p class="auth-lede">Introduce el código recibido y tu nueva contraseña.</p>

            <label class="auth-label" for="reset-email">Correo electrónico</label>
            <input id="reset-email" v-model="resetForm.email" type="email" required />

            <label class="auth-label" for="reset-code">Código de confirmación</label>
            <input id="reset-code" v-model="resetForm.code" type="text" placeholder="123456" required />

            <label class="auth-label" for="reset-password">Nueva contraseña (mín. 8 caracteres)</label>
            <input id="reset-password" v-model="resetForm.newPassword" type="password" required placeholder="••••••••" />

            <button type="submit" class="btn-md-primary width-100 mt-3" :disabled="loading">
              {{ loading ? 'Restableciendo...' : 'Restablecer contraseña' }}
            </button>

            <button type="button" class="btn-md-secondary width-100 mt-2" @click="activeTab = 'forgot'">
              ← Volver a solicitar código
            </button>
          </form>
        </div>
      </div>

      <!-- ── USUARIO AUTENTICADO: DASHBOARD DE MÓDULOS ──────────────────────── -->
      <section v-else class="workspace-shell">
        <header class="hero-banner material-card z-depth-1">
          <div class="hero-content">
            <span class="badge-moss">Espacio de Trabajo Activo</span>
            <h1 class="hero-title">¡Bienvenido, {{ userProfile.fullName || userProfile.email }}!</h1>
            <p class="hero-sub">Selecciona una herramienta para comenzar tu trabajo de transcripción con IA.</p>
          </div>
        </header>

        <div v-if="statusMessage" class="workspace-message" :class="{ 'workspace-message-error': isError }">
          {{ statusMessage }}
        </div>

        <div class="module-layout">
          <div class="section-heading">
            <div>
              <span class="eyebrow">Herramientas</span>
              <h2>Módulos Disponibles</h2>
            </div>
            <span class="module-count">{{ modules.length }} Módulos</span>
          </div>

          <div class="module-grid">
            <NuxtLink
              v-for="module in modules"
              :key="module.path"
              :to="module.path"
              class="module-card z-depth-1"
              :class="`module-${module.tone}`"
            >
              <div class="card-header">
                <span class="module-icon">{{ module.icon }}</span>
                <span class="module-status">{{ module.status }}</span>
              </div>
              <h3 class="card-title">{{ module.title }}</h3>
              <p class="card-desc">{{ module.description }}</p>
              <div class="card-action">
                <span>Abrir herramienta</span>
                <span class="arrow">➔</span>
              </div>
            </NuxtLink>
          </div>
        </div>
      </section>
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue';
import { cognitoSignUp, cognitoConfirmSignUp, cognitoSignIn, cognitoForgotPassword, cognitoConfirmForgotPassword } from '~/utils/cognito';

const activeTab = ref<'login' | 'register' | 'confirm' | 'forgot' | 'reset'>('login');
const loading = ref(false);
const isCheckingAuth = ref(true);
const statusMessage = ref('');
const isError = ref(false);

const userProfile = ref<any>(null);
const userToken = ref<string>('');

function syncSession() {
  if (typeof window === 'undefined') return;
  const storedSession = localStorage.getItem('invox-session');
  if (storedSession) {
    try {
      const session = JSON.parse(storedSession);
      if (session && session.token) {
        userToken.value = session.token;
        userProfile.value = session.profile || { email: session.email || 'Usuario' };
        return;
      }
    } catch {}
  }
  userToken.value = '';
  userProfile.value = null;
}

onMounted(async () => {
  syncSession();

  if (typeof window !== 'undefined') {
    window.addEventListener('storage', syncSession);
    window.addEventListener('invox-session-changed', syncSession);
  }

  // Solo si tenemos token pero NO el perfil cargado, consultamos en segundo plano
  if (userToken.value && (!userProfile.value || !userProfile.value.email)) {
    try {
      const apiUrl = `${getApiBaseUrl()}/profile/me`;
      const profileRes = await $fetch<any>(apiUrl, {
        headers: { Authorization: `Bearer ${userToken.value}` },
      });
      if (profileRes && (profileRes.userId || profileRes.email)) {
        userProfile.value = profileRes;
        const session = JSON.parse(localStorage.getItem('invox-session') || '{}');
        localStorage.setItem(
          'invox-session',
          JSON.stringify({ ...session, profile: profileRes }),
        );
      }
    } catch (err: any) {
      console.warn('⚠️ Error al obtener perfil /profile/me:', err);
      const is401 = err?.status === 401 || err?.statusCode === 401 || err?.response?.status === 401;
      if (is401) {
        userToken.value = '';
        userProfile.value = null;
        localStorage.removeItem('invox-session');
        if (typeof window !== 'undefined') window.dispatchEvent(new Event('invox-session-changed'));
        setMessage('Tu sesión ha expirado. Por favor, inicia sesión de nuevo.', true);
      }
    }
  }

  setTimeout(() => {
    isCheckingAuth.value = false;
  }, 100);
});

const modules = [
  {
    path: '/modules/dictado',
    title: 'Dictado en Tiempo Real',
    description: 'Dictado directo por micrófono con reconocimiento de voz en vivo y diarisación por IA (Médico / Paciente).',
    icon: '🎙️',
    status: 'En Vivo',
    tone: 'moss',
  },
  {
    path: '/modules/transcripcion',
    title: 'Transcripción de Archivos',
    description: 'Sube archivos de audio o vídeo (MP3, WAV, M4A, OGG, MP4) para transcribirlos automáticamente.',
    icon: '🎵',
    status: 'IA Batch',
    tone: 'ink',
  },
  {
    path: '/modules/historial',
    title: 'Historial de Sesiones',
    description: 'Gestiona tu historial completo, filtra por fechas, descarga audios de S3 o elimina registros.',
    icon: '📂',
    status: 'Gestión',
    tone: 'clay',
  },
];

const registerForm = reactive({
  email: '',
  password: '',
  fullName: '',
  specialty: 'Radiología',
  organization: '',
  preferredLanguage: 'es',
});

const loginForm = reactive({ email: '', password: '' });
const rememberMe = ref(true);
const confirmForm = reactive({ email: '', code: '' });
const forgotForm = reactive({ email: '' });
const resetForm = reactive({ email: '', code: '', newPassword: '' });

function setMessage(msg: string, error = false) {
  statusMessage.value = msg;
  isError.value = error;
}

async function handleLogin() {
  loading.value = true;
  setMessage('');
  try {
    const res = await cognitoSignIn(loginForm.email, loginForm.password);
    userToken.value = res.idToken;

    let profile: any = { userId: res.userSub, email: loginForm.email };
    try {
      const profileRes = await $fetch<any>(`${getApiBaseUrl()}/profile/me`, {
        headers: { Authorization: `Bearer ${res.idToken}` },
      });
      if (profileRes) profile = profileRes;
    } catch {}

    userProfile.value = profile;
    localStorage.setItem(
      'invox-session',
      JSON.stringify({ token: res.idToken, refreshToken: res.refreshToken, profile }),
    );
    setMessage('');
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('storage'));
      window.dispatchEvent(new Event('invox-session-changed'));
    }
  } catch (err: any) {
    setMessage(err.message || 'Error al iniciar sesión', true);
  } finally {
    loading.value = false;
  }
}

async function handleRegister() {
  loading.value = true;
  setMessage('');
  try {
    await cognitoSignUp(registerForm.email, registerForm.password, [
      { Name: 'name', Value: registerForm.fullName },
      { Name: 'email', Value: registerForm.email },
    ]);
    confirmForm.email = registerForm.email;
    activeTab.value = 'confirm';
    setMessage('Cuenta creada. Introduce el código enviado a tu correo.');
  } catch (err: any) {
    setMessage(err.message || 'Error al registrar usuario', true);
  } finally {
    loading.value = false;
  }
}

async function handleConfirm() {
  loading.value = true;
  setMessage('');
  try {
    await cognitoConfirmSignUp(confirmForm.email, confirmForm.code);
    activeTab.value = 'login';
    loginForm.email = confirmForm.email;
    setMessage('Cuenta confirmada con éxito. Ya puedes iniciar sesión.');
  } catch (err: any) {
    setMessage(err.message || 'Código de confirmación no válido', true);
  } finally {
    loading.value = false;
  }
}

function openForgotPassword() {
  forgotForm.email = loginForm.email;
  activeTab.value = 'forgot';
  setMessage('');
}

async function handleRequestReset() {
  loading.value = true;
  setMessage('');
  try {
    await cognitoForgotPassword(forgotForm.email);
    resetForm.email = forgotForm.email;
    activeTab.value = 'reset';
    setMessage('Código de restablecimiento enviado.');
  } catch (err: any) {
    setMessage(err.message || 'Error al solicitar restablecimiento', true);
  } finally {
    loading.value = false;
  }
}

async function handleConfirmReset() {
  loading.value = true;
  setMessage('');
  try {
    await cognitoConfirmForgotPassword(resetForm.email, resetForm.code, resetForm.newPassword);
    activeTab.value = 'login';
    loginForm.email = resetForm.email;
    setMessage('Contraseña restablecida. Puedes iniciar sesión con tu nueva clave.');
  } catch (err: any) {
    setMessage(err.message || 'Error al restablecer la contraseña', true);
  } finally {
    loading.value = false;
  }
}
</script>

<style scoped>
.bento-container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 32px 20px;
}

/* CARGA INICIAL */
.initial-loading-screen {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 60vh;
}
.loading-card {
  background: #ffffff;
  padding: 40px;
  border-radius: 20px;
  text-align: center;
}
.loading-icon {
  font-size: 3rem;
}
.loading-spinner {
  width: 36px;
  height: 36px;
  border: 4px solid #e2e8f0;
  border-top-color: #0d9488;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
  margin: 16px auto;
}
@keyframes spin { to { transform: rotate(360deg); } }
.loading-title { font-weight: 800; font-size: 1.5rem; color: #0f172a; margin: 8px 0 4px; }
.loading-subtitle { color: #64748b; font-size: 0.9rem; margin: 0; }

/* AUTH SCREEN */
.auth-screen {
  display: flex;
  justify-content: center;
  padding: 24px 0;
}
.auth-card {
  width: 100%;
  max-width: 440px;
}
.auth-title {
  font-size: 1.8rem;
  font-weight: 800;
  color: #0f172a;
  margin: 12px 0 6px;
}
.auth-lede {
  color: #64748b;
  font-size: 0.9rem;
  margin-bottom: 20px;
}
.auth-form {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.auth-label {
  font-weight: 700;
  font-size: 0.8rem;
  color: #334155;
  margin-top: 8px;
}
.auth-form input, select.option-select {
  border: 1px solid #cbd5e1;
  border-radius: 10px;
  padding: 10px 14px;
  font-size: 0.9rem;
  width: 100%;
  box-sizing: border-box;
}
.auth-remember {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 0.85rem;
  color: #475569;
  margin-top: 10px;
}
.width-100 { width: 100%; }
.mt-2 { margin-top: 8px; }
.mt-3 { margin-top: 16px; }

/* HERO BANNER */
.hero-banner {
  background: linear-gradient(135deg, #ffffff 0%, #f1f5f9 100%);
  border-left: 6px solid #0d9488;
  margin-bottom: 32px;
}
.hero-title {
  font-size: 2.2rem;
  font-weight: 800;
  color: #0f172a;
  margin: 12px 0 6px;
}
.hero-sub {
  color: #475569;
  font-size: 1.05rem;
  margin: 0;
}

/* MODULE GRID */
.module-layout { margin-top: 24px; }
.section-heading {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  margin-bottom: 20px;
}
.section-heading h2 { font-size: 1.6rem; font-weight: 800; color: #0f172a; margin: 4px 0 0; }
.eyebrow { font-size: 0.75rem; font-weight: 800; color: #0d9488; text-transform: uppercase; letter-spacing: 0.08em; }
.module-count { font-size: 0.85rem; font-weight: 600; color: #64748b; }

.module-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
  gap: 20px;
}
.module-card {
  background: #ffffff;
  border-radius: 16px;
  padding: 24px;
  text-decoration: none;
  border: 1px solid #e2e8f0;
  display: flex;
  flex-direction: column;
  transition: all 0.2s ease;
}
.module-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 12px 28px -4px rgba(0, 0, 0, 0.1) !important;
  border-color: #cbd5e1;
}
.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}
.module-icon { font-size: 2.2rem; }
.module-status {
  font-size: 0.72rem;
  font-weight: 800;
  padding: 4px 10px;
  border-radius: 20px;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  background: #e0f2fe;
  color: #0369a1;
}
.card-title { font-size: 1.35rem; font-weight: 800; color: #0f172a; margin: 0 0 8px; }
.card-desc { color: #64748b; font-size: 0.9rem; line-height: 1.5; margin: 0; flex: 1; }
.card-action {
  margin-top: 20px;
  display: flex;
  align-items: center;
  gap: 6px;
  font-weight: 700;
  font-size: 0.88rem;
  color: #0d9488;
}
.arrow { transition: transform 0.2s; }
.module-card:hover .arrow { transform: translateX(4px); }
</style>
