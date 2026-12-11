/**
 * papelera.js
 * Módulo para gestionar la papelera de reciclaje de notas y tableros.
 */

// --- ESTADO INTERNO DEL MÓDULO (REFERENCIAS) ---
let appState;
let DOM;
let Callbacks;

/**
 * Inicializa el gestor de la papelera.
 * @param {object} appStateRef - Referencia al estado global de la app.
 * @param {object} domElements - Objeto con referencias a elementos del DOM necesarios.
 * @param {object} callbacks - Objeto con funciones de callback para interactuar con la app principal.
 */
export function initializeTrashManager(appStateRef, domElements, callbacks) {
    appState = appStateRef;
    DOM = domElements;
    Callbacks = callbacks;
}

/**
 * Mueve una nota del tablero activo a la papelera.
 * @param {string} noteId - El ID de la nota a eliminar.
 */
export function moveNoteToTrash(noteId) {
    const boardId = appState.activeBoardId;
    const noteElement = DOM.board.querySelector(`.stickynote[data-note-id="${noteId}"]`);
    if (!noteElement) return;

    noteElement.classList.add('deleting');

    // --- ELIMINACIÓN LÓGICA (Sincrónica para evitar que un saveState paralelo la guarde de nuevo) ---
    const notes = appState.boards[boardId].notes;
    const noteIndex = notes.findIndex(n => n.id === noteId);

    if (noteIndex > -1) {
        const [noteToTrash] = notes.splice(noteIndex, 1);
        
        // --- SISTEMA DESHACER (UNDO) ---
        // Guardamos un snapshot completo de la nota y sus conexiones
        const noteSnapshot = JSON.parse(JSON.stringify(noteToTrash));
        const boardConnections = appState.boards[boardId].connections;
        const relatedConnections = boardConnections ? boardConnections.filter(conn => conn.from === noteId || conn.to === noteId) : [];
        const connectionsSnapshot = JSON.parse(JSON.stringify(relatedConnections));
        
        if (typeof window.registrarComando === 'function') {
            window.registrarComando({
                tipo: 'BORRAR_NOTA',
                datos: { 
                    nota: noteSnapshot, 
                    conexiones: connectionsSnapshot,
                    boardId: boardId 
                }
            });
        }
        
        noteToTrash.originalBoardId = boardId;
        appState.trash.push(noteToTrash);

        // Eliminar conexiones asociadas en el estado
        appState.boards[boardId].connections = appState.boards[boardId].connections.filter(
            conn => conn.from !== noteId && conn.to !== noteId
        );
        
        // Guardamos el estado sin la nota, antes de la animación para que quede persistente
        Callbacks.saveState();

        // --- ELIMINACIÓN VISUAL (Asincrónica al terminar la animación + fallback seguro) ---
        let finalized = false;
        const finalizeVisualRemoval = () => {
            if (finalized) return;
            finalized = true;
            Callbacks.removeLinesForNote(noteId);
            noteElement.remove();

            Callbacks.showToast('Nota movida a la papelera.');

            const trashTabContent = document.getElementById('tab-content-trash');
            if (trashTabContent && trashTabContent.classList.contains('active')) {
                renderTrash();
            }
        };

        noteElement.addEventListener('animationend', finalizeVisualRemoval, { once: true });
        setTimeout(finalizeVisualRemoval, 350);
    }

    Callbacks.hideContextMenu();
}

/**
 * Renderiza el contenido de la papelera (notas y tableros) en la UI.
 */
export function renderTrash() {
    DOM.trashNotesContainer.innerHTML = '';
    DOM.trashBoardsContainer.innerHTML = '';

    // Renderizar Notas eliminadas
    if (appState.trash.length === 0) {
        DOM.trashNotesContainer.innerHTML = '<p class="empty-trash-message">No hay notas eliminadas.</p>';
    } else {
        appState.trash.forEach(note => {
            const item = document.createElement('div');
            item.className = 'trash-item';
            const tempDiv = document.createElement('div');
            tempDiv.innerHTML = note.tabs.map(t => `${t.title || ''} ${t.content || ''}`).join(' ');
            const noteText = (tempDiv.textContent || tempDiv.innerText || "").trim();
            const rawTitle = note.tabs[note.activeTab]?.title || '';
            const titleTemp = document.createElement('div');
            titleTemp.innerHTML = rawTitle;
            const titleText = (titleTemp.textContent || titleTemp.innerText || '').trim() || noteText.substring(0, 30) || 'Nota sin título';

            const titleEl = document.createElement('div');
            titleEl.className = 'trash-item-title';
            titleEl.textContent = titleText;

            const contentEl = document.createElement('div');
            contentEl.className = 'trash-item-content';
            contentEl.textContent = noteText || 'Sin contenido';

            const actionsEl = document.createElement('div');
            actionsEl.className = 'trash-item-actions';
            actionsEl.innerHTML = `
                <button class="restore" data-note-id="${note.id}"><svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg> Restaurar</button>
                <button class="delete-perm" data-note-id="${note.id}"><svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg> Borrar</button>
            `;
            item.appendChild(titleEl);
            item.appendChild(contentEl);
            item.appendChild(actionsEl);
            DOM.trashNotesContainer.appendChild(item);
        });

        DOM.trashNotesContainer.querySelectorAll('.restore').forEach(btn => {
            btn.addEventListener('click', () => restoreNote(btn.dataset.noteId));
        });
        DOM.trashNotesContainer.querySelectorAll('.delete-perm').forEach(btn => {
            btn.addEventListener('click', () => deletePermanently(btn.dataset.noteId));
        });
    }

    // Renderizar Tableros eliminados
    if (appState.boardsTrash.length === 0) {
        DOM.trashBoardsContainer.innerHTML = '<p class="empty-trash-message">No hay tableros eliminados.</p>';
    } else {
        appState.boardsTrash.forEach(board => {
            const item = document.createElement('div');
            item.className = 'trash-item';
            item.innerHTML = `
                <div class="trash-item-title">${board.name}</div>
                <div class="trash-item-content">${board.notes.length} nota(s)</div>
                <div class="trash-item-actions">
                    <button class="restore-board" data-board-id="${board.id}">Restaurar</button>
                    <button class="delete-perm-board" data-board-id="${board.id}">Borrar</button>
                </div>
            `;
            DOM.trashBoardsContainer.appendChild(item);
        });

        DOM.trashBoardsContainer.querySelectorAll('.restore-board').forEach(btn => {
            btn.addEventListener('click', () => restoreBoard(btn.dataset.boardId));
        });
        DOM.trashBoardsContainer.querySelectorAll('.delete-perm-board').forEach(btn => {
            btn.addEventListener('click', () => deleteBoardPermanently(btn.dataset.boardId));
        });
    }

    DOM.emptyTrashBtn.disabled = appState.trash.length === 0 && appState.boardsTrash.length === 0;
}

/**
 * Vacía completamente la papelera previa confirmación.
 */
export async function emptyTrash() {
    const userRes = await Callbacks.showConfirmationModal('Vaciar Papelera', '¿Estás seguro de que quieres vaciar la papelera? Todos los elementos se borrarán permanentemente.');
    if (userRes.confirmed) {
        appState.trash = [];
        appState.boardsTrash = [];
        Callbacks.saveState();
        renderTrash();
        Callbacks.showToast('Papelera vaciada.');
    }
}

// --- FUNCIONES INTERNAS (NO EXPORTADAS) ---

function restoreBoard(boardId) {
    const boardIndex = appState.boardsTrash.findIndex(b => b.id === boardId);
    if (boardIndex > -1) {
        const [boardToRestore] = appState.boardsTrash.splice(boardIndex, 1);
        appState.boards[boardToRestore.id] = boardToRestore;
        Callbacks.saveState();
        renderTrash();
        Callbacks.renderBoardList();
        Callbacks.showToast(`Tablero "${boardToRestore.name}" restaurado.`);
    }
}

async function deleteBoardPermanently(boardId) {
    const userRes = await Callbacks.showConfirmationModal('Borrar Tablero', 'Esta acción es irreversible. ¿Seguro que quieres borrar este tablero permanentemente?');
    if (userRes.confirmed) {
        appState.boardsTrash = appState.boardsTrash.filter(b => b.id !== boardId);
        Callbacks.saveState();
        renderTrash();
    }
}

function restoreNote(noteId) {
    const trashIndex = appState.trash.findIndex(n => n.id === noteId);
    if (trashIndex > -1) {
        const [noteToRestore] = appState.trash.splice(trashIndex, 1);
        const targetBoard = appState.boards[noteToRestore.originalBoardId];
        
        if (targetBoard) {
            targetBoard.notes.push(noteToRestore);
            delete noteToRestore.originalBoardId;
            Callbacks.saveState();
            renderTrash();
            if (targetBoard.id === appState.activeBoardId) {
                Callbacks.renderActiveBoard();
            }
            Callbacks.showToast('Nota restaurada.');
        } else {
            const firstBoardId = Object.keys(appState.boards)[0];
            if(firstBoardId) {
                appState.boards[firstBoardId].notes.push(noteToRestore);
                delete noteToRestore.originalBoardId;
                Callbacks.saveState();
                renderTrash();
                if (firstBoardId === appState.activeBoardId) {
                    Callbacks.renderActiveBoard();
                }
                Callbacks.showToast(`Nota restaurada en el tablero "${appState.boards[firstBoardId].name}".`);
            } else {
                appState.trash.push(noteToRestore);
                Callbacks.showToast('❌ No hay tableros disponibles para restaurar la nota.');
            }
        }
    }
}

async function deletePermanently(noteId) {
    const userRes = await Callbacks.showConfirmationModal('Borrar Nota', 'Esta acción es irreversible. ¿Seguro que quieres borrar esta nota permanentemente?');
    if (userRes.confirmed) {
        appState.trash = appState.trash.filter(n => n.id !== noteId);
        Callbacks.saveState();
        renderTrash();
    }
}