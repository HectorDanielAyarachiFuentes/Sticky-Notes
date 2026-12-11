// sanitizar.js
// Utilidad ligera sin dependencias para sanitizar HTML y datos de tableros importados.

const DANGEROUS_TAGS = new Set([
    'SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'EMBED',
    'LINK', 'META', 'BASE', 'FORM', 'NOSCRIPT', 'SVG'
]);

const URL_ATTRS = new Set(['href', 'src', 'xlink:href', 'action', 'formaction']);

function isUnsafeUrl(value) {
    if (typeof value !== 'string') return false;
    const normalized = value.replace(/[\u0000-\u0020]+/g, '').toLowerCase();
    return (
        normalized.startsWith('javascript:') ||
        normalized.startsWith('vbscript:') ||
        normalized.startsWith('data:text/html')
    );
}

/**
 * Sanitiza una cadena HTML eliminando etiquetas peligrosas, manejadores inline (on*)
 * y URLs con esquemas ejecutables. Mantiene el formato seguro de contenteditable.
 * @param {string} html
 * @returns {string}
 */
export function sanitizeHTML(html) {
    if (typeof html !== 'string' || !html) return '';

    if (typeof document !== 'undefined') {
        const template = document.createElement('template');
        template.innerHTML = html;
        cleanDomNode(template.content);
        return template.innerHTML;
    }

    return sanitizeHTMLFallback(html);
}

function cleanDomNode(root) {
    const children = Array.from(root.childNodes);
    for (const node of children) {
        if (node.nodeType === 1) { // ELEMENT_NODE
            if (DANGEROUS_TAGS.has(node.tagName)) {
                node.remove();
                continue;
            }

            for (const attr of Array.from(node.attributes)) {
                const name = attr.name.toLowerCase();
                if (name.startsWith('on') || name === 'srcdoc') {
                    node.removeAttribute(attr.name);
                } else if (URL_ATTRS.has(name) && isUnsafeUrl(attr.value)) {
                    node.removeAttribute(attr.name);
                }
            }

            cleanDomNode(node);
        }
    }
}

/**
 * Fallback sin DOM (para entornos Node/SSR o pruebas unitarias).
 * @param {string} html
 * @returns {string}
 */
export function sanitizeHTMLFallback(html) {
    if (typeof html !== 'string' || !html) return '';
    return html
        .replace(/<\s*(script|style|iframe|object|embed|svg|noscript)\b[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, '')
        .replace(/<\s*(script|style|iframe|object|embed|link|meta|base|form|svg|noscript)\b[^>]*\/?>/gi, '')
        .replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
        .replace(/\s+srcdoc\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
        .replace(/\s+(href|src|action|formaction)\s*=\s*(["'])\s*(?:javascript|vbscript|data:text\/html)[^"']*\2/gi, '');
}

/**
 * Valida si una URL de imagen es segura (solo data:image/* o rutas relativas/http(s)).
 * @param {string} url
 * @returns {string|null}
 */
export function sanitizeImageUrl(url) {
    if (typeof url !== 'string' || !url.trim()) return null;
    const trimmed = url.trim();
    if (isUnsafeUrl(trimmed)) return null;
    if (trimmed.startsWith('data:')) {
        return /^data:image\/(png|jpeg|jpg|gif|webp|avif);base64,/i.test(trimmed) ? trimmed : null;
    }
    return trimmed;
}

/**
 * Sanitiza la estructura de un tablero importado antes de guardarlo en appState.
 * @param {object} boardData
 * @returns {object}
 */
export function sanitizeBoardData(boardData) {
    if (!boardData || typeof boardData !== 'object') return boardData;

    if (typeof boardData.name === 'string') {
        boardData.name = boardData.name.replace(/[<>]/g, '').trim() || 'Tablero Importado';
    }

    if (Array.isArray(boardData.notes)) {
        boardData.notes.forEach(note => {
            if (!note || typeof note !== 'object') return;
            if (Array.isArray(note.tabs)) {
                note.tabs.forEach(tab => {
                    if (!tab || typeof tab !== 'object') return;
                    if (typeof tab.title === 'string') tab.title = sanitizeHTML(tab.title);
                    if (typeof tab.content === 'string') tab.content = sanitizeHTML(tab.content);
                    if (typeof tab.customName === 'string') {
                        tab.customName = tab.customName.replace(/[<>]/g, '').trim().slice(0, 24);
                    }
                });
            }
            if (note.image) note.image = sanitizeImageUrl(note.image);
            if (note.imageMini) note.imageMini = sanitizeImageUrl(note.imageMini);
        });
    }

    return boardData;
}
