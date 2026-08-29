# Materialize CSS Component Reference

Author: Santiago Galán  
Company: OnlineExpansions  
Website: [onlineexpansions.com](https://onlineexpansions.com)  

---

## 1. Buttons & Action Elements

### Raised Buttons
Standard Material Design action buttons with elevation shadow and wave ripple effect.

```html
<!-- Primary Button -->
<a class="waves-effect waves-light btn teal">
  <i class="material-icons left">add</i>Crear Registro
</a>

<!-- Large Button -->
<a class="waves-effect waves-light btn-large indigo">
  <i class="material-icons right">arrow_forward</i>Continuar
</a>

<!-- Flat Button -->
<a class="waves-effect waves-teal btn-flat">Cancelar</a>

<!-- Disabled Button -->
<a class="btn disabled">No disponible</a>
```

### Floating Action Buttons (FAB)
Prominent action button fixed to screen corners or hero sections.

```html
<div class="fixed-action-btn">
  <a class="btn-floating btn-large red pulse z-depth-3">
    <i class="large material-icons">mode_edit</i>
  </a>
  <ul>
    <li><a class="btn-floating red"><i class="material-icons">insert_chart</i></a></li>
    <li><a class="btn-floating yellow darken-1"><i class="material-icons">format_quote</i></a></li>
    <li><a class="btn-floating green"><i class="material-icons">publish</i></a></li>
    <li><a class="btn-floating blue"><i class="material-icons">attach_file</i></a></li>
  </ul>
</div>
```

---

## 2. Card Components

### Standard Card with Actions

```html
<div class="card z-depth-1 hoverable">
  <div class="card-content">
    <span class="card-title teal-text text-darken-2">
      <i class="material-icons left">analytics</i>Panel de Analíticas
    </span>
    <p>Resumen detallado de métricas del sistema, estado de servidores y actividad de usuarios en tiempo real.</p>
  </div>
  <div class="card-action">
    <a href="#" class="teal-text">Ver Informe</a>
    <a href="#" class="grey-text">Exportar Data</a>
  </div>
</div>
```

### Reveal Card (Interactive Flip/Slide)

```html
<div class="card hoverable">
  <div class="card-image waves-effect waves-block waves-light">
    <img class="activator" src="https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=600&q=80" alt="Dashboard preview">
  </div>
  <div class="card-content">
    <span class="card-title activator grey-text text-darken-4">
      Proyecto Médico<i class="material-icons right">more_vert</i>
    </span>
    <p><a href="#">Detalles de integración</a></p>
  </div>
  <div class="card-reveal">
    <span class="card-title grey-text text-darken-4">
      Detalles Completos<i class="material-icons right">close</i>
    </span>
    <p>Información técnica extendida sobre la API, endpoints de integración y requerimientos del sistema.</p>
  </div>
</div>
```

---

## 3. Form Controls & Inputs

Material inputs utilize floating labels. The `<label>` must be placed AFTER the `<input>`.

```html
<form class="col s12">
  <div class="row">
    <!-- Text Input -->
    <div class="input-field col s12 m6">
      <i class="material-icons prefix">person</i>
      <input id="first_name" type="text" class="validate" required>
      <label for="first_name">Nombre Completo</label>
    </div>

    <!-- Email Input -->
    <div class="input-field col s12 m6">
      <i class="material-icons prefix">email</i>
      <input id="email" type="email" class="validate" required>
      <label for="email">Correo Electrónico</label>
      <span class="helper-text" data-error="Email inválido" data-success="Válido">ejemplo@onlineexpansions.com</span>
    </div>
  </div>

  <div class="row">
    <!-- Select Dropdown -->
    <div class="input-field col s12 m6">
      <select>
        <option value="" disabled selected>Selecciona una opción</option>
        <option value="1">Opción 1</option>
        <option value="2">Opción 2</option>
      </select>
      <label>Categoría</label>
    </div>

    <!-- Switch Toggle -->
    <div class="col s12 m6" style="padding-top: 1.5rem;">
      <div class="switch">
        <label>
          Desactivado
          <input type="checkbox" checked>
          <span class="lever"></span>
          Notificaciones Activas
        </label>
      </div>
    </div>
  </div>
</form>
```

---

## 4. Navigation & Modals

### Responsive Navbar with Sidenav

```html
<!-- Main Navbar -->
<nav class="teal darken-2 z-depth-2">
  <div class="nav-wrapper container">
    <a href="#!" class="brand-logo">OnlineExpansions</a>
    <a href="#" data-target="mobile-demo" class="sidenav-trigger"><i class="material-icons">menu</i></a>
    <ul class="right hide-on-med-and-down">
      <li class="active"><a href="#!">Inicio</a></li>
      <li><a href="#!">Servicios</a></li>
      <li><a href="#!">Contacto</a></li>
    </ul>
  </div>
</nav>

<!-- Mobile Navigation Drawer -->
<ul class="sidenav" id="mobile-demo">
  <li>
    <div class="user-view">
      <div class="background teal lighten-1"></div>
      <a href="#user"><span class="white-text name">Santiago Galán</span></a>
      <a href="#email"><span class="white-text email">info@onlineexpansions.com</span></a>
    </div>
  </li>
  <li><a href="#!"><i class="material-icons">dashboard</i>Dashboard</a></li>
  <li><a href="#!"><i class="material-icons">settings</i>Configuración</a></li>
  <li><div class="divider"></div></li>
  <li><a class="waves-effect" href="#!">Cerrar Sesión</a></li>
</ul>
```

### Modal Dialog

```html
<!-- Modal Trigger -->
<a class="waves-effect waves-light btn modal-trigger teal" href="#modal-confirm">Abrir Modal</a>

<!-- Modal Structure -->
<div id="modal-confirm" class="modal modal-fixed-footer">
  <div class="modal-content">
    <h4><i class="material-icons left teal-text">info</i>Confirmación de Acción</h4>
    <p>¿Está seguro de que desea aplicar los cambios en la plataforma? Esta acción actualizará los parámetros de producción.</p>
  </div>
  <div class="modal-footer">
    <a href="#!" class="modal-close waves-effect waves-red btn-flat">Cancelar</a>
    <a href="#!" class="modal-close waves-effect waves-green btn teal white-text">Confirmar</a>
  </div>
</div>
```

---

## 5. JavaScript Component Initializations

Always place component initializations inside DOMContentLoaded:

```javascript
document.addEventListener('DOMContentLoaded', function() {
  // Sidenav
  var elemsSidenav = document.querySelectorAll('.sidenav');
  M.Sidenav.init(elemsSidenav);

  // Modals
  var elemsModal = document.querySelectorAll('.modal');
  M.Modal.init(elemsModal, { dismissible: true });

  // Floating Action Button
  var elemsFAB = document.querySelectorAll('.fixed-action-btn');
  M.FloatingActionButton.init(elemsFAB, { hoverEnabled: true });

  // Selects
  var elemsSelect = document.querySelectorAll('select');
  M.FormSelect.init(elemsSelect);

  // Tooltips
  var elemsTooltip = document.querySelectorAll('.tooltipped');
  M.Tooltip.init(elemsTooltip);
});
```
