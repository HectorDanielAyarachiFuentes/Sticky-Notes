import test from 'node:test';
import assert from 'node:assert/strict';
import { sanitizeHTML, sanitizeImageUrl, sanitizeBoardData } from '../js/modulos/utilidades/sanitizar.js';

test('sanitizeHTML elimina scripts, iframes y manejadores inline', () => {
    const dirty = '<b>Hola</b><script>alert(1)</script><img src="x.png" onerror="steal()"><iframe src="https://evil.com"></iframe>';
    const clean = sanitizeHTML(dirty);
    assert.ok(clean.includes('<b>Hola</b>'));
    assert.ok(!clean.includes('<script'));
    assert.ok(!clean.includes('onerror'));
    assert.ok(!clean.includes('<iframe'));
});

test('sanitizeHTML elimina URLs javascript: en enlaces', () => {
    const dirty = '<a href="javascript:alert(1)">Click</a>';
    const clean = sanitizeHTML(dirty);
    assert.ok(!clean.includes('javascript:'));
});

test('sanitizeImageUrl permite data:image/* y rutas seguras, rechaza payloads peligrosos', () => {
    assert.equal(sanitizeImageUrl('data:image/png;base64,AAAA'), 'data:image/png;base64,AAAA');
    assert.equal(sanitizeImageUrl('assets/img/test.png'), 'assets/img/test.png');
    assert.equal(sanitizeImageUrl('javascript:alert(1)'), null);
    assert.equal(sanitizeImageUrl('data:text/html,<script>alert(1)</script>'), null);
});

test('sanitizeBoardData limpia notas, tabs e imágenes importadas', () => {
    const board = sanitizeBoardData({
        name: '<script>Mi</script> Tablero',
        notes: [
            {
                id: 'n1',
                image: 'javascript:alert(1)',
                tabs: [
                    { title: '<b>T1</b><script>x()</script>', content: '<div onclick="x()">Texto</div>', customName: '<b>Tab</b>' }
                ]
            }
        ]
    });

    assert.equal(board.name, 'scriptMi/script Tablero');
    assert.equal(board.notes[0].image, null);
    assert.ok(!board.notes[0].tabs[0].title.includes('<script'));
    assert.ok(!board.notes[0].tabs[0].content.includes('onclick'));
    assert.equal(board.notes[0].tabs[0].customName, 'bTab/b');
});
