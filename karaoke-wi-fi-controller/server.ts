/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { songsCatalog } from "./src/songsData.js"; // note: use .js extension for compiled output compatibility or direct ts import
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

// Initialize Gemini Client
const apiKey = process.env.GEMINI_API_KEY;
let ai: GoogleGenAI | null = null;
if (apiKey && apiKey !== "MY_GEMINI_API_KEY") {
  try {
    ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
    console.log("Gemini API initialized successfully.");
  } catch (err) {
    console.error("Failed to initialize Gemini API:", err);
  }
} else {
  console.log("No GEMINI_API_KEY environment variable provided. Gemini features will run on local fuzzy logic mock.");
}

// In-Memory Data Storage
interface QueuedSong {
  queueId: string;
  song: any;
  addedBy: string;
  isPriority: boolean;
}

interface RoomState {
  roomId: string;
  status: 'idle' | 'playing' | 'paused' | 'ended';
  currentSong: any | null;
  playbackTime: number;
  lastUpdated: number;
  volume: number;
  isMuted: boolean;
  showVocals: boolean;
  queue: QueuedSong[];
  remotes: string[];
  tempo: number;
  keyOffset: number;
}

interface SSEConnection {
  res: any;
  roomId: string;
}

const rooms: Map<string, RoomState> = new Map();
const uploadedSongs: Map<string, any> = new Map();
let activeSSEConnections: SSEConnection[] = [];

// Midlleware
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));

// Helper: Broadcast Room state to all listeners in that room
function broadcastRoomState(roomId: string) {
  const state = rooms.get(roomId);
  if (!state) return;

  const dataString = `data: ${JSON.stringify(state)}\n\n`;
  
  activeSSEConnections
    .filter(conn => conn.roomId === roomId)
    .forEach(conn => {
      try {
        conn.res.write(dataString);
      } catch (err) {
        console.error(`Error writing sse to room ${roomId}:`, err);
      }
    });
}

// Helper: Send a direct command/trigger to specifically the TV screen (e.g. sound effects)
function broadcastCommand(roomId: string, commandType: string, payload: any) {
  const cmd = {
    commandId: Math.random().toString(36).substring(2, 11),
    type: commandType,
    payload,
    timestamp: Date.now()
  };
  const dataString = `event: command\ndata: ${JSON.stringify(cmd)}\n\n`;

  activeSSEConnections
    .filter(conn => conn.roomId === roomId)
    .forEach(conn => {
      try {
        conn.res.write(dataString);
      } catch (err) {
        console.error(`Error writing command sse to room ${roomId}:`, err);
      }
    });
}

// API: Create an active room for the TV player
app.post("/api/rooms", (req, res) => {
  // Generate unique 4 digit numeric code
  let roomId = "";
  do {
    roomId = Math.floor(1000 + Math.random() * 9000).toString();
  } while (rooms.has(roomId));

  const initialState: RoomState = {
    roomId,
    status: 'idle',
    currentSong: null,
    playbackTime: 0,
    lastUpdated: Date.now(),
    volume: 75,
    isMuted: false,
    showVocals: true,
    queue: [],
    remotes: [],
    tempo: 1.0,
    keyOffset: 0
  };

  rooms.set(roomId, initialState);
  console.log(`Created Karaoke Room: ${roomId}`);
  res.json(initialState);
});

// API: Get room state directly
app.get("/api/rooms/:id", (req, res) => {
  const roomId = req.params.id;
  let state = rooms.get(roomId);
  if (!state) {
    state = {
      roomId,
      status: 'idle',
      currentSong: null,
      playbackTime: 0,
      lastUpdated: Date.now(),
      volume: 75,
      isMuted: false,
      showVocals: true,
      queue: [],
      remotes: [],
      tempo: 1.0,
      keyOffset: 0
    };
    rooms.set(roomId, state);
    console.log(`Auto-initialized Karaoke active state for room: ${roomId}`);
  }
  res.json(state);
});

// API: Register remote client
app.post("/api/rooms/:id/join", (req, res) => {
  const roomId = req.params.id;
  const { remoteName } = req.body;
  const state = rooms.get(roomId);

  if (!state) {
    res.status(404).json({ error: "Phòng không tồn tại." });
    return;
  }

  if (remoteName && !state.remotes.includes(remoteName)) {
    state.remotes.push(remoteName);
    state.lastUpdated = Date.now();
    rooms.set(roomId, state);
    broadcastRoomState(roomId);
  }

  res.json(state);
});

// API: Remote post command (e.g., skip, play, pause, volume)
app.post("/api/rooms/:id/control", (req, res) => {
  const roomId = req.params.id;
  const { action, payload } = req.body; // action: PLAY, PAUSE, SKIP, REPLAY, VOLUME, VOCAL_TOGGLE, SOUND_EFFECT, SYNC_PLAY
  const state = rooms.get(roomId);

  if (!state) {
    res.status(404).json({ error: "Phòng không tồn tại." });
    return;
  }

  switch (action) {
    case 'PLAY':
      state.status = 'playing';
      break;
    case 'PAUSE':
      state.status = 'paused';
      break;
    case 'SKIP':
      // Progress queue
      if (state.queue.length > 0) {
        const next = state.queue.shift();
        state.currentSong = next ? next.song : null;
        state.status = next ? 'playing' : 'idle';
        state.playbackTime = 0;
      } else {
        state.currentSong = null;
        state.status = 'idle';
        state.playbackTime = 0;
      }
      break;
    case 'REPLAY':
      state.playbackTime = 0;
      state.status = 'playing';
      break;
    case 'VOLUME':
      state.volume = Math.max(0, Math.min(100, payload));
      break;
    case 'TEMPO_SET':
      state.tempo = Math.max(0.7, Math.min(1.3, Number(payload)));
      break;
    case 'KEY_SET':
      state.keyOffset = Math.max(-6, Math.min(6, Number(payload)));
      break;
    case 'VOCAL_TOGGLE':
      state.showVocals = !!payload;
      break;
    case 'SYNC_PLAYBACK_TIME':
      state.playbackTime = typeof payload === 'number' ? payload : state.playbackTime;
      break;
    case 'STATUS_CHANGE':
      state.status = payload;
      break;
    case 'SOUND_EFFECT':
      // Broadcast specific signal for TV to play applauses, booing sounds
      broadcastCommand(roomId, 'SOUND_EFFECT', payload);
      res.json({ success: true, message: `Command ${payload} sent.` });
      return;
    default:
      res.status(400).json({ error: "Hành động không hợp lệ." });
      return;
  }

  state.lastUpdated = Date.now();
  rooms.set(roomId, state);
  broadcastRoomState(roomId);
  res.json(state);
});

// API: Manage Queue (ADD, REMOVE, PRIORITIZE)
app.post("/api/rooms/:id/queue", (req, res) => {
  const roomId = req.params.id;
  const { action, songId, addedBy, queueId, songData } = req.body; // action: ADD, REMOVE, PRIORITIZE, MOVE_UP, MOVE_DOWN
  const state = rooms.get(roomId);

  if (!state) {
    res.status(404).json({ error: "Phòng không tồn tại." });
    return;
  }

  if (action === 'ADD') {
    // find song
    let song = songData;
    if (!song) {
      song = songsCatalog.find(s => s.id === songId) || uploadedSongs.get(songId);
    }
    if (!song) {
      res.status(404).json({ error: "Bài hát không có trong danh mục." });
      return;
    }

    const newQueued: QueuedSong = {
      queueId: Math.random().toString(36).substring(2, 9),
      song,
      addedBy: addedBy || "Khách",
      isPriority: false
    };

    // If nothing currently playing, start playing instantly!
    if (!state.currentSong && state.queue.length === 0) {
      state.currentSong = song;
      state.status = 'playing';
      state.playbackTime = 0;
    } else {
      state.queue.push(newQueued);
    }
  } else if (action === 'PRIORITIZE') {
    const index = state.queue.findIndex(item => item.queueId === queueId);
    if (index > -1) {
      const [item] = state.queue.splice(index, 1);
      item.isPriority = true;
      state.queue.unshift(item); // Add to the very top
    }
  } else if (action === 'REMOVE') {
    state.queue = state.queue.filter(item => item.queueId !== queueId);
  } else if (action === 'MOVE_UP') {
    const index = state.queue.findIndex(item => item.queueId === queueId);
    if (index > 0) {
      const temp = state.queue[index];
      state.queue[index] = state.queue[index - 1];
      state.queue[index - 1] = temp;
    }
  } else if (action === 'MOVE_DOWN') {
    const index = state.queue.findIndex(item => item.queueId === queueId);
    if (index > -1 && index < state.queue.length - 1) {
      const temp = state.queue[index];
      state.queue[index] = state.queue[index + 1];
      state.queue[index + 1] = temp;
    }
  }

  state.lastUpdated = Date.now();
  rooms.set(roomId, state);
  broadcastRoomState(roomId);
  res.json(state);
});

// API: Get combined songs catalog (static + uploaded in this room)
app.get("/api/rooms/:id/songs", (req, res) => {
  const roomId = req.params.id;
  const customSongs = Array.from(uploadedSongs.values()).filter(song => song.roomId === roomId);
  res.json([...songsCatalog, ...customSongs]);
});

// API: Handle local file uploads
app.post("/api/rooms/:id/upload", (req, res) => {
  const roomId = req.params.id;
  const { title, artist, genre, duration, lyrics, audioData } = req.body;

  if (!title || !audioData) {
    res.status(400).json({ error: "Thiếu tiêu đề hoặc dữ liệu nhạc." });
    return;
  }

  const songId = "uploaded_" + Math.random().toString(36).substring(2, 9);
  const newSong = {
    id: songId,
    title,
    artist: artist || "Ca sĩ ngoại tuyến",
    genre: genre || "Nhạc Tự Tải",
    duration: Number(duration) || 120,
    lyrics: lyrics || [{ text: "Bản nhạc tự tải - không có lời đồng bộ", time: 0, endTime: Number(duration) || 120 }],
    streamUrl: audioData, // binary base64 Data URL
    isOffline: true,
    roomId,
    lyricsVietnameseTitleUnsigned: (title || "").toLowerCase()
  };

  uploadedSongs.set(songId, newSong);
  console.log(`Uploaded local offline song: "${title}" in room ${roomId}`);
  res.json({ success: true, song: newSong });
});

// API: Smart voice / spelling suggestions using Gemini
app.post("/api/rooms/:id/ai-search", async (req, res) => {
  const { query } = req.body;
  if (!query || query.trim() === "") {
    res.status(400).json({ error: "Từ khóa trống." });
    return;
  }

  if (!ai) {
    // Mock local smart feedback if Gemini is not set up
    const normalizedQuery = query.toLowerCase();
    const suggestions = songsCatalog
      .filter(s => 
        s.title.toLowerCase().includes(normalizedQuery) || 
        s.artist.toLowerCase().includes(normalizedQuery) ||
        normalizedQuery.includes(s.title.toLowerCase())
      )
      .slice(0, 3);
    
    res.json({
      success: true,
      originalQuery: query,
      hasMatch: suggestions.length > 0,
      matchedSongs: suggestions,
      aiFeedback: suggestions.length > 0 
        ? `Đã tìm thấy ${suggestions.length} bài hát phù hợp nhất với giọng nói của bạn!` 
        : `Tôi đã nghe: "${query}". Rất tiếc không có bài hát nào khớp chính xác. Hãy thử chọn bài khác nhé!`
    });
    return;
  }

  try {
    const prompt = `Bạn là trợ lý AI thông minh cho phòng Karaoke gia đình. Người dùng nói (Speech-to-text) cụm từ sau để tìm hoặc chọn bài hát: "${query}".

Dưới đây là danh sách toàn bộ các bài hát hiện có trong hệ thống karaoke dưới dạng JSON:
${JSON.stringify(songsCatalog.map(s => ({ id: s.id, title: s.title, artist: s.artist, genre: s.genre })))}

Hãy phân tích lời nói "${query}" để tìm bài hát phù hợp nhất. Người dùng có thể đọc sai chính tả, đọc thiếu dấu, hoặc đọc tên bài kèm tên ca sĩ.
Trả về dữ liệu dưới định dạng JSON có cấu trúc chính xác sau:
{
  "matchedSongId": "string hoặc null nếu tuyệt đối không tìm thấy bài hát nào liên quan",
  "aiFeedback": "Phản hồi ngắn gọn, tự nhiên, vui vẻ bằng tiếng Việt (tối đa 15 từ) xác nhận kết quả nghe được hoặc phân tích sai lệch",
  "confidenceScore": number từ 0-1 (độ tin cậy của kết quả tìm kiếm)
}`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
      },
    });

    const text = response.text ? response.text.trim() : "{}";
    const result = JSON.parse(text);

    let matchedSongs = [];
    if (result.matchedSongId) {
      const song = songsCatalog.find(s => s.id === result.matchedSongId);
      if (song) matchedSongs.push(song);
    }

    // Fallback if low confidence or no strict match returned
    if (matchedSongs.length === 0) {
      const words = query.toLowerCase().split(" ");
      matchedSongs = songsCatalog.filter(s => 
        words.some(word => word.length > 2 && (s.title.toLowerCase().includes(word) || s.artist.toLowerCase().includes(word)))
      ).slice(0, 2);
    }

    res.json({
      success: true,
      originalQuery: query,
      hasMatch: matchedSongs.length > 0,
      matchedSongs,
      aiFeedback: result.aiFeedback || "Tôi đã tìm kiếm bài hát theo yêu cầu của bạn!"
    });
  } catch (err) {
    console.error("AI search matching error:", err);
    res.status(500).json({ error: "Lỗi xử lý tìm kiếm thông minh." });
  }
});

// API: Server-Sent Events (SSE) stream endpoint for real-time synchronization
app.get("/api/rooms/:id/stream", (req, res) => {
  const roomId = req.params.id;
  
  // Set headers for SSE
  res.writeHead(200, {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache",
    "Connection": "keep-alive"
  });
  
  // Heartbeat ping
  res.write(`: ping\n\n`);

  // Log connection
  const newConn: SSEConnection = { res, roomId };
  activeSSEConnections.push(newConn);

  // Send initial room state
  const state = rooms.get(roomId);
  if (state) {
    res.write(`data: ${JSON.stringify(state)}\n\n`);
  }

  // Remove connection when client disconnects
  req.on("close", () => {
    activeSSEConnections = activeSSEConnections.filter(conn => conn.res !== res);
    console.log(`SSE Client left room: ${roomId}`);
  });
});

// Integrate Vite Middleware
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Karaoke Wi-Fi Server running on http://localhost:${PORT}`);
  });
}

startServer();
