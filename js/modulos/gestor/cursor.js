// js/modulos/gestor/cursor.js

/**
 * Módulo para gestionar el color del cursor personalizado.
 */

// --- Variables del Módulo ---
let appState;
let DOM;
let Callbacks;

// --- Estado del Modo Arcoíris ---
let isRainbowModeActive = false;
let rainbowAnimationId = null;
let currentHue = 0;
let rainbowSpeed = 5;
let isMouseMoving = true;
let mouseIdleTimer = null;

// --- Caché de frames pre-computados para el arcoíris ---
// Generamos 60 entradas (una por grado de hue) al activar el modo,
// así durante la animación solo hacemos un lookup de array, sin codificar SVGs.
let _rainbowFrameCache = [];
let _rainbowFrameIndex = 0;

// --- Plantillas SVG basadas en tus archivos originales ---
// Se reemplazarán los colores del gradiente con marcadores de posición.
const CURSOR_TEMPLATES = {
    default: {
        template: `
<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">
  <defs>
    <linearGradient id="grad-default" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="{c1}"/><stop offset="45%" stop-color="{c2}"/><stop offset="100%" stop-color="{c3}"/></linearGradient>
    <filter id="sdw-default" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="1.5" stdDeviation="1.4" flood-color="#050814" flood-opacity="0.45"/></filter>
  </defs>
  <g filter="url(#sdw-default)">
    <path d="M6.5 3.2 L23.5 17.8 C24.6 18.7 24.0 20.5 22.5 20.6 L15.6 21.1 L19.2 28.4 C19.6 29.2 19.2 30.2 18.4 30.5 L16.2 31.3 C15.4 31.6 14.5 31.2 14.1 30.4 L10.7 23.1 L6.5 27.6 C5.5 28.6 3.8 27.9 3.8 26.5 L3.8 4.4 C3.8 2.9 5.5 2.2 6.5 3.2 Z" fill="url(#grad-default)" stroke="{c4}" stroke-width="1.6" stroke-linejoin="round"/>
  </g>
</svg>`,
        hotspot: '6 3'
    },
    pointer: {
        template: `
<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">
  <defs>
    <linearGradient id="grad-pointer" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="{c1}"/><stop offset="50%" stop-color="{c2}"/><stop offset="100%" stop-color="{c3}"/></linearGradient>
    <filter id="sdw-pointer" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="1.5" stdDeviation="1.4" flood-color="#050814" flood-opacity="0.45"/></filter>
  </defs>
  <g filter="url(#sdw-pointer)">
    <path d="M11.5 3.2 C10.3 3.2 9.4 4.1 9.4 5.3 L9.4 15.6 L7.6 13.8 C6.7 12.9 5.2 13.0 4.4 14.0 C3.7 14.9 3.9 16.3 4.8 17.1 L10.5 23.6 C11.7 25.0 13.4 25.8 15.3 25.8 L20.2 25.8 C23.3 25.8 25.6 23.3 25.6 20.1 L25.6 13.4 C25.6 12.2 24.7 11.3 23.5 11.3 C22.8 11.3 22.2 11.6 21.8 12.1 C21.5 11.1 20.6 10.4 19.5 10.4 C18.8 10.4 18.1 10.8 17.7 11.3 C17.4 10.3 16.5 9.6 15.4 9.6 C14.7 9.6 14.0 9.9 13.6 10.5 L13.6 5.3 C13.6 4.1 12.7 3.2 11.5 3.2 Z" fill="url(#grad-pointer)" stroke="{c4}" stroke-width="1.6" stroke-linejoin="round"/>
  </g>
</svg>`,
        hotspot: '11 3'
    },
    text: {
        template: `
<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">
  <defs>
    <linearGradient id="grad-text" x1="0%" y1="0%" x2="0%" y2="100%"><stop offset="0%" stop-color="{c1}"/><stop offset="50%" stop-color="{c2}"/><stop offset="100%" stop-color="{c3}"/></linearGradient>
    <filter id="sdw-text" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="1.2" stdDeviation="1.2" flood-color="#050814" flood-opacity="0.5"/></filter>
  </defs>
  <g filter="url(#sdw-text)">
    <path d="M11.5 6.5 C13.2 6.5 14.8 7.1 16 8.2 C17.2 7.1 18.8 6.5 20.5 6.5 M16 8.2 L16 23.8 M11.5 25.5 C13.2 25.5 14.8 24.9 16 23.8 C17.2 24.9 18.8 25.5 20.5 25.5 M13.2 16 L18.8 16" fill="none" stroke="{c4}" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M11.5 6.5 C13.2 6.5 14.8 7.1 16 8.2 C17.2 7.1 18.8 6.5 20.5 6.5 M16 8.2 L16 23.8 M11.5 25.5 C13.2 25.5 14.8 24.9 16 23.8 C17.2 24.9 18.8 25.5 20.5 25.5 M13.2 16 L18.8 16" fill="none" stroke="url(#grad-text)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
  </g>
</svg>`,
        hotspot: '16 16'
    },
    grabbing: {
        template: `
<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">
  <defs>
    <linearGradient id="grad-grabbing" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="{c1}"/><stop offset="50%" stop-color="{c2}"/><stop offset="100%" stop-color="{c3}"/></linearGradient>
    <filter id="sdw-grabbing" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="1.5" stdDeviation="1.4" flood-color="#050814" flood-opacity="0.45"/></filter>
  </defs>
  <g filter="url(#sdw-grabbing)">
    <path d="M9.5 11.2 C9.5 9.9 10.5 8.9 11.7 8.9 C12.5 8.9 13.2 9.3 13.6 10.0 C14.0 9.1 14.9 8.5 15.9 8.5 C16.9 8.5 17.8 9.1 18.2 10.0 C18.6 9.3 19.4 8.9 20.2 8.9 C21.5 8.9 22.5 9.9 22.5 11.2 L22.5 11.8 C22.9 11.5 23.4 11.3 23.9 11.3 C25.1 11.3 26.0 12.2 26.0 13.4 L26.0 19.6 C26.0 23.6 22.8 26.8 18.8 26.8 L14.8 26.8 C12.4 26.8 10.2 25.6 8.9 23.6 L6.2 19.3 C5.5 18.2 5.9 16.7 7.1 16.1 C7.9 15.7 8.9 15.9 9.5 16.6 L9.5 11.2 Z" fill="url(#grad-grabbing)" stroke="{c4}" stroke-width="1.6" stroke-linejoin="round"/>
  </g>
</svg>`,
        hotspot: '16 16'
    },
    ew_resize: {
        template: `
<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">
  <defs>
    <linearGradient id="grad-ew-resize" x1="0%" y1="0%" x2="100%" y2="0%"><stop offset="0%" stop-color="{c1}"/><stop offset="50%" stop-color="{c2}"/><stop offset="100%" stop-color="{c3}"/></linearGradient>
    <filter id="sdw-ew-resize" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="1.2" stdDeviation="1.2" flood-color="#050814" flood-opacity="0.5"/></filter>
  </defs>
  <g filter="url(#sdw-ew-resize)">
    <path d="M5 16 L27 16 M10 11 L4.5 16 L10 21 M22 11 L27.5 16 L22 21" fill="none" stroke="{c4}" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M5 16 L27 16 M10 11 L4.5 16 L10 21 M22 11 L27.5 16 L22 21" fill="none" stroke="url(#grad-ew-resize)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
  </g>
</svg>`,
        hotspot: '16 16'
    },
    se_resize: {
        template: `
<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">
  <defs>
    <linearGradient id="grad-se-resize" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="{c1}"/><stop offset="50%" stop-color="{c2}"/><stop offset="100%" stop-color="{c3}"/></linearGradient>
    <filter id="sdw-se-resize" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="1.2" stdDeviation="1.2" flood-color="#050814" flood-opacity="0.5"/></filter>
  </defs>
  <g filter="url(#sdw-se-resize)">
    <path d="M7 7 L25 25 M16 7 L7 7 L7 16 M16 25 L25 25 L25 16" fill="none" stroke="{c4}" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M7 7 L25 25 M16 7 L7 7 L7 16 M16 25 L25 25 L25 16" fill="none" stroke="url(#grad-se-resize)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
  </g>
</svg>`,
        hotspot: '16 16'
    }
};

/**
 * Inicializa el gestor de color del cursor.
 * @param {object} appStateRef - Referencia al estado global de la app.
 * @param {object} domRefs - Objeto con referencias a elementos del DOM.
 * @param {object} callbackFuncs - Objeto con funciones de callback.
 */
export function initializeCursorManager(appStateRef, domRefs, callbackFuncs) {
    appState = appStateRef;
    DOM = domRefs;
    Callbacks = callbackFuncs;

    const cursorTabContent = document.getElementById('tab-content-cursor');
    if (!cursorTabContent) {
        console.warn("No se encontraron los elementos para la gestión del color del cursor.");
        return;
    }

    // Renderizar las opciones y previsualizaciones
    renderCursorOptions(cursorTabContent);
    renderCursorPreviews();

    const cursorColorInput = document.getElementById('cursor-color-input');
    const resetCursorBtn = document.getElementById('reset-cursor-btn');

    // Cargar y aplicar el color guardado
    const savedColor = appState.settings?.cursorColor;
    applyCursorColor(savedColor || '#FFFFFF');
    cursorColorInput.value = savedColor || '#FFFFFF';

    // Cargar estado del modo arcoíris
    rainbowSpeed = appState.settings?.cursorRainbowSpeed || 5;
    DOM.rainbowSpeedInput.value = rainbowSpeed;
    DOM.rainbowSpeedValue.textContent = rainbowSpeed;

    if (appState.settings?.cursorRainbowMode) {
        toggleRainbowMode(true);
    }

    // Añadir listeners
    DOM.cursorColorInput.addEventListener('input', (e) => {
        toggleRainbowMode(false); // Desactivar modo arcoíris al elegir color
        applyCursorColor(e.target.value);
    });

    DOM.cursorColorInput.addEventListener('change', () => {
        Callbacks.saveState(); // Guardar el estado solo cuando se confirma el color
    });

    DOM.resetCursorBtn.addEventListener('click', resetCursor);
    DOM.rainbowCursorToggle.addEventListener('change', (e) => {
        toggleRainbowMode(e.target.checked);
    });
    DOM.rainbowSpeedInput.addEventListener('input', (e) => {
        rainbowSpeed = parseInt(e.target.value, 10);
        DOM.rainbowSpeedValue.textContent = rainbowSpeed;
        if (!appState.settings) appState.settings = {};
        appState.settings.cursorRainbowSpeed = rainbowSpeed;
        Callbacks.saveState();
    });

    document.addEventListener('pointermove', () => {
        isMouseMoving = true;
        if (isRainbowModeActive && !rainbowAnimationId) {
            animateRainbow();
        }
        clearTimeout(mouseIdleTimer);
        mouseIdleTimer = setTimeout(() => {
            isMouseMoving = false;
        }, 500);
    });
}

/**
 * Renderiza las opciones de la pestaña de cursor.
 * @param {HTMLElement} container - El contenedor de la pestaña.
 */
function renderCursorOptions(container) {
    // Re-asignar referencias DOM después de renderizar
    DOM.cursorColorInput = document.getElementById('cursor-color-input');
    DOM.resetCursorBtn = document.getElementById('reset-cursor-btn');
    DOM.rainbowCursorToggle = document.getElementById('rainbow-cursor-toggle');
    DOM.rainbowSpeedInput = document.getElementById('rainbow-speed-input');
    DOM.rainbowSpeedValue = document.getElementById('rainbow-speed-value');
    DOM.rainbowSpeedContainer = document.getElementById('rainbow-speed-container');
    DOM.cursorPreviewArea = document.getElementById('cursor-preview-area');
    DOM.colorInputWrapper = document.querySelector('.color-input-wrapper');
}

/**
 * Renderiza las previsualizaciones de los cursores.
 */
function renderCursorPreviews() {
    DOM.cursorPreviewArea.innerHTML = ''; // Limpiamos el área
    const previews = [
        { label: 'Normal', type: 'default' },
        { label: 'Mano', type: 'pointer' },
        { label: 'Texto', type: 'text' },
        { label: 'Agarrar', type: 'grabbing' }
    ];

    previews.forEach(preview => {
        const item = document.createElement('div');
        item.className = 'cursor-preview-item';
        item.style.cursor = `var(--cursor-${preview.type}, auto)`; // Previsualización al pasar el ratón

        // Eventos para cambiar el cursor globalmente en la previsualización
        item.addEventListener('mouseenter', () => {
            document.body.style.cursor = `var(--cursor-${preview.type}, auto)`;
        });
        item.addEventListener('mouseleave', () => {
            // Vuelve al cursor por defecto de la app
            document.body.style.cursor = '';
        });

        const iconContainer = document.createElement('div');
        iconContainer.className = 'cursor-preview-icon';
        iconContainer.id = `preview-icon-${preview.type}`;
        iconContainer.innerHTML = CURSOR_TEMPLATES[preview.type].template
            .replace(/{c1}/g, '#ffffff')
            .replace(/{c2}/g, '#dddddd')
            .replace(/{c3}/g, '#bbbbbb')
            .replace(/{c4}/g, '#999999');

        const label = document.createElement('span');
        label.className = 'cursor-preview-label';
        label.textContent = preview.label;

        item.appendChild(iconContainer);
        item.appendChild(label);
        DOM.cursorPreviewArea.appendChild(item);
    });
}

/**
 * Aplica un nuevo color al cursor SVG personalizado.
 * @param {string} color - El nuevo color en formato hexadecimal.
 */
function applyCursorColor(color) {
    const root = document.documentElement;
    let shades;

    if (isRainbowModeActive) {
        shades = {
            light: hslToHex(((currentHue + 30) % 360) / 360, 0.9, 0.7),
            mid: hslToHex(currentHue / 360, 0.9, 0.65),
            dark: hslToHex(((currentHue - 30 + 360) % 360) / 360, 0.9, 0.55),
            border: hslToHex(((currentHue - 60 + 360) % 360) / 360, 0.9, 0.4)
        };
    } else {
        shades = generateShades(color);
    }

    Object.entries(CURSOR_TEMPLATES).forEach(([name, { template, hotspot }]) => {
        const finalSvg = template
            .replace(/{c1}/g, shades.light)
            .replace(/{c2}/g, shades.mid)
            .replace(/{c3}/g, shades.dark)
            .replace(/{c4}/g, shades.border);

        // Solo actualizar previsualización si NO estamos en modo arcoíris (durante animación es innecesario)
        if (!isRainbowModeActive) {
            const previewIcon = document.getElementById(`preview-icon-${name}`);
            if (previewIcon) previewIcon.innerHTML = finalSvg;
        }

        const encodedSvg = encodeURIComponent(finalSvg);
        const cursorValue = `url("data:image/svg+xml,${encodedSvg}") ${hotspot}, auto`;
        root.style.setProperty(`--cursor-${name}`, cursorValue);
    });

    if (!appState.settings) appState.settings = {};
    if (!isRainbowModeActive) {
        appState.settings.cursorColor = color;
        DOM.cursorColorInput.value = color;
        if (DOM.colorInputWrapper) DOM.colorInputWrapper.style.borderColor = color;
    }
}

/**
 * Pre-computa todos los frames del arcoíris y los almacena en caché.
 * Se ejecuta UNA sola vez al activar el modo, evitando codificación SVG durante la animación.
 * @param {number} frameCount - Cantidad de frames a pre-computar.
 */
function buildRainbowFrameCache(frameCount = 60) {
    _rainbowFrameCache = [];
    const root = document.documentElement;
    const entries = Object.entries(CURSOR_TEMPLATES);

    for (let i = 0; i < frameCount; i++) {
        const hue = (i / frameCount) * 360;
        const shades = {
            light: hslToHex(((hue + 30) % 360) / 360, 0.9, 0.7),
            mid: hslToHex(hue / 360, 0.9, 0.65),
            dark: hslToHex(((hue - 30 + 360) % 360) / 360, 0.9, 0.55),
            border: hslToHex(((hue - 60 + 360) % 360) / 360, 0.9, 0.4)
        };
        const frameProps = {};
        entries.forEach(([name, { template, hotspot }]) => {
            const finalSvg = template
                .replace(/{c1}/g, shades.light)
                .replace(/{c2}/g, shades.mid)
                .replace(/{c3}/g, shades.dark)
                .replace(/{c4}/g, shades.border);
            const encodedSvg = encodeURIComponent(finalSvg);
            frameProps[name] = `url("data:image/svg+xml,${encodedSvg}") ${hotspot}, auto`;
        });
        _rainbowFrameCache.push(frameProps);
    }
}

/**
 * Aplica un frame pre-computado del caché del arcoíris.
 * Costo: solo array lookup + N setProperty() — cero cálculos SVG.
 */
function applyRainbowFrame() {
    const root = document.documentElement;
    const frame = _rainbowFrameCache[_rainbowFrameIndex];
    if (!frame) return;
    for (const [name, cursorValue] of Object.entries(frame)) {
        root.style.setProperty(`--cursor-${name}`, cursorValue);
    }
}

/**
 * Genera diferentes tonos de un color base para los gradientes.
 * @param {string} baseColor - Color en formato #RRGGBB.
 * @returns {{light: string, mid: string, dark: string, border: string}}
 */
function generateShades(baseColor) {
    // Convertir de #RRGGBB a [r, g, b]
    const r = parseInt(baseColor.slice(1, 3), 16);
    const g = parseInt(baseColor.slice(3, 5), 16);
    const b = parseInt(baseColor.slice(5, 7), 16);

    // Función para ajustar el brillo (0-255)
    const shade = (val, percent) => Math.min(255, Math.max(0, Math.round(val * (1 + percent))));

    // Función para convertir [r, g, b] a #RRGGBB
    const toHex = (r, g, b) => '#' + [r, g, b].map(c => c.toString(16).padStart(2, '0')).join('');

    // Generar tonos
    const light = toHex(shade(r, 0.4), shade(g, 0.4), shade(b, 0.4));
    const mid = toHex(r, g, b); // El color base
    const dark = toHex(shade(r, -0.4), shade(g, -0.4), shade(b, -0.4));
    const border = toHex(shade(r, -0.6), shade(g, -0.6), shade(b, -0.6));

    return { light, mid, dark, border };
}

/**
 * Activa o desactiva el modo arcoíris.
 * @param {boolean} isActive 
 */
function toggleRainbowMode(isActive) {
    isRainbowModeActive = isActive;
    if (DOM.rainbowCursorToggle) DOM.rainbowCursorToggle.checked = isActive;
    DOM.rainbowSpeedContainer.classList.toggle('visible', isActive);
    DOM.cursorColorInput.disabled = isActive;
    DOM.colorInputWrapper.classList.toggle('disabled', isActive);

    if (!appState.settings) appState.settings = {};
    appState.settings.cursorRainbowMode = isActive;
    Callbacks.saveState();

    if (isActive && !rainbowAnimationId) {
        // Pre-computar todos los frames ANTES de iniciar la animación
        buildRainbowFrameCache(60);
        _rainbowFrameIndex = 0;
        animateRainbow();
    } else if (!isActive && rainbowAnimationId) {
        cancelAnimationFrame(rainbowAnimationId);
        rainbowAnimationId = null;
        _rainbowFrameCache = []; // Liberar memoria
        // Al desactivar, vuelve al color seleccionado
        applyCursorColor(appState.settings.cursorColor || '#FFFFFF');
    }
}

document.addEventListener('visibilitychange', () => {
    if (document.hidden && rainbowAnimationId) {
        cancelAnimationFrame(rainbowAnimationId);
        rainbowAnimationId = null;
    } else if (!document.hidden && isRainbowModeActive && isMouseMoving && !rainbowAnimationId) {
        animateRainbow();
    }
});

/**
 * Bucle de animación para el modo arcoíris.
 * Ultra-optimizado: usa frames pre-computados — costo mínimo, solo array lookup.
 */
function animateRainbow() {
    if (!isRainbowModeActive || !isMouseMoving || document.hidden) {
        rainbowAnimationId = null;
        return;
    }

    const now = performance.now();
    if (!window._lastRainbowTime) window._lastRainbowTime = now;
    
    // Throttle a ~15fps (aprox 66ms) para no ahogar el CPU
    if (now - window._lastRainbowTime >= 66) {
        window._lastRainbowTime = now;
        const framesPerTick = Math.max(1, Math.round((rainbowSpeed / 10) * 3));
        _rainbowFrameIndex = (_rainbowFrameIndex + framesPerTick) % _rainbowFrameCache.length;
        applyRainbowFrame();
    }

    // Usar requestAnimationFrame en lugar de setTimeout para sincronizar con la GPU
    rainbowAnimationId = requestAnimationFrame(animateRainbow);
}

/**
 * Convierte HSL a HEX.
 * @param {number} h Hue (0-1)
 * @param {number} s Saturation (0-1)
 * @param {number} l Lightness (0-1)
 * @returns {string} Color en #RRGGBB
 */
function hslToHex(h, s, l) {
    let r, g, b;
    if (s === 0) { r = g = b = l; }
    else {
        const hue2rgb = (p, q, t) => { if (t < 0) t += 1; if (t > 1) t -= 1; if (t < 1 / 6) return p + (q - p) * 6 * t; if (t < 1 / 2) return q; if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6; return p; };
        const q = l < 0.5 ? l * (1 + s) : l + s - l * s; const p = 2 * l - q;
        r = hue2rgb(p, q, h + 1 / 3); g = hue2rgb(p, q, h); b = hue2rgb(p, q, h - 1 / 3);
    }
    const toHex = x => Math.round(x * 255).toString(16).padStart(2, '0');
    return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

/**
 * Restablece el cursor al valor por defecto del navegador.
 */
function resetCursor() {
    const root = document.documentElement;
    Object.keys(CURSOR_TEMPLATES).forEach(name => {
        root.style.removeProperty(`--cursor-${name}`);
    });

    // Detener modo arcoíris si está activo
    toggleRainbowMode(false);

    // Limpiar el color guardado en el estado
    if (appState.settings) {
        delete appState.settings.cursorColor;
        delete appState.settings.cursorRainbowMode;
    }

    // Restablecer el valor del color picker
    DOM.cursorColorInput.value = '#FFFFFF';

    Callbacks.saveState();
    Callbacks.showToast("Cursores restablecidos a su estilo original.");
}