import assert from 'node:assert/strict';
import { test } from 'node:test';

import { danglingInvalidations, orphanReads } from './lib/invalidation.mjs';

const entry = (readBy, invalidatedBy) => ({ key: [], readBy, invalidatedBy });

test('a module-wide invalidation has subscribers when a read sits under its prefix', () => {
  const keys = { audit: entry([], ['save']), 'audit/plans': entry(['PlanList'], []) };

  assert.deepEqual(danglingInvalidations(keys), []);
  assert.deepEqual(orphanReads(keys), []);
});

test('an invalidation nothing reads, exactly or under it, is dangling', () => {
  const keys = { 'audit/plan': entry([], ['save']), 'audit/plans': entry(['PlanList'], []) };

  assert.deepEqual(danglingInvalidations(keys), ['audit/plan']);
  assert.deepEqual(orphanReads(keys), ['audit/plans']);
});

test('a prefix match needs a whole segment, not a shared spelling', () => {
  const keys = { audit: entry([], ['save']), 'audit-trail/events': entry(['Trail'], []) };

  assert.deepEqual(danglingInvalidations(keys), ['audit']);
  assert.deepEqual(orphanReads(keys), ['audit-trail/events']);
});
