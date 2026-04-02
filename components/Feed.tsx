"use client";

import { useEffect, useMemo, useState } from "react";
import { db } from "@/lib/firebase";
import {
  collection,
  onSnapshot,
  query,
  orderBy,
  doc,
  updateDoc,
  arrayUnion,
  addDoc,
  serverTimestamp,
  setDoc,
  getDocs,
  where,
} from "firebase/firestore";

interface FeedProps {
  userId: string;
  activeTab: string;
  onShowStory: (show: boolean) => void;
}

type Comment = {
  userId: string;
  username: string;
  text: string;
  createdAt: unknown;
};

type Post = {
  id: string;
  image: string;
  caption: string;
  likes: number;
  comments: Comment[];
  userId: string;
  username: string;
  createdAt: unknown;
};

type ActivityItem = {
  id: string;
  type: "like" | "comment" | "share";
  postId: string;
  username: string;
  actor: string;
  text?: string;
  createdAt: unknown;
};

type MessageThread = {
  id: string;
  participants: string[];
  latestMessage: string;
  updatedAt: unknown;
};

const placeholderPosts: Post[] = [
  {
    id: "1",
    userId: "u1",
    username: "yashi_",
    image: "https://images.unsplash.com/photo-1558980664-10ebbb8d0b06?auto=format&fit=crop&w=900&q=80",
    caption: "Sunset frames the cityscape. ✨",
    likes: 248,
    comments: [
      { userId: "u2", username: "elena.v", text: "Stunning shot!", createdAt: new Date() },
      { userId: "u3", username: "markobi", text: "The colors are insane.", createdAt: new Date() },
    ],
    createdAt: new Date(),
  },
  {
    id: "2",
    userId: "u4",
    username: "ashapatel",
    image: "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=900&q=80",
    caption: "Morning run in the hills. #travel",
    likes: 179,
    comments: [{ userId: "u5", username: "yuki.t", text: "Need this right now!", createdAt: new Date() }],
    createdAt: new Date(),
  },
];

export default function Feed({ userId, activeTab, onShowStory }: FeedProps) {
  const [posts, setPosts] = useState<Post[]>(placeholderPosts);
  const [loading, setLoading] = useState(true);
  const [postStates, setPostStates] = useState<{ [key: string]: { liked: boolean; saved: boolean } }>({});
  const [activity, setActivity] = useState<ActivityItem[]>([]);
  const [messages, setMessages] = useState<MessageThread[]>([]);
  const [selectedPost, setSelectedPost] = useState<Post | null>(null);
  const [commentDraft, setCommentDraft] = useState<{ [key: string]: string }>({});
  const [searchString, setSearchString] = useState("");
  const [searchResults, setSearchResults] = useState<Post[]>([]);
  const [aiStatus, setAiStatus] = useState<string>("");
  const [aiResults, setAiResults] = useState<string>("");

  const fallbackCaptions = [
    "✨ Wandering through moments and turning them into memories.",
    "🌍 Living for the days that are worth remembering.",
    "💫 Chasing light and good vibes only.",
    "🎨 Life is art, paint your own canvas.",
    "🌅 Golden hour never looked so good.",
    "📸 Capturing moments, creating memories.",
    "✨ Creating my own sunshine.",
    "🌙 Night mode activated.",
  ];

  const callOpenAI = async (prompt: string): Promise<string> => {
    try {
      // For now, use a local fallback since Firebase Functions require Blaze plan
      const randomCaption = fallbackCaptions[Math.floor(Math.random() * fallbackCaptions.length)];
      setAiStatus("Using offline caption generator (AI features available on paid Firebase plan)");
      return randomCaption;
    } catch (error: any) {
      console.error("Caption generation error", error);
      setAiStatus("Using offline captions.");
      return fallbackCaptions[0];
    }
  };

  useEffect(() => {
    if (!db) {
      setLoading(false);
      return;
    }

    const postsQuery = query(collection(db, "posts"), orderBy("createdAt", "desc"));
    const unsubscribe = onSnapshot(
      postsQuery,
      (snapshot) => {
        const fetched: Post[] = snapshot.docs.map((docSnap) => {
          const raw = docSnap.data() as Partial<Post>;
          return {
            id: docSnap.id,
            image: raw.image || "https://images.unsplash.com/photo-1516802273409-68526ee1bdd6?auto=format&fit=crop&w=900&q=80",
            caption: raw.caption || "",
            likes: typeof raw.likes === "number" ? raw.likes : 0,
            comments: Array.isArray(raw.comments) ? (raw.comments as any[]) : [],
            userId: raw.userId || "unknown",
            username: raw.username || "anon",
            createdAt: raw.createdAt || new Date(),
          };
        });

        setPosts(fetched);
        setLoading(false);

        const stateInit: typeof postStates = {};
        fetched.forEach((post) => {
          if (!postStates[post.id]) {
            stateInit[post.id] = { liked: false, saved: false };
          }
        });
        setPostStates((prev) => ({ ...prev, ...stateInit }));
      },
      (error) => {
        console.error("Posts snapshot error:", error);
        setLoading(false);
        setPosts(placeholderPosts);
      },
    );

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!db || !userId) return;

    const messageQuery = query(
      collection(db, "messages"),
      where("participants", "array-contains", userId),
      orderBy("updatedAt", "desc"),
    );
    const unsub = onSnapshot(
      messageQuery,
      (snapshot) => {
        const threads: MessageThread[] = snapshot.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            participants: Array.isArray(d.participants) ? d.participants : [],
            latestMessage: d.latestMessage || "",
            updatedAt: d.updatedAt || new Date(),
          };
        });
        setMessages(threads);
      },
      (error) => {
        console.error("Messages snapshot error", error);
      },
    );

    return () => unsub();
  }, [userId]);

  useEffect(() => {
    if (!db) return;

    const activityQuery = query(collection(db, "activities"), orderBy("createdAt", "desc"));
    const unsub = onSnapshot(
      activityQuery,
      (snapshot) => {
        const items: ActivityItem[] = snapshot.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            type: d.type || "like",
            postId: d.postId || "",
            username: d.username || "someone",
            actor: d.actor || "unknown",
            text: d.text || "",
            createdAt: d.createdAt || new Date(),
          };
        });
        setActivity(items);
      },
      (error) => {
        console.error("Activities snapshot error:", error);
        setActivity([]);
      },
    );

    return () => unsub();
  }, []);

  const addActivity = async (item: Omit<ActivityItem, "id" | "createdAt">) => {
    if (!db) return;
    try {
      await addDoc(collection(db, "activities"), {
        ...item,
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      console.error("Failed to create activity", error);
    }
  };

  const toggleLike = async (postId: string) => {
    const post = posts.find((p) => p.id === postId);
    if (!post) return;

    const postState = postStates[postId] || { liked: false, saved: false };
    const newLiked = !postState.liked;
    const newLikes = post.likes + (newLiked ? 1 : -1);

    setPosts((prev) => prev.map((p) => (p.id === postId ? { ...p, likes: newLikes } : p)));
    setPostStates((prev) => ({ ...prev, [postId]: { ...postState, liked: newLiked } }));

    if (!db) return;
    try {
      await updateDoc(doc(db, "posts", postId), { likes: newLikes });
      await addActivity({ type: "like", postId, username: post.username, actor: userId, text: "liked your post" });
    } catch (error) {
      console.error("Could not update like", error);
    }
  };

  const addComment = async (postId: string, commentText: string) => {
    if (!commentText.trim()) return;
    const post = posts.find((p) => p.id === postId);
    if (!post) return;

    const newComment: Comment = {
      userId: userId,
      username: "you",
      text: commentText.trim(),
      createdAt: new Date(),
    };

    setPosts((prev) =>
      prev.map((p) => (p.id === postId ? { ...p, comments: [...p.comments, newComment] } : p)),
    );
    setCommentDraft((prev) => ({ ...prev, [postId]: "" }));

    if (!db) return;
    try {
      await updateDoc(doc(db, "posts", postId), { comments: arrayUnion(newComment) });
      await addActivity({ type: "comment", postId, username: post.username, actor: userId, text: commentText.trim() });
    } catch (error) {
      console.error("Could not add comment", error);
    }
  };

  const sharePost = async (postId: string, toUser: string) => {
    const post = posts.find((p) => p.id === postId);
    if (!post) return;

    if (!db) return;
    try {
      const threadQuery = query(
        collection(db, "messages"),
        where("participants", "array-contains", userId),
      );
      const existingThreads = await getDocs(threadQuery);
      const matched = existingThreads.docs.find((docSnap) => {
        const data = docSnap.data();
        const participants: string[] = Array.isArray(data.participants) ? data.participants : [];
        return participants.includes(toUser);
      });

      if (matched) {
        await updateDoc(doc(db, "messages", matched.id), {
          latestMessage: `Shared post from ${post.username}: ${post.caption}`,
          updatedAt: serverTimestamp(),
          sharedPostId: postId,
        });
      } else {
        await addDoc(collection(db, "messages"), {
          participants: [userId, toUser],
          latestMessage: `Shared post from ${post.username}: ${post.caption}`,
          updatedAt: serverTimestamp(),
          sharedPostId: postId,
        });
      }

      await addActivity({ type: "share", postId, username: post.username, actor: userId, text: `shared with ${toUser}` });
      alert(`Shared with ${toUser}`);
    } catch (error) {
      console.error("Share failed", error);
    }
  };

  const generateCaption = async (postId: string) => {
    const post = posts.find((p) => p.id === postId);
    if (!post) return;

    setAiStatus("Generating caption...");
    try {
      const destiny = `Create a creative and short Instagram caption for this photo: ${post.caption}. Try to use emojis and include a travel vibe.`;
      const result = await callOpenAI(destiny);
      setAiResults(result);
      setAiStatus("Caption generated. Updating post...");

      if (db) {
        await updateDoc(doc(db, "posts", postId), { caption: result });
        setPosts((prev) => prev.map((p) => (p.id === postId ? { ...p, caption: result } : p)));
      }
      setAiStatus("Caption updated")
    } catch (error) {
      console.error(error);
      setAiStatus("Failed to generate caption");
    }
  };

  const aiSearch = async () => {
    if (!searchString.trim()) {
      setSearchResults([]);
      setAiStatus("");
      return;
    }
    setAiStatus("Searching content with AI...");

    try {
      const prompt = `You are an Instagram post recommender. Suggest 5 matching posts from a set of captions for query: \"${searchString}\". Return caption and username in plain text.`;
      const full = await callOpenAI(prompt);
      setAiResults(full);
      setAiStatus("AI search completed");

      // simple matching fallback in local data
      const results = posts.filter((post) =>
        post.caption.toLowerCase().includes(searchString.toLowerCase()) ||
        post.username.toLowerCase().includes(searchString.toLowerCase()),
      );
      setSearchResults(results);
    } catch (error: any) {
      console.error("AI search error", error);
      setAiStatus(error?.message || "AI search failed, showing regular results.");

      setSearchResults(
        posts.filter((post) =>
          post.caption.toLowerCase().includes(searchString.toLowerCase()) ||
          post.username.toLowerCase().includes(searchString.toLowerCase()),
        ),
      );
    }
  };

  const visiblePosts = useMemo(() => {
    if (!searchString.trim()) return posts;
    return searchResults.length ? searchResults : posts;
  }, [posts, searchResults, searchString]);

  const renderPost = (post: Post) => {
    const isLiked = postStates[post.id]?.liked;
    const comments = post.comments || [];

    return (
      <article key={post.id} className="mx-4 my-2 rounded-3xl border border-white/20 bg-white/10 p-3">
        <div className="flex items-center justify-between pb-2">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-gradient-to-r from-purple-500 to-blue-500 flex items-center justify-center text-xs text-white font-bold">
              {post.username.substring(0, 2).toUpperCase()}
            </div>
            <div>
              <div className="font-semibold text-white text-sm">{post.username}</div>
              <div className="text-xs text-gray-300">{new Date(post.createdAt as any).toLocaleString()}</div>
            </div>
          </div>
          <button className="text-gray-400">⋯</button>
        </div>

        <div
          className="h-72 rounded-2xl bg-cover bg-center cursor-pointer"
          style={{ backgroundImage: `url(${post.image})` }}
          onClick={() => setSelectedPost(post)}
        />

        <div className="mt-3 flex items-center gap-3 text-xl">
          <button onClick={() => toggleLike(post.id)} className={`${isLiked ? "text-rose-500" : "text-gray-100"}`}>
            {isLiked ? "❤️" : "🤍"}
          </button>
          <button onClick={() => generateCaption(post.id)} className="text-blue-300">
            ✍️ AI Caption
          </button>
          <button onClick={() => sharePost(post.id, "ashapatel")} className="text-green-300">
            📤 Share
          </button>
          <button onClick={() => togglePostSaved(post.id)} className="text-yellow-300">
            {postStates[post.id]?.saved ? "🔖 Saved" : "🔖 Save"}
          </button>
        </div>

        <div className="mt-2 text-sm text-gray-200">{post.likes} likes</div>
        <div className="mt-1 text-sm text-gray-200">{post.caption}</div>

        <div className="mt-3 space-y-1">
          {comments.slice(-2).map((c, idx) => (
            <div key={`${c.userId}-${idx}`} className="text-xs text-gray-300">
              <span className="font-semibold text-white">{c.username}:</span> {c.text}
            </div>
          ))}
        </div>

        <form
          className="mt-3 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            addComment(post.id, commentDraft[post.id] || "");
          }}
        >
          <input
            value={commentDraft[post.id] || ""}
            onChange={(e) => setCommentDraft((prev) => ({ ...prev, [post.id]: e.target.value }))}
            placeholder="Add a comment..."
            className="flex-1 rounded-xl border border-white/20 bg-slate-900/70 px-3 py-2 text-sm text-white outline-none"
          />
          <button type="submit" className="rounded-xl bg-blue-500 px-3 py-2 text-xs font-bold text-white">
            Post
          </button>
        </form>
      </article>
    );
  };

  const togglePostSaved = (postId: string) => {
    setPostStates((prev) => {
      const prior = prev[postId] || { liked: false, saved: false };
      return { ...prev, [postId]: { ...prior, saved: !prior.saved } };
    });
  };

  if (activeTab === "home") {
    return (
      <div>
        <div className="px-4 py-3 border-b border-gray-800">
          <div className="text-sm text-gray-300">Home feed — latest posts only.</div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20 text-gray-400">Loading posts…</div>
        ) : posts.length === 0 ? (
          <div className="flex items-center justify-center py-20 text-gray-400">No posts found.</div>
        ) : (
          posts.map(renderPost)
        )}

        {selectedPost && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4">
            <div className="relative w-full max-w-md rounded-3xl border border-white/25 bg-slate-900 p-4">
              <button onClick={() => setSelectedPost(null)} className="absolute right-3 top-3 text-gray-200">✕</button>
              <img src={selectedPost.image} alt={selectedPost.caption} className="w-full rounded-2xl object-cover max-h-[60vh]" />
              <div className="mt-3 text-white font-semibold">{selectedPost.username}</div>
              <div className="mt-1 text-sm text-gray-300">{selectedPost.caption}</div>
              <div className="mt-2 text-xs text-gray-400">{selectedPost.likes} likes • {selectedPost.comments?.length || 0} comments</div>
              <button
                onClick={() => {
                  setSelectedPost(null);
                }}
                className="mt-3 w-full rounded-xl bg-blue-500 px-3 py-2 text-xs font-bold"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  if (activeTab === "explore") {
    const gridPosts = visiblePosts.length ? visiblePosts : posts;

    return (
      <div>
        <div className="px-4 py-3 border-b border-gray-800">
          <div className="flex items-center gap-2">
            <input
              value={searchString}
              onChange={(e) => setSearchString(e.target.value)}
              placeholder="Search posts, people..."
              className="flex-1 rounded-xl border border-gray-700 bg-black/30 px-3 py-2 text-sm text-white outline-none"
              onKeyDown={(e) => e.key === "Enter" && aiSearch()}
            />
            <button onClick={aiSearch} className="rounded-xl bg-blue-500 px-3 py-2 text-xs font-semibold">
              AI Search
            </button>
          </div>
          {aiStatus && <div className="mt-2 text-xs text-gray-400">{aiStatus}</div>}
          {aiResults && <div className="mt-2 text-xs text-gray-200 bg-slate-900 p-2 rounded-lg">{aiResults}</div>}
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20 text-gray-400">Loading posts…</div>
        ) : gridPosts.length === 0 ? (
          <div className="flex items-center justify-center py-20 text-gray-400">No posts found.</div>
        ) : (
          <div className="grid grid-cols-3 gap-1 p-2">
            {gridPosts.map((p) => (
              <button
                key={p.id}
                onClick={() => setSelectedPost(p)}
                className="aspect-square rounded-lg bg-cover bg-center border border-white/10"
                style={{ backgroundImage: `url(${p.image})` }}
              />
            ))}
          </div>
        )}

        {selectedPost && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4">
            <div className="relative w-full max-w-md rounded-3xl border border-white/25 bg-slate-900 p-4">
              <button onClick={() => setSelectedPost(null)} className="absolute right-3 top-3 text-gray-200">✕</button>
              <img src={selectedPost.image} alt={selectedPost.caption} className="w-full rounded-2xl object-cover max-h-[60vh]" />
              <div className="mt-3 text-white font-semibold">{selectedPost.username}</div>
              <div className="mt-1 text-sm text-gray-300">{selectedPost.caption}</div>
              <div className="mt-2 text-xs text-gray-400">{selectedPost.likes} likes • {selectedPost.comments?.length || 0} comments</div>
              <button
                onClick={() => {
                  setSelectedPost(null);
                }}
                className="mt-3 w-full rounded-xl bg-blue-500 px-3 py-2 text-xs font-bold"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  if (activeTab === "activity") {
    const combinedActivity = activity.length ? activity : posts.flatMap((post) => {
      return [
        ...(post.likes > 0 ? [{ id: `${post.id}-like`, type: "like" as const, postId: post.id, username: post.username, actor: "someone", text: "liked your post", createdAt: post.createdAt }] : []),
        ...post.comments.map((c, idx) => ({ id: `${post.id}-comment-${idx}`, type: "comment" as const, postId: post.id, username: post.username, actor: c.username, text: c.text, createdAt: c.createdAt })),
      ];
    });

    return (
      <div className="px-4 py-3">
        <h2 className="text-lg font-bold text-white">Activity</h2>
        <div className="mt-3 space-y-2">
          {combinedActivity.length === 0 ? (
            <div className="text-gray-400">No interactions yet. Like and comment to see activity here.</div>
          ) : (
            combinedActivity.map((item) => (
              <div key={item.id} className="rounded-xl border border-white/10 bg-white/5 p-3">
                <div className="text-sm text-gray-300">
                  <span className="font-semibold text-white">{item.actor}</span> {item.type === "like" ? "liked" : item.type === "comment" ? "commented" : "shared"} your post
                  <span className="text-gray-400"> ({item.username})</span>
                </div>
                {item.text && <div className="text-xs text-gray-400 mt-1">{item.text}</div>}
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  if (activeTab === "messages") {
    return (
      <div className="px-4 py-3">
        <h2 className="text-lg font-bold text-white">Messages</h2>
        <div className="mt-3 space-y-3">
          {messages.length === 0 ? (
            <div className="text-gray-400">No messages yet. Share posts and send DMs here.</div>
          ) : (
            messages.map((thread) => (
              <div key={thread.id} className="rounded-xl border border-white/10 bg-white/5 p-3">
                <div className="text-sm text-white">
                  Participants: {thread.participants.filter((p) => p !== userId).join(", ") || "You"}
                </div>
                <div className="text-xs text-gray-400">{thread.latestMessage}</div>
                <div className="text-xs text-gray-500">Updated: {new Date(thread.updatedAt as any).toLocaleString()}</div>
              </div>
            ))
          )}
        </div>

        <div className="mt-6 rounded-xl border border-white/10 bg-white/5 p-3">
          <div className="text-xs text-gray-400">Quick share to a friends list</div>
          <div className="mt-2 flex gap-2">
            {['elena.v','ashapatel','yuki.t','markobi'].map((friend) => (
              <button key={friend} onClick={() => sharePost(posts[0]?.id, friend)} className="rounded-lg border border-gray-600 px-2 py-1 text-xs text-gray-300 hover:bg-white/10">
                Share post with {friend}
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (activeTab === "reels") {
    return (
      <div className="p-4 text-center text-gray-300">
        <div className="text-6xl">🎬</div>
        <div className="mt-3 font-bold text-white">Reels</div>
        <div className="mt-2 text-sm text-gray-500">Short videos are coming soon.</div>
      </div>
    );
  }

  if (activeTab === "profile") {
    return (
      <div>
        <div className="flex items-center justify-between px-4 py-3">
          <span className="text-xl font-black text-white">yashi_</span>
          <div className="flex gap-4">
            <button className="text-xl">+</button>
            <button className="text-lg">⚙</button>
          </div>
        </div>
        <div className="px-4 py-2">
          <div className="flex items-center gap-5 mb-4">
            <div className="relative w-20 h-20">
              <div className="w-20 h-20 bg-gradient-to-br from-purple-500 to-blue-500 rounded-full flex items-center justify-center text-white font-bold text-xl">YA</div>
            </div>
            <div className="flex-1 flex justify-around">
              <div className="text-center">
                <div className="font-bold text-white">42</div>
                <div className="text-xs text-gray-400">Posts</div>
              </div>
              <div className="text-center">
                <div className="font-bold text-white">1.2K</div>
                <div className="text-xs text-gray-400">Followers</div>
              </div>
              <div className="text-center">
                <div className="font-bold text-white">891</div>
                <div className="text-xs text-gray-400">Following</div>
              </div>
            </div>
          </div>
          <div className="mb-3">
            <div className="font-bold text-white text-sm">Yashi</div>
            <div className="text-sm text-gray-300 leading-relaxed">CSE student 🎓 · IoT & embedded systems<br />Building cool things 🛠️ · Delhi</div>
            <div className="text-sm text-blue-400">luma.app/yashi</div>
          </div>
          <div className="flex gap-2 mb-4">
            <button className="flex-1 py-2 border border-gray-600 rounded-lg text-white text-sm font-medium">Edit Profile</button>
            <button className="flex-1 py-2 border border-gray-600 rounded-lg text-white text-sm font-medium">Share</button>
          </div>
          <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
            {['Travel', 'Food', 'Code', 'Life'].map((tag) => (
              <div key={tag} className="flex-shrink-0 px-3 py-1 bg-gray-900 border border-gray-700 rounded-full text-xs text-gray-300">
                {tag}
              </div>
            ))}
          </div>
        </div>
        <div className="flex border-t border-gray-800">
          {['⊞', '▷', '⊕'].map((icon, i) => (
            <button key={i} className={`flex-1 py-3 text-xl ${i === 0 ? 'text-white border-b-2 border-white' : 'text-gray-500'}`}>
              {icon}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-3 gap-0.5">
          {posts.slice(0, 9).map((post) => (
            <div
              key={post.id}
              className="aspect-square bg-cover bg-center cursor-pointer"
              style={{ backgroundImage: `url(${post.image})` }}
              onClick={() => setSelectedPost(post)}
            />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center py-20 text-gray-400">
      Select a tab.
    </div>
  );
}
