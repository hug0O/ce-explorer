import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as vm from 'vm';
import { designerHtml } from '../webview/designerHtml';
import { manageScript } from '../webview/manageSection';

/** The function `name` of a generated page script, with the functions it calls, taken out and run. */
function extract(script: string, name: string): string {
    const start = script.indexOf('function ' + name + '(');
    let depth = 0;
    for (let i = script.indexOf('{', start); i < script.length; i++) {
        if (script[i] === '{') { depth++; } else if (script[i] === '}' && --depth === 0) { return script.slice(start, i + 1); }
    }
    throw new Error(name + ' not found');
}

/** Rows as the pages build them: File > Open, Save ; Edit > Copy. */
const ROWS: [number, string][] = [[0, 'File miFile'], [1, 'Open miOpen miOpenClick Ctrl+O'], [1, 'Save miSave'], [0, 'Edit miEdit'], [1, 'Copy miCopy Ctrl+C']];

test('designer: the filter of the menu items keeps the matches and the menus that lead to them', () => {
    const script = designerHtml('N').match(/<script nonce="N">([\s\S]*)<\/script>/)![1];
    const rows = ROWS.map(([d, t]) => ({ style: { display: '' }, getAttribute: (a: string) => (a === 'data-depth' ? String(d) : t) }));
    const none = { style: { display: '' } };
    const box = { querySelectorAll: () => rows, querySelector: () => none };
    const filterMenu = vm.runInNewContext(extract(script, 'menuTest') + extract(script, 'filterMenu') + 'filterMenu') as (b: unknown, q: string) => void;
    const shown = () => rows.map(r => r.style.display === '');
    filterMenu(box, 'ctrl open');
    assert.deepEqual(shown(), [true, true, false, false, false]);
    assert.equal(none.style.display, 'none');
    filterMenu(box, '^copy');
    assert.deepEqual(shown(), [false, false, false, true, true]);
    filterMenu(box, 'zzz');
    assert.deepEqual(shown(), [false, false, false, false, false]);
    assert.equal(none.style.display, '');
    filterMenu(box, '  ');
    assert.deepEqual(shown(), [true, true, true, true, true]);
});

test('Structure: the page filters the menu items and tells the panel what is typed', () => {
    const script = manageScript();
    assert.match(script, /mMenuFilter/);
    assert.match(script, /command: 'menuFilter'/);
    assert.doesNotThrow(() => new vm.Script(script));
});
