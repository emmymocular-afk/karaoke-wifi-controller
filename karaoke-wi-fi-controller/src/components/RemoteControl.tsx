/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Play, Pause, SkipForward, RotateCcw, Volume2, Music, Users, ListMusic, Gamepad, Sparkles, Send, Trash2, ArrowUp, ArrowDown, Wifi, Check, Laptop, HelpCircle } from 'lucide-react';
import { RoomState, QueuedSong } from '../types';
import SongCatalog from './SongCatalog';

interface RemoteControlProps {
  roomId: string;
  roomState: RoomState;
  onUpdateState: (newState: Partial<RoomState>) => void;
  onPostControl: (action: string, payload?: any) => void;
  onPostQueue: (action: string, payload: any) => void;
}

export default function RemoteControl({
  roomId,
  roomState,
  onUpdateState,
  onPostControl,
  onPostQueue
}: RemoteControlProps) {
  // Tabs: 'search' | 'controls' | 'queue'
  const [activeTab, setActiveTab] = useState<'search' | 'controls' | 'queue'>('search');
  const [userName, setUserName] = useState('');
  const [isJoinedName, setIsJoinedName] = useState(false);
  const [syncedState, setSyncedState] = useState<RoomState | null>(null);

  // Sync state over standard SSE Stream (so the remote controller receives real time updates from TV / other controllers too!)
  useEffect(() => {
    const sseUrl = `/api/rooms/${roomId}/stream`;
    console.log("Remote: subscribing to state stream:", sseUrl);
    
    const eventSource = new EventSource(sseUrl);
    
    eventSource.onmessage = (event) => {
      try {
        const latestState = JSON.parse(event.data);
        onUpdateState(latestState);
        setSyncedState(latestState);
      } catch (err) {
        console.error("Remote: error parsing sse stream state", err);
      }
    };

    return () => {
      eventSource.close();
    };
  }, [roomId]);

  // Load name if stored in localstorage
  useEffect(() => {
    const stored = localStorage.getItem('karaoke_username');
    if (stored) {
      setUserName(stored);
      setIsJoinedName(true);
      // Join on server
      fetch(`/api/rooms/${roomId}/join`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ remoteName: stored }),
      });
    }
  }, []);

  const handleNameSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (userName.trim() === '') return;
    localStorage.setItem('karaoke_username', userName);
    setIsJoinedName(true);
    // Join on server
    fetch(`/api/rooms/${roomId}/join`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ remoteName: userName }),
    });
  };

  const handleAddSongCatalog = (songId: string, songData?: any) => {
    // Send command to queue song on TV screen!
    onPostQueue('ADD', { songId, addedBy: userName || "Khách", songData });
  };

  const handlePrioritySong = (queueId: string) => {
    onPostQueue('PRIORITIZE', { queueId });
  };

  const handleRemoveSong = (queueId: string) => {
    onPostQueue('REMOVE', { queueId });
  };

  const handleMoveUpSong = (queueId: string) => {
    onPostQueue('MOVE_UP', { queueId });
  };

  const handleMoveDownSong = (queueId: string) => {
    onPostQueue('MOVE_DOWN', { queueId });
  };

  if (!isJoinedName) {
    /* Step 1: Prompt profile name to show addedBy in TV queue */
    return (
      <div className="min-h-screen bg-[#0B0E14] text-slate-100 flex items-center justify-center p-4 font-sans" id="remote-join-screen">
        <div className="absolute top-0 right-0 w-32 h-32 bg-purple-500/5 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-32 h-32 bg-blue-500/5 rounded-full blur-3xl pointer-events-none" />

        <div className="w-full max-w-sm bg-[#141820] border border-slate-850 rounded-3xl p-6 shadow-2xl text-center space-y-6 relative overflow-hidden" id="join-card-box">
          <div className="w-14 h-14 bg-purple-600/10 border border-purple-900/40 text-purple-400 rounded-2xl flex items-center justify-center mx-auto" id="join-card-logo">
            <Wifi className="w-7 h-7" />
          </div>
          
          <div className="space-y-1">
            <h3 className="font-extrabold text-xl text-slate-100 uppercase tracking-wide">Karaoke Wi-Fi</h3>
            <p className="text-xs text-slate-400">Điều khiển chọn bài từ phòng #{roomId}</p>
          </div>

          <form onSubmit={handleNameSubmit} className="space-y-4">
            <div className="space-y-1.5 text-left">
              <label className="text-[11px] uppercase text-slate-400 font-bold tracking-widest pl-1">Nhập tên của bạn:</label>
              <input
                type="text"
                placeholder="Ví dụ: Hoàng Kiên, Nhung Nhung..."
                value={userName}
                onChange={(e) => setUserName(e.target.value)}
                maxLength={14}
                className="w-full bg-[#0B0E14] border border-slate-800 hover:border-slate-700 focus:border-purple-500 text-slate-100 text-sm py-3 px-4 rounded-xl focus:outline-none focus:ring-1 focus:ring-purple-500 transition-all font-medium"
                required
              />
            </div>

            <button
              type="submit"
              className="w-full py-3 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-xl text-sm transition-all shadow-lg shadow-purple-950/50 cursor-pointer flex items-center justify-center gap-2 hover:scale-[1.01] active:scale-[0.99]"
            >
              <Check className="w-4 h-4" />
              <span>Kết Nối Đầu Máy</span>
            </button>
          </form>

          <div className="pt-2 text-[10px] text-slate-500 leading-normal border-t border-slate-800/60 font-light flex items-center justify-center gap-1.5">
            <Laptop className="w-3.5 h-3.5" />
            <span>Màn hình TV đang chờ bạn kết nối!</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0B0E14] text-slate-100 flex flex-col font-sans" id="remote-control-panel-wrapper">
      
      {/* Wireless Remote Header */}
      <div className="px-5 py-4 bg-[#141820] border-b border-slate-850 flex items-center justify-between shadow-inner" id="remote-navbar">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-purple-600 flex items-center justify-center text-white" id="remote-logo-sm">
            <Wifi className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-xs font-black uppercase text-slate-100 tracking-wider">Wi-Fi Controller</h4>
            <div className="flex items-center gap-1 text-[10px] text-slate-400 mt-0.5">
              <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
              <span>Room: {roomId}</span>
              <span className="text-slate-600">•</span>
              <span className="font-semibold text-purple-400 truncate max-w-[70px]">{userName}</span>
            </div>
          </div>
        </div>

        <button
          onClick={() => {
            setIsJoinedName(false);
          }}
          className="text-[10px] bg-slate-800 border border-slate-700 hover:bg-slate-700 hover:border-slate-600 text-slate-300 font-bold px-2.5 py-1 rounded-lg transition-all cursor-pointer"
        >
          Đổi tên
        </button>
      </div>

      {/* Now Playing Mini Tracker Widget */}
      {roomState.currentSong && (
        <div className="px-5 py-3 bg-purple-950/15 border-b border-purple-950/20 flex items-center justify-between gap-3" id="remote-now-playing-mini">
          <div className="flex items-center gap-2 flex-1 min-w-0">
            <div className="w-7 h-7 bg-purple-600/10 text-purple-400 rounded-lg flex items-center justify-center flex-shrink-0 animate-spin" style={{ animationDuration: '8s' }}>
              <Music className="w-3.5 h-3.5" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[11px] text-purple-400 uppercase font-black tracking-widest text-[9px]">Đang hát</p>
              <p className="font-bold text-xs text-slate-100 truncate mt-0.5">{roomState.currentSong.title}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0 text-[10px] text-slate-400 font-mono">
            <span>{Math.floor(roomState.playbackTime / 60)}:{(Math.floor(roomState.playbackTime % 60)).toString().padStart(2, '0')}</span>
            <span>/</span>
            <span>{Math.floor(roomState.currentSong.duration / 60)}:{(roomState.currentSong.duration % 60).toString().padStart(2, '0')}</span>
          </div>
        </div>
      )}

      {/* Dynamic Tab Panel Content */}
      <div className="flex-1 overflow-hidden" id="remote-content-container">
        {activeTab === 'search' && (
          <SongCatalog
            roomId={roomId}
            addedBy={userName}
            onAddSong={handleAddSongCatalog}
          />
        )}

        {activeTab === 'controls' && (
          <div className="p-5 space-y-6 overflow-y-auto h-full" id="remote-control-board">
            
            {/* Core Playback Control Deck Card */}
            <div className="bg-[#141820] border border-slate-850 rounded-2xl p-5 space-y-5 shadow-lg" id="remote-deck-card">
              <h4 className="text-xs font-black uppercase tracking-widest text-slate-400 border-b border-slate-800/60 pb-2">Bản điều khiển phát nhạc</h4>
              
              {/* Power commands */}
              <div className="flex items-center justify-around gap-2" id="controls-deck-trigger">
                <button
                  onClick={() => onPostControl('REPLAY')}
                  disabled={!roomState.currentSong}
                  className="w-12 h-12 bg-[#0B0E14] border border-slate-800 active:bg-slate-850 hover:bg-slate-900 text-slate-300 rounded-xl flex items-center justify-center transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                  title="Hát lại bài này"
                >
                  <RotateCcw className="w-5 h-5" />
                </button>

                {roomState.status === 'playing' ? (
                  <button
                    onClick={() => onPostControl('PAUSE')}
                    disabled={!roomState.currentSong}
                    className="w-16 h-16 bg-purple-600 hover:bg-purple-700 active:scale-95 text-white rounded-full flex items-center justify-center transition-all cursor-pointer shadow-lg shadow-purple-950/40 disabled:opacity-40"
                    title="Tạm dừng"
                  >
                    <Pause className="w-7 h-7" />
                  </button>
                ) : (
                  <button
                    onClick={() => onPostControl('PLAY')}
                    disabled={!roomState.currentSong}
                    className="w-16 h-16 bg-emerald-600 active:scale-95 text-white rounded-full flex items-center justify-center transition-all cursor-pointer shadow-lg shadow-emerald-950/40 disabled:opacity-40"
                    title="Phát tiếp"
                  >
                    <Play className="w-7 h-7 ml-1" />
                  </button>
                )}

                <button
                  onClick={() => onPostControl('SKIP')}
                  disabled={!roomState.currentSong && roomState.queue.length === 0}
                  className="w-12 h-12 bg-[#0B0E14] border border-slate-800 active:bg-slate-850 hover:bg-slate-900 text-slate-200 rounded-xl flex items-center justify-center transition-all cursor-pointer disabled:opacity-40"
                  title="Bỏ qua"
                >
                  <SkipForward className="w-5 h-5" />
                </button>
              </div>

              {/* Volume Master Slider */}
              <div className="space-y-2 pt-2 animate-fade-in" id="controls-deck-volume">
                <div className="flex items-center justify-between text-xs text-slate-400 font-bold">
                  <span className="flex items-center gap-1"><Volume2 className="w-4 h-4 text-purple-400" /> Âm lượng TV</span>
                  <span className="font-mono text-purple-400">{roomState.volume}%</span>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => onPostControl('VOLUME', Math.max(0, roomState.volume - 10))}
                    className="px-2.5 py-1 bg-[#0B0E14] border border-slate-850 text-slate-300 text-xs rounded-lg active:bg-slate-900 cursor-pointer"
                  >
                    -
                  </button>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={roomState.volume}
                    onChange={(e) => onPostControl('VOLUME', parseInt(e.target.value))}
                    className="flex-1 accent-purple-500 h-1.5 bg-[#0B0E14] rounded-lg appearance-none cursor-pointer"
                  />
                  <button
                    onClick={() => onPostControl('VOLUME', Math.min(100, roomState.volume + 10))}
                    className="px-2.5 py-1 bg-[#0B0E14] border border-slate-850 text-slate-300 text-xs rounded-lg active:bg-slate-900 cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>

              {/* Pitch / Key Semitone Adjuster */}
              <div className="space-y-2 pt-2 border-t border-slate-800/60" id="controls-deck-key">
                <div className="flex items-center justify-between text-xs text-slate-400 font-bold">
                  <span className="flex items-center gap-1">🎵 Tông giọng (Key shift)</span>
                  <span className="font-mono text-purple-400 font-bold">
                    {roomState.keyOffset === 0 ? "Gốc (0)" : roomState.keyOffset > 0 ? `+${roomState.keyOffset} (Nam)` : `${roomState.keyOffset} (Nữ)`}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    onClick={() => onPostControl('KEY_SET', Math.max(-6, (roomState.keyOffset || 0) - 1))}
                    className="py-1.5 bg-[#0B0E14] hover:bg-slate-900 border border-slate-850 text-slate-300 rounded-lg text-xs font-bold cursor-pointer transition-all active:scale-95"
                  >
                    - Giảm tông
                  </button>
                  <button
                    onClick={() => onPostControl('KEY_SET', 0)}
                    className="py-1.5 bg-[#0B0E14] hover:bg-slate-900 border border-slate-850 text-slate-400 rounded-lg text-xs font-semibold cursor-pointer transition-all hover:text-slate-200 active:scale-95"
                  >
                    Mặc định
                  </button>
                  <button
                    onClick={() => onPostControl('KEY_SET', Math.min(6, (roomState.keyOffset || 0) + 1))}
                    className="py-1.5 bg-[#0B0E14] hover:bg-slate-900 border border-slate-850 text-slate-300 rounded-lg text-xs font-bold cursor-pointer transition-all active:scale-95"
                  >
                    + Tăng tông
                  </button>
                </div>
              </div>

              {/* Tempo Speed Adjuster */}
              <div className="space-y-2 pt-2 border-t border-slate-800/60" id="controls-deck-tempo">
                <div className="flex items-center justify-between text-xs text-slate-400 font-bold">
                  <span className="flex items-center gap-1">⚡ Tốc độ nhạc (Tempo)</span>
                  <span className="font-mono text-purple-400 font-bold">
                    {Math.round((roomState.tempo || 1.0) * 100)}%
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    onClick={() => onPostControl('TEMPO_SET', Math.max(0.7, (roomState.tempo || 1.0) - 0.05))}
                    className="py-1.5 bg-[#0B0E14] hover:bg-slate-900 border border-slate-850 text-slate-300 rounded-lg text-xs font-bold cursor-pointer transition-all active:scale-95"
                  >
                    - Chậm
                  </button>
                  <button
                    onClick={() => onPostControl('TEMPO_SET', 1.0)}
                    className="py-1.5 bg-[#0B0E14] hover:bg-slate-900 border border-slate-850 text-slate-400 rounded-lg text-xs font-semibold cursor-pointer transition-all hover:text-slate-200 active:scale-95"
                  >
                    Chuẩn (1.0)
                  </button>
                  <button
                    onClick={() => onPostControl('TEMPO_SET', Math.min(1.3, (roomState.tempo || 1.0) + 0.05))}
                    className="py-1.5 bg-[#0B0E14] hover:bg-slate-900 border border-slate-850 text-slate-300 rounded-lg text-xs font-bold cursor-pointer transition-all active:scale-95"
                  >
                    + Nhanh
                  </button>
                </div>
              </div>

              {/* Vocals guide switcher */}
              <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-800/60" id="controls-deck-vocaltoggle">
                <span className="text-slate-400 font-bold">Hát Melody Hướng Dẫn</span>
                <button
                  onClick={() => onPostControl('VOCAL_TOGGLE', !roomState.showVocals)}
                  className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                    roomState.showVocals ? 'bg-purple-600' : 'bg-[#0B0E14] border border-slate-800'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                      roomState.showVocals ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>

            {/* Interactive Sound Effects Soundboard */}
            <div className="bg-[#141820] border border-slate-850 rounded-2xl p-5 space-y-4 shadow-lg" id="remote-soundboard-card">
              <div className="flex items-center justify-between border-b border-slate-800/60 pb-2">
                <h4 className="text-xs font-black uppercase tracking-widest text-slate-400">Hiệu ứng âm thanh TV</h4>
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              </div>
              <p className="text-[10px] text-slate-500 leading-normal">
                Nhấp nút để phát âm thanh sống động và tung biểu cảm bay lượn ngập tràn màn hình TV nhé!
              </p>

              <div className="grid grid-cols-2 gap-2.5" id="soundboard-grid">
                <button
                  onClick={() => onPostControl('SOUND_EFFECT', 'applause')}
                  className="flex items-center gap-2 p-3 bg-[#0B0E14] border border-slate-850 hover:border-purple-900/60 rounded-xl text-left cursor-pointer transition-all active:scale-95 group"
                >
                  <span className="text-xl">👏</span>
                  <div className="flex flex-col">
                    <span className="font-bold text-xs text-slate-200 group-hover:text-purple-400">Vỗ tay</span>
                    <span className="text-[9px] text-slate-500">Applause</span>
                  </div>
                </button>

                <button
                  onClick={() => onPostControl('SOUND_EFFECT', 'cheering')}
                  className="flex items-center gap-2 p-3 bg-[#0B0E14] border border-slate-850 hover:border-purple-900/60 rounded-xl text-left cursor-pointer transition-all active:scale-95 group"
                >
                  <span className="text-xl">🎉</span>
                  <div className="flex flex-col">
                    <span className="font-bold text-xs text-slate-200 group-hover:text-purple-400">Hò reo</span>
                    <span className="text-[9px] text-slate-500">Cheers</span>
                  </div>
                </button>

                <button
                  onClick={() => onPostControl('SOUND_EFFECT', 'laugh')}
                  className="flex items-center gap-2 p-3 bg-[#0B0E14] border border-slate-850 hover:border-purple-900/60 rounded-xl text-left cursor-pointer transition-all active:scale-95 group"
                >
                  <span className="text-xl">😂</span>
                  <div className="flex flex-col">
                    <span className="font-bold text-xs text-slate-200 group-hover:text-purple-400">Cười mồi</span>
                    <span className="text-[9px] text-slate-500">Laughter</span>
                  </div>
                </button>

                <button
                  onClick={() => onPostControl('SOUND_EFFECT', 'drum')}
                  className="flex items-center gap-2 p-3 bg-[#0B0E14] border border-slate-850 hover:border-purple-900/60 rounded-xl text-left cursor-pointer transition-all active:scale-95 group"
                >
                  <span className="text-xl">🥁</span>
                  <div className="flex flex-col">
                    <span className="font-bold text-xs text-slate-200 group-hover:text-purple-400">Trống roll</span>
                    <span className="text-[9px] text-slate-500">Drumroll</span>
                  </div>
                </button>

                <button
                  onClick={() => onPostControl('SOUND_EFFECT', 'boo')}
                  className="flex items-center gap-2 p-3 bg-[#0B0E14] border border-slate-850 hover:border-purple-900/60 rounded-xl text-left cursor-pointer transition-all active:scale-95 group"
                >
                  <span className="text-xl">👎</span>
                  <div className="flex flex-col">
                    <span className="font-bold text-xs text-slate-200 group-hover:text-purple-400">Chọc trêu</span>
                    <span className="text-[9px] text-slate-500">Booing</span>
                  </div>
                </button>

                <button
                  onClick={() => onPostControl('SOUND_EFFECT', 'fail')}
                  className="flex items-center gap-2 p-3 bg-[#0B0E14] border border-slate-850 hover:border-purple-900/60 rounded-xl text-left cursor-pointer transition-all active:scale-95 group"
                >
                  <span className="text-xl">🤦</span>
                  <div className="flex flex-col">
                    <span className="font-bold text-xs text-slate-200 group-hover:text-purple-400">Nản sầu</span>
                    <span className="text-[9px] text-slate-500">Facepalm</span>
                  </div>
                </button>
              </div>
            </div>

          </div>
        )}

        {activeTab === 'queue' && (
          <div className="p-5 space-y-4 overflow-y-auto h-full" id="remote-queue-board">
            <div className="flex items-center justify-between border-b border-slate-850 pb-2">
              <h4 className="text-xs font-black uppercase tracking-widest text-slate-400">Danh sách chờ phát</h4>
              <span className="text-xs bg-[#141820] px-2.5 py-1 border border-slate-850 text-slate-300 font-mono rounded-full">
                {roomState.queue.length} bài
              </span>
            </div>

            <div className="space-y-2.5" id="remote-queue-list">
              {roomState.queue.length > 0 ? (
                roomState.queue.map((item, idx) => (
                  <div
                    key={item.queueId}
                    className={`p-3 bg-[#141820] border rounded-2xl flex items-center justify-between gap-3 ${
                      item.isPriority 
                        ? 'border-purple-500/40 shadow-md shadow-purple-950/10' 
                        : 'border-slate-850/80'
                    }`}
                    id={`remote-queue-card-${item.queueId}`}
                  >
                    <div className="flex items-center gap-2.5 flex-1 min-w-0">
                      <span className="text-xs font-bold text-slate-500 w-4 block text-center font-mono">{idx + 1}</span>
                      <div className="min-w-0 flex-1">
                        <p className="font-bold text-xs text-slate-100 line-clamp-1">{item.song.title}</p>
                        <p className="text-[10px] text-slate-400 line-clamp-1 mt-0.5">{item.song.artist}</p>
                        <div className="flex items-center gap-1.5 mt-1.5">
                          <span className="text-[8px] bg-[#0B0E14] border border-slate-850 px-1.5 py-0.5 rounded text-slate-400 truncate">
                            Bởi: {item.addedBy}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 flex-shrink-0" id={`queue-card-actions-${item.queueId}`}>
                      <button
                        onClick={() => handleMoveUpSong(item.queueId)}
                        disabled={idx === 0}
                        className="p-1.5 bg-[#0B0E14] border border-slate-850 hover:bg-slate-905 hover:text-purple-400 rounded-lg text-slate-400 transition-all cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                        title="Di chuyển lên"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleMoveDownSong(item.queueId)}
                        disabled={idx === roomState.queue.length - 1}
                        className="p-1.5 bg-[#0B0E14] border border-slate-850 hover:bg-slate-905 hover:text-purple-400 rounded-lg text-slate-400 transition-all cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                        title="Di chuyển xuống"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      {!item.isPriority && (
                        <button
                          onClick={() => handlePrioritySong(item.queueId)}
                          className="p-1.5 bg-[#0B0E14] border border-slate-850 hover:bg-slate-905 hover:text-purple-400 rounded-lg text-slate-400 transition-all cursor-pointer"
                          title="Đẩy lên đầu hàng ưu tiên"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        onClick={() => handleRemoveSong(item.queueId)}
                        className="p-1.5 bg-[#0B0E14] border border-slate-850 hover:bg-purple-950/40 hover:text-purple-500 rounded-lg text-slate-400 transition-all cursor-pointer"
                        title="Xóa khỏi hàng đợi"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-12 space-y-3 text-slate-500" id="remote-queue-empty">
                  <ListMusic className="w-8 h-8 mx-auto text-slate-700 animate-pulse text-purple-500" />
                  <p className="text-xs">Chưa có bài hát nào được chọn vào hàng chờ.</p>
                  <button
                    onClick={() => setActiveTab('search')}
                    className="px-4 py-2 bg-[#141820] hover:bg-[#1A1F29] border border-slate-800 rounded-xl text-purple-400 font-bold text-xs cursor-pointer"
                  >
                    Chọn bài hát ngay
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Mobile Sticky Navigation Tabs */}
      <div className="px-3 py-2 bg-[#141820] border-t border-slate-850 grid grid-cols-3 gap-2" id="remote-tabbar">
        <button
          onClick={() => setActiveTab('search')}
          className={`flex flex-col items-center gap-1 py-1 px-2.5 rounded-xl transition-all cursor-pointer ${
            activeTab === 'search'
              ? 'text-purple-400 bg-purple-600/10'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Music className="w-5 h-5" />
          <span className="text-[10px] font-bold">Tìm bài</span>
        </button>

        <button
          onClick={() => setActiveTab('controls')}
          className={`flex flex-col items-center gap-1 py-1 px-2.5 rounded-xl transition-all cursor-pointer ${
            activeTab === 'controls'
              ? 'text-purple-400 bg-purple-600/10'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Gamepad className="w-5 h-5" />
          <span className="text-[10px] font-bold">Điều khiển</span>
        </button>

        <button
          onClick={() => setActiveTab('queue')}
          className={`flex flex-col items-center gap-1 py-1 px-2.5 rounded-xl transition-all cursor-pointer ${
            activeTab === 'queue'
              ? 'text-purple-400 bg-purple-600/10'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <ListMusic className="w-5 h-5" />
          <span className="text-[10px] font-bold">Hàng đợi</span>
        </button>
      </div>

    </div>
  );
}
