export interface MusicTrack {
  /** Title shown in the player and playlist. */
  title: string;
  /** Optional artist shown in the playlist and title tooltip. */
  artist?: string;
  /** Path under public/ (e.g. /audio/song.mp3), relative to playlist.json, or HTTPS URL. */
  src: string;
  /** Optional cover path or HTTPS URL; falls back to defaultCover. */
  cover?: string;
}

export const playbackModes = ['sequential', 'list-loop', 'single-loop'] as const;
export type PlaybackMode = (typeof playbackModes)[number];

export interface MusicConfig {
  /** Set false to hide the player (an empty playlist keeps a disabled shell). */
  enabled: boolean;
  /** Fallback cover path or HTTPS URL when a track omits cover. */
  defaultCover: string;
  /** Initial playback mode: 'sequential', 'list-loop', or 'single-loop'. */
  defaultPlaybackMode: PlaybackMode;
}

export const musicConfig: MusicConfig = {
  enabled: true,
  defaultCover: '/image/default-cover.svg',
  defaultPlaybackMode: 'list-loop',
};
