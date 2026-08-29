<template>
  <main class="bento-container module-page">
    <NuxtLink to="/" class="back-link">← Volver al espacio de trabajo</NuxtLink>
    <section class="module-page-intro">
      <span class="eyebrow">Módulo</span>
      <h1>{{ moduleTitle }}</h1>
      <p>Este espacio está preparado para incorporar esta herramienta en una página independiente.</p>
      <span class="coming-soon">Próximamente</span>
    </section>
  </main>
</template>

<script setup lang="ts">
const route = useRoute();
const titles: Record<string, string> = {
  dictado: 'Dictado',
  historial: 'Historial',
  almacenamiento: 'Almacenamiento',
};
const moduleTitle = computed(() => titles[String(route.params.slug)] || 'Módulo');
</script>
