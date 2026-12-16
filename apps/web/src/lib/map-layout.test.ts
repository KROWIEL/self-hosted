// Run with: node --test src/lib/map-layout.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { autoLayout, mergePositions, NODE_W } from './map-layout.ts';

test('a database sits under the services that use it', () => {
  const pos = autoLayout(['web', 'api', 'worker'], ['pg'], [
    { serviceId: 'web', databaseId: 'pg' },
    { serviceId: 'api', databaseId: 'pg' },
  ]);
  assert.equal(pos.pg.x, (pos.web.x + pos.api.x) / 2);
  assert.ok(pos.pg.y > pos.web.y);
});

test('databases never overlap, even when they want the same spot', () => {
  const pos = autoLayout(['api'], ['pg', 'redis'], [
    { serviceId: 'api', databaseId: 'pg' },
    { serviceId: 'api', databaseId: 'redis' },
  ]);
  assert.ok(Math.abs(pos.pg.x - pos.redis.x) >= NODE_W);
});

test('saved positions win, new nodes and broken values fall back', () => {
  const auto = { a: { x: 1, y: 1 }, b: { x: 2, y: 2 }, c: { x: 3, y: 3 } };
  const merged = mergePositions(auto, {
    a: { x: 50, y: 60 },
    c: { x: Number.NaN, y: 0 },
    gone: { x: 9, y: 9 },
  });
  assert.deepEqual(merged, { a: { x: 50, y: 60 }, b: { x: 2, y: 2 }, c: { x: 3, y: 3 } });
});
