/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { Mic, MicOff, Volume2, Sparkles, X, ChevronRight, CornerDownRight } from 'lucide-react';
import { Song } from '../types';

interface SpeechSearchProps {
  roomId: string;
  onClose: () => void;
  onResult: (text: string, matchedSongs: Song[]) => void;
}

export default function SpeechSearch({ roomId, onClose, onResult }: SpeechSearchProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [statusMessage, setStatusMessage] = useState('Đang khởi động mic...');
  const [processedResult, setProcessedResult] = useState<any | null>(null);
  const [isQueryingAI, setIsQueryingAI] = useState(false);
  const [speechError, setSpeechError] = useState<string | null>(null);
  
  const recognitionRef = useRef<any>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const [waveHeights, setWaveHeights] = useState<number[]>([10, 10, 10, 10, 10, 10, 10, 10, 10, 10]);

  // Handle Web Speech API initialization
  useEffect(() => {
    // Check speech recognition support
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    
    if (!SpeechRecognition) {
      setSpeechError(
        'Trình duyệt của bạn chưa hỗ trợ Nhận diện giọng nói trực tiếp. Chúng tôi sẽ giả lập tìm kiếm giọng nói để bạn trải nghiệm!'
      );
      setStatusMessage('Sẵn sàng thử nghiệm giọng nói (Nhấp để mô phỏng)');
      return;
    }

    try {
      const rec = new SpeechRecognition();
      rec.continuous = false;
      rec.interimResults = true;
      rec.lang = 'vi-VN'; // Vietnamese language support!

      rec.onstart = () => {
        setIsRecording(true);
        setSpeechError(null);
        setTranscript('');
        setStatusMessage('Hãy nói rõ tên bài hát hoặc ca sĩ...');
        startWaveAnimation();
      };

      rec.onresult = (event: any) => {
        const current = event.resultIndex;
        const resultText = event.results[current][0].transcript;
        setTranscript(resultText);
      };

      rec.onerror = (event: any) => {
        console.error('Speech recognition error:', event.error);
        if (event.error === 'not-allowed') {
          setSpeechError('Quyền truy cập Micro bị chặn. Hãy cấp quyền trong cài đặt trình duyệt.');
        } else {
          setSpeechError(`Có lỗi xảy ra: ${event.error}`);
        }
        stopRecordingState();
      };

      rec.onend = () => {
        stopRecordingState();
      };

      recognitionRef.current = rec;
      // Start recording immediately on load
      rec.start();
    } catch (e) {
      console.error(e);
      setSpeechError('Không thể khởi tạo bộ điều khiển Micro.');
    }

    return () => {
      cleanupSpeech();
    };
  }, []);

  const startWaveAnimation = () => {
    // Elegant pulsing height animation for custom sound waves
    const animate = () => {
      setWaveHeights(
        Array.from({ length: 14 }, () => Math.floor(Math.random() * 50) + 12)
      );
      animationFrameRef.current = requestAnimationFrame(animate);
    };
    animate();
  };

  const stopWaveAnimation = () => {
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
    }
    setWaveHeights(Array.from({ length: 14 }, () => 8));
  };

  const stopRecordingState = () => {
    setIsRecording(false);
    stopWaveAnimation();
    setStatusMessage('Đã lắng nghe xong! Đang phân tích...');
  };

  const cleanupSpeech = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {}
    }
    stopWaveAnimation();
  };

  const startListening = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.start();
      } catch (e) {
        // Retry
        cleanupSpeech();
        setTimeout(() => recognitionRef.current.start(), 300);
      }
    } else {
      // Simulate speech input if not supported (helps user in standard iframes)
      showSimulationOptions();
    }
  };

  const showSimulationOptions = () => {
    setSpeechError(null);
    setIsRecording(true);
    setStatusMessage('Nhấp chọn một câu lệnh mẫu để mô phỏng giọng nói:');
    startWaveAnimation();
  };

  const handleSimulatedSpeech = (text: string) => {
    setTranscript(text);
    setIsRecording(false);
    stopWaveAnimation();
    processCapturedSpeech(text);
  };

  // Process text through Express AI smart endpoints
  const processCapturedSpeech = async (textToProcess: string) => {
    if (!textToProcess || textToProcess.trim() === '') return;
    
    setIsQueryingAI(true);
    setStatusMessage('Đang kết nối Trí tuệ nhân sâm Gemini...');

    try {
      const response = await fetch(`/api/rooms/${roomId}/ai-search`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: textToProcess }),
      });

      if (!response.ok) {
        throw new Error('API returns error status');
      }

      const result = await response.json();
      setProcessedResult(result);
      setStatusMessage('Hoàn thành phản hồi!');
    } catch (err) {
      console.error(err);
      setStatusMessage('Gặp sự cố kết nối. Đang tìm chay theo ngân hàng dữ liệu...');
      // local fallback
      setProcessedResult({
        success: true,
        originalQuery: textToProcess,
        hasMatch: false,
        matchedSongs: [],
        aiFeedback: `Đã dịch: "${textToProcess}". Rất muốn giúp bạn tìm bài hát nhưng kết nối đang bận!`
      });
    } finally {
      setIsQueryingAI(false);
    }
  };

  // Query AI when recognition ends and transcript exists
  useEffect(() => {
    if (!isRecording && transcript && !processedResult && !isQueryingAI) {
      processCapturedSpeech(transcript);
    }
  }, [isRecording, transcript]);

  const handleSelectSong = (song: Song) => {
    onResult(song.title, [song]);
    onClose();
  };

  const triggerSearchText = () => {
    if (transcript) {
      onResult(transcript, processedResult?.matchedSongs || []);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md" id="speech-search-modal">
      <div className="w-full max-w-md bg-[#0B0E14] border border-slate-800 rounded-3xl shadow-2xl p-6 flex flex-col items-center gap-5 relative overflow-hidden" id="speech-modal-box">
        {/* Decorative corner glow */}
        <div className="absolute top-0 right-0 w-32 h-32 bg-purple-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-32 h-32 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />

        <button
          onClick={() => {
            cleanupSpeech();
            onClose();
          }}
          className="absolute top-4 right-4 p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-slate-200 rounded-full transition-all cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Modal Title */}
        <div className="text-center">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-purple-950/40 text-purple-400 rounded-full text-xs font-semibold border border-purple-900/60" id="speech-badge">
            <Sparkles className="w-3.5 h-3.5 animate-pulse text-amber-400" />
            <span>Tìm kiếm giọng nói AI</span>
          </div>
          <h3 className="font-extrabold text-lg text-slate-100 mt-2 uppercase tracking-wide">Nhấn Vào Mic Để Nói</h3>
        </div>

        {/* Waves Visualization */}
        <div className="flex items-center justify-center gap-1 h-20 w-full" id="wave-visualizer">
          {waveHeights.map((h, idx) => (
            <div
              key={idx}
              className={`w-1.5 rounded-full transition-all duration-150 ${
                isRecording ? 'bg-gradient-to-t from-purple-600 to-pink-500' : 'bg-slate-800'
               }`}
              style={{ height: `${h}px` }}
            />
          ))}
        </div>

        {/* Recording States / Status Indicator */}
        <div className="text-center space-y-2 w-full px-4" id="speech-transcript-box">
          <p className="text-xs font-medium text-purple-450 tracking-wide animate-pulse uppercase">
            {isRecording ? 'Hệ thống đang nghe...' : 'Kết quả nhận diện'}
          </p>

          <div className="min-h-[50px] flex items-center justify-center">
            {transcript ? (
              <p className="text-base font-bold text-slate-100 bg-[#141820]/80 px-4 py-2 rounded-2xl border border-slate-850 italic">
                "{transcript}"
              </p>
            ) : (
              <p className="text-sm text-slate-400 leading-relaxed font-light">
                {statusMessage}
              </p>
            )}
          </div>
        </div>

        {/* Simulate options for iframe fallback / no mic permission */}
        {(!recognitionRef.current && isRecording) && (
          <div className="w-full flex flex-col gap-1.5 px-2 bg-slate-950/40 p-3 rounded-2xl border border-slate-850" id="simulated-queries">
            <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold mb-1">Ví dụ nói thử:</p>
            <button
              onClick={() => handleSimulatedSpeech('Tìm bài Cơn mưa ngang qua')}
              className="text-left text-xs bg-[#141820] hover:bg-[#1A1F29] text-slate-300 py-1.5 px-3 rounded-lg border border-slate-800 flex items-center gap-1.5 cursor-pointer"
            >
              <ChevronRight className="w-3 h-3 text-purple-400" />
              <span>&quot;Tìm bài Cơn mưa ngang qua&quot;</span>
            </button>
            <button
              onClick={() => handleSimulatedSpeech('Hát nhạc Sơn Tùng')}
              className="text-left text-xs bg-[#141820] hover:bg-[#1A1F29] text-slate-300 py-1.5 px-3 rounded-lg border border-slate-800 flex items-center gap-1.5 cursor-pointer"
            >
              <ChevronRight className="w-3 h-3 text-purple-400" />
              <span>&quot;Hát nhạc Sơn Tùng&quot;</span>
            </button>
            <button
              onClick={() => handleSimulatedSpeech('Mở nhạc Trống cơm')}
              className="text-left text-xs bg-[#141820] hover:bg-[#1A1F29] text-slate-300 py-1.5 px-3 rounded-lg border border-slate-800 flex items-center gap-1.5 cursor-pointer"
            >
              <ChevronRight className="w-3 h-3 text-purple-400" />
              <span>&quot;Mở nhạc Trống cơm&quot;</span>
            </button>
          </div>
        )}

        {/* Display Speech Recognition Error */}
        {speechError && (
          <div className="w-full p-3 bg-red-950/30 border border-red-900/50 rounded-2xl text-[11px] text-red-300 leading-relaxed" id="speech-error">
            {speechError}
          </div>
        )}

        {/* AI Processing Results / Matching list */}
        {processedResult && (
          <div className="w-full space-y-3 bg-[#0B0E14] p-4 rounded-2xl border border-slate-850 max-h-[160px] overflow-y-auto" id="speech-results">
            {/* AI Feedback Bubble */}
            <div className="flex items-start gap-2 text-xs text-purple-400">
              <Sparkles className="w-4 h-4 text-purple-500 flex-shrink-0 mt-0.5" />
              <div className="flex flex-col gap-0.5">
                <p className="font-semibold text-[10px] text-slate-400 uppercase tracking-widest">Trợ lý Karaoke:</p>
                <p className="italic font-medium text-slate-100">&quot;{processedResult.aiFeedback}&quot;</p>
              </div>
            </div>

            {/* Matching Songs Options */}
            {processedResult.hasMatch ? (
              <div className="pt-2 border-t border-slate-800 space-y-1.5">
                <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Bài hát đề xuất:</p>
                {processedResult.matchedSongs.map((song: Song) => (
                  <button
                    key={song.id}
                    onClick={() => handleSelectSong(song)}
                    className="w-full flex items-center justify-between p-2 bg-[#141820] hover:bg-purple-955/20 hover:border-purple-900/60 border border-slate-800 rounded-xl transition-all text-left cursor-pointer group"
                  >
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 bg-[#0B0E14] flex items-center justify-center rounded-lg text-[9px] text-purple-400 font-bold font-mono">
                        {song.id}
                      </div>
                      <div className="flex flex-col">
                        <span className="font-bold text-xs text-slate-200 line-clamp-1 group-hover:text-purple-400">{song.title}</span>
                        <span className="text-[10px] text-slate-400 line-clamp-1">{song.artist}</span>
                      </div>
                    </div>
                    <span className="text-[10px] bg-purple-600 text-white font-bold py-1 px-2.5 rounded-lg">
                      Chọn
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              <div className="pt-2 border-t border-slate-800 text-center py-2 text-[11px] text-slate-500">
                Không tìm thấy bài hát nào khớp hoàn toàn dải âm này.
              </div>
            )}
          </div>
        )}

        {/* Mic Control Actions */}
        <div className="flex gap-2 w-full font-sans" id="speech-modal-actions">
          {!isRecording ? (
            <button
              onClick={startListening}
              className="flex-1 flex items-center justify-center gap-2 py-3 bg-purple-600 hover:bg-purple-700 hover:scale-[1.02] active:scale-[0.98] text-white font-bold rounded-2xl text-sm transition-all shadow-lg shadow-purple-955/50 cursor-pointer"
            >
              <Mic className="w-4 h-4" />
              <span>Nói lại</span>
            </button>
          ) : (
            <button
              onClick={() => {
                if (recognitionRef.current) {
                  recognitionRef.current.stop();
                } else {
                  setIsRecording(false);
                  stopWaveAnimation();
                }
              }}
              className="flex-1 flex items-center justify-center gap-2 py-3 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-2xl text-sm transition-all cursor-pointer"
            >
              <MicOff className="w-4 h-4" />
              <span>Dừng nghe</span>
            </button>
          )}

          {transcript && (
            <button
              onClick={triggerSearchText}
              className="px-5 bg-[#141820] hover:bg-slate-800 border border-slate-800 text-slate-200 font-bold rounded-2xl text-sm transition-all cursor-pointer"
            >
              Dùng từ này
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
