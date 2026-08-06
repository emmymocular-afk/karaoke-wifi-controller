/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface LyricWord {
  text: string;
  time: number; // start time in seconds from song beginning
  duration: number; // duration in seconds
}

export interface LyricLine {
  text: string;
  time: number; // start time in seconds
  endTime: number; // end time in seconds
  words?: LyricWord[]; // optional word-by-word timing for precise highlighting
}

export interface Song {
  id: string; // e.g., "10001" (unique numeric code)
  title: string;
  artist: string;
  genre: 'Nhạc Trẻ' | 'Trữ Tình' | 'Nhạc Đỏ' | 'Dân Ca' | 'US-UK' | 'Nhạc Thiếu Nhi' | any;
  duration: number; // in seconds
  lyrics: LyricLine[];
  lyricsVietnameseTitleUnsigned?: string; // for searching with no accents
  videoUrl?: string; // Option to play generic loops
  melodyNotes?: MelodyNote[]; // optional melody score to synthesize backing tracks!
  streamUrl?: string; // for online and offline/local audio playbacks
  isOffline?: boolean;
  isOnline?: boolean;
}

export interface MelodyNote {
  pitch: string; // e.g. "C4", "E4", "G3"
  time: number; // onset time in seconds
  duration: number; // duration in seconds
}

export interface QueuedSong {
  queueId: string; // unique ID for this instance in the queue
  song: Song;
  addedBy: string;
  isPriority: boolean;
}

export interface RoomState {
  roomId: string;
  status: 'idle' | 'playing' | 'paused' | 'ended';
  currentSong: Song | null;
  playbackTime: number;
  lastUpdated: number;
  volume: number; // 0 - 100
  isMuted: boolean;
  showVocals: boolean;
  queue: QueuedSong[];
  remotes: string[];
  tempo: number; // 0.7 - 1.3
  keyOffset: number; // -6 - +6 semitones
}

export type SoundEffectType = 'applause' | 'laugh' | 'cheering' | 'boo' | 'fail' | 'drum';

export interface RemoteCommand {
  commandId: string;
  type: 'PLAY' | 'PAUSE' | 'SKIP' | 'REPLAY' | 'VOLUME' | 'VOCAL_TOGGLE' | 'SOUND_EFFECT' | 'SYNC_PLAYBACK_TIME';
  payload: any;
  timestamp: number;
}
