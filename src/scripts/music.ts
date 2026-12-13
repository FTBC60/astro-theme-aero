import { musicConfig, playbackModes, type PlaybackMode } from '../config/music.config';
import { siteConfig } from '../config/site.config';
import { getUi } from '../i18n/ui';
import { withBase } from './paths';
import { createMediaSessionController } from './media-session';
import { createPlaybackSession, playbackAudioEvents, type PlaybackSnapshot, type PlaybackNotice } from './playback-session';
import { createPlaylistPanel } from './playlist-panel';

const ui = getUi(siteConfig.lang);
const playbackModeIcons: Record<PlaybackMode, string> = {
  sequential: 'ri-play-list-line', 'list-loop': 'ri-repeat-line', 'single-loop': 'ri-repeat-one-line',
};
const formatTime = (seconds: number) => {
  const value = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0;
  return `${Math.floor(value / 60)}:${String(value % 60).padStart(2, '0')}`;
};

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs?: Record<string, string | boolean>,
  ...children: (Node | string)[]
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (attrs) {
    for (const [key, value] of Object.entries(attrs)) {
      if (value === true) node.setAttribute(key, '');
      else if (value !== false) node.setAttribute(key, value);
    }
  }
  node.append(...children);
  return node;
}

function buildPlayerDom(player: HTMLElement) {
  const rawMode = player.dataset.playbackMode as PlaybackMode;
  const initialMode = playbackModes.includes(rawMode) ? rawMode : musicConfig.defaultPlaybackMode;
  const nextMode = playbackModes[(playbackModes.indexOf(initialMode) + 1) % playbackModes.length];

  const loader = el('span', {
    class: 'music-loader',
    role: 'status',
    'aria-label': ui.audioLoading,
    'aria-hidden': 'true',
  });
  loader.style.backgroundImage = `url(${JSON.stringify(withBase('/image/music-spinner.gif'))})`;

  const audio = el('audio', { 'data-audio': true, preload: 'auto' });
  const content = el(
    'div',
    { class: 'player-content' },
    el(
      'div',
      { class: 'song-info' },
      el(
        'div',
        { class: 'info-bg album-art', 'data-cover': true },
        el('img', {
          class: 'music-cover',
          'data-cover-image': true,
          src: withBase(musicConfig.defaultCover),
          alt: '',
          width: '60',
          height: '60',
        }),
        loader,
      ),
      el(
        'div',
        { class: 'info-bg title-bar', 'data-track-info': true, title: ui.playlistLoading },
        el('div', { class: 'song-title-viewport', 'data-title-viewport': true }, el('span', { class: 'song-title', 'data-title': true }, ui.playlistLoading)),
      ),
    ),
    el(
      'div',
      { class: 'info-bg progress-container' },
      el('div', { class: 'progress-bar', 'data-progress': true }),
      el('input', {
        class: 'music-seek',
        'data-seek': true,
        type: 'range',
        min: '0',
        max: '100',
        step: '0.1',
        value: '0',
        disabled: true,
        'aria-label': ui.seek,
        'aria-valuetext': '0:00 / 0:00',
      }),
    ),
    el(
      'div',
      { class: 'music-controls' },
      el(
        'div',
        { class: 'controls' },
        el('button', { class: 'button play-btn', 'data-play': true, type: 'button', disabled: true, 'aria-label': ui.playNoTracks }, el('span', { class: 'ri-play-large-fill', 'aria-hidden': 'true' })),
        el('button', { class: 'button ctrl-btn', 'data-previous': true, type: 'button', disabled: true, 'aria-label': ui.previousTrack }, el('span', { class: 'ri-skip-back-fill', 'aria-hidden': 'true' })),
        el('button', { class: 'button ctrl-btn', 'data-next': true, type: 'button', disabled: true, 'aria-label': ui.nextTrack }, el('span', { class: 'ri-skip-forward-fill', 'aria-hidden': 'true' })),
        el(
          'button',
          {
            class: 'button ctrl-btn',
            'data-playlist-toggle': true,
            type: 'button',
            'aria-label': ui.openPlaylist,
            title: ui.openPlaylist,
            'aria-expanded': 'false',
            'aria-controls': 'music-playlist',
          },
          el('span', { class: 'ri-play-list-line', 'aria-hidden': 'true' }),
        ),
      ),
    ),
    el(
      'div',
      { class: 'playlist-accordion', 'data-playlist-panel': true, id: 'music-playlist', inert: true, hidden: true },
      el(
        'div',
        { class: 'playlist-accordion-inner' },
        el(
          'div',
          { class: 'win7-window glass playlist-window', role: 'region', 'aria-labelledby': 'playlist-title' },
          el(
            'div',
            { class: 'win7-title-bar' },
            el('div', { class: 'win7-title-bar-text', id: 'playlist-title' }, ui.playlist),
            el(
              'div',
              { class: 'win7-title-bar-controls' },
              el('button', { type: 'button', class: 'win7-close-btn', 'data-playlist-close': true, 'aria-label': ui.closePlaylist, title: ui.closePlaylist }),
            ),
          ),
          el(
            'div',
            { class: 'win7-window-body playlist-window-body' },
            el(
              'div',
              { class: 'playlist-heading' },
              el(
                'div',
                { class: 'playlist-actions' },
                el(
                  'button',
                  { class: 'win7-btn playlist-refresh', 'data-playlist-refresh': true, type: 'button', disabled: true },
                  el('span', { class: 'ri-refresh-line', 'aria-hidden': 'true' }),
                  el('span', { 'data-refresh-label': true }, ui.refreshPlaylist),
                ),
                el(
                  'button',
                  {
                    class: 'win7-btn playlist-mode',
                    'data-playback-mode-toggle': true,
                    type: 'button',
                    'aria-label': ui.playbackModeButton(ui.playbackModes[initialMode], ui.playbackModes[nextMode]),
                    title: ui.playbackModes[initialMode],
                  },
                  el('span', { class: playbackModeIcons[initialMode], 'data-playback-mode-icon': true, 'aria-hidden': 'true' }),
                  el('span', { 'data-playback-mode-label': true }, ui.playbackModes[initialMode]),
                ),
              ),
            ),
            el('ol', { class: 'playlist-items has-scrollbar' }),
            el('p', { class: 'playlist-feedback', 'data-playlist-feedback': true, role: 'status' }, ui.playlistLoading),
          ),
        ),
      ),
    ),
    el('span', { class: 'sr-only', 'data-status': true, role: 'status', 'aria-live': 'polite' }),
  );

  player.append(audio, content);
}

function mountPlayer(player: HTMLElement) {
  if (!player.querySelector('[data-audio]')) buildPlayerDom(player);
  const events = new AbortController();
  const { signal } = events;
  const audio = player.querySelector<HTMLAudioElement>('[data-audio]')!;
  const play = player.querySelector<HTMLButtonElement>('[data-play]')!;
  const previous = player.querySelector<HTMLButtonElement>('[data-previous]')!;
  const next = player.querySelector<HTMLButtonElement>('[data-next]')!;
  const seek = player.querySelector<HTMLInputElement>('[data-seek]')!;
  const modeToggle = player.querySelector<HTMLButtonElement>('[data-playback-mode-toggle]')!;
  const modeIcon = player.querySelector<HTMLElement>('[data-playback-mode-icon]')!;
  const modeLabel = player.querySelector<HTMLElement>('[data-playback-mode-label]')!;
  const playlistItems = player.querySelector<HTMLOListElement>('.playlist-items')!;
  const refresh = player.querySelector<HTMLButtonElement>('[data-playlist-refresh]')!;
  const refreshLabel = player.querySelector<HTMLElement>('[data-refresh-label]')!;
  const feedback = player.querySelector<HTMLElement>('[data-playlist-feedback]')!;
  const progress = player.querySelector<HTMLElement>('[data-progress]')!;
  const title = player.querySelector<HTMLElement>('[data-title]')!;
  const info = player.querySelector<HTMLElement>('[data-track-info]')!;
  const titleViewport = player.querySelector<HTMLElement>('[data-title-viewport]')!;
  const cover = player.querySelector<HTMLElement>('[data-cover]')!;
  const coverImage = player.querySelector<HTMLImageElement>('[data-cover-image]')!;
  const loader = player.querySelector<HTMLElement>('.music-loader')!;
  const status = player.querySelector<HTMLElement>('[data-status]')!;
  const defaultCover = withBase(musicConfig.defaultCover);
  let requestedCover = '';
  let dragging = false;
  let renderedSource: string | undefined;
  const prepareCover = (source: string) => {
    if (requestedCover === source) return;
    requestedCover = source;
    coverImage.src = defaultCover;
    const image = new Image();
    image.onload = () => { if (!signal.aborted && requestedCover === source) coverImage.src = source; };
    image.onerror = () => { if (!signal.aborted && requestedCover === source) coverImage.src = defaultCover; };
    image.src = source;
  };
  const updateTitleOverflow = () => {
    const overflow = Math.max(0, title.scrollWidth - titleViewport.clientWidth);
    info.classList.toggle('has-long-title', overflow > 1);
    info.style.setProperty('--song-overflow', `${overflow}px`);
    info.style.setProperty('--song-marquee-duration', `${Math.max(8, 4 + overflow / 30) - 5}s`);
  };
  const titleResizeObserver = new ResizeObserver(updateTitleOverflow);
  titleResizeObserver.observe(titleViewport);
  titleResizeObserver.observe(title);
  let renderedTracks: PlaybackSnapshot['tracks'] | undefined;
  let renderedIndex = -1;
  const render = (state: PlaybackSnapshot, notice?: PlaybackNotice) => {
    const changedList = renderedTracks !== state.tracks;
    if (changedList) {
      renderedTracks = state.tracks;
      playlistItems.replaceChildren(...state.tracks.map((track, index) => {
        const item = document.createElement('li');
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'playlist-track';
        button.dataset.trackIndex = String(index);
        const label = document.createElement('span');
        label.className = 'playlist-track-title';
        label.textContent = track.title;
        button.append(label);
        if (track.artist) {
          const artist = document.createElement('span');
          artist.className = 'playlist-track-artist';
          artist.textContent = track.artist;
          button.append(artist);
        }
        item.append(button);
        return item;
      }));
    }
    const track = state.tracks[state.index];
    if (renderedSource !== track?.src) { renderedSource = track?.src; dragging = false; }
    if (changedList || renderedIndex !== state.index) {
      renderedIndex = state.index;
      for (const button of playlistItems.querySelectorAll<HTMLButtonElement>('[data-track-index]')) {
        if (Number(button.dataset.trackIndex) === state.index) button.setAttribute('aria-current', 'true');
        else button.removeAttribute('aria-current');
      }
    }
    const firstLoadFailed = state.loadStatus === 'error' && !state.hasLoaded;
    const failure = state.trackError;
    const failureReason = failure?.kind === 'http' ? ui.audioHttpError(failure.status) : failure ? ui.audioErrors[failure.kind] : '';
    const busy = state.trackStatus === 'downloading' || state.trackStatus === 'initializing';
    const text = failure || firstLoadFailed ? ui.loadFailed : track?.title ?? ui.musicTitle;
    if (title.textContent !== text) { title.textContent = text; updateTitleOverflow(); }
    info.title = failure ? `${track?.title ?? ''} · ${failureReason}`
      : track ? track.artist ? `${track.title} — ${track.artist}` : track.title
      : firstLoadFailed ? ui.playlistLoadFailed : state.hasLoaded ? ui.noTracks : ui.playlistLoading;
    prepareCover(track?.cover ?? defaultCover);
    cover.classList.toggle('is-loading', busy);
    loader.setAttribute('aria-hidden', String(!busy));
    modeIcon.className = playbackModeIcons[state.mode];
    modeLabel.textContent = ui.playbackModes[state.mode];
    modeToggle.title = ui.playbackModes[state.mode];
    modeToggle.setAttribute('aria-label', ui.playbackModeButton(ui.playbackModes[state.mode], ui.playbackModes[state.nextMode]));
    play.disabled = !state.tracks.length;
    previous.disabled = next.disabled = state.tracks.length < 2;
    play.setAttribute('aria-label', state.tracks.length ? state.wantPlaying ? ui.pause : ui.play : ui.playNoTracks);
    play.querySelector('span')!.className = state.wantPlaying ? 'ri-pause-large-fill' : 'ri-play-large-fill';
    if (!state.canSeek) dragging = false;
    const percent = dragging ? Number(seek.value) : state.duration ? Math.min(100, state.currentTime / state.duration * 100) : 0;
    seek.disabled = !state.canSeek;
    if (!dragging) seek.value = String(percent);
    const position = dragging ? percent / 100 * state.duration : state.currentTime;
    seek.setAttribute('aria-valuetext', `${formatTime(position)} / ${formatTime(state.duration)}`);
    progress.style.width = `${percent}%`;
    const loading = state.loadStatus === 'loading' || state.loadStatus === 'initial';
    refresh.disabled = state.loadStatus === 'loading' || busy;
    if (loading) playlistItems.setAttribute('aria-busy', 'true');
    else playlistItems.removeAttribute('aria-busy');
    feedback.hidden = !failure && state.loadStatus === 'ready' && state.tracks.length > 0;
    feedback.classList.toggle('is-error', Boolean(failure) || state.loadStatus === 'error');
    feedback.textContent = failure ? `${track?.title ?? ''} · ${failureReason}` : loading ? ui.playlistLoading
      : state.loadStatus === 'error' ? state.hasLoaded ? ui.playlistRefreshFailed : ui.playlistLoadFailed
      : state.tracks.length ? '' : ui.emptyPlaylist;
    refreshLabel.textContent = failure || state.loadStatus === 'error' ? ui.retryPlaylist : ui.refreshPlaylist;
    mediaSession.sync(state);
    if (notice) {
      const message = {
        'track-selected': track ? ui.trackSelected(track.title) : '',
        playing: track ? ui.nowPlaying(track.title) : '', paused: ui.paused,
        'mode-changed': ui.playbackModeChanged(ui.playbackModes[state.mode]),
        'playlist-ended': ui.playlistEnded, 'track-load-failed': track ? ui.trackLoadFailed(track.title) : '',
        'playback-failed': ui.playbackFailed, 'playlist-updated': state.tracks.length ? ui.playlistUpdated : ui.noTracks,
        'playback-blocked': ui.playbackBlocked,
      }[notice];
      status.textContent = message;
    }
  };
  const session = createPlaybackSession({
    playlistUrl: new URL(player.dataset.playlistUrl!, window.location.href).href,
    defaultCover: musicConfig.defaultCover,
    defaultMode: player.dataset.playbackMode as PlaybackMode,
    base: import.meta.env.BASE_URL,
    onChange: render,
    audio: {
      get paused() { return audio.paused; }, get ended() { return audio.ended; },
      get currentSrc() { return audio.currentSrc; }, get readyState() { return audio.readyState; }, get seekable() { return audio.seekable; },
      get currentTime() { return audio.currentTime; }, get duration() { return audio.duration; },
      setSource(source) {
        if (source === null) { audio.removeAttribute('src'); audio.load(); }
        else audio.src = source;
      },
      play: () => audio.play(), pause: () => audio.pause(), seek: (seconds) => { audio.currentTime = seconds; }, reload: () => audio.load(),
      listen(listener) {
        const audioEvents = new AbortController();
        for (const event of playbackAudioEvents) audio.addEventListener(event, () => listener(event), { signal: audioEvents.signal });
        return () => audioEvents.abort();
      },
    },
  });
  const mediaSession = createMediaSessionController({
    audio,
    actions: {
      play: () => session.play(),
      pause: () => session.pause(),
      skip: (direction) => session.skip(direction),
      seekTo: (seconds) => session.seekTo(seconds),
    },
  });
  const disposePlaylist = createPlaylistPanel(player, {
    openLabel: ui.openPlaylist, closeLabel: ui.closePlaylist, onSelect: (index) => session.select(index),
  });
  play.addEventListener('click', () => void session.togglePlayback(), { signal });
  previous.addEventListener('click', () => session.skip(-1), { signal });
  next.addEventListener('click', () => session.skip(1), { signal });
  seek.addEventListener('pointerdown', () => { if (!seek.disabled) dragging = true; }, { signal });
  seek.addEventListener('input', () => { dragging = true; session.seek(Number(seek.value)); }, { signal });
  seek.addEventListener('change', () => { dragging = false; render(session.getSnapshot()); }, { signal });
  seek.addEventListener('pointercancel', () => { dragging = false; render(session.getSnapshot()); }, { signal });
  window.addEventListener('pointerup', () => { if (dragging) { dragging = false; render(session.getSnapshot()); } }, { signal });
  refresh.addEventListener('click', () => {
    if (session.getSnapshot().trackError) session.retry();
    else void session.refresh();
  }, { signal });
  modeToggle.addEventListener('click', () => session.cycleMode(), { signal });
  render(session.getSnapshot());
  void session.refresh();
  return {
    resyncMediaSession: () => mediaSession.resync(session.getSnapshot()),
    dispose: () => {
      disposePlaylist();
      events.abort();
      titleResizeObserver.disconnect();
      session.dispose();
      mediaSession.dispose();
    },
  };
}

let active: { player: HTMLElement; dispose: () => void; resyncMediaSession: () => void } | undefined;
function initializePlayer() {
  if (!window.CSS?.supports?.('--a', '0')) return;
  const player = document.querySelector<HTMLElement>('[data-music-player]');
  if (player && active?.player === player) {
    active.resyncMediaSession();
    return;
  }
  active?.dispose();
  active = player ? { player, ...mountPlayer(player) } : undefined;
}
if (window.CSS?.supports?.('--a', '0')) {
  initializePlayer();
  document.addEventListener('astro:page-load', initializePlayer);
}
