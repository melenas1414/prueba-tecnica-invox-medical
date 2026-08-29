---
name: materialize-design
description: Guidelines, design tokens, component specifications, and code patterns for Material Design (Material 3) and Materialize CSS UI framework. Triggers when designing, building, or styling web user interfaces with Material Design principles or Materialize CSS.
---

# Materialize Design Skill

Author: Santiago Galán  
Email: info@onlineexpansions.com  
Company: OnlineExpansions  
Website: [onlineexpansions.com](https://onlineexpansions.com)  
Repository: [github.com/melenas1414](https://github.com/melenas1414)  
License: GPLv3  

---

## Overview

This skill provides comprehensive instructions, design tokens, responsive layout rules, and component patterns for creating modern, tactile, and highly responsive user interfaces inspired by **Google Material Design (Material 3)** and **Materialize CSS**.

Use this skill whenever you need to build web components, landing pages, dashboards, or web apps with a clean Material aesthetic, dynamic ripple effects, layered surface elevations, and adaptive responsive grids.

---

## Core Principles of Material Design

1. **Material as a Metaphor**: Surfaces and edges provide visual cues grounded in tactile reality. Use shadows (`z-depth`) and background layers to indicate hierarchical depth.
2. **Bold, Graphic, Intentional**: Focus on high-contrast colors, clear typography scale, deliberate whitespace, and prominent call-to-action controls.
3. **Motion Provides Meaning**: Transitions should express user action, guide focus, and give feedback using standard Material easing functions (`cubic-bezier(0.4, 0.0, 0.2, 1)`).
4. **Adaptive & Responsive Grid**: Structure layouts with a 12-column grid system that fluidly reflows across Small (`s`), Medium (`m`), Large (`l`), and Extra-Large (`xl`) viewports.

---

## Technical Integration

### 1. CDN Loading (Quick Start)

Include Materialize CSS, JavaScript, and Material Icons in the `<head>` and body end of your HTML files:

```html
<!-- Material Icons & Font -->
<link rel="stylesheet" href="https://fonts.googleapis.com/icon?family=Material+Icons">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Roboto:wght@300;400;500;700&display=swap">

<!-- Materialize CSS -->
<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/materialize/1.0.0/css/materialize.min.css">

<!-- Materialize JavaScript -->
<script src="https://cdnjs.cloudflare.com/ajax/libs/materialize/1.0.0/js/materialize.min.js"></script>
```

### 2. NPM Package Integration

```bash
npm install materialize-css@next
```

```javascript
import 'materialize-css/dist/css/materialize.min.css';
import M from 'materialize-css';

// Auto-initialize all interactive components on load
document.addEventListener('DOMContentLoaded', function() {
  M.AutoInit();
});
```

---

## Design System Tokens & Elevational Depths

### Elevation Shadows (`z-depth`)

Material design represents z-axis depth using shadows:

| Shadow Class | Elevation Depth | Usage |
| :--- | :--- | :--- |
| `z-depth-0` | 0dp (Flat) | Inline controls, flat cards, backgrounds |
| `z-depth-1` | 2dp | Default cards, raised buttons, toast notifications |
| `z-depth-2` | 4dp | Hover state for buttons/cards, dropdown menus |
| `z-depth-3` | 8dp | Floating Action Buttons (FAB), Navbars, Modals |
| `z-depth-4` | 16dp | Pickers, side navigation panels |
| `z-depth-5` | 24dp | Full-screen dialogs, popovers |

```css
/* Custom CSS Elevation utility */
.md-elevation-1 { box-shadow: 0 2px 5px 0 rgba(0,0,0,0.16), 0 2px 10px 0 rgba(0,0,0,0.12); }
.md-elevation-2 { box-shadow: 0 5px 11px 0 rgba(0,0,0,0.18), 0 4px 15px 0 rgba(0,0,0,0.15); }
.md-elevation-3 { box-shadow: 0 8px 17px 0 rgba(0,0,0,0.20), 0 6px 20px 0 rgba(0,0,0,0.19); }
```

---

## Breakpoints & Grid Rules

Materialize uses a 12-column flexbox grid:

- **Mobile / Small (`s`)**: `< 600px`
- **Tablet / Medium (`m`)**: `601px - 992px`
- **Desktop / Large (`l`)**: `993px - 1200px`
- **Large Desktop / Extra Large (`xl`)**: `> 1200px`

```html
<div class="row">
  <div class="col s12 m6 l4 xl3">
    <!-- Responsive Card / Column Content -->
  </div>
</div>
```

---

## Essential Component Reference

- Detailed HTML structures for Buttons, Cards, Modals, Forms, and Navbars are available in [references/components.md](file://.agents/skills/materialize-design/references/components.md).
- Color system tokens and dark mode styling guidelines are detailed in [references/color-system.md](file://.agents/skills/materialize-design/references/color-system.md).
- A complete starter HTML page can be found in [examples/materialize-starter.html](file://.agents/skills/materialize-design/examples/materialize-starter.html).

---

## Best Practices & Guidelines

1. **Always Initialize JS Components**: Interactive elements like Modals, Tooltips, Sidenavs, Selects, and Tabs require JavaScript initialization (`M.AutoInit()` or `M.Modal.init(...)`).
2. **Interactive Feedback**: Apply the `waves-effect waves-light` class to clickable buttons and cards for instant tactile feedback.
3. **Form Inputs**: Surround form inputs with `<div class="input-field">` and place `<label>` after `<input>` so the animated floating label logic functions properly.
4. **Color Harmony**: Pair strong primary colors (e.g., `#00897b` Teal, `#3f51b5` Indigo) with dark mode neutral surfaces (`#121212`, `#1e1e1e`) for premium aesthetic output.
