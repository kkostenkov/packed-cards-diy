import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseCSV, indexRowsByPosition, computeCardPositions, renderTemplate, resolveActiveGames, composeCardHTML } from './render-logic.js';

test('parseCSV parses a simple CSV into row objects', () => {
  const text = 'position,title\n1,First\n2,Second\n';
  assert.deepEqual(parseCSV(text), [
    { position: '1', title: 'First' },
    { position: '2', title: 'Second' },
  ]);
});

test('parseCSV handles quoted fields containing commas', () => {
  const text = 'position,body\n1,"Draw, then discard"\n';
  assert.deepEqual(parseCSV(text), [
    { position: '1', body: 'Draw, then discard' },
  ]);
});

test('parseCSV handles escaped quotes inside quoted fields', () => {
  const text = 'position,body\n1,"She said ""go""."\n';
  assert.deepEqual(parseCSV(text), [
    { position: '1', body: 'She said "go".' },
  ]);
});

test('parseCSV returns an empty array for empty input', () => {
  assert.deepEqual(parseCSV(''), []);
});

test('indexRowsByPosition maps numeric position to its row', () => {
  const rows = [
    { position: '1', title: 'First' },
    { position: '2', title: 'Second' },
  ];
  const map = indexRowsByPosition(rows);
  assert.equal(map.get(1).title, 'First');
  assert.equal(map.get(2).title, 'Second');
  assert.equal(map.size, 2);
});

test('computeCardPositions unions and dedupes positions across games, sorted', () => {
  const gameA = [{ position: '3' }, { position: '1' }];
  const gameB = [{ position: '1' }, { position: '2' }];
  assert.deepEqual(computeCardPositions([gameA, gameB]), [1, 2, 3]);
});

test('computeCardPositions returns an empty array when no games are active', () => {
  assert.deepEqual(computeCardPositions([]), []);
});

test('computeCardPositions throws on a non-integer position', () => {
  assert.throws(() => computeCardPositions([[{ position: 'abc' }]]));
});

test('renderTemplate substitutes matching fields', () => {
  const result = renderTemplate('<div>{{title}}</div><p>{{body}}</p>', {
    title: 'First Card',
    body: 'Some text',
  });
  assert.equal(result, '<div>First Card</div><p>Some text</p>');
});

test('renderTemplate replaces a missing field with an empty string', () => {
  const result = renderTemplate('{{title}}-{{missing}}', { title: 'X' });
  assert.equal(result, 'X-');
});

test('renderTemplate leaves text without placeholders untouched', () => {
  assert.equal(renderTemplate('<div>static</div>', {}), '<div>static</div>');
});

test('renderTemplate HTML-escapes substituted field values but leaves template markup untouched', () => {
  const result = renderTemplate('<div>{{body}}</div>', {
    body: '5 < 6 & <script>alert(1)</script>',
  });
  assert.equal(
    result,
    '<div>5 &lt; 6 &amp; &lt;script&gt;alert(1)&lt;/script&gt;</div>'
  );
});

test('renderTemplate leaves triple-brace fields unescaped for trusted inline markup', () => {
  const result = renderTemplate('<div>{{{icon}}}</div>', {
    icon: '<img src="x.svg" alt="x" />',
  });
  assert.equal(result, '<div><img src="x.svg" alt="x" /></div>');
});

test('renderTemplate mixes escaped and raw placeholders in the same template', () => {
  const result = renderTemplate('{{title}}: {{{body}}}', {
    title: 'A & B',
    body: '<b>bold</b>',
  });
  assert.equal(result, 'A &amp; B: <b>bold</b>');
});

test('resolveActiveGames filters out missing folders, keeps manifest order', () => {
  const result = resolveActiveGames(
    ['base', 'skat', 'euchre'],
    new Set(['base', 'euchre'])
  );
  assert.deepEqual(result, ['base', 'euchre']);
});

test('resolveActiveGames returns an empty array when manifest is empty', () => {
  assert.deepEqual(resolveActiveGames([], new Set(['base'])), []);
});

test('composeCardHTML stacks layers from active games in order, skipping games without a row for that position', () => {
  const gameA = {
    name: 'base',
    template: '<img class="frame" />',
    rowsByPosition: new Map([[1, {}]]),
  };
  const gameB = {
    name: 'sample-game',
    template: '<div>{{title}}</div>',
    rowsByPosition: new Map([[1, { title: 'Hello' }]]),
  };
  const gameC = {
    name: 'only-position-2',
    template: '<div>should not appear</div>',
    rowsByPosition: new Map([[2, {}]]),
  };
  const html = composeCardHTML(1, [gameA, gameB, gameC]);
  assert.equal(
    html,
    '<div class="game-base"><img class="frame" /></div>' +
      '<div class="game-sample-game"><div>Hello</div></div>'
  );
});
