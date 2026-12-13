import type { PlaybackSnapshot } from './playback-session.ts';

interface MediaSessionAudio {
  readonly paused: boolean;
  readonly ended: boolean;
  readonly currentTime: number;
  readonly duration: number;
  readonly playbackRate: number;
}

interface MediaSessionActions {
  play: () => void | Promise<void>;
  pause: () => void;
  skip: (direction: -1 | 1) => void;
  seekTo: (seconds: number) => void;
}

export interface MediaSessionControllerOptions {
  mediaSession?: MediaSession;
  createMetadata?: ((init: MediaMetadataInit) => MediaMetadata) | undefined;
  audio: MediaSessionAudio;
  actions: MediaSessionActions;
}

const clearedSkipActions = ['seekbackward', 'seekforward'] as const;

/** Synchronize Web Media Session metadata, actions, and position without skip-interval handlers. */
export function createMediaSessionController({
  mediaSession = typeof navigator !== 'undefined' && 'mediaSession' in navigator ? navigator.mediaSession : undefined,
  createMetadata = typeof MediaMetadata === 'function' ? (init: MediaMetadataInit) => new MediaMetadata(init) : undefined,
  audio,
  actions,
}: MediaSessionControllerOptions) {
  let mediaCapabilities = '';
  let mediaMetadataKey: string | undefined;

  const mediaActions: [MediaSessionAction, MediaSessionActionHandler][] = [
    ['play', () => void actions.play()],
    ['pause', () => actions.pause()],
    ['previoustrack', () => actions.skip(-1)],
    ['nexttrack', () => actions.skip(1)],
    ['seekto', (details) => {
      if (details && typeof details.seekTime === 'number') actions.seekTo(details.seekTime);
    }],
  ];

  const clearSkipHandlers = () => {
    if (!mediaSession || typeof mediaSession.setActionHandler !== 'function') return;
    for (const action of clearedSkipActions) {
      try { mediaSession.setActionHandler(action, null); }
      catch { /* Browsers expose different subsets of media actions. */ }
    }
  };

  const applyActionHandlers = (state: PlaybackSnapshot) => {
    if (!mediaSession || typeof mediaSession.setActionHandler !== 'function') return;
    const hasTracks = state.tracks.length > 0;
    const canSkip = state.tracks.length > 1;
    for (const [action, handler] of mediaActions) {
      const enabled = action === 'seekto' ? state.canSeek
        : action === 'previoustrack' || action === 'nexttrack' ? canSkip : hasTracks;
      try { mediaSession.setActionHandler(action, enabled ? handler : null); }
      catch { /* Browsers expose different subsets of media actions. */ }
    }
    clearSkipHandlers();
  };

  clearSkipHandlers();

  const sync = (state: PlaybackSnapshot) => {
    if (!mediaSession) return;
    const hasTracks = state.tracks.length > 0;
    const canSkip = state.tracks.length > 1;
    const capabilities = `${hasTracks},${canSkip},${state.canSeek}`;
    const track = state.loadedTrack;
    const metadataKey = track ? JSON.stringify([track.src, track.title, track.artist, track.cover]) : '';
    const capabilitiesChanged = capabilities !== mediaCapabilities;
    const metadataChanged = metadataKey !== mediaMetadataKey;

    if (capabilitiesChanged || metadataChanged) {
      mediaCapabilities = capabilities;
      applyActionHandlers(state);
    }

    if (metadataChanged) {
      mediaMetadataKey = metadataKey;
      try {
        mediaSession.metadata = track && createMetadata
          ? createMetadata({ title: track.title, artist: track.artist ?? '', artwork: [{ src: track.cover }] })
          : null;
      } catch { /* Metadata support is independent of playback controls. */ }
    }

    try {
      const playbackState: MediaSessionPlaybackState = track
        ? (audio.paused || audio.ended ? 'paused' : 'playing')
        : 'none';
      if (mediaSession.playbackState !== playbackState) mediaSession.playbackState = playbackState;
    } catch { /* Keep playback available when a media property is unsupported. */ }

    if (typeof mediaSession.setPositionState === 'function') {
      try {
        if (track && Number.isFinite(audio.duration) && audio.duration > 0 &&
            Number.isFinite(audio.currentTime) && Number.isFinite(audio.playbackRate) && audio.playbackRate > 0) {
          mediaSession.setPositionState({
            duration: audio.duration,
            playbackRate: audio.playbackRate,
            position: Math.min(audio.duration, Math.max(0, audio.currentTime)),
          });
        } else {
          mediaSession.setPositionState();
        }
      } catch { /* Position reporting is optional and must not interrupt playback. */ }
    }
  };

  return {
    sync,
    resync(state: PlaybackSnapshot) {
      mediaCapabilities = '';
      sync(state);
    },
    dispose() {
      if (!mediaSession) return;
      if (typeof mediaSession.setActionHandler === 'function') {
        for (const [action] of mediaActions) {
          try { mediaSession.setActionHandler(action, null); }
          catch { /* Unsupported actions also need no cleanup. */ }
        }
        clearSkipHandlers();
      }
      try { mediaSession.metadata = null; }
      catch { /* Metadata support is optional. */ }
      try { mediaSession.playbackState = 'none'; }
      catch { /* Playback-state reporting is optional. */ }
      if (typeof mediaSession.setPositionState === 'function') {
        try { mediaSession.setPositionState(); }
        catch { /* Position reporting is optional. */ }
      }
    },
  };
}
