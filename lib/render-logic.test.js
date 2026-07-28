import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseCSV, indexRowsByPosition, computeCardPositions } from './render-logic.js';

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
