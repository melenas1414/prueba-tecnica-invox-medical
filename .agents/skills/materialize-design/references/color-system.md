# Material Design Color System & Dynamic Palette

Author: Santiago Galán  
Company: OnlineExpansions  
Website: [onlineexpansions.com](https://onlineexpansions.com)  

---

## Material Design 3 Color System Overview

Material Design 3 (M3) uses dynamic color roles that adapt seamlessly between Light Theme and Dark Theme, prioritizing content hierarchy and visual contrast.

### Palette Palette Tokens

```css
:root {
  /* Brand Primary Colors */
  --md-sys-color-primary: #00897b;          /* Teal 600 */
  --md-sys-color-on-primary: #ffffff;
  --md-sys-color-primary-container: #b2dfdb;/* Teal 100 */
  --md-sys-color-on-primary-container: #004d40;

  /* Secondary Accent Colors */
  --md-sys-color-secondary: #3f51b5;        /* Indigo 500 */
  --md-sys-color-on-secondary: #ffffff;
  --md-sys-color-secondary-container: #c5cae9;
  --md-sys-color-on-secondary-container: #1a237e;

  /* Surfaces & Background (Light) */
  --md-sys-color-background: #f8f9fa;
  --md-sys-color-on-background: #1c1b1f;
  --md-sys-color-surface: #ffffff;
  --md-sys-color-on-surface: #1c1b1f;
  --md-sys-color-surface-variant: #e7e0ec;
  --md-sys-color-on-surface-variant: #49454f;
  --md-sys-color-outline: #79747e;

  /* Status Colors */
  --md-sys-color-error: #b00020;
  --md-sys-color-on-error: #ffffff;
  --md-sys-color-success: #2e7d32;
  --md-sys-color-warning: #f57c00;
}

/* Dark Theme Overrides */
[data-theme="dark"] {
  --md-sys-color-primary: #80cbc4;          /* Teal 200 */
  --md-sys-color-on-primary: #003731;
  --md-sys-color-primary-container: #004d40;
  --md-sys-color-on-primary-container: #b2dfdb;

  --md-sys-color-secondary: #9fa8da;        /* Indigo 200 */
  --md-sys-color-on-secondary: #1a237e;

  --md-sys-color-background: #121212;
  --md-sys-color-on-background: #e6e1e5;
  --md-sys-color-surface: #1e1e1e;
  --md-sys-color-on-surface: #e6e1e5;
  --md-sys-color-surface-variant: #49454f;
  --md-sys-color-on-surface-variant: #cac4d0;
  --md-sys-color-outline: #938f99;
}
```

---

## Materialize Palette Color Classes

Materialize CSS provides utility color classes for text and background styling:

### Primary Colors
- `.teal`, `.teal.lighten-1`, `.teal.darken-2`
- `.indigo`, `.indigo.lighten-2`, `.indigo.darken-3`
- `.cyan`, `.cyan.accent-4`
- `.deep-purple`, `.deep-purple.darken-1`

### Text Colors
- `.teal-text`, `.teal-text.text-darken-2`
- `.grey-text`, `.grey-text.text-darken-4`
- `.white-text`

---

## Accessibility & Contrast Guidelines

1. **Text Contrast**: Text on primary or surface backgrounds must maintain a minimum contrast ratio of **4.5:1** for standard body text, and **3:1** for large titles (WCAG AA standard).
2. **Interactive State Ratios**: Focus states, hover states, and ripples must remain clearly visible against the surface layer.
3. **Color Alone Is Not Enough**: Use icons (`i.material-icons`), badges, or clear labels alongside color to signify status (e.g. error, warning, success).
