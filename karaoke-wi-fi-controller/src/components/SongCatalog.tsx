/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { Song } from '../types';
import { songsCatalog, removeVietnameseAccents } from '../songsData';
import { Check, Search, Music, Mic, Star, Sparkles, Plus, Clock, Tag, Globe, UploadCloud, AlertCircle, RefreshCw, FileAudio } from 'lucide-react';
import SpeechSearch from './SpeechSearch';

interface SongCatalogProps {
  roomId: string;
  addedBy: string;
  onAddSong: (songId: string, songData?: Song) => void;
  isLoading?: boolean;
}

const GENRES = ['Tất Cả', 'Nhạc Trẻ', 'Trữ Tình', 'Dân Ca', 'Nhạc Đỏ', 'US-UK', 'Nhạc Thiếu Nhi'];

export default function SongCatalog({ roomId, addedBy, onAddSong, isLoading }: SongCatalogProps) {
  // Tabs: 'local' (static and uploaded) | 'online' (iTunes search) | 'upload' (personal file upload)
  const [activeTab, setActiveTab] = useState<'local' | 'online' | 'upload'>('local');

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGenre, setSelectedGenre] = useState('Tất Cả');
  const [showSpeech, setShowSpeech] = useState(false);
  const [addedSongs, setAddedSongs] = useState<Record<string, boolean>>({});

  // 1. Thư viện (local catalog + room uploaded files)
  const [localSongs, setLocalSongs] = useState<Song[]>([]);
  const [isLoadingSongs, setIsLoadingSongs] = useState(false);

  // 2. Nhạc Trực tuyến (iTunes preview search)
  const [onlineSongs, setOnlineSongs] = useState<Song[]>([]);
  const [isSearchingOnline, setIsSearchingOnline] = useState(false);
  const [hasSearchedOnline, setHasSearchedOnline] = useState(false);

  // 3. Tự tải file (Offline uploads)
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadArtist, setUploadArtist] = useState('');
  const [uploadGenre, setUploadGenre] = useState('Nhạc Trẻ');
  const [uploadLyricsRaw, setUploadLyricsRaw] = useState('');
  const [fileDuration, setFileDuration] = useState(120); // fallback 2 mins
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [uploadSuccess, setUploadSuccess] = useState(false);

  // Fetch local catalog + room uploaded custom tracks
  const fetchLocalSongs = async () => {
    try {
      setIsLoadingSongs(true);
      const res = await fetch(`/api/rooms/${roomId}/songs`);
      if (res.ok) {
        const data = await res.json();
        setLocalSongs(data);
      } else {
        setLocalSongs(songsCatalog);
      }
    } catch (e) {
      console.warn("Error fetching custom songs:", e);
      setLocalSongs(songsCatalog);
    } finally {
      setIsLoadingSongs(false);
    }
  };

  useEffect(() => {
    fetchLocalSongs();
  }, [roomId]);

  // Voice Speech search result callback
  const handleSpeechResult = (text: string, matchedSongs: Song[]) => {
    setSearchQuery(text);
    if (activeTab !== 'local') {
      setActiveTab('local');
    }
    setSelectedGenre('Tất Cả');
  };

  // 1. Thư viện filtered items
  const filteredLocalSongs = useMemo(() => {
    let result = localSongs.length > 0 ? localSongs : songsCatalog;

    if (selectedGenre !== 'Tất Cả') {
      result = result.filter(song => song.genre === selectedGenre);
    }

    if (searchQuery.trim() !== '') {
      const queryUnsigned = removeVietnameseAccents(searchQuery);
      result = result.filter(song => {
        const titleUnsigned = removeVietnameseAccents(song.title);
        const artistUnsigned = removeVietnameseAccents(song.artist);
        return (
          song.id.includes(searchQuery) ||
          titleUnsigned.includes(queryUnsigned) ||
          artistUnsigned.includes(queryUnsigned)
        );
      });
    }

    return result;
  }, [localSongs, searchQuery, selectedGenre]);

  // Handle Online iTunes Search request
  const handleOnlineSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!searchQuery || searchQuery.trim() === '') return;

    try {
      setIsSearchingOnline(true);
      setHasSearchedOnline(true);
      const url = `https://itunes.apple.com/search?term=${encodeURIComponent(searchQuery)}&media=music&entity=song&limit=15`;
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        const formatted: Song[] = (data.results || []).map((track: any) => {
          const secs = Math.round(track.trackTimeMillis / 1000) || 150;
          return {
            id: `online_${track.trackId}`,
            title: track.trackName,
            artist: track.artistName,
            genre: track.primaryGenreName || 'US-UK',
            duration: secs,
            lyrics: [
              { text: `HÁT TRỰC TUYẾN: ${track.trackName.toUpperCase()}`, time: 0, endTime: 4 },
              { text: `SÓNG NHẠC ONLINE ĐANG ĐƯỢC STREAM TRỰC TIẾP`, time: 4, endTime: 8 },
              { text: `Enjoy singing! Bắt đầu trôi nhạc nền...`, time: 8, endTime: 12 },
              { text: `Bản nhạc trực tuyến từ Apple Music Preview`, time: 12, endTime: 18 },
              { text: `Cầm mic lên và bùng nổ cùng ca khúc tuyệt vời này!`, time: 18, endTime: secs }
            ],
            streamUrl: track.previewUrl,
            isOnline: true
          };
        });
        setOnlineSongs(formatted);
      }
    } catch (err) {
      console.error("iTunes online API error:", err);
    } finally {
      setIsSearchingOnline(false);
    }
  };

  // Parse custom pasted lyrics, scheduling lines evenly over audio duration
  const parseOrGenerateLyrics = (raw: string, duration: number) => {
    const lines = raw.split('\n').map(l => l.trim()).filter(l => l.length > 0);
    if (lines.length === 0) {
      return [{ text: "Bản nhạc tự tải - không có lời đồng bộ", time: 0, endTime: duration }];
    }
    const step = Math.floor(duration / lines.length);
    return lines.map((text, i) => ({
      text,
      time: i * step,
      endTime: Math.min((i + 1) * step, duration)
    }));
  };

  // Inspect file duration on chosen MP3
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadFile(file);
    setUploadError('');
    if (!uploadTitle) {
      // Auto prefill title from file name
      const nameWithoutExt = file.name.substring(0, file.name.lastIndexOf('.')) || file.name;
      setUploadTitle(nameWithoutExt);
    }

    try {
      const audioObj = new Audio();
      audioObj.src = URL.createObjectURL(file);
      audioObj.onloadedmetadata = () => {
        if (audioObj.duration && !isNaN(audioObj.duration)) {
          setFileDuration(Math.round(audioObj.duration));
        }
      };
    } catch (err) {
      console.warn("Unable to extract duration metadata natively, using 150s fallback:", err);
    }
  };

  // Handle Offline Audio upload conversion to Base64 & upload casting
  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadFile) {
      setUploadError('Vui lòng chọn một file nhạc đầu vào (MP3, M4A, WAV).');
      return;
    }
    if (!uploadTitle.trim()) {
      setUploadError('Vui lòng điền tên bài hát.');
      return;
    }

    // Size validator (max 25MB encoded approx)
    if (uploadFile.size > 25 * 1024 * 1024) {
      setUploadError('File quá lớn! Giới hạn tối đa là 25MB để đảm bảo truyền tải Wi-Fi mượt mà.');
      return;
    }

    try {
      setIsUploading(true);
      setUploadError('');

      const reader = new FileReader();
      reader.onload = async (event) => {
        const base64Data = event.target?.result as string;

        const lyricsParsed = parseOrGenerateLyrics(uploadLyricsRaw, fileDuration);

        // POST JSON Base64 data
        const res = await fetch(`/api/rooms/${roomId}/upload`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: uploadTitle,
            artist: uploadArtist || 'Ca sĩ ngoại tuyến',
            genre: uploadGenre,
            duration: fileDuration,
            lyrics: lyricsParsed,
            audioData: base64Data
          })
        });

        if (res.ok) {
          const result = await res.json();
          setUploadSuccess(true);
          setUploadFile(null);
          setUploadTitle('');
          setUploadArtist('');
          setUploadLyricsRaw('');
          
          // Refresh catalog
          await fetchLocalSongs();

          // Instantly add to playback queue!
          if (result.song) {
            onAddSong(result.song.id, result.song);
          }

          setTimeout(() => setUploadSuccess(false), 3000);
        } else {
          const errData = await res.json();
          setUploadError(errData.error || 'Upload thất bại, vui lòng thử lại.');
        }
        setIsUploading(false);
      };

      reader.onerror = () => {
        setUploadError('Lỗi đọc nội dung file.');
        setIsUploading(false);
      };

      reader.readAsDataURL(uploadFile);

    } catch (err: any) {
      setUploadError(err.message || 'Lỗi xảy ra trong quá trình mã hóa file.');
      setIsUploading(false);
    }
  };

  // Add song to queue with temporal notification popup feedback
  const handleAddClick = (songId: string, songData?: Song) => {
    onAddSong(songId, songData);
    setAddedSongs(prev => ({ ...prev, [songId]: true }));
    setTimeout(() => {
      setAddedSongs(prev => ({ ...prev, [songId]: false }));
    }, 2000);
  };

  return (
    <div className="flex flex-col h-full bg-[#0B0E14] text-slate-100 font-sans" id="song-catalog-root">
      
      {/* Category Tabs Header */}
      <div className="grid grid-cols-3 bg-[#141820]/90 border-b border-slate-850 p-1 select-none" id="catalog-tab-headers">
        <button
          onClick={() => { setActiveTab('local'); setSearchQuery(''); }}
          className={`py-2 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
            activeTab === 'local'
              ? 'bg-[#0B0E14] border border-slate-800 text-purple-400 font-black shadow'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Music className="w-3.5 h-3.5" />
          <span>Thư Viện</span>
        </button>

        <button
          onClick={() => { setActiveTab('online'); setSearchQuery(''); setOnlineSongs([]); setHasSearchedOnline(false); }}
          className={`py-2 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
            activeTab === 'online'
              ? 'bg-[#0B0E14] border border-slate-800 text-purple-400 font-black shadow'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Globe className="w-3.5 h-3.5" />
          <span>Tìm Online</span>
        </button>

        <button
          onClick={() => { setActiveTab('upload'); }}
          className={`py-2 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
            activeTab === 'upload'
              ? 'bg-[#0B0E14] border border-slate-800 text-purple-400 font-black shadow'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <UploadCloud className="w-3.5 h-3.5" />
          <span>Tự Tải File</span>
        </button>
      </div>

      {/* 2. TAB: SEARCH DECK (For library and online stream tabs) */}
      {activeTab !== 'upload' && (
        <div className="p-4 bg-[#141820] border-b border-slate-850 space-y-3" id="catalog-search-header">
          <form className="flex items-center gap-2" onSubmit={activeTab === 'online' ? handleOnlineSearch : (e) => e.preventDefault()}>
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
              <input
                type="text"
                placeholder={activeTab === 'online' ? "Nhập tên nhạc nước ngoài, US-UK, Pop..." : "Tìm bài hát tiếng Việt, ca sĩ, mã số..."}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-12 py-2.5 bg-[#0B0E14] border border-slate-800 rounded-xl text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-purple-500 transition-all"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 text-xs font-bold"
                >
                  Xóa
                </button>
              )}
            </div>

            {activeTab === 'online' ? (
              <button
                type="submit"
                className="px-4 py-2.5 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1 cursor-pointer transition-all active:scale-95 shadow-md shadow-purple-950/20"
              >
                <span>Tìm</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowSpeech(true)}
                className="p-2.5 bg-[#1A1F29] border border-slate-800 hover:bg-purple-950/40 hover:border-purple-800 rounded-xl text-purple-400 cursor-pointer transition-all"
                title="Tìm bằng giọng nói"
                id="mic-search-trigger"
              >
                <Mic className="w-5 h-5 animate-pulse" />
              </button>
            )}
          </form>

          {/* Genres Slider (Only relevant to built-in Catalog view) */}
          {activeTab === 'local' && (
            <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-thin scrollbar-thumb-slate-800" id="genres-slider">
              {GENRES.map((genre) => (
                <button
                  key={genre}
                  onClick={() => setSelectedGenre(genre)}
                  className={`px-3.5 py-1.5 text-xs rounded-full font-medium whitespace-nowrap transition-all cursor-pointer ${
                    selectedGenre === genre
                      ? 'bg-purple-600 text-white shadow shadow-purple-950/40 font-bold'
                      : 'bg-[#0B0E14] text-slate-400 border border-slate-850 hover:bg-slate-850'
                  }`}
                >
                  {genre}
                </button>
              ))}
              <button
                onClick={fetchLocalSongs}
                className="p-1 px-2 border border-slate-850 bg-slate-900 rounded-full text-slate-400 flex items-center gap-1 hover:text-slate-200 cursor-pointer text-[10px]"
                title="Tải lại thư viện"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Nạp lại</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* 3. SHOW CABINET CONTENTS BY TAB */}

      {/* TAB A: LOCAL AND UPLOADED CATALOGUE */}
      {activeTab === 'local' && (
        <div className="flex-1 overflow-y-auto p-4 space-y-3" id="songs-list-container">
          {isLoadingSongs ? (
            <div className="flex flex-col items-center justify-center py-12 text-slate-400 gap-2">
              <RefreshCw className="w-6 h-6 animate-spin text-purple-500" />
              <p className="text-xs">Đang nạp danh mục bài hát...</p>
            </div>
          ) : filteredLocalSongs.length > 0 ? (
            filteredLocalSongs.map((song) => (
              <div
                key={song.id}
                className="flex items-center justify-between p-3.5 bg-[#141820]/60 hover:bg-[#141820] border border-slate-850/80 rounded-xl transition-all"
                id={`song-card-${song.id}`}
              >
                <div className="flex items-center gap-3">
                  <div className="flex flex-col items-center justify-center w-12 h-12 bg-[#0B0E14] border border-slate-850 rounded-lg text-slate-450">
                    <span className="text-[9px] font-mono font-bold tracking-wider text-purple-400 truncate max-w-[44px]">
                      {song.id.startsWith('uploaded_') ? 'FILES' : song.id}
                    </span>
                    <Music className="w-4 h-4 mt-0.5 text-slate-500" />
                  </div>
                  <div className="flex flex-col">
                    <h4 className="font-semibold text-sm line-clamp-1 text-slate-100 flex items-center gap-1.5">
                      {song.title}
                      {song.isOffline && (
                        <span className="text-[9px] bg-indigo-950 text-indigo-400 border border-indigo-800/40 px-1 py-0.2 rounded font-bold">
                          Offline
                        </span>
                      )}
                    </h4>
                    <p className="text-xs text-slate-400 mt-0.5">{song.artist}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="inline-flex items-center text-[10px] bg-[#0B0E14] hover:bg-slate-850 text-slate-400 font-medium px-2 py-0.5 rounded-full border border-slate-850 gap-11">
                        <Tag className="w-2.5 h-2.5 text-purple-400" />
                        {song.genre}
                      </span>
                      <span className="inline-flex items-center text-[10px] text-slate-500 gap-0.5">
                        <Clock className="w-2.5 h-2.5" />
                        {Math.floor(song.duration / 60)}:{(song.duration % 60).toString().padStart(2, '0')}
                      </span>
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => handleAddClick(song.id, song)}
                  disabled={isLoading}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all ${
                    addedSongs[song.id]
                      ? 'bg-emerald-600/20 text-emerald-400 border border-emerald-500/30'
                      : 'bg-purple-600 hover:bg-purple-700 text-white hover:scale-105 active:scale-95 shadow shadow-purple-950/30'
                  }`}
                  id={`add-btn-${song.id}`}
                >
                  {addedSongs[song.id] ? (
                    <span>Đã chọn</span>
                  ) : (
                    <>
                      <Plus className="w-3.5 h-3.5" />
                      <span>Chọn</span>
                    </>
                  )}
                </button>
              </div>
            ))
          ) : (
            <div className="flex flex-col items-center justify-center py-12 text-center" id="empty-results">
              <div className="w-16 h-16 bg-[#141820] border border-slate-850 rounded-full flex items-center justify-center mb-4 text-slate-500">
                <Search className="w-6 h-6" />
              </div>
              <h3 className="font-semibold text-slate-300">Không tìm thấy bài hát</h3>
              <p className="text-xs text-slate-500 mt-1 max-w-xs">
                Hãy đổi từ khóa hoặc bộ lọc thể loại. Bạn cũng có thể dùng phím ghi âm để nhận giọng nói cực kỳ chính xác!
              </p>
            </div>
          )}
        </div>
      )}

      {/* TAB B: ONLINE STREAM (iTunes Preview streaming) */}
      {activeTab === 'online' && (
        <div className="flex-1 overflow-y-auto p-4 space-y-3" id="online-songs-container">
          {isSearchingOnline ? (
            <div className="flex flex-col items-center justify-center py-12 text-slate-400 gap-2">
              <RefreshCw className="w-6 h-6 animate-spin text-purple-500" />
              <p className="text-xs">Đang lướt mạng tìm bài hát...</p>
            </div>
          ) : onlineSongs.length > 0 ? (
            onlineSongs.map((song) => (
              <div
                key={song.id}
                className="flex items-center justify-between p-3.5 bg-[#141820]/60 hover:bg-[#141820] border border-slate-850/80 rounded-xl transition-all animate-fade-in"
              >
                <div className="flex items-center gap-3">
                  <div className="flex flex-col items-center justify-center w-12 h-12 bg-[#0B0E14] border border-slate-850 rounded-lg text-slate-450">
                    <span className="text-[9px] font-mono font-bold tracking-wider text-pink-400 uppercase">
                      ONLINE
                    </span>
                    <Globe className="w-4 h-4 mt-0.5 text-pink-500" />
                  </div>
                  <div className="flex flex-col">
                    <h4 className="font-semibold text-sm line-clamp-1 text-slate-100 flex items-center gap-1">
                      {song.title}
                      <span className="text-[8px] bg-pink-955 text-pink-400 border border-pink-900/30 px-1 py-0.2 rounded font-bold">
                        iTunes HQ
                      </span>
                    </h4>
                    <p className="text-xs text-slate-400 mt-0.5">{song.artist}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="inline-flex items-center text-[10px] bg-[#0B0E14] text-slate-400 px-2 py-0.5 rounded-full border border-slate-850 gap-1">
                        <Tag className="w-2.5 h-2.5 text-pink-400" />
                        {song.genre}
                      </span>
                      <span className="inline-flex items-center text-[10px] text-slate-500 gap-0.5">
                        <Clock className="w-2.5 h-2.5" />
                        {Math.floor(song.duration / 60)}:{(song.duration % 60).toString().padStart(2, '0')}
                      </span>
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => handleAddClick(song.id, song)}
                  disabled={isLoading}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all ${
                    addedSongs[song.id]
                      ? 'bg-emerald-600/20 text-emerald-400 border border-emerald-500/30'
                      : 'bg-pink-600 hover:bg-pink-700 text-white hover:scale-105 active:scale-95 shadow shadow-pink-950/30'
                  }`}
                >
                  {addedSongs[song.id] ? (
                    <span>Đã chọn</span>
                  ) : (
                    <>
                      <Plus className="w-3.5 h-3.5" />
                      <span>Hát Online</span>
                    </>
                  )}
                </button>
              </div>
            ))
          ) : (
            <div className="flex flex-col items-center justify-center py-12 text-center text-slate-500">
              <div className="w-16 h-16 bg-[#141820] border border-slate-850 rounded-full flex items-center justify-center mb-4 text-pink-500">
                <Globe className="w-6 h-6 animate-pulse" />
              </div>
              <h3 className="font-semibold text-slate-300">Tìm kiếm nhạc Trực tuyến</h3>
              <p className="text-xs text-slate-500 mt-1.5 max-w-xs px-4">
                {hasSearchedOnline 
                  ? "Không tìm thấy kết quả nào trên Apple Music. Thử giảm bớt từ khóa tìm kiếm (Ví dụ: 'Coldplay', 'Adele', 'Happy New Year')."
                  : "Nhập bài hát tiếng Anh, US-UK hoặc các tác phẩm quốc tế phổ biến để tìm kiếm và stream track âm thanh thực sự về TV!"}
              </p>
            </div>
          )}
        </div>
      )}

      {/* TAB C: FILE UPLOAD PANEL (Offline playbacks) */}
      {activeTab === 'upload' && (
        <div className="flex-1 overflow-y-auto p-4 space-y-4" id="upload-panel-container">
          <div className="bg-[#141820] border border-slate-850 rounded-2xl p-4 space-y-4">
            
            <div className="border-b border-slate-800/60 pb-2">
              <h3 className="text-sm font-black text-slate-100 flex items-center gap-1.5 uppercase">
                <UploadCloud className="w-4 h-4 text-indigo-400" />
                Tải Nhạc Lên Đầu Máy Wi-Fi
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5">Tải file nhạc của riêng bạn lên TV để hát offline tức thì.</p>
            </div>

            {uploadSuccess && (
              <div className="p-3 bg-emerald-900/30 border border-emerald-800/40 rounded-xl text-emerald-400 text-xs flex items-center gap-2 animate-bounce">
                <Check className="w-4 h-4 flex-shrink-0" />
                <span>Thành công! Bài hát đã được thêm và gửi thẳng vào đầu máy TV để phát.</span>
              </div>
            )}

            {uploadError && (
              <div className="p-3 bg-rose-950/40 border border-rose-900/40 rounded-xl text-rose-400 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{uploadError}</span>
              </div>
            )}

            <form onSubmit={handleUploadSubmit} className="space-y-4 text-left">
              
              {/* File selection box */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 pl-1">Chọn file âm thanh (.mp3, .m4a, .wav):</label>
                <div className="relative border-2 border-dashed border-slate-800 hover:border-slate-700 rounded-xl p-6 text-center bg-[#0B0E14] transition-all flex flex-col items-center justify-center gap-2">
                  <input
                    type="file"
                    accept="audio/*"
                    onChange={handleFileChange}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    id="audio-file-picker"
                  />
                  {uploadFile ? (
                    <>
                      <FileAudio className="w-8 h-8 text-indigo-400 animate-bounce" />
                      <p className="text-xs font-bold text-slate-100 line-clamp-1">{uploadFile.name}</p>
                      <p className="text-[10px] text-slate-500">Dung lượng: {(uploadFile.size / 1024 / 1024).toFixed(2)} MB • Thời lượng: {Math.floor(fileDuration / 60)}p:{(fileDuration % 60).toString().padStart(2, '0')}s</p>
                    </>
                  ) : (
                    <>
                      <UploadCloud className="w-8 h-8 text-slate-600" />
                      <p className="text-xs text-slate-400 font-medium">Bấm hoặc kéo thả file nhạc của bạn vào đây</p>
                      <p className="text-[10px] text-slate-650">Kích thước file tối đa 25MB để đạt độ nhạy tốt nhất</p>
                    </>
                  )}
                </div>
              </div>

              {/* Title parameter input */}
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 pl-1">Tên bài hát *:</label>
                <input
                  type="text"
                  placeholder="Ví dụ: Lạc Trôi, Sóng Gió, Always..."
                  value={uploadTitle}
                  onChange={(e) => setUploadTitle(e.target.value)}
                  className="w-full bg-[#0B0E14] border border-slate-800 hover:border-slate-700 rounded-xl px-3.5 py-2 text-sm text-slate-100 focus:outline-none focus:border-indigo-500 transition-all font-medium"
                  required
                />
              </div>

              {/* Artist parameter input */}
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 pl-1">Ca sĩ thể hiện:</label>
                <input
                  type="text"
                  placeholder="Ví dụ: Sơn Tùng, Jack, Westlife..."
                  value={uploadArtist}
                  onChange={(e) => setUploadArtist(e.target.value)}
                  className="w-full bg-[#0B0E14] border border-slate-800 hover:border-slate-700 rounded-xl px-3.5 py-2 text-sm text-slate-100 focus:outline-none focus:border-indigo-500 transition-all font-medium"
                />
              </div>

              {/* Genre selection dropdown */}
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 pl-1">Thể loại:</label>
                <select
                  value={uploadGenre}
                  onChange={(e) => setUploadGenre(e.target.value)}
                  className="w-full bg-[#0B0E14] border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-300 focus:outline-none focus:border-indigo-500 transition-all"
                >
                  <option value="Nhạc Trẻ">Nhạc Trẻ</option>
                  <option value="Trữ Tình">Trữ Tình</option>
                  <option value="Dân Ca">Dân Ca</option>
                  <option value="Nhạc Đỏ">Nhạc Đỏ</option>
                  <option value="US-UK">US-UK</option>
                  <option value="Nhạc Thiếu Nhi">Nhạc Thiếu Nhi</option>
                </select>
              </div>

              {/* Lyrics input box */}
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 pl-1 flex items-center justify-between">
                  <span>Lời bài hát chạy chữ (Mỗi dòng một câu):</span>
                  <span className="text-[9px] text-slate-500 lowercase">(Tùy chọn)</span>
                </label>
                <textarea
                  placeholder="Ví dụ:&#10;Nơi này có anh chứa chan tình thương&#10;Cho dù xa xôi vẫn luôn trông chờ&#10;Đưa bàn tay ấy nắm lấy ấm áp cuộc đời..."
                  value={uploadLyricsRaw}
                  onChange={(e) => setUploadLyricsRaw(e.target.value)}
                  rows={4}
                  className="w-full bg-[#0B0E14] border border-slate-800 hover:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-300 focus:outline-none focus:border-indigo-500 transition-all font-mono"
                />
                <p className="text-[9px] text-slate-500 leading-normal pl-0.5 mt-0.5">Lời nhạc bạn điền sẽ được tự động đồng bộ hóa căn chỉnh đều đặn rải suốt thời lượng ca khúc để bạn hát karaoke khớp nhịp chuẩn!</p>
              </div>

              {/* Submit button */}
              <button
                type="submit"
                disabled={isUploading}
                className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-850 disabled:cursor-not-allowed text-white font-bold rounded-xl text-sm transition-all shadow-lg shadow-indigo-950/40 cursor-pointer flex items-center justify-center gap-2"
              >
                {isUploading ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Đang tải lên Wi-Fi & Mã Hóa... ({Math.round(fileDuration)}s)</span>
                  </>
                ) : (
                  <>
                    <UploadCloud className="w-4 h-4" />
                    <span>Tải Lên Thư Viện TV & Chọn Hát</span>
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Speech Recognition Modal */}
      {showSpeech && (
        <SpeechSearch
          roomId={roomId}
          onClose={() => setShowSpeech(false)}
          onResult={handleSpeechResult}
        />
      )}
    </div>
  );
}
