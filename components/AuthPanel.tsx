"use client";

import { useState } from "react";
import { auth, provider, db } from "@/lib/firebase";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
} from "firebase/auth";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";

interface AuthPanelProps {
  onSuccess: (uid: string) => void;
}

export default function AuthPanel({ onSuccess }: AuthPanelProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSignup, setIsSignup] = useState(false);

  if (!auth || !db) {
    return <div className="rounded-3xl border border-red-200 bg-red-50 p-5 text-center text-sm text-red-700">Firebase is not initialized (client issue). Please check your environment variables.</div>;
  }

  async function handleProviderLogin() {
    try {
      const result = await signInWithPopup(auth!, provider);
      const user = result.user;
      if (user) {
        await setDoc(doc(db!, "users", user.uid), {
          uid: user.uid,
          username: user.displayName || "NewUser",
          email: user.email,
          photoURL: user.photoURL,
          bio: "Modern creator.",
          createdAt: serverTimestamp(),
        }, { merge: true });
        onSuccess(user.uid);
      }
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError("");

    try {
      if (isSignup) {
        const res = await createUserWithEmailAndPassword(auth!, email, password);
        const user = res.user;
        await setDoc(doc(db!, "users", user.uid), {
          uid: user.uid,
          username: email.split("@")[0],
          email,
          bio: "New premium member",
          createdAt: serverTimestamp(),
        });
        onSuccess(user.uid);
      } else {
        const res = await signInWithEmailAndPassword(auth!, email, password);
        onSuccess(res.user.uid);
      }
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-4 rounded-3xl border border-white/20 bg-white/20 p-6 shadow-2xl shadow-black/10 backdrop-blur dark:bg-slate-800/40">
      <h2 className="text-center text-2xl font-semibold text-slate-900 dark:text-white">Welcome to Luma</h2>
      <p className="text-center text-sm text-slate-600 dark:text-slate-300">Luxury social networking with AI signal intelligence.</p>
      {error && <p className="rounded-lg bg-red-100 px-3 py-2 text-sm text-red-700 dark:bg-red-900/30 dark:text-red-300">{error}</p>}
      <form onSubmit={handleSubmit} className="grid gap-3">
        <input className="rounded-xl border border-white/20 bg-white/80 p-3 text-sm outline-none transition focus:border-indigo-400" placeholder="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <input className="rounded-xl border border-white/20 bg-white/80 p-3 text-sm outline-none transition focus:border-indigo-400" placeholder="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        <button className="rounded-xl bg-gradient-to-r from-indigo-500 to-purple-500 py-3 text-white transition hover:brightness-110" type="submit">{isSignup ? "Create account" : "Login"}</button>
      </form>
      <button className="rounded-xl border border-white/20 bg-white/20 p-3 text-sm" onClick={() => setIsSignup((value) => !value)}>{isSignup ? "Already have account? Sign in" : "Need an account? Sign up"}</button>
      <hr className="border-white/20" />
      <button className="rounded-xl bg-black/80 p-3 text-sm text-white hover:bg-black" onClick={handleProviderLogin}>Continue with Google</button>
    </div>
  );
}
