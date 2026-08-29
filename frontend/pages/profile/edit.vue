<template>
  <main class="bento-container profile-page">
    <section class="profile-editor material-card z-depth-1">
      <div class="section-heading">
        <div>
          <span class="badge-moss">Mi Cuenta</span>
          <h1 class="page-title">Editar Perfil de Usuario</h1>
          <p class="profile-lede">Actualiza tus datos y preferencias personales registradas en el sistema.</p>
        </div>
        <button class="icon-button" type="button" aria-label="Volver" @click="navigateTo('/')">×</button>
      </div>

      <div v-if="message" class="workspace-message" :class="{ 'workspace-message-error': hasError }">{{ message }}</div>

      <div v-if="fetchingProfile" class="loading-state p-4 text-center">
        <p>Cargando información de tu perfil...</p>
      </div>

      <form v-else class="editor-grid" @submit.prevent="saveProfile">
        <label>Nombre completo
          <input v-model="form.fullName" required class="option-input" placeholder="ej: Dr. Santiago Galán" />
        </label>
        <label>Email
          <input :value="profile.email" disabled class="option-input" />
        </label>
        <label>Organización / Hospital
          <input v-model="form.organization" class="option-input" placeholder="ej: Centro Médico OnlineExpansions" />
        </label>
        <label>Especialidad Médica
          <input v-model="form.specialty" class="option-input" placeholder="ej: Radiología / Cardiología" />
        </label>
        <label class="lang-selector-label">🌐 Idioma principal de dictado
          <select v-model="form.preferredLanguage" class="option-select browser-default">
            <option value="es">Español (es)</option>
            <option value="en">English (en)</option>
            <option value="pt">Português (pt)</option>
            <option value="fr">Français (fr)</option>
            <option value="de">Deutsch (de)</option>
            <option value="it">Italiano (it)</option>
          </select>
        </label>
        <div class="editor-actions mt-3">
          <button class="btn-md-secondary" type="button" @click="navigateTo('/')">Cancelar</button>
          <button class="btn-md-primary" type="submit" :disabled="loading">{{ loading ? 'Guardando...' : 'Guardar cambios' }}</button>
        </div>
      </form>
    </section>
  </main>
</template>

<script setup lang="ts">
import { reactive, ref, onMounted } from 'vue';

const getApiBaseUrl = () => {
  const config = useRuntimeConfig();
  return (config.public.apiBaseUrl as string) || 'http://localhost:3333/dev';
};

const loading = ref(false);
const fetchingProfile = ref(true);
const message = ref('');
const hasError = ref(false);
const profile = reactive<any>({});
const form = reactive({
  fullName: '',
  specialty: '',
  organization: '',
  preferredLanguage: 'es',
});

async function loadProfile() {
  fetchingProfile.value = true;
  message.value = '';
  hasError.value = false;

  // Carga inicial rápida desde caché local si existe
  const session = getSessionData();
  if (session && session.profile) {
    Object.assign(profile, session.profile);
    Object.assign(form, {
      fullName: session.profile.fullName || '',
      specialty: session.profile.specialty || '',
      organization: session.profile.organization || '',
      preferredLanguage: session.profile.preferredLanguage || 'es',
    });
  }

  // Petición oficial a /profile/me para obtener datos frescos del backend
  try {
    const res = await fetchWithAuth(`${getApiBaseUrl()}/profile/me`);
    if (res.ok) {
      const data = await res.json();
      if (data && (data.userId || data.email)) {
        Object.assign(profile, data);
        Object.assign(form, {
          fullName: data.fullName || '',
          specialty: data.specialty || '',
          organization: data.organization || '',
          preferredLanguage: data.preferredLanguage || 'es',
        });
        // Actualizamos la caché local
        if (session) {
          localStorage.setItem('invox-session', JSON.stringify({ ...session, profile: data }));
          window.dispatchEvent(new Event('invox-session-changed'));
        }
      }
    }
  } catch (err: any) {
    console.warn('⚠️ Error al cargar /profile/me:', err);
  } finally {
    fetchingProfile.value = false;
  }
}

onMounted(() => {
  loadProfile();
});

const saveProfile = async () => {
  loading.value = true;
  message.value = '';
  hasError.value = false;
  try {
    const res = await fetchWithAuth(`${getApiBaseUrl()}/profile/me`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form }),
    });

    if (res.ok) {
      const responseData = await res.json();
      const updatedProfile = responseData.userProfile || { ...profile, ...form };
      const session = getSessionData();
      if (session) {
        localStorage.setItem('invox-session', JSON.stringify({ ...session, profile: updatedProfile }));
        window.dispatchEvent(new Event('invox-session-changed'));
      }
      message.value = 'Perfil actualizado correctamente en el sistema.';
      setTimeout(() => {
        navigateTo('/');
      }, 1000);
    } else {
      const errData = await res.json().catch(() => ({}));
      message.value = `No se pudo actualizar el perfil: ${errData.message || res.statusText}`;
      hasError.value = true;
    }
  } catch (error: any) {
    message.value = `No se pudo actualizar el perfil: ${error.message}`;
    hasError.value = true;
  } finally {
    loading.value = false;
  }
};
</script>

<style scoped>
.profile-page {
  max-width: 680px;
  margin: 40px auto;
  padding: 0 16px;
}

.profile-editor {
  padding: 32px;
  border-radius: 20px;
  background: #ffffff;
}

.section-heading {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 24px;
}

.profile-lede {
  font-size: 0.9rem;
  color: #64748b;
  margin-top: 4px;
}

.icon-button {
  background: transparent;
  border: none;
  font-size: 1.8rem;
  color: #94a3b8;
  cursor: pointer;
  line-height: 1;
}

.icon-button:hover {
  color: #0f172a;
}

.editor-grid {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.editor-grid label {
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 0.88rem;
  font-weight: 600;
  color: #334155;
}

.option-input {
  width: 100%;
  padding: 10px 14px;
  border-radius: 8px;
  border: 1px solid #cbd5e1;
  font-size: 0.95rem;
  box-sizing: border-box;
  transition: border-color 0.2s;
}

.option-input:focus {
  outline: none;
  border-color: #0d9488;
  box-shadow: 0 0 0 3px rgba(13, 148, 136, 0.15);
}

.option-input:disabled {
  background-color: #f1f5f9;
  color: #64748b;
  cursor: not-allowed;
}

.editor-actions {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}
</style>
