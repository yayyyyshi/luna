"use client";

import { useEffect, useState } from "react";
import AuthPanel from "@/components/AuthPanel";
import Feed from "@/components/Feed";
import { auth } from "@/lib/firebase";
import { onAuthStateChanged, signOut } from "firebase/auth";

export default function Home() {
  const [userId, setUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("home");
  const [showStory, setShowStory] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [showAIModal, setShowAIModal] = useState(false);

  useEffect(() => {
    if (!auth) {
      setUserId(null);
      setLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) setUserId(user.uid);
      else setUserId(null);
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-black text-white">
        <div className="text-center">
          <div className="mb-4 text-4xl">✨</div>
          <div className="text-lg font-semibold">Loading Luma...</div>
        </div>
      </div>
    );
  }

  if (!userId) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-900 to-black p-4">
        <AuthPanel onSuccess={(uid) => setUserId(uid)} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-sm min-h-screen bg-black text-gray-100 font-sans overflow-hidden border border-gray-800 rounded-3xl">
      {/* Status Bar */}
      <div className="flex justify-between items-center px-4 py-2 text-xs font-semibold text-gray-400">
        <span>9:41</span>
        <div className="flex gap-1 text-xs">▬▬ ◉ ⬡</div>
      </div>

      {/* Top Controls: Notifications / Messages / Profile */}
      <div className="flex items-center justify-between px-4 py-2">
        <span className="text-lg font-black">luma</span>
        <div className="flex items-center gap-2">
          {activeTab === "home" && (
            <>
              <button
                onClick={() => setActiveTab("activity")}
                className="rounded-lg px-3 py-1 text-xs hover:bg-white/10"
              >
                ♥ Activity
              </button>
              <button
                onClick={() => setActiveTab("messages")}
                className="rounded-lg px-3 py-1 text-xs hover:bg-white/10"
              >
                💬 Messages
              </button>
            </>
          )}
          {userId && (
            <button onClick={() => auth && signOut(auth)} className="rounded-xl border border-white/30 bg-white/40 px-3 py-1 text-xs hover:bg-white/80 dark:bg-slate-800/60 dark:hover:bg-slate-700">
              Sign Out
            </button>
          )}
        </div>
      </div>

      {/* Main Scroll Area */}
      <div className="overflow-y-auto max-h-[calc(100vh-96px)] pb-20">
        <Feed userId={userId} activeTab={activeTab} onShowStory={setShowStory} />
      </div>

      {/* Bottom Navigation */}
      <div className="absolute bottom-0 left-0 right-0 bg-black/97 border-t border-gray-800 flex items-center justify-around py-2 px-0 z-50">
        {[
          { id: "home", icon: "⌂", label: "Home" },
          { id: "explore", icon: "⊙", label: "Search" },
          { id: "create", icon: "", label: "", special: true },
          { id: "reels", icon: "▷", label: "Reels" },
          { id: "profile", icon: "◎", label: "Profile" },
        ].map((tab) => {
          if (tab.special) {
            return (
              <button
                key={tab.id}
                onClick={() => setShowCreate(true)}
                className="bg-gradient-to-r from-purple-500 to-blue-500 rounded-xl w-11 h-11 flex items-center justify-center text-white cursor-pointer"
              >
                ✦
              </button>
            );
          }
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className="flex flex-col items-center gap-1 py-2 px-3 cursor-pointer transition-transform hover:scale-110"
            >
              <span className={`text-lg ${active ? "text-white" : "text-gray-400"}`}>{tab.icon}</span>
              <span className={`text-xs font-medium ${active ? "text-white" : "text-gray-500"}`}>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Story Overlay */}
      {showStory && (
        <div className="absolute inset-0 z-50 bg-gradient-to-br from-orange-400 to-pink-500 flex flex-col">
          <div className="p-4 pb-2 flex gap-1">
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex-1 h-0.5 bg-white/30 rounded overflow-hidden">
                <div className={`h-full bg-white transition-all duration-100 ${i === 0 ? "w-full" : "w-0"}`}></div>
              </div>
            ))}
          </div>
          <div className="flex items-center p-2 px-4 gap-3">
            <div className="w-9 h-9 bg-gradient-to-br from-purple-400 to-pink-400 rounded-full flex items-center justify-center text-white font-bold text-sm">
              YA
            </div>
            <div>
              <div className="text-sm font-bold text-white">yashi_</div>
              <div className="text-xs text-white/70">2 hours ago</div>
            </div>
            <div className="flex-1"></div>
            <button onClick={() => setShowStory(false)} className="text-white text-xl">✕</button>
          </div>
          <div className="flex-1 flex items-center justify-center flex-col gap-3">
            <div className="text-7xl">🌃</div>
            <div className="text-xl font-bold text-white text-center">Today's moment</div>
            <div className="text-sm text-white/70">tap anywhere to continue</div>
          </div>
          <div className="p-3 px-4 pb-6 flex gap-3 items-center">
            <input
              placeholder="Reply..."
              className="flex-1 bg-white/15 border border-white/30 rounded-full px-4 py-2 text-sm text-white placeholder-white/70"
            />
            <button className="text-white text-xl">↗</button>
          </div>
        </div>
      )}

      {/* Create Overlay */}
      {showCreate && (
        <div className="absolute inset-0 z-50 bg-black flex flex-col">
          <div className="flex items-center gap-3 p-4 border-b border-gray-800">
            <button onClick={() => setShowCreate(false)} className="text-gray-400 text-xl">✕</button>
            <span className="text-base font-bold text-white">New Post</span>
            <div className="flex-1"></div>
            <button
              onClick={() => {
                setShowCreate(false);
                setShowAIModal(true);
              }}
              className="bg-gradient-to-r from-purple-500 to-blue-500 rounded-full px-3 py-1.5 text-white text-xs font-bold"
            >
              ✦ AI Caption
            </button>
          </div>
          <div className="flex-1 flex flex-col items-center justify-center gap-4 p-6">
            <div className="w-full max-w-xs aspect-square border-2 border-dashed border-gray-600 rounded-3xl flex flex-col items-center justify-center gap-3 bg-gray-900 cursor-pointer">
              <div className="w-15 h-15 bg-gradient-to-r from-purple-600 to-blue-600 rounded-xl flex items-center justify-center text-2xl">📤</div>
              <div className="text-center">
                <div className="text-white font-medium">Upload photo or video</div>
                <div className="text-gray-400 text-sm">Select from gallery</div>
              </div>
            </div>
            <button className="bg-gradient-to-r from-purple-500 to-blue-500 rounded-lg px-8 py-3 text-white font-bold">
              Select from gallery
            </button>
          </div>
        </div>
      )}

      {/* AI Modal */}
      {showAIModal && (
        <div className="absolute inset-0 z-50 bg-black/85 flex items-end justify-center">
          <div className="w-full bg-gray-900 rounded-t-3xl p-0 pb-7 border border-gray-700">
            <div className="flex justify-center py-3 pb-2">
              <div className="w-9 h-1 bg-gray-600 rounded"></div>
            </div>
            <div className="flex items-center p-2 px-5 gap-3 pb-4">
              <div className="w-8 h-8 bg-gradient-to-r from-purple-500 to-blue-500 rounded-full flex items-center justify-center text-white text-sm font-bold">✦</div>
              <div>
                <div className="text-white font-bold">AI Caption Generator</div>
                <div className="text-gray-400 text-xs">Powered by GPT-4</div>
              </div>
              <div className="flex-1"></div>
              <button onClick={() => setShowAIModal(false)} className="text-gray-400">✕</button>
            </div>
            <div className="mx-5 mb-4 bg-gradient-to-r from-indigo-500 to-purple-500 h-24 rounded-xl flex items-center justify-center text-5xl">
              🌃
            </div>
            <div className="px-5">
              <div className="bg-gray-800 rounded-xl p-4 mb-4">
                <div className="text-white font-medium mb-2">Describe your photo</div>
                <textarea
                  placeholder="A beautiful sunset over the mountains..."
                  className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm resize-none"
                  rows={3}
                ></textarea>
                <button className="w-full bg-gradient-to-r from-purple-500 to-blue-500 rounded-lg py-2 text-white font-bold mt-3">
                  Generate Captions ✨
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
