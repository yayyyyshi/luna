"use client";

import Image from "next/image";
import { useState } from "react";
import { Heart, MessageCircle, Share2 } from "lucide-react";

type Post = {
  id: string;
  image: string;
  caption: string;
  likes: number;
  comments: Array<{ user: string; text: string; createdAt?: unknown }>;
  username: string;
  timestamp: string;
};

export default function PostCard({ post, onLike, onComment }: { post: Post; onLike: () => void; onComment: (comment: string) => void; }) {
  const [comment, setComment] = useState("");
  const [liked, setLiked] = useState(false);

  const handleDoubleTap = () => {
    if (!liked) {
      setLiked(true);
      onLike();
    }
  };

  return (
    <article className="group overflow-hidden rounded-3xl border border-white/20 bg-white/60 shadow-lg backdrop-blur transition hover:-translate-y-0.5 hover:shadow-2xl dark:bg-slate-900/70">
      <div className="relative h-80 overflow-hidden cursor-pointer" onDoubleClick={handleDoubleTap}>
        <Image src={post.image} alt={post.caption} fill className="object-cover transition duration-300 group-hover:scale-105" sizes="(max-width: 768px) 100vw, 33vw" />
      </div>
      <div className="p-4">
        <div className="mb-2 flex items-center justify-between text-slate-800 dark:text-slate-200">
          <span className="text-sm font-semibold">{post.username}</span>
          <span className="text-xs text-slate-500">{post.timestamp}</span>
        </div>
        <p className="text-sm text-slate-700 dark:text-slate-300">{post.caption}</p>
        <div className="mt-3 flex items-center justify-between text-slate-700 dark:text-slate-300">
          <button onClick={() => { setLiked((x) => !x); onLike(); }} className={`flex items-center gap-1 text-sm ${liked ? "text-rose-500" : "text-slate-800 dark:text-slate-200"}`}>
            <Heart size={16} className={liked ? "fill-rose-500" : ""} /> {post.likes + (liked ? 1 : 0)}
          </button>
          <div className="flex items-center gap-2">
            <MessageCircle size={16} /> {post.comments?.length || 0}
            <Share2 size={16} />
          </div>
        </div>
        <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); onComment(comment); setComment(""); }}>
          <input value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Add comment" className="flex-1 rounded-lg border border-white/20 bg-white/80 px-3 py-2 text-sm outline-none" />
          <button type="submit" className="rounded-lg bg-indigo-500 px-3 py-2 text-sm text-white hover:bg-indigo-600">Post</button>
        </form>
      </div>
    </article>
  );
}
