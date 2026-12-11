// crear.js

/**
 * Módulo para gestionar la creación de nuevos tableros.
 * Funcionalidades:
 * - Crear un tablero en blanco.
 * - Crear un tablero a partir de plantillas predefinidas (Kanban, FODA, etc.).
 */

// --- Variables y Plantillas del Módulo ---
let appState;
let switchBoard;
let maxZIndexProvider; // Será una función que nos dé el siguiente z-index

const boardTemplates = {
    kanban: {
        name: 'Kanban',
        description: 'Organiza tareas en columnas de progreso.',
        icon: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18M15 3v18"/></svg>`,
        notes: [
            { title: 'Por Hacer', content: '', x: 50, y: 20, width: 300, height: 600, color: '#E9EBEE', rotation: 0 },
            { title: 'En Proceso', content: '', x: 400, y: 20, width: 300, height: 600, color: '#E9EBEE', rotation: 0 },
            { title: 'Hecho', content: '', x: 750, y: 20, width: 300, height: 600, color: '#E9EBEE', rotation: 0 },
        ]
    },
    swot: {
        name: 'FODA',
        description: 'Analiza fortalezas, oportunidades, debilidades y amenazas.',
        icon: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="8" height="8" rx="1.5"/><rect x="13" y="3" width="8" height="8" rx="1.5"/><rect x="3" y="13" width="8" height="8" rx="1.5"/><rect x="13" y="13" width="8" height="8" rx="1.5"/></svg>`,
        notes: [
            { title: 'Fortalezas', content: '', x: 50, y: 50, width: 350, height: 250, color: '#C8E6C9', rotation: -1 },
            { title: 'Oportunidades', content: '', x: 450, y: 50, width: 350, height: 250, color: '#BBDEFB', rotation: 1 },
            { title: 'Debilidades', content: '', x: 50, y: 350, width: 350, height: 250, color: '#FFCDD2', rotation: 1 },
            { title: 'Amenazas', content: '', x: 450, y: 350, width: 350, height: 250, color: '#FFF9C4', rotation: -1.5 },
        ]
    },
    mindmap: {
        name: 'Mapa Mental',
        description: 'Inicia una lluvia de ideas desde un concepto central.',
        icon: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><circle cx="5" cy="6" r="2"/><circle cx="19" cy="6" r="2"/><circle cx="5" cy="18" r="2"/><circle cx="19" cy="18" r="2"/><path d="M9.8 10.2L6.6 7.4M14.2 10.2l3.2-2.8M9.8 13.8l-3.2 2.8M14.2 13.8l3.2 2.8"/></svg>`,
        notes: [
            { title: 'Idea Central', content: '', x: 400, y: 300, width: 250, height: 150, color: '#B2EBF2', rotation: 0 },
        ]
    },
    eisenhower: {
        name: 'Eisenhower',
        description: 'Prioriza tareas por urgencia e importancia.',
        icon: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/></svg>`,
        notes: [
            { title: 'Urgente / Importante', content: '(Hacer)', x: 50, y: 50, width: 400, height: 300, color: '#FFCDD2', rotation: 0.5 },
            { title: 'No Urgente / Importante', content: '(Planificar)', x: 500, y: 50, width: 400, height: 300, color: '#BBDEFB', rotation: -0.5 },
            { title: 'Urgente / No Importante', content: '(Delegar)', x: 50, y: 400, width: 400, height: 300, color: '#FFF9C4', rotation: -0.5 },
            { title: 'No Urgente / No Importante', content: '(Eliminar)', x: 500, y: 400, width: 400, height: 300, color: '#C8E6C9', rotation: 0.5 },
        ]
    },
    retro: {
        name: 'Retrospectiva',
        description: 'Reflexiona sobre lo bueno, lo malo y las acciones a tomar.',
        icon: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>`,
        notes: [
            { title: '¿Qué salió bien? 👍', content: '', x: 50, y: 20, width: 300, height: 600, color: '#C8E6C9', rotation: 0 },
            { title: '¿Qué se puede mejorar? 🤔', content: '', x: 400, y: 20, width: 300, height: 600, color: '#BBDEFB', rotation: 0 },
            { title: 'Acciones a tomar 🎯', content: '', x: 750, y: 20, width: 300, height: 600, color: '#FFF9C4', rotation: 0 },
        ]
    }
};


/**
 * Inicializa el gestor de creación de tableros.
 * @param {object} appStateRef - Referencia al estado global de la app.
 * @param {function} switchBoardFunc - Función para cambiar de tablero.
 * @param {function} maxZIndexProviderFunc - Función que devuelve el siguiente z-index disponible.
 */
export function initializeCreateTab(appStateRef, switchBoardFunc, maxZIndexProviderFunc) {
    appState = appStateRef;
    switchBoard = switchBoardFunc;
    maxZIndexProvider = maxZIndexProviderFunc;

    const createTabContent = document.querySelector("#tab-content-create");

    if (!createTabContent) {
        console.warn("No se encontraron los elementos de la pestaña 'Crear'.");
        return;
    }

    // Limpiar contenido previo
    createTabContent.innerHTML = '';

    // Configurar botón de nuevo tablero en blanco
    const addBoardBtn = document.createElement('button');
    addBoardBtn.id = 'add-board-btn';
    addBoardBtn.innerHTML = '<span class="icon"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" style="vertical-align:-3px;"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg></span> Nuevo Tablero';
    addBoardBtn.addEventListener('click', addNewBoard);
    createTabContent.appendChild(addBoardBtn);

    // Título para la sección de plantillas
    const templateTitle = document.createElement('p');
    templateTitle.className = 'tab-title';
    templateTitle.textContent = 'Crear desde plantilla:';
    createTabContent.appendChild(templateTitle);

    // Contenedor para las tarjetas de plantillas
    const templateContainer = document.createElement('div');
    templateContainer.id = 'template-container';
    createTabContent.appendChild(templateContainer);

    // Renderizar tarjetas de plantillas dinámicamente
    Object.keys(boardTemplates).forEach(key => {
        const template = boardTemplates[key];
        const card = document.createElement('div');
        card.className = 'template-card';
        card.dataset.template = key;
        card.innerHTML = `
            <div class="template-card-icon">${template.icon}</div>
            <div class="template-card-name">${template.name}</div>
            <div class="template-card-desc">${template.description}</div>`;
        card.addEventListener('click', () => createBoardFromTemplate(key));
        templateContainer.appendChild(card);
    });
}

/**
 * Crea un nuevo tablero en blanco.
 */
function addNewBoard() {
    const boardName = prompt("Nombre del nuevo tablero:", "Nuevo Proyecto");
    if (boardName) {
        const newBoardId = `board-${Date.now()}`;
        appState.boards[newBoardId] = {
            id: newBoardId,
            name: boardName,
            notes: [],
            createdAt: Date.now(),
            connections: [],
            backgroundBoard: importedData.backgroundBoard !== undefined ? importedData.backgroundBoard : (importedData.backgroundApplyTo?.board ? importedData.background : null),
            backgroundNotes: importedData.backgroundNotes !== undefined ? importedData.backgroundNotes : (importedData.backgroundApplyTo?.notes ? importedData.background : null)
        };
        // Llama a la función del script principal para cambiar de tablero y renderizarlo
        switchBoard(newBoardId);
    }
}

/**
 * Crea un nuevo tablero a partir de una plantilla seleccionada.
 * @param {string} templateType - La clave de la plantilla (ej. 'kanban', 'swot').
 */
function createBoardFromTemplate(templateType) {
    const template = boardTemplates[templateType];
    if (!template) return;

    const boardName = prompt(`Nombre para el tablero "${template.name}":`, template.name);
    if (boardName) {
        const newBoardId = `board-${Date.now()}`;
        
        const newNotes = template.notes.map((note, index) => ({
            ...note,
            id: `note-${Date.now()}-${index}`,
            zIndex: maxZIndexProvider(), // Obtenemos el z-index del script principal
            locked: false,
            rotation: note.rotation !== undefined ? note.rotation : (Math.random() - 0.5) * 4,
            tabs: Array(5).fill(null).map((_, tabIndex) => ({
                title: tabIndex === 0 ? (note.title || '') : '',
                content: tabIndex === 0 ? (note.content || '') : ''
            })),
            activeTab: 0,
            // Eliminamos las propiedades antiguas si existen en la plantilla
            ...('title' in note && { title: undefined }),
            ...('content' in note && { content: undefined }),
        }));

        appState.boards[newBoardId] = {
            id: newBoardId,
            name: boardName,
            createdAt: Date.now(),
            notes: newNotes,
            connections: [],
            backgroundBoard: null,
            backgroundNotes: null
        };
        
        // Llama a la función del script principal para cambiar de tablero y renderizarlo
        switchBoard(newBoardId);
    }
}