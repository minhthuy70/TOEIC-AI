"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/api";
import LevelDisplay from "@/components/levels/LevelDisplay";
import { Award, Bell, Check, Crown, Sparkles, Star, ArrowLeft } from "lucide-react";

interface LevelItem {
  id: number;
  levelNumber: number;
  name: string;
  description?: string | null;
  xpRequired: number;
  icon?: string | null;
  color?: string | null;
  rewards?: string | null;
}

interface LevelNotification {
  id: number;
  newLevel: number;
  previousLevel: number;
  xpEarned: number;
  isRead: boolean;
  createdAt: string;
}

export default function LevelsPage() {
  const [levels, setLevels] = useState<LevelItem[]>([]);
  const [currentLevel, setCurrentLevel] = useState<number>(1);
  const [totalXp, setTotalXp] = useState<number>(0);
  const [notifications, setNotifications] = useState<LevelNotification[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    try {
      setLoading(true);
      const [infoRes, allRes, notifRes] = await Promise.all([
        apiFetch<any>("/levels/info").catch(() => null),
        apiFetch<any>("/levels/all").catch(() => null),
        apiFetch<any>("/levels/notifications").catch(() => null),
      ]);

      const info = infoRes?.data || infoRes;
      if (info) {
        setCurrentLevel(info.currentLevel ?? 1);
        setTotalXp(info.totalXp ?? 0);
      }
      if (Array.isArray(allRes?.levels)) {
        setLevels(allRes.levels);
      }
      if (Array.isArray(notifRes?.notifications)) {
        setNotifications(notifRes.notifications);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleMarkRead = async (id: number) => {
    try {
      await apiFetch(`/levels/notifications/${id}/read`, { method: "PUT" });
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
    } catch {}
  };

  return (
    <div className="space-y-6 animate-fade-in w-full pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2.5">
            <Award className="w-7 h-7 text-blue-400" />
            <span>Cấp Độ & Lộ Trình XP</span>
          </h1>
          <p className="text-zinc-400 text-sm mt-1">
            Tích lũy điểm kinh nghiệm XP qua từng bài học, bài tập và bài thi thử TOEIC.
          </p>
        </div>

        <Link
          href="/dashboard/progress"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-semibold transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Về Tiến độ & Thành tích</span>
        </Link>
      </div>

      {/* Main Level Card Component */}
      <LevelDisplay />

      {/* Level Milestones Grid */}
      <div className="bg-[#121218] border border-zinc-800/70 rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <Crown className="w-5 h-5 text-amber-400" />
            <span>Bảng Xếp Hạng Cấp Độ TOEIC</span>
          </h2>
          <span className="text-xs text-zinc-400">Tổng XP hiện tại: {totalXp}</span>
        </div>

        {loading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-24 rounded-xl bg-zinc-900/60 border border-zinc-800 animate-pulse" />
            ))}
          </div>
        ) : levels.length === 0 ? (
          <p className="text-xs text-zinc-500">Chưa có dữ liệu các cấp độ.</p>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {levels.map((lvl) => {
              const unlocked = currentLevel >= lvl.levelNumber;
              let bonusPoints = 0;
              try {
                if (lvl.rewards) bonusPoints = JSON.parse(lvl.rewards)?.points || 0;
              } catch {}

              return (
                <div
                  key={lvl.id}
                  className={`rounded-xl border p-4 transition ${
                    unlocked
                      ? "bg-blue-600/10 border-blue-500/35"
                      : "bg-zinc-900/50 border-zinc-800/70 opacity-75"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="text-2xl">{lvl.icon || "⭐"}</span>
                      <div>
                        <p className="text-sm font-bold text-white">
                          Level {lvl.levelNumber} • {lvl.name}
                        </p>
                        <p className="text-[11px] text-zinc-400">{lvl.description}</p>
                      </div>
                    </div>
                    {unlocked && <Check className="w-4 h-4 text-emerald-400 shrink-0" />}
                  </div>
                  <div className="mt-3 flex items-center justify-between text-[11px]">
                    <span className="text-amber-400 font-semibold flex items-center gap-1">
                      <Star className="w-3 h-3" />
                      {lvl.xpRequired} XP
                    </span>
                    {bonusPoints > 0 && (
                      <span className="text-emerald-400 font-medium flex items-center gap-1">
                        <Sparkles className="w-3 h-3" />+{bonusPoints} Điểm
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Level-up Notifications */}
      {notifications.length > 0 && (
        <div className="bg-[#121218] border border-zinc-800/70 rounded-2xl p-5 space-y-3">
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <Bell className="w-4 h-4 text-red-400" />
            <span>Lịch Sử Thăng Cấp</span>
          </h2>
          <div className="space-y-2">
            {notifications.map((n) => (
              <div
                key={n.id}
                className="flex items-center justify-between gap-3 rounded-xl bg-zinc-900/70 border border-zinc-800 px-4 py-3 text-xs"
              >
                <div>
                  <p className="font-semibold text-white">
                    Chúc mừng! Bạn đã đạt Level {n.newLevel} (từ Level {n.previousLevel})
                  </p>
                  <p className="text-zinc-400 mt-0.5">
                    +{n.xpEarned} XP • {new Date(n.createdAt).toLocaleDateString("vi-VN")}
                  </p>
                </div>
                {!n.isRead && (
                  <button
                    type="button"
                    onClick={() => handleMarkRead(n.id)}
                    className="px-3 py-1 rounded-lg bg-red-600/20 hover:bg-red-600/30 text-red-300 font-semibold transition"
                  >
                    Đã xem
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
