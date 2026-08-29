<template>
  <div class="layout-wrapper">
    <AppNavbar />
    <main class="page-content">
      <slot />
    </main>
    <AppFooter />
  </div>
</template>

<style scoped>
.layout-wrapper {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background-color: #f8fafc;
}
.page-content {
  flex: 1;
}
</style>
