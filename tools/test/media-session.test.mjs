import assert from 'node:assert/strict';
import test from 'node:test';
import { createMediaSessionController } from '../../src/scripts/media-session.ts';

const trackA = { title: 'Track A', src: 'https://example.test/a.mp3', artist: 'Artist A', cover: 'https://example.test/a.svg' };
const trackB = { title: 'Track B', src: 'https://example.test/b.mp3', artist: 'Artist B', cover: 'https://example.test/b.svg' };

function makeSnapshot(overrides = {}) {
  return {
    tracks: [trackA, trackB],
    index: 0,
    mode: 'list-loop',
    nextMode: 'single-loop',
    loadStatus: 'ready',
    hasLoaded: true,
    trackStatus: 'ready',
    loadedTrack: trackA,
    wantPlaying: true,
    canSeek: true,
    currentTime: 12,
    duration: 120,
    trackError: null,
    ...overrides,
  };
}

function harness(options = {}) {
  const calls = [];
  const handlers = new Map();
  const positionCalls = [];
  const invoked = [];
  const audio = {
    paused: false,
    ended: false,
    currentTime: 12,
    duration: 120,
    playbackRate: 1,
    ...options.audio,
  };
  const mediaSession = options.mediaSession === null ? undefined : {
    metadata: null,
    playbackState: 'none',
    setActionHandler(action, handler) {
      calls.push([action, handler]);
      options.onSetAction?.(action, handler);
      handlers.set(action, handler);
    },
    setPositionState(...args) {
      positionCalls.push(args);
      options.onSetPosition?.(...args);
    },
    ...options.mediaSessionOverrides,
  };
  const controller = createMediaSessionController({
    mediaSession,
    createMetadata: 'createMetadata' in options ? options.createMetadata : ((init) => ({ ...init })),
    audio,
    actions: {
      play: () => invoked.push(['play']),
      pause: () => invoked.push(['pause']),
      skip: (direction) => invoked.push(['skip', direction]),
      seekTo: (seconds) => invoked.push(['seekTo', seconds]),
    },
  });
  return { controller, audio, mediaSession, calls, handlers, positionCalls, invoked };
}

test('clears seekbackward and seekforward without ever registering skip-interval handlers', () => {
  const h = harness();
  assert.deepEqual(h.calls, [
    ['seekbackward', null],
    ['seekforward', null],
  ]);

  h.calls.length = 0;
  h.controller.sync(makeSnapshot());
  assert.equal(h.handlers.get('seekbackward'), null);
  assert.equal(h.handlers.get('seekforward'), null);
  assert.equal(typeof h.handlers.get('play'), 'function');
  assert.equal(typeof h.handlers.get('pause'), 'function');
  assert.equal(typeof h.handlers.get('previoustrack'), 'function');
  assert.equal(typeof h.handlers.get('nexttrack'), 'function');
  assert.equal(typeof h.handlers.get('seekto'), 'function');
  assert.equal(h.calls.some(([action, handler]) => (action === 'seekbackward' || action === 'seekforward') && handler !== null), false);

  // Switching tracks re-clears skip handlers even when capability flags stay identical.
  h.calls.length = 0;
  h.controller.sync(makeSnapshot({ index: 1, loadedTrack: trackB }));
  assert.equal(h.calls.some(([action, handler]) => action === 'seekbackward' && handler === null), true);
  assert.equal(h.calls.some(([action, handler]) => action === 'seekforward' && handler === null), true);
  assert.equal(h.mediaSession.metadata.title, 'Track B');
});

test('binds play, pause, previoustrack, nexttrack, and seekto according to track capabilities', () => {
  const h = harness();
  h.controller.sync(makeSnapshot({ tracks: [], loadedTrack: null, canSeek: false }));
  assert.equal(h.handlers.get('play'), null);
  assert.equal(h.handlers.get('pause'), null);
  assert.equal(h.handlers.get('previoustrack'), null);
  assert.equal(h.handlers.get('nexttrack'), null);
  assert.equal(h.handlers.get('seekto'), null);

  h.controller.sync(makeSnapshot({ tracks: [trackA], canSeek: false }));
  assert.equal(typeof h.handlers.get('play'), 'function');
  assert.equal(typeof h.handlers.get('pause'), 'function');
  assert.equal(h.handlers.get('previoustrack'), null);
  assert.equal(h.handlers.get('nexttrack'), null);
  assert.equal(h.handlers.get('seekto'), null);

  h.controller.sync(makeSnapshot({ tracks: [trackA, trackB], canSeek: true }));
  h.handlers.get('play')();
  h.handlers.get('pause')();
  h.handlers.get('previoustrack')();
  h.handlers.get('nexttrack')();
  h.handlers.get('seekto')({ seekTime: 45 });
  h.handlers.get('seekto')({});

  assert.deepEqual(h.invoked, [
    ['play'],
    ['pause'],
    ['skip', -1],
    ['skip', 1],
    ['seekTo', 45],
  ]);
});

test('setPositionState clamps position and resets cleanly when duration is NaN or Infinity', () => {
  const h = harness();
  h.audio.duration = 100;
  h.audio.currentTime = 150;
  h.audio.playbackRate = 1.25;
  h.controller.sync(makeSnapshot());
  assert.deepEqual(h.positionCalls.at(-1), [{ duration: 100, playbackRate: 1.25, position: 100 }]);

  for (const invalidDuration of [NaN, Infinity, -Infinity, 0, -5]) {
    h.audio.duration = invalidDuration;
    h.controller.sync(makeSnapshot());
    assert.deepEqual(h.positionCalls.at(-1), []);
  }

  h.audio.duration = 100;
  h.controller.sync(makeSnapshot({ loadedTrack: null }));
  assert.equal(h.mediaSession.playbackState, 'none');
  assert.deepEqual(h.positionCalls.at(-1), []);
});

test('resync restores handlers and clears skip commands after View Transitions, and dispose cleans up', () => {
  const h = harness();
  const snapshot = makeSnapshot();
  h.controller.sync(snapshot);

  // Simulate another context overriding or resetting handlers before astro:page-load.
  h.handlers.set('seekbackward', () => {});
  h.handlers.set('seekforward', () => {});
  h.handlers.delete('nexttrack');
  h.calls.length = 0;

  h.controller.resync(snapshot);
  assert.equal(h.handlers.get('seekbackward'), null);
  assert.equal(h.handlers.get('seekforward'), null);
  assert.equal(typeof h.handlers.get('nexttrack'), 'function');

  h.controller.dispose();
  assert.equal(h.handlers.get('play'), null);
  assert.equal(h.handlers.get('pause'), null);
  assert.equal(h.handlers.get('previoustrack'), null);
  assert.equal(h.handlers.get('nexttrack'), null);
  assert.equal(h.handlers.get('seekto'), null);
  assert.equal(h.handlers.get('seekbackward'), null);
  assert.equal(h.handlers.get('seekforward'), null);
  assert.equal(h.mediaSession.metadata, null);
  assert.equal(h.mediaSession.playbackState, 'none');
  assert.deepEqual(h.positionCalls.at(-1), []);
});

test('handles missing APIs and throwing action/position implementations gracefully', () => {
  const absent = harness({ mediaSession: null });
  absent.controller.sync(makeSnapshot());
  absent.controller.resync(makeSnapshot());
  absent.controller.dispose();

  const partial = harness({
    onSetAction(action) {
      if (action === 'seekbackward') throw new TypeError('Unsupported action');
    },
    onSetPosition() {
      throw new TypeError('Invalid position state');
    },
    mediaSessionOverrides: { setPositionState: undefined },
    createMetadata: undefined,
  });
  partial.controller.sync(makeSnapshot());
  assert.equal(partial.handlers.get('seekforward'), null);
  assert.equal(typeof partial.handlers.get('previoustrack'), 'function');
  assert.equal(partial.mediaSession.metadata, null);
  partial.controller.dispose();
});
