<template>
  <footer class="app-footer">
    <div class="footer-container">
      <div class="footer-brand">
        <span class="footer-title">Invox Medical — Prueba Técnica</span>
        <span class="footer-author">Desarrollado por <strong>Santiago Galán</strong> (OnlineExpansions)</span>
      </div>
      <div class="footer-links">
        <a href="https://onlineexpansions.com" target="_blank" rel="noopener" class="footer-link">onlineexpansions.com</a>
        <span class="dot">•</span>
        <a href="https://github.com/melenas1414" target="_blank" rel="noopener" class="footer-link">GitHub</a>
        <span class="dot">•</span>
        <a href="https://linkedin.com/in/santiago-galan-tapias" target="_blank" rel="noopener" class="footer-link">LinkedIn</a>
        <span class="dot">•</span>
        <span class="footer-license">Licencia GPLv3</span>
      </div>
    </div>
  </footer>
</template>

<style scoped>
.app-footer {
  background: #0f172a;
  color: #94a3b8;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
  padding: 20px 0;
  margin-top: 40px;
  font-size: 0.82rem;
}
.footer-container {
  max-width: 1280px;
  margin: 0 auto;
  padding: 0 20px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
}
.footer-brand {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.footer-title {
  color: #e2e8f0;
  font-weight: 700;
}
.footer-author strong {
  color: #2dd4bf;
}
.footer-links {
  display: flex;
  align-items: center;
  gap: 8px;
}
.footer-link {
  color: #38bdf8;
  text-decoration: none;
  transition: color 0.2s;
}
.footer-link:hover {
  color: #7dd3fc;
  text-decoration: underline;
}
.dot {
  color: #475569;
}
.footer-license {
  color: #64748b;
}
</style>
