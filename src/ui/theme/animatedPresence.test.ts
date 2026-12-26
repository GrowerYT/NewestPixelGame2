import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createInitialPresenceState,
  isPresenceActive,
  reducePresenceTransition,
  resolveEffectiveEnterDurationMs,
  resolveEffectiveExitDurationMs,
  settlePresencePhase,
} from '@ui/theme/animatedPresenceCore.ts';

test('animatedPresenceCore preserves last truthy payload during exit before unmount', () => {
  const initial = createInitialPresenceState(true, { id: 'chest-42', title: 'Vaultbox' });
  assert.equal(initial.mounted, true);
  assert.equal(initial.phase, 'entering');
  assert.deepEqual(initial.renderedValue, { id: 'chest-42', title: 'Vaultbox' });

  const opened = settlePresencePhase(initial, 'open');
  assert.equal(opened.phase, 'open');

  const exiting = reducePresenceTransition(opened, false, null);
  assert.equal(exiting.mounted, true);
  assert.equal(exiting.phase, 'exiting');
  assert.deepEqual(exiting.renderedValue, { id: 'chest-42', title: 'Vaultbox' });

  const unmounted = settlePresencePhase(exiting, 'unmounted');
  assert.equal(unmounted.mounted, false);
  assert.equal(unmounted.phase, 'unmounted');
  assert.equal(unmounted.renderedValue, null);
});

test('animatedPresenceCore cancels exit cleanly when reopened mid-exit', () => {
  const openState = settlePresencePhase(
    createInitialPresenceState(true, 'inventory'),
    'open'
  );
  const exiting = reducePresenceTransition(openState, false, null);
  assert.equal(exiting.phase, 'exiting');

  // Reopen before exit timer completes
  const reopened = reducePresenceTransition(exiting, true, 'inventory-v2');
  assert.equal(reopened.mounted, true);
  assert.equal(reopened.phase, 'entering');
  assert.equal(reopened.renderedValue, 'inventory-v2');

  // Stale unmount tick must be ignored while entering/open
  const afterStaleTick = settlePresencePhase(reopened, 'unmounted');
  assert.equal(afterStaleTick.mounted, true);
  assert.equal(afterStaleTick.phase, 'entering');
});

test('animatedPresenceCore respects reducedMotion duration clamping', () => {
  assert.equal(resolveEffectiveExitDurationMs(160, false), 160);
  assert.equal(resolveEffectiveExitDurationMs(160, true), 65);
  assert.equal(resolveEffectiveEnterDurationMs(220, true), 65);
  assert.equal(resolveEffectiveExitDurationMs(40, true), 40);
});

test('isPresenceActive handles booleans and nullable payloads consistently', () => {
  assert.equal(isPresenceActive(false), false);
  assert.equal(isPresenceActive(true), true);
  assert.equal(isPresenceActive(null), false);
  assert.equal(isPresenceActive(undefined), false);
  assert.equal(isPresenceActive(''), true);
  assert.equal(isPresenceActive({ ok: true }), true);
});
