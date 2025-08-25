import React, { useEffect, useMemo, useState } from "react";
import { Principal } from "@dfinity/principal";

export default function Profile({ actor, principalText }) {
  const [handle, setHandle] = useState("");
  const [bio, setBio] = useState("");
  const [pending, setPending] = useState(0);
  const [followers, setFollowers] = useState([]);
  const [following, setFollowing] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Derive Principal from the string prop (no peeking into actor internals)
  const myPrincipal = useMemo(() => {
    try {
      return principalText ? Principal.fromText(principalText) : null;
    } catch {
      return null;
    }
  }, [principalText]);

  const refresh = async () => {
    if (!actor || !myPrincipal) return;
    setLoading(true);
    try {
      // Profile
      const profileOpt = await actor.get_profile(myPrincipal);
      if (profileOpt && profileOpt.length && profileOpt[0]) {
        setHandle(profileOpt[0].handle);
        setBio(profileOpt[0].bio);
      } else {
        setHandle("");
        setBio("");
      }

      // Pending rewards (optional)
      if (typeof actor.get_pending_rewards === "function") {
        const r = await actor.get_pending_rewards();
        setPending(Number(r));
      }

      // Followers/Following (optional)
      if (typeof actor.get_followers === "function") {
        const fwers = await actor.get_followers(myPrincipal);
        setFollowers(fwers || []);
      }
      if (typeof actor.get_following === "function") {
        const fwing = await actor.get_following(myPrincipal);
        setFollowing(fwing || []);
      }
    } catch (e) {
      console.error("Profile refresh failed:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [actor, myPrincipal]);

  const save = async () => {
    if (!actor) return;
    setSaving(true);
    try {
      await actor.register_user(handle.trim(), bio.trim());
      await refresh();
      alert("Profile saved");
    } catch (e) {
      console.error(e);
      alert("Failed to save profile");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6 bg-gradient-to-br from-slate-50 to-blue-50 min-h-screen">
      <div className="space-y-8">
        {/* Header Section */}
        <div className="bg-white/80 backdrop-blur-sm p-6 rounded-2xl shadow-lg border border-white/50">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <h1 className="text-3xl font-bold text-slate-800 mb-2">My Profile</h1>
              <div className="space-y-2">
                <div className="text-sm font-medium text-slate-600 uppercase tracking-wide">Principal ID</div>
                <div className="font-mono text-sm bg-slate-100 p-3 rounded-lg border break-all text-slate-700">
                  {principalText}
                </div>
              </div>
            </div>
            <button
              onClick={refresh}
              className={`px-6 py-3 rounded-xl font-medium transition-all duration-200 ${
                loading
                  ? "bg-slate-200 text-slate-500 cursor-not-allowed"
                  : "bg-blue-600 hover:bg-blue-700 text-white shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
              }`}
              disabled={loading}
            >
              {loading ? (
                <span className="flex items-center gap-2">
                  <div className="w-4 h-4 border-2 border-slate-400 border-t-transparent rounded-full animate-spin"></div>
                  Loading…
                </span>
              ) : (
                "Refresh"
              )}
            </button>
          </div>
        </div>

        {/* Profile Edit Section */}
        <div className="bg-white/80 backdrop-blur-sm p-8 rounded-2xl shadow-lg border border-white/50">
          <h2 className="text-2xl font-bold text-slate-800 mb-6">Profile Information</h2>
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                Display Name
              </label>
              <input
                className="w-full border-2 border-slate-200 rounded-xl px-4 py-3 text-slate-800 placeholder-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 focus:outline-none transition-all duration-200"
                value={handle}
                onChange={(e) => setHandle(e.target.value)}
                placeholder="Enter your display name"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                Bio
              </label>
              <textarea
                className="w-full border-2 border-slate-200 rounded-xl px-4 py-3 text-slate-800 placeholder-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 focus:outline-none transition-all duration-200 resize-none"
                rows={4}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Tell us about yourself..."
              />
            </div>
            <div className="flex justify-end">
              <button
                onClick={save}
                className={`px-8 py-3 rounded-xl font-semibold transition-all duration-200 ${
                  saving
                    ? "bg-slate-200 text-slate-500 cursor-not-allowed"
                    : "bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
                }`}
                disabled={saving}
              >
                {saving ? (
                  <span className="flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-slate-400 border-t-transparent rounded-full animate-spin"></div>
                    Saving…
                  </span>
                ) : (
                  "Save Profile"
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Rewards */}
          <div className="bg-gradient-to-br from-yellow-50 to-orange-50 p-6 rounded-2xl shadow-lg border border-yellow-200/50">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-full flex items-center justify-center">
                <span className="text-white text-xl">💰</span>
              </div>
              <h3 className="text-xl font-bold text-slate-800">Rewards</h3>
            </div>
            <div className="space-y-3">
              <div className="text-sm text-slate-600">Pending tokens from posts & likes</div>
              <div className="text-3xl font-bold text-orange-600 font-mono">
                {pending.toLocaleString()}
              </div>
            </div>
            {typeof actor?.get_pending_rewards !== "function" && (
              <div className="mt-4 p-3 bg-amber-100 rounded-lg border border-amber-200">
                <div className="text-xs text-amber-700">
                  <strong>Backend Enhancement:</strong> Add{" "}
                  <code className="bg-amber-200 px-1 rounded">get_pending_rewards : () → (nat) query</code>{" "}
                  to show this value.
                </div>
              </div>
            )}
          </div>

          {/* Following */}
          <div className="bg-gradient-to-br from-blue-50 to-indigo-50 p-6 rounded-2xl shadow-lg border border-blue-200/50">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-400 to-indigo-500 rounded-full flex items-center justify-center">
                <span className="text-white text-xl">👥</span>
              </div>
              <h3 className="text-xl font-bold text-slate-800">Following</h3>
            </div>
            {typeof actor?.get_following === "function" ? (
              <div className="space-y-3">
                <div className="text-3xl font-bold text-blue-600">{following?.length || 0}</div>
                <div className="max-h-32 overflow-y-auto space-y-2">
                  {(following || []).map((p, i) => (
                    <div key={i} className="bg-white/50 p-2 rounded-lg">
                      <div className="text-xs font-mono break-all text-slate-600">
                        {typeof p?.toText === "function" ? p.toText() : String(p)}
                      </div>
                    </div>
                  ))}
                  {!following?.length && (
                    <div className="text-sm text-slate-500 italic">Not following anyone yet</div>
                  )}
                </div>
              </div>
            ) : (
              <div className="p-3 bg-blue-100 rounded-lg border border-blue-200">
                <div className="text-xs text-blue-700">
                  <strong>Backend Enhancement:</strong> Add{" "}
                  <code className="bg-blue-200 px-1 rounded">get_following</code>.
                </div>
              </div>
            )}
          </div>

          {/* Followers */}
          <div className="bg-gradient-to-br from-purple-50 to-pink-50 p-6 rounded-2xl shadow-lg border border-purple-200/50">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-gradient-to-br from-purple-400 to-pink-500 rounded-full flex items-center justify-center">
                <span className="text-white text-xl">❤️</span>
              </div>
              <h3 className="text-xl font-bold text-slate-800">Followers</h3>
            </div>
            {typeof actor?.get_followers === "function" ? (
              <div className="space-y-3">
                <div className="text-3xl font-bold text-purple-600">{followers?.length || 0}</div>
                <div className="max-h-32 overflow-y-auto space-y-2">
                  {(followers || []).map((p, i) => (
                    <div key={i} className="bg-white/50 p-2 rounded-lg">
                      <div className="text-xs font-mono break-all text-slate-600">
                        {typeof p?.toText === "function" ? p.toText() : String(p)}
                      </div>
                    </div>
                  ))}
                  {!followers?.length && (
                    <div className="text-sm text-slate-500 italic">No followers yet</div>
                  )}
                </div>
              </div>
            ) : (
              <div className="p-3 bg-purple-100 rounded-lg border border-purple-200">
                <div className="text-xs text-purple-700">
                  <strong>Backend Enhancement:</strong> Add{" "}
                  <code className="bg-purple-200 px-1 rounded">get_followers</code>.
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
