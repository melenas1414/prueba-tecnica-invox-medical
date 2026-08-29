<template>
  <header v-if="isLoggedIn" class="navbar-wrapper z-depth-2">
    <div class="nav-container">
      <!-- LOGO / BRAND -->
      <NuxtLink to="/" class="brand-logo">
        <span class="logo-icon">🎙️</span>
        <div class="logo-text">
          <span class="brand-name">Invox Medical</span>
          <span class="brand-sub">Audio & Speech AI</span>
        </div>
      </NuxtLink>

      <!-- MENÚ DE NAVEGACIÓN PRINCIPAL -->
      <div class="main-nav">
        <NuxtLink to="/" class="nav-link" :class="{ active: route.path === '/' }">
          <span class="nav-icon">🏠</span>
          <span>Inicio</span>
        </NuxtLink>
        <NuxtLink to="/modules/dictado" class="nav-link" :class="{ active: route.path.startsWith('/modules/dictado') }">
          <span class="nav-icon">🎙️</span>
          <span>Dictado</span>
        </NuxtLink>
        <NuxtLink to="/modules/transcripcion" class="nav-link" :class="{ active: route.path.startsWith('/modules/transcripcion') }">
          <span class="nav-icon">🎵</span>
          <span>Transcripción</span>
        </NuxtLink>
        <NuxtLink to="/modules/historial" class="nav-link" :class="{ active: route.path.startsWith('/modules/historial') }">
          <span class="nav-icon">📂</span>
          <span>Historial</span>
        </NuxtLink>
      </div>

      <!-- WIDGET DE USUARIO Y BOTÓN CERRAR SESIÓN -->
      <div class="user-widget">
        <NuxtLink v-if="userEmail" to="/profile/edit" class="user-badge" title="Editar mi perfil de usuario">
          <span class="user-icon">👤</span>
          <span class="user-email">{{ userEmail }}</span>
          <span class="edit-icon">✏️</span>
        </NuxtLink>
        <button
          class="btn-logout waves-effect waves-light"
          :disabled="isLoggingOut"
          title="Cerrar sesión activa"
          @click="logout"
        >
          <span class="logout-icon">{{ isLoggingOut ? '⏳' : '🚪' }}</span>
          <span>{{ isLoggingOut ? 'Cerrando sesión...' : 'Cerrar Sesión' }}</span>
        </button>
      </div>
    </div>
  </header>
</template>

<script setup lang="ts">
import { ref, onMounted, watch } from 'vue';

const route = useRoute();
const isLoggedIn = ref(false);
const userEmail = ref('');
const isLoggingOut = ref(false);

function checkSession() {
  if (typeof window !== 'undefined') {
    const sessionStr = localStorage.getItem('invox-session');
    if (sessionStr) {
      try {
        const session = JSON.parse(sessionStr);
        if (session && session.token) {
          isLoggedIn.value = true;
          userEmail.value = session.profile?.email || session.email || session.username || 'Usuario';
          return;
        }
      } catch {}
    }
  }
  isLoggedIn.value = false;
  userEmail.value = '';
}

async function logout() {
  if (isLoggingOut.value) return;
  isLoggingOut.value = true;

  // Breve transición de limpieza de sesión
  await new Promise((resolve) => setTimeout(resolve, 500));

  if (typeof window !== 'undefined') {
    localStorage.removeItem('invox-session');
    localStorage.removeItem('invox-history');
    window.dispatchEvent(new Event('invox-session-changed'));
  }
  isLoggedIn.value = false;
  userEmail.value = '';
  isLoggingOut.value = false;
  await navigateTo('/');
}

watch(() => route.path, () => {
  checkSession();
});

onMounted(() => {
  checkSession();
  if (typeof window !== 'undefined') {
    window.addEventListener('storage', checkSession);
    window.addEventListener('invox-session-changed', checkSession);
  }
});
</script>

<style scoped>
.navbar-wrapper {
  background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%);
  color: #ffffff;
  position: sticky;
  top: 0;
  z-index: 1000;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}
.nav-container {
  max-width: 1280px;
  margin: 0 auto;
  padding: 0 20px;
  height: 64px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

/* BRAND / LOGO */
.brand-logo {
  display: flex;
  align-items: center;
  gap: 10px;
  text-decoration: none;
  color: #ffffff;
  flex-shrink: 0;
  height: 100%;
}
.brand-logo:hover {
  opacity: 0.9;
}
.logo-icon {
  font-size: 1.8rem;
  line-height: 1;
}
.logo-text {
  display: flex;
  flex-direction: column;
  justify-content: center;
  line-height: 1.1;
}
.brand-name {
  font-weight: 800;
  font-size: 1.15rem;
  line-height: 1.2;
  letter-spacing: 0.02em;
  background: linear-gradient(135deg, #2dd4bf 0%, #38bdf8 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  display: block;
}
.brand-sub {
  font-size: 0.65rem;
  line-height: 1;
  color: #94a3b8;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  display: block;
  margin-top: 2px;
}

/* MENÚ NAVEGACIÓN - Neutraliza clases por defecto de Materialize CSS nav */
.main-nav {
  display: flex !important;
  align-items: center !important;
  gap: 4px !important;
  height: auto !important;
  line-height: normal !important;
  background: rgba(255, 255, 255, 0.06) !important;
  box-shadow: none !important;
  padding: 4px 6px !important;
  border-radius: 12px !important;
  border: 1px solid rgba(255, 255, 255, 0.1) !important;
}
.nav-link {
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  gap: 6px !important;
  padding: 0 16px !important;
  height: 38px !important;
  line-height: 38px !important;
  border-radius: 8px !important;
  color: #cbd5e1 !important;
  text-decoration: none !important;
  font-size: 0.88rem !important;
  font-weight: 600 !important;
  transition: all 0.2s ease !important;
  box-sizing: border-box !important;
}
.nav-link:hover {
  background: rgba(255, 255, 255, 0.1) !important;
  color: #ffffff !important;
}
.nav-link.active {
  background: linear-gradient(135deg, #0d9488 0%, #0284c7 100%) !important;
  color: #ffffff !important;
  box-shadow: 0 2px 10px rgba(13, 148, 136, 0.4) !important;
}
.nav-icon {
  font-size: 1rem;
  line-height: 1;
}

/* USER WIDGET */
.user-widget {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-shrink: 0;
}
.user-badge {
  display: flex;
  align-items: center;
  gap: 6px;
  background: rgba(255, 255, 255, 0.08);
  padding: 6px 12px;
  border-radius: 20px;
  font-size: 0.82rem;
  color: #e2e8f0;
  border: 1px solid rgba(255, 255, 255, 0.1);
  text-decoration: none;
  cursor: pointer;
  transition: all 0.2s;
}
.user-badge:hover {
  background: rgba(255, 255, 255, 0.18);
  color: #ffffff;
  border-color: #2dd4bf;
  box-shadow: 0 2px 8px rgba(45, 212, 191, 0.25);
}
.edit-icon {
  font-size: 0.75rem;
  opacity: 0.7;
}
.user-badge:hover .edit-icon {
  opacity: 1;
}
.user-email {
  max-width: 180px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-weight: 500;
}
.btn-logout {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: rgba(239, 68, 68, 0.15);
  color: #fca5a5;
  border: 1px solid rgba(239, 68, 68, 0.3);
  padding: 0 14px;
  height: 36px;
  line-height: 36px;
  border-radius: 8px;
  font-size: 0.82rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
}
.btn-logout:disabled {
  opacity: 0.7;
  cursor: wait;
}
.btn-logout:hover:not(:disabled) {
  background: #ef4444;
  color: #ffffff;
  border-color: #ef4444;
  box-shadow: 0 2px 10px rgba(239, 68, 68, 0.4);
}

@media (max-width: 768px) {
  .nav-container {
    flex-wrap: wrap;
    height: auto;
    padding: 12px 16px;
  }
  .main-nav {
    order: 3;
    width: 100%;
    justify-content: space-around;
  }
  .user-email {
    display: none;
  }
}
</style>
