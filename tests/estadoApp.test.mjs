import test from 'node:test';
import assert from 'node:assert/strict';
import { state } from '../js/modulos/gestor/estadoApp.js';

function createMockStorage(throwOnSet = false) {
    const store = new Map();
    return {
        getItem(k) { return store.has(k) ? store.get(k) : null; },
        setItem(k, v) {
            if (throwOnSet) throw new Error('QuotaExceededError');
            store.set(k, String(v));
        },
        removeItem(k) { store.delete(k); }
    };
}

test('state.initDefaultState inicializa tablero y opciones por defecto', () => {
    state.initDefaultState();
    const s = state.get();
    assert.ok(s.activeBoardId);
    assert.ok(s.boards[s.activeBoardId]);
    assert.equal(s.palettePosition, 'left');
    assert.equal(s.zoomLevel, 1.0);
});

test('state.save excluye globalHistory y globalRedoHistory de localStorage', () => {
    globalThis.localStorage = createMockStorage(false);
    state.initDefaultState();
    state.appState.globalHistory = [{ snapshot: 'pesado' }];
    state.appState.globalRedoHistory = [{ snapshot: 'pesado2' }];

    state.save();

    const saved = JSON.parse(globalThis.localStorage.getItem('stickyNotesApp'));
    assert.equal(saved.globalHistory, undefined);
    assert.equal(saved.globalRedoHistory, undefined);
    assert.ok(saved.activeBoardId);
});

test('state.save maneja QuotaExceededError sin lanzar excepción', () => {
    globalThis.localStorage = createMockStorage(true);
    state.initDefaultState();
    assert.doesNotThrow(() => state.save());
});
