/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Sparkles, AlertCircle, RefreshCw } from 'lucide-react';
import MainPlayer from './components/MainPlayer';
import { RoomState } from './types';

export default function App() {
  const [roomId] = useState<string>("hethong");
  const [roomState, setRoomState] = useState<RoomState | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Automatically fetch local system room state on mount
  useEffect(() => {
    fetchRoomState("hethong");
  }, []);

  const fetchRoomState = async (id: string) => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const res = await fetch(`/api/rooms/${id}`);
      if (!res.ok) {
        throw new Error('Không tìm thấy phòng kết nối này. Có thể phòng đã hết hạn.');
      }
      const data = await res.json();
      setRoomState(data);
    } catch (err: any) {
      console.error(err);
      setErrorMessage(err.message || 'Lỗi kết nối phòng.');
    } finally {
      setIsLoading(false);
    }
  };

  // Helper trigger actions to update player states
  const handleUpdateState = (newState: Partial<RoomState>) => {
    setRoomState(prev => prev ? { ...prev, ...newState } : null);
  };

  const handlePostControl = async (action: string, payload?: any) => {
    try {
      const res = await fetch(`/api/rooms/${roomId}/control`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, payload })
      });
      if (res.ok) {
        const updated = await res.json();
        setRoomState(updated);
      }
    } catch (err) {
      console.error("Lỗi gửi lệnh điều khiển:", err);
    }
  };

  const handlePostQueue = async (actionType: string, actionPayload: any) => {
    try {
      const res = await fetch(`/api/rooms/${roomId}/queue`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: actionType,
          songId: actionPayload.songId,
          queueId: actionPayload.queueId,
          addedBy: actionPayload.addedBy
        })
      });
      if (res.ok) {
        const updated = await res.json();
        setRoomState(updated);
      }
    } catch (err) {
      console.error("Lỗi cập nhật danh sách chờ:", err);
    }
  };

  // ROUTER CONTROLLING VIEW DISPATCH
  if (isLoading && !roomState) {
    return (
      <div className="min-h-screen bg-[#0B0E14] text-slate-100 flex flex-col items-center justify-center font-sans gap-3">
        <RefreshCw className="w-8 h-8 animate-spin text-purple-500" />
        <p className="text-sm font-bold text-slate-300">Đang khởi tạo hệ thống v3.0...</p>
      </div>
    );
  }

  if (errorMessage && !roomState) {
    return (
      <div className="min-h-screen bg-[#0B0E14] text-slate-100 flex flex-col items-center justify-center font-sans p-4 space-y-4">
        <div className="p-4 bg-red-950/40 border border-red-900/50 rounded-2xl flex items-start gap-2.5 text-sm text-red-300 max-w-md">
          <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
          <p>Có lỗi trong quá trình khởi tạo hệ thống: {errorMessage}</p>
        </div>
        <button
          onClick={() => fetchRoomState("hethong")}
          className="px-5 py-2 bg-purple-600 hover:bg-purple-700 font-bold rounded-xl text-xs flex items-center gap-1 cursor-pointer text-white"
        >
          Thử Lại
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0B0E14] p-3 sm:p-5 flex items-center justify-center font-sans select-none">
      <div className="w-full max-w-7xl">
        
        {/* Simplified professional header display */}
        <div className="flex justify-between items-center mb-3 px-2">
          <div className="flex items-center gap-1.5 text-xs text-slate-400 font-bold">
            <span className="w-2 h-2 bg-purple-500 rounded-full animate-pulse" />
            <span className="uppercase tracking-wide">Hệ thống Karaoke Gia Đình Thông Minh</span>
          </div>
          <div className="text-xs text-slate-500 font-bold flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5 text-purple-400 font-black animate-pulse" />
            <span>KARAOKEPRO</span>
          </div>
        </div>
        
        {roomState && (
          <MainPlayer
            roomState={roomState}
            onUpdateState={handleUpdateState}
            onPostControl={handlePostControl}
            onPostQueue={handlePostQueue}
            appUrl=""
          />
        )}
      </div>
    </div>
  );
}
