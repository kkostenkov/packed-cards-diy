import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseCSV } from './render-logic.js';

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
