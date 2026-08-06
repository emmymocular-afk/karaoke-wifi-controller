/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import { Play, Pause, SkipForward, RotateCcw, Volume2, Mic, HelpCircle, Users, Wifi, Sparkles, Trophy, Music, Trash2, ArrowUp, ArrowDown, List, ChevronRight, ChevronLeft } from 'lucide-react';
import { Song, QueuedSong, RoomState, SoundEffectType } from '../types';
import SongCatalog from './SongCatalog';

interface MainPlayerProps {
  roomState: RoomState;
  onUpdateState: (newState: Partial<RoomState>) => void;
  onPostControl: (action: string, payload?: any) => void;
  onPostQueue: (action: string, payload: any) => void;
  appUrl: string;
}

// Custom Emojis for floating reaction graphics
interface FloatingReaction {
  id: string;
  emoji: string;
  left: number;
}

export default function MainPlayer({
  roomState,
  onUpdateState,
  onPostControl,
  onPostQueue,
  appUrl
}: MainPlayerProps) {
  const [playbackTime, setPlaybackTime] = useState(0);
  const [floatingReactions, setFloatingReactions] = useState<FloatingReaction[]>([]);
  const [showScoreCard, setShowScoreCard] = useState(false);
  const [finishedSongName, setFinishedSongName] = useState('');
  const [funnyScore, setFunnyScore] = useState(0);
  const [funnyComment, setFunnyComment] = useState('');
  const [micActive, setMicActive] = useState(false);
  const [micDb, setMicDb] = useState(0);
  const [sidebarTab, setSidebarTab] = useState<'catalog' | 'queue'>('catalog');

  // References
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const sseRef = useRef<EventSource | null>(null);
  const synthIntervalRef = useRef<any>(null);
  const backgroundBeatRef = useRef<any>(null);
  
  // Track playback time on actual ticking interval
  const timerRef = useRef<any>(null);
  const playbackTimeRef = useRef(0);
  
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Keeps local playbackTime in sync with ref to avoid dependency re-renders
  useEffect(() => {
    playbackTimeRef.current = playbackTime;
  }, [playbackTime]);

  // Sync state from server on interval / SSE
  // Establish EventSource Connection to synchronize live updates over Wi-Fi
  useEffect(() => {
    const sseUrl = `/api/rooms/${roomState.roomId}/stream`;
    console.log("Connecting TV screen to SSE Stream:", sseUrl);
    
    const eventSource = new EventSource(sseUrl);
    
    eventSource.onmessage = (event) => {
      try {
        const latestState = JSON.parse(event.data);
        // Only override if something actually changed on the server to prevent jumpiness
        onUpdateState(latestState);
      } catch (err) {
        console.error("Error reading SSE State payload:", err);
      }
    };

    // Listen for custom command events from phone remotes
    eventSource.addEventListener('command', (event: any) => {
      try {
        const cmd = JSON.parse(event.data);
        console.log("TV Received Command via SSE Wi-Fi:", cmd);
        if (cmd.type === 'SOUND_EFFECT') {
          triggerSoundEffect(cmd.payload);
        }
      } catch (err) {
        console.error("Error reading SSE Command payload:", err);
      }
    });

    eventSource.onerror = (e) => {
      console.warn("SSE connection interrupted. Reconnecting naturally...", e);
    };

    sseRef.current = eventSource;

    return () => {
      eventSource.close();
    };
  }, [roomState.roomId]);

  // Manage audio element dynamically for online/uploaded streaming songs
  useEffect(() => {
    const song = roomState.currentSong;
    const status = roomState.status;

    if (song && song.streamUrl) {
      if (!audioRef.current || audioRef.current.src !== song.streamUrl) {
        if (audioRef.current) {
          audioRef.current.pause();
        }
        const audio = new Audio(song.streamUrl);
        audio.crossOrigin = 'anonymous';
        audioRef.current = audio;

        // Try and feed raw audio through Web Audio context/visualizer
        if (audioCtxRef.current && analyserRef.current) {
          try {
            const source = audioCtxRef.current.createMediaElementSource(audio);
            source.connect(analyserRef.current);
            analyserRef.current.connect(audioCtxRef.current.destination);
          } catch (e) {
            // Handled
          }
        }
      }

      audioRef.current.volume = roomState.volume / 100;
      audioRef.current.playbackRate = roomState.tempo || 1.0;

      if (status === 'playing') {
        audioRef.current.play().catch(err => {
          console.warn("Autoplay audio load warning:", err);
        });
      } else {
        audioRef.current.pause();
      }
    } else {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    }

    return () => {};
  }, [roomState.currentSong?.id, roomState.status]);

  // Handle Playback ticker state
  useEffect(() => {
    if (roomState.status === 'playing') {
      if (!timerRef.current) {
        timerRef.current = setInterval(() => {
          let nextTime;
          if (audioRef.current && !audioRef.current.paused) {
            nextTime = audioRef.current.currentTime;
          } else {
            nextTime = playbackTimeRef.current + 0.1 * (roomState.tempo || 1.0);
          }
          const currentSong = roomState.currentSong;
          
          if (currentSong && nextTime >= currentSong.duration) {
            // Song ended! Trigger Score Screen
            handleSongEnded();
          } else {
            setPlaybackTime(nextTime);
            // Report playback time occasionally to server for phone remote sync
            if (Math.floor(nextTime * 10) % 30 === 0) {
              onPostControl('SYNC_PLAYBACK_TIME', nextTime);
            }
          }
        }, 100);
      }
    } else {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [roomState.status, roomState.currentSong, roomState.tempo]);

  // Sync init playbackTime when currentSong changes
  useEffect(() => {
    if (roomState.currentSong) {
      setPlaybackTime(roomState.playbackTime);
      if (audioRef.current) {
        audioRef.current.currentTime = roomState.playbackTime;
      }
      setShowScoreCard(false);
    } else {
      setPlaybackTime(0);
    }
  }, [roomState.currentSong?.id, roomState.playbackTime]);

  // Microphone audio capture for responsive voice visualizer
  const toggleMicrophone = async () => {
    if (micActive) {
      if (micStreamRef.current) {
        micStreamRef.current.getTracks().forEach(t => t.stop());
      }
      setMicActive(false);
      setMicDb(0);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      micStreamRef.current = stream;
      setMicActive(true);

      // Connect microphone to canvas analyzer
      if (!audioCtxRef.current) {
        audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
      }
      
      const source = audioCtxRef.current.createMediaStreamSource(stream);
      const analyser = audioCtxRef.current.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      analyserRef.current = analyser;

      // Track raw dB level
      const bufferLength = analyser.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);
      
      const checkLevel = () => {
        if (!analyserRef.current || !stream.active) {
          setMicDb(0);
          return;
        }
        analyserRef.current.getByteFrequencyData(dataArray);
        let sum = 0;
        for (let i = 0; i < bufferLength; i++) {
          sum += dataArray[i];
        }
        const avg = sum / bufferLength;
        setMicDb(Math.floor(avg / 2.5));
        requestAnimationFrame(checkLevel);
      };
      checkLevel();

    } catch (err) {
      console.warn("Khôn thể kết nối Micro:", err);
      alert("Để kích hoạt Micro chấm điểm và hiển thị sóng giọng hát thực tế, vui lòng cấp quyền truy cập Micro trên trình duyệt!");
    }
  };

  // Synced synth melody and pop music synthesizer using Web Audio API!
  // This delivers highly immersive, fully functional retro backing track feedback!
  useEffect(() => {
    // Only synthesize backing tracks for built-in catalogue songs (which do not have a streamUrl)
    if (roomState.status === 'playing' && roomState.currentSong && roomState.showVocals && !roomState.currentSong.streamUrl) {
      const audioCtx = getAudioContext();
      if (!audioCtx) return;

      const song = roomState.currentSong;
      const notes = song.melodyNotes || [];
      
      // Keep track of which note went off
      let lastPlayedIdx = -1;

      // Play synthesized synth backing chords & continuous dance beat track!
      startPopSynthBeat(audioCtx);

      const tempoVal = roomState.tempo || 1.0;
      synthIntervalRef.current = setInterval(() => {
        const time = playbackTimeRef.current;
        
        // Find notes that fall in this tick
        notes.forEach((note, idx) => {
          if (time >= note.time && time < note.time + 0.15 && idx !== lastPlayedIdx) {
            lastPlayedIdx = idx;
            playInstrumentNote(audioCtx, note.pitch, note.duration);
          }
        });
      }, Math.round(100 / tempoVal));

    } else {
      stopSynthPlayback();
    }

    return () => {
      stopSynthPlayback();
    };
  }, [roomState.status, roomState.currentSong?.id, roomState.showVocals, roomState.tempo]);

  const getAudioContext = () => {
    if (!audioCtxRef.current) {
      audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    if (audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume();
    }
    return audioCtxRef.current;
  };

  const stopSynthPlayback = () => {
    if (synthIntervalRef.current) {
      clearInterval(synthIntervalRef.current);
      synthIntervalRef.current = null;
    }
    if (backgroundBeatRef.current) {
      clearInterval(backgroundBeatRef.current);
      backgroundBeatRef.current = null;
    }
  };

  // Synthesize rhythmic karaoke instrumental backing track
  const startPopSynthBeat = (ctx: AudioContext) => {
    if (backgroundBeatRef.current) clearInterval(backgroundBeatRef.current);
    
    let step = 0;
    const tempoVal = roomState.tempo || 1.0;
    backgroundBeatRef.current = setInterval(() => {
      if (roomState.status !== 'playing') return;
      
      try {
        // Kick drum synthesis on step 0 and 2
        if (step % 2 === 0) {
          synthesizeKick(ctx);
        }
        
        // Hi-Hat noise on steps 1 and 3
        if (step % 2 === 1) {
          synthesizeHiHat(ctx);
        }
        
        // Soft electric bass note
        if (step % 4 === 0) {
          playBassTone(ctx, "G2", 0.4);
        } else if (step % 4 === 2) {
          playBassTone(ctx, "C2", 0.3);
        }

        step = (step + 1) % 4;
      } catch (e) {
        console.warn("Drum synth error:", e);
      }
    }, Math.round(450 / tempoVal)); // ~133 BPM pop beat, tempo scaled
  };

  const synthesizeKick = (ctx: AudioContext) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    
    osc.frequency.setValueAtTime(140, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3);
    osc.type = 'sine';

    gain.gain.setValueAtTime(0.3 * (roomState.volume / 100), ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3);

    osc.start();
    osc.stop(ctx.currentTime + 0.3);
  };

  const synthesizeHiHat = (ctx: AudioContext) => {
    // White-noise simulator
    const bufferSize = ctx.sampleRate * 0.1;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noiseSource = ctx.createBufferSource();
    noiseSource.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 7000;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.05 * (roomState.volume / 100), ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.08);

    noiseSource.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    noiseSource.start();
    noiseSource.stop(ctx.currentTime + 0.1);
  };

  const playBassTone = (ctx: AudioContext, pitch: string, duration: number) => {
    const freqs: Record<string, number> = { "C2": 65.4, "G2": 98.0 };
    const baseFreq = freqs[pitch] || 65;
    const keyOffset = roomState.keyOffset || 0;
    const freq = baseFreq * Math.pow(2, keyOffset / 12);
    
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.value = freq;
    
    osc.connect(gain);
    gain.connect(ctx.destination);

    gain.gain.setValueAtTime(0.2 * (roomState.volume / 100), ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + duration);

    osc.start();
    osc.stop(ctx.currentTime + duration);
  };

  // Play synthesized melody instrument note using standard soundwave formulas
  const playInstrumentNote = (ctx: AudioContext, pitch: string, duration: number) => {
    const pitchFreqs: Record<string, number> = {
      "C4": 261.63, "C#4": 277.18, "D4": 293.66, "D#4": 311.13, "E4": 329.63,
      "F4": 349.23, "F#4": 369.99, "G4": 392.00, "G#4": 415.30, "A4": 440.00,
      "A#4": 466.16, "B4": 493.88, "C5": 523.25, "C#5": 554.37, "D5": 587.33,
      "D#5": 622.25, "E5": 659.25
    };

    const baseFreq = pitchFreqs[pitch] || 440;
    const keyOffset = roomState.keyOffset || 0;
    const freq = baseFreq * Math.pow(2, keyOffset / 12);
    
    // Create oscillator and filter to make it sound warm and retro (like a flute/piano synth)
    const osc = ctx.createOscillator();
    const subOsc = ctx.createOscillator();
    const gainNode = ctx.createGain();
    
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, ctx.currentTime);

    // sub oscillator adds harmonic lushness
    subOsc.type = 'triangle';
    subOsc.frequency.setValueAtTime(freq / 2, ctx.currentTime);

    gainNode.gain.setValueAtTime(0, ctx.currentTime);
    gainNode.gain.linearRampToValueAtTime(0.18 * (roomState.volume / 100), ctx.currentTime + 0.05);
    gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

    osc.connect(gainNode);
    subOsc.connect(gainNode);
    gainNode.connect(ctx.destination);

    osc.start();
    subOsc.start();
    
    osc.stop(ctx.currentTime + duration);
    subOsc.stop(ctx.currentTime + duration);
  };

  // Play custom synthesized sound effect triggered from Wi-Fi phone!
  const triggerSoundEffect = (type: SoundEffectType) => {
    // Play synthesized sound
    const ctx = getAudioContext();
    if (ctx) {
      if (type === 'applause') synthesizeApplause(ctx);
      else if (type === 'laugh') synthesizeLaugh(ctx);
      else if (type === 'cheering') synthesizeCheering(ctx);
      else if (type === 'boo') synthesizeBoo(ctx);
      else if (type === 'drum') synthesizeDrumRoll(ctx);
      else if (type === 'fail') synthesizeFailSound(ctx);
    }

    // Explode floating emojis on TV screen!
    const emojiMap: Record<SoundEffectType, string> = {
      'applause': '👏',
      'laugh': '😂',
      'cheering': '🎉',
      'boo': '👎',
      'drum': '🥁',
      'fail': '🤦'
    };

    const emoji = emojiMap[type] || '✨';
    const newReactions = Array.from({ length: 8 }).map(() => ({
      id: Math.random().toString(),
      emoji,
      left: Math.floor(Math.random() * 80) + 10 // dispersed left percentages
    }));

    setFloatingReactions(prev => [...prev, ...newReactions]);
    
    // Cleanup reaction after animation
    setTimeout(() => {
      setFloatingReactions(prev => prev.filter(r => !newReactions.includes(r)));
    }, 4000);
  };

  // Sound synthesis functions for extremely fast, responsive and file-free retro SFX!
  const synthesizeApplause = (ctx: AudioContext) => {
    // Generate white noise applause bursts
    for (let i = 0; i < 4; i++) {
      const delay = i * 0.15;
      const duration = 0.8 + Math.random() * 0.4;
      const bufferSize = ctx.sampleRate * duration;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let j = 0; j < bufferSize; j++) {
        data[j] = Math.random() * 2 - 1;
      }
      
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1800 + i * 200;
      
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0, ctx.currentTime + delay);
      gain.gain.linearRampToValueAtTime(0.08, ctx.currentTime + delay + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + duration);
      
      source.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      
      source.start(ctx.currentTime + delay);
      source.stop(ctx.currentTime + delay + duration);
    }
  };

  const synthesizeLaugh = (ctx: AudioContext) => {
    // Series of chirpy pitch bursts
    for (let i = 0; i < 6; i++) {
      const delay = i * 0.2;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(450, ctx.currentTime + delay);
      osc.frequency.exponentialRampToValueAtTime(250, ctx.currentTime + delay + 0.15);
      
      gain.gain.setValueAtTime(0, ctx.currentTime + delay);
      gain.gain.linearRampToValueAtTime(0.08, ctx.currentTime + delay + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + 0.18);
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + delay);
      osc.stop(ctx.currentTime + delay + 0.18);
    }
  };

  const synthesizeCheering = (ctx: AudioContext) => {
    // Rich continuous whistle and clap swells
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(300, ctx.currentTime);
    osc.frequency.linearRampToValueAtTime(800, ctx.currentTime + 0.5);
    osc.frequency.linearRampToValueAtTime(600, ctx.currentTime + 1.25);

    gain.gain.setValueAtTime(0.01, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.12, ctx.currentTime + 0.4);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.5);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 1.5);

    synthesizeApplause(ctx);
  };

  const synthesizeBoo = (ctx: AudioContext) => {
    // Low downwards slurring frequencies
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(180, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(80, ctx.currentTime + 1.5);

    gain.gain.setValueAtTime(0, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.12, ctx.currentTime + 0.1);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.5);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 1.5);
  };

  const synthesizeDrumRoll = (ctx: AudioContext) => {
    // Short fast drum bursts finishing with a cymbal crash
    const rollCount = 10;
    for (let i = 0; i < rollCount; i++) {
      const delay = i * 0.08;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(90 - i, ctx.currentTime + delay);
      
      gain.gain.setValueAtTime(0.1, ctx.currentTime + delay);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + delay + 0.07);
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + delay);
      osc.stop(ctx.currentTime + delay + 0.08);
    }

    // Cymbal crash at the end
    setTimeout(() => {
      synthesizeHiHat(ctx);
      synthesizeHiHat(ctx);
    }, rollCount * 80);
  };

  const synthesizeFailSound = (ctx: AudioContext) => {
    // Depressing descending notes
    const delayStep = 0.25;
    const notes = [293.66, 277.18, 261.63, 220.00]; // D4, C#4, C4, A3
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * delayStep);
      
      gain.gain.setValueAtTime(0, ctx.currentTime + idx * delayStep);
      gain.gain.linearRampToValueAtTime(0.1, ctx.currentTime + idx * delayStep + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * delayStep + delayStep);
      
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 800;

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + idx * delayStep);
      osc.stop(ctx.currentTime + (idx + 1) * delayStep);
    });
  };

  // Song Ending Mechanics
  const handleSongEnded = () => {
    const currentName = roomState.currentSong ? roomState.currentSong.title : 'Song';
    setFinishedSongName(currentName);
    
    // Generate beautiful funny score state
    const score = Math.floor(Math.random() * 15) + 85; // 85 to 99!
    setFunnyScore(score);

    const comments = [
      "Quá xuất sắc! Giọng hát oanh vàng đỉnh cao!",
      "Hát hay nuốt đĩa! Ca sĩ chuyên nghiệp phải e dè!",
      "Chữa cháy thành công cực đỉnh! Vui ơi là vui!",
      "Nhịp phách cực chuẩn, thần thái ngôi sao!",
      "Giọng hát đầm ấm đi sâu vào lòng người!",
      "Quẩy hết cỡ, bung xõa hết mình!"
    ];
    setFunnyComment(comments[Math.floor(Math.random() * comments.length)]);
    setShowScoreCard(true);
    
    onPostControl('STATUS_CHANGE', 'ended');
    
    // Play celebratory cheering noise!
    const audioCtx = getAudioContext();
    if (audioCtx) {
      setTimeout(() => synthesizeCheering(audioCtx), 400);
    }

    // Auto load next song in 8 seconds
    setTimeout(() => {
      onPostControl('SKIP'); // Skip automatically progresses the server queue
    }, 8500);
  };

  // Render responsive Neon wave visualizer
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;
    let phase = 0;

    // Set canvas sizing on resize
    const handleResize = () => {
      canvas.width = canvas.parentElement?.clientWidth || 800;
      canvas.height = canvas.parentElement?.clientHeight || 240;
    };
    handleResize();
    window.addEventListener('resize', handleResize);

    const render = () => {
      ctx.fillStyle = 'rgba(11, 14, 20, 0.15)'; // Deep sleek background trailing effect
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const isPlaying = roomState.status === 'playing';
      
      // We draw 3 layers of glowing waves with classy purple/pink/blue tones
      const waves = [
        { amplitude: isPlaying ? 35 : 12, frequency: 0.008, speed: 0.04, color: '#a855f7' }, // Purple waves
        { amplitude: isPlaying ? 25 : 8, frequency: 0.012, speed: 0.06, color: '#3b82f6' }, // Blue wave
        { amplitude: isPlaying ? 15 : 5, frequency: 0.006, speed: 0.03, color: '#ec4899' }  // Pink wave
      ];

      // Add actual microphone amp if active!
      if (micActive && micDb > 0) {
        waves[0].amplitude += micDb * 1.5;
        waves[1].amplitude += micDb;
        waves[2].amplitude += micDb * 0.5;
      }

      ctx.lineWidth = 2.5;

      waves.forEach((w) => {
        ctx.strokeStyle = w.color;
        ctx.shadowColor = w.color;
        ctx.shadowBlur = 12;
        
        ctx.beginPath();
        phases: for (let x = 0; x < canvas.width; x++) {
          const y = canvas.height / 2 + Math.sin(x * w.frequency + phase * w.speed) * w.amplitude;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      });

      ctx.shadowBlur = 0; // reset
      phase += 1;
      animId = requestAnimationFrame(render);
    };

    render();

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animId);
    };
  }, [roomState.status, micActive, micDb]);

  // Lyric Highlight Algorithms
  const currentSong = roomState.currentSong;
  const currentLyricsLineIdx = currentSong?.lyrics.findIndex(
    (line, idx) => playbackTime >= line.time && playbackTime < line.endTime
  ) ?? -1;

  // Active Line
  const activeLineObj = currentLyricsLineIdx !== -1 && currentSong 
    ? currentSong.lyrics[currentLyricsLineIdx] 
    : null;

  // Next Line
  const nextLineObj = currentSong && currentLyricsLineIdx + 1 < currentSong.lyrics.length
    ? currentSong.lyrics[currentLyricsLineIdx + 1]
    : null;

  // Render Lyric Line with smooth precise overlapping layers
  const renderLyricLine = (lineText: string, timeStart: number, timeEnd: number, wordsArray?: any[]) => {
    // If no word-by-word timing is given, we do a smooth linear width clip from left to right based on duration percentage
    if (!wordsArray || wordsArray.length === 0) {
      const lineDuration = timeEnd - timeStart;
      const progress = Math.max(0, Math.min(1, (playbackTime - timeStart) / lineDuration));
      const percentage = progress * 100;

      return (
        <div className="relative inline-block text-center select-none" id="lyric-line-box">
          {/* Base Layer: Gray */}
          <span className="text-slate-400 font-extrabold text-2xl md:text-3.5xl tracking-wide uppercase line-clamp-1 block px-2 leading-relaxed">
            {lineText}
          </span>
          {/* Overlay Highlight Layer: Yellow, width-clipped */}
          <span
            className="absolute top-0 left-0 text-yellow-500 font-extrabold text-2xl md:text-3.5xl tracking-wide uppercase line-clamp-1 block px-2 leading-relaxed overflow-hidden whitespace-nowrap transition-all duration-75"
            style={{ width: `${percentage}%` }}
          >
            {lineText}
          </span>
        </div>
      );
    }

    // High fidelity syllable coloring using timed words mapping
    return (
      <div className="flex flex-wrap justify-center gap-x-2 text-center select-none" id="syllables-line-box">
        {wordsArray.map((word, wordIdx) => {
          let wordPercentage = 0;
          if (playbackTime >= word.time) {
            const wordProgress = (playbackTime - word.time) / word.duration;
            wordPercentage = Math.min(100, Math.max(0, wordProgress * 100));
          }

          return (
            <span key={wordIdx} className="relative inline-block leading-relaxed" id={`word-syllable-${wordIdx}`}>
              <span className="text-slate-400 font-extrabold text-2xl md:text-3.5xl tracking-wide uppercase">
                {word.text}
              </span>
              <span
                className="absolute top-0 left-0 text-yellow-500 font-extrabold text-2xl md:text-3.5xl tracking-wide uppercase overflow-hidden whitespace-nowrap transition-all duration-75"
                style={{ width: `${wordPercentage}%` }}
              >
                {word.text}
              </span>
            </span>
          );
        })}
      </div>
    );
  };

  return (
    <div className="w-full h-full bg-[#0B0E14] flex flex-col md:flex-row rounded-3xl overflow-hidden border border-slate-800 shadow-2xl relative font-sans text-slate-100" id="main-player-tv-wrapper">
      
      {/* Sound Effect Emoticons Pop Float Layer */}
      <div className="absolute inset-0 pointer-events-none z-30" id="floating-reactions-wrapper">
        {floatingReactions.map(reaction => (
          <div
            key={reaction.id}
            className="absolute bottom-12 text-5xl md:text-6xl animate-[bounce_4s_infinite] transition-all duration-1000 ease-out flex opacity-0 cursor-default"
            style={{
              left: `${reaction.left}%`,
              animation: 'floatUp 3.2s forwards',
            }}
          >
            {reaction.emoji}
          </div>
        ))}
      </div>

      <style>{`
        @keyframes floatUp {
          0% {
            transform: translateY(0) scale(0.5) rotate(0deg);
            opacity: 0;
          }
          10% {
            opacity: 1;
            transform: translateY(-20px) scale(1.1) rotate(15deg);
          }
          90% {
            opacity: 0.9;
          }
          100% {
            transform: translateY(-280px) scale(0.9) rotate(-15deg);
            opacity: 0;
          }
        }
      `}</style>

      {/* Main Display Platform */}
      <div className="flex-1 flex flex-col relative bg-[#0B0E14] overflow-hidden" id="main-tv-stage">
        
        {/* Stage Status Headers */}
        <div className="p-4 bg-gradient-to-b from-[#0B0E14] to-transparent flex items-center justify-between z-20" id="stage-top-rail">
          
          {/* Active room wifi badge */}
          <div className="flex items-center gap-2 bg-[#141820]/90 backdrop-blur border border-slate-850 px-3.5 py-1.5 rounded-full" id="room-badge-indicator">
            <div className="w-2.5 h-2.5 bg-purple-500 rounded-full animate-ping" />
            <div className="w-2.5 h-2.5 bg-purple-500 rounded-full absolute" />
            <span className="text-xs font-bold text-slate-200 flex items-center gap-1">
              <Wifi className="w-3.5 h-3.5 text-purple-400" />
              Room: {roomState.roomId}
            </span>
          </div>

          {/* Now Playing Header */}
          {currentSong && (
            <div className="hidden lg:flex items-center gap-2 px-4 py-1.5 bg-purple-600/10 border border-purple-900/40 text-purple-400 rounded-full text-xs font-semibold" id="now-singing-header">
              <Sparkles className="w-3.5 h-3.5 animate-pulse text-amber-400" />
              <span>Đang phát: {currentSong.title} - {currentSong.artist}</span>
            </div>
          )}

          {/* Mic Active Toggle visual indicator */}
          <div className="flex items-center gap-2">
            <button
              onClick={toggleMicrophone}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border text-xs font-bold transition-all cursor-pointer ${
                micActive
                  ? 'bg-purple-600 border-purple-500 text-white shadow-lg shadow-purple-950/50'
                  : 'bg-[#141820]/90 border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
              title="Nhấp để bật/tắt Mic chấm điểm giọng hát!"
              id="tv-mic-button"
            >
              <Mic className="w-3.5 h-3.5" />
              <span>{micActive ? 'Mic: Bật' : 'Bật Mic'}</span>
              {micActive && <span className="text-[10px] bg-slate-900 px-1 py-0.5 rounded ml-1 animate-pulse">{micDb} dB</span>}
            </button>
          </div>
        </div>

        {/* Dynamic Display Area */}
        <div className="flex-1 flex flex-col justify-center items-center relative py-6 px-4" id="visual-render-platform">
          
          {showScoreCard ? (
            /* Celebration Score Overlay Panel */
            <div className="w-[85%] max-w-sm bg-[#141820]/95 border border-yellow-500/40 rounded-3xl shadow-2xl p-6 text-center space-y-4 animate-[bounce_0.6s_ease-out] z-40 transform" id="score-screen-box">
              <div className="w-16 h-16 bg-yellow-400/20 text-yellow-400 border border-yellow-400/30 flex items-center justify-center rounded-full mx-auto" id="trophy-seal">
                <Trophy className="w-8 h-8 animate-[spin_5s_infinite]" />
              </div>
              <div className="space-y-1">
                <p className="text-xs uppercase text-yellow-500 font-bold tracking-widest flex items-center justify-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" />
                  Kết quả ca khúc
                  <Sparkles className="w-3.5 h-3.5" />
                </p>
                <h3 className="font-extrabold text-lg text-slate-100 line-clamp-1">{finishedSongName}</h3>
              </div>
              <div className="py-2">
                <div className="inline-flex flex-col items-center justify-center bg-gradient-to-br from-yellow-500 to-amber-600 p-0.5 rounded-2xl shadow-lg shadow-yellow-950/50">
                  <div className="bg-[#0B0E14] px-8 py-3 rounded-[14px]">
                    <span className="text-4xl md:text-5xl font-black text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 to-amber-500 font-mono tracking-wider">
                      {funnyScore}
                    </span>
                    <span className="text-sm font-bold text-yellow-500 ml-1">độ</span>
                  </div>
                </div>
              </div>
              <p className="text-sm font-medium italic text-slate-300 px-4">
                &quot;{funnyComment}&quot;
              </p>
              <div className="pt-2 text-[10px] text-slate-500 animate-pulse">
                Hệ thống đang chuẩn bị ca khúc tiếp theo...
              </div>
            </div>
          ) : currentSong ? (
            /* Active Live Lyric Engine */
            <div className="flex flex-col items-center text-center space-y-12 z-20 w-full max-w-2xl px-2" id="live-lyrics-renderer">
              
              {/* Prior Lyrics Line */}
              <div className="opacity-30 transform scale-90 transition-all duration-300 select-none pb-2" id="preceding-lyric-line">
                <span className="text-slate-400 text-sm md:text-base font-semibold italic">
                  {currentLyricsLineIdx > 0 ? currentSong.lyrics[currentLyricsLineIdx - 1].text : '---'}
                </span>
              </div>

              {/* ACTIVE LYRIC LINE */}
              <div className="w-full min-h-[90px] flex items-center justify-center transform scale-105" id="active-lyric-line">
                {activeLineObj ? (
                  renderLyricLine(activeLineObj.text, activeLineObj.time, activeLineObj.endTime, activeLineObj.words)
                ) : (
                  <div className="flex flex-col items-center gap-2 py-4" id="melody-intro-indicator">
                    <Music className="w-7 h-7 text-purple-500 animate-[spin_4s_infinite]" />
                    <span className="text-slate-550 text-xs tracking-widest font-bold uppercase animate-pulse">Nhạc dạo... Hãy chuẩn bị</span>
                  </div>
                )}
              </div>

              {/* NEXT LYRIC LINE */}
              <div className="opacity-60 transform scale-95 transition-all duration-300 px-4 border-t border-slate-800/50 pt-4 w-full" id="upcoming-lyric-line">
                {nextLineObj ? (
                  <span className="text-slate-300 text-base md:text-lg font-bold tracking-wider opacity-85 block">
                    {nextLineObj.text}
                  </span>
                ) : (
                  <span className="text-slate-550 text-xs font-bold tracking-widest uppercase">
                    Kết thúc ca khúc
                  </span>
                )}
              </div>

            </div>
          ) : (
            /* Idle Screen when no song is queued */
            <div className="text-center space-y-4 z-20" id="idle-screen-box">
              <div className="w-16 h-16 bg-[#141820] border border-slate-850 flex items-center justify-center rounded-2xl mx-auto text-purple-500 animate-[bounce_2s_infinite]" id="idle-logo">
                <Music className="w-8 h-8" />
              </div>
              <div className="space-y-1 max-w-sm mx-auto">
                <h3 className="font-extrabold text-lg text-slate-200">Sẵn sàng ca hát</h3>
                <p className="text-xs text-slate-500 leading-relaxed px-4">
                  Quét mã QR bên cạnh bằng điện thoại để lựa chọn bài hát, tìm kiếm giọng nói AI và điều khiển Wi-Fi mượt mà!
                </p>
              </div>
            </div>
          )}

          {/* Interactive animated gradient background waves */}
          <canvas
            ref={canvasRef}
            className="absolute inset-0 w-full h-full object-cover z-0 pointer-events-none opacity-45"
            id="wave-canvas"
          />

        </div>

        {/* TV control panel rail */}
        <div className="p-4 bg-[#141820] border-t border-slate-850 flex items-center justify-between z-20" id="tv-controls-bar">
          <div className="flex items-center gap-2">
            {!currentSong ? (
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-widest">Danh sách trống</span>
            ) : roomState.status === 'playing' ? (
              <button
                onClick={() => onPostControl('PAUSE')}
                className="p-2 bg-[#1A1F29] hover:bg-slate-800 border border-slate-800/55 text-slate-200 rounded-lg cursor-pointer"
                title="Tạm dừng"
              >
                <Pause className="w-4 h-4" />
              </button>
            ) : (
              <button
                onClick={() => onPostControl('PLAY')}
                className="p-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg cursor-pointer shadow-md shadow-purple-950/20"
                title="Phát"
              >
                <Play className="w-4 h-4" />
              </button>
            )}

            {currentSong && (
              <>
                <button
                  onClick={() => onPostControl('REPLAY')}
                  className="p-2 bg-[#1A1F29] border border-slate-800/55 hover:bg-slate-800 text-slate-200 rounded-lg cursor-pointer animate-none"
                  title="Hát lại"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
                <button
                  onClick={() => onPostControl('SKIP')}
                  className="p-2 bg-[#1A1F29] border border-slate-800/55 hover:bg-slate-800 text-slate-200 rounded-lg cursor-pointer"
                  title="Bỏ qua"
                >
                  <SkipForward className="w-4 h-4" />
                </button>
              </>
            )}
          </div>

          {currentSong && (
            <div className="flex items-center gap-3" id="tv-volume-and-settings-hud">
              {/* Pitch layout details tag */}
              <div className="hidden sm:flex items-center gap-1 bg-[#0B0E14] border border-slate-850 px-2.5 py-1 rounded-lg text-[10px] font-bold text-slate-400">
                <span className="text-slate-500 uppercase text-[9px]">Tone:</span>
                <span className="text-purple-400 font-mono">
                  {roomState.keyOffset === 0 ? "Gốc (0)" : roomState.keyOffset > 0 ? `+${roomState.keyOffset} (Nam)` : `${roomState.keyOffset} (Nữ)`}
                </span>
              </div>

              {/* Tempo scale details tag */}
              <div className="hidden sm:flex items-center gap-1 bg-[#0B0E14] border border-slate-850 px-2.5 py-1 rounded-lg text-[10px] font-bold text-slate-400">
                <span className="text-slate-500 uppercase text-[9px]">Tempo:</span>
                <span className="text-purple-400 font-mono">
                  {Math.round((roomState.tempo || 1.0) * 100)}%
                </span>
              </div>

              <div className="flex items-center gap-2" id="tv-volume-hud">
                <Volume2 className="w-3.5 h-3.5 text-slate-400" />
                <div className="w-16 bg-[#0B0E14] h-1.5 rounded-full overflow-hidden">
                  <div className="bg-purple-500 h-full" style={{ width: `${roomState.volume}%` }} />
                </div>
                <span className="text-[10px] font-bold text-slate-400 w-6 font-mono text-right">{roomState.volume}%</span>
              </div>
            </div>
          )}
        </div>

      </div>

      {/* Consolidated Song Search & Upcoming Queue Panel */}
      <div className="w-full md:w-[420px] bg-[#141820] border-t md:border-t-0 md:border-l border-slate-850 flex flex-col z-20" id="tv-sidebar">
        
        {/* Sidebar Nav Tabs */}
        <div className="flex border-b border-slate-850 bg-[#1A1F29]/80 p-1" id="sidebar-tabs">
          <button
            onClick={() => setSidebarTab('catalog')}
            className={`flex-1 py-3 text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              sidebarTab === 'catalog'
                ? 'bg-[#0B0E14] text-purple-400 font-extrabold shadow border border-slate-850'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Music className="w-4 h-4" />
            <span>Chọn Bài Hát</span>
          </button>
          
          <button
            onClick={() => setSidebarTab('queue')}
            className={`flex-1 py-3 text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              sidebarTab === 'queue'
                ? 'bg-[#0B0E14] text-purple-400 font-extrabold shadow border border-slate-850'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <List className="w-4 h-4" />
            <span>Hàng Đợi ({roomState.queue.length})</span>
          </button>
        </div>

        {sidebarTab === 'catalog' ? (
          <div className="flex-1 overflow-hidden" id="tv-sidebar-catalog-box">
            <SongCatalog
              roomId={roomState.roomId}
              addedBy="Đầu máy"
              onAddSong={(songId, songData) => {
                onPostQueue('ADD', { songId, songData, addedBy: "Đầu máy" });
              }}
            />
          </div>
        ) : (
          /* Up Next List */
          <div className="flex-1 flex flex-col p-4 space-y-3 overflow-hidden" id="tv-queue-manager shadow-inner">
            <h4 className="text-xs font-black text-purple-400 uppercase tracking-widest flex items-center justify-between">
              <span>Hàng đợi bài hát tiếp theo</span>
              <span className="text-[10px] bg-[#0B0E14] text-slate-400 border border-slate-850 px-2.5 py-0.5 rounded-full font-mono">
                {roomState.queue.length} bài
              </span>
            </h4>

            <div className="flex-1 overflow-y-auto space-y-2.5 scrollbar-thin scrollbar-thumb-slate-900" id="tv-upcoming-scroller">
              {roomState.queue.length > 0 ? (
                roomState.queue.map((item, idx) => (
                  <div
                    key={item.queueId}
                    className={`flex items-center justify-between p-3 bg-[#0B0E14]/60 border rounded-xl gap-2 transition-all ${
                      item.isPriority 
                        ? 'border-purple-500/40 shadow-md shadow-purple-950/10' 
                        : 'border-slate-850'
                    }`}
                    id={`queue-card-${item.queueId}`}
                  >
                    <div className="flex items-center gap-2 flex-1 min-w-0">
                      <span className="text-xs font-black text-slate-500 w-4 font-mono">{idx + 1}</span>
                      <div className="flex-1 min-w-0">
                        <p className="font-bold text-xs text-slate-200 line-clamp-1">{item.song.title}</p>
                        <p className="text-[10px] text-slate-400 line-clamp-1">{item.song.artist}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 flex-shrink-0">
                      {/* Priority Button */}
                      {!item.isPriority && (
                        <button
                          onClick={() => onPostQueue('PRIORITIZE', { queueId: item.queueId })}
                          className="p-1.5 bg-[#1A1F29] border border-slate-850 hover:border-purple-800 text-purple-400 rounded-lg text-[9px] font-bold hover:bg-purple-950/30 cursor-pointer"
                          title="Ưu tiên hát trước"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                      )}

                      {/* Direction buttons for simple queue manual ordering! */}
                      {idx > 0 && (
                        <button
                          onClick={() => onPostQueue('MOVE_UP', { queueId: item.queueId })}
                          className="p-1.5 bg-[#1A1F29] border border-slate-850 text-slate-400 hover:text-slate-200 rounded-lg cursor-pointer animate-none"
                          title="Đẩy lên"
                        >
                          <ChevronLeft className="w-3.5 h-3.5 rotate-90" />
                        </button>
                      )}
                      
                      {idx < roomState.queue.length - 1 && (
                        <button
                          onClick={() => onPostQueue('MOVE_DOWN', { queueId: item.queueId })}
                          className="p-1.5 bg-[#1A1F29] border border-slate-850 text-slate-400 hover:text-slate-200 rounded-lg cursor-pointer animate-none"
                          title="Đẩy xuống"
                        >
                          <ChevronLeft className="w-3.5 h-3.5 -rotate-90" />
                        </button>
                      )}

                      {/* Remove Button */}
                      <button
                        onClick={() => onPostQueue('REMOVE', { queueId: item.queueId })}
                        className="p-1.5 bg-[#1A1F29] border border-slate-850 hover:border-rose-950 hover:text-rose-400 text-slate-500 rounded-lg cursor-pointer"
                        title="Xóa khỏi hàng đợi"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <div className="flex flex-col items-center justify-center py-16 text-center text-slate-600 space-y-2.5 leading-relaxed" id="empty-queue-visual">
                  <Music className="w-6 h-6 text-slate-700 animate-pulse" />
                  <p className="text-xs text-slate-500">Chưa có bài hát trong hàng chờ.</p>
                  <button
                    onClick={() => setSidebarTab('catalog')}
                    className="px-4 py-2 bg-purple-600/10 border border-purple-500/20 hover:bg-purple-600/20 text-purple-400 font-bold text-xs rounded-xl transition-all cursor-pointer"
                  >
                    Mở thư viện chọn bài
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

      </div>

    </div>
  );
}
