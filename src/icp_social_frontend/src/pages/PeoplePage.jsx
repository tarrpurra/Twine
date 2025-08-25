import React, { useEffect, useMemo, useState } from "react";
import { Principal } from "@dfinity/principal";

export default function People({ actor }) {
  const [principalToFollow, setPrincipalToFollow] = useState("");
  const [isFollowing, setIsFollowing] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [preview, setPreview] = useState(null); // { handle, bio, principal } | null

  const [suggestions, setSuggestions] = useState([
    { handle: "Alice", principal: "aaaaa-aa", bio: "Blockchain enthusiast & developer" },
    { handle: "Bob", principal: "bbbbb-bb", bio: "DeFi researcher and writer" },
    { handle: "Carol", principal: "ccccc-cc", bio: "NFT artist and creator" },
  ]);

  const canFollow = useMemo(() => principalToFollow.trim().length > 0 && !isFollowing, [principalToFollow, isFollowing]);

  // Try to fetch a quick profile preview when the user types a Principal.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      setErrorMsg("");
      setPreview(null);
      const raw = principalToFollow.trim();
      if (!raw || !actor?.get_profile) return;
      try {
        const p = Principal.fromText(raw);
        const res = await actor.get_profile(p);
        if (cancelled) return;
        if (res && res.length && res[0]) {
          setPreview({
            handle: res[0].handle,
            bio: res[0].bio,
            principal: res[0].principal?.toText?.() ?? raw,
          });
        }
      } catch {
        // ignore invalid principal while typing
      }
    })();
    return () => { cancelled = true; };
  }, [principalToFollow, actor]);

  const followPrincipal = async () => {
    const raw = principalToFollow.trim();
    if (!raw) return;

    setIsFollowing(true);
    setErrorMsg("");
    try {
      // Convert to a real Principal so the candid layer has no ambiguity.
      const p = Principal.fromText(raw);
      await actor.follow(p);
      alert("Successfully followed user!");
      setPrincipalToFollow("");
      setPreview(null);
    } catch (e) {
      console.error(e);
      setErrorMsg("Invalid principal or follow failed. Double-check the Principal ID.");
    } finally {
      setIsFollowing(false);
    }
  };

  const followSuggestion = async (principalText) => {
    setPrincipalToFollow(principalText);
    setIsFollowing(true);
    setErrorMsg("");
    try {
      const p = Principal.fromText(principalText);
      await actor.follow(p);
      alert("Successfully followed user!");
      setPrincipalToFollow("");
      setPreview(null);
    } catch (e) {
      console.error(e);
      setErrorMsg("Follow failed for the suggested user.");
    } finally {
      setIsFollowing(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6 bg-gradient-to-br from-slate-50 to-purple-50 min-h-screen">
      <div className="space-y-8">
        {/* Header */}
        <div className="text-center">
          <h1 className="text-4xl font-bold text-slate-800 mb-2">Discover People</h1>
          <p className="text-slate-600">Connect with other users in the network</p>
        </div>

        {/* Manual Follow Section */}
        <div className="bg-white/80 backdrop-blur-sm p-8 rounded-2xl shadow-lg border border-white/50">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center">
              <span className="text-white text-2xl">🔍</span>
            </div>
            <div>
              <h2 className="text-2xl font-bold text-slate-800">Find by Principal ID</h2>
              <p className="text-slate-600">Enter a specific principal to follow</p>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                Principal ID
              </label>
              <div className="flex gap-3">
                <input
                  className="flex-1 border-2 border-slate-200 rounded-xl px-4 py-3 text-slate-800 placeholder-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 focus:outline-none transition-all duration-200 font-mono text-sm"
                  placeholder="aaaaa-aa… or full principal"
                  value={principalToFollow}
                  onChange={(e) => setPrincipalToFollow(e.target.value)}
                />
                <button
                  onClick={followPrincipal}
                  disabled={!canFollow}
                  className={`px-6 py-3 rounded-xl font-semibold transition-all duration-200 ${
                    !canFollow
                      ? "bg-slate-200 text-slate-500 cursor-not-allowed"
                      : "bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
                  }`}
                >
                  {isFollowing ? (
                    <span className="flex items-center gap-2">
                      <div className="w-4 h-4 border-2 border-slate-400 border-t-transparent rounded-full animate-spin"></div>
                      Following…
                    </span>
                  ) : (
                    "Follow"
                  )}
                </button>
              </div>
              {!!errorMsg && (
                <div className="mt-2 text-sm text-red-600">{errorMsg}</div>
              )}
            </div>

            {/* Live preview (if profile exists) */}
            {preview && (
              <div className="p-4 bg-amber-50 rounded-xl border border-amber-200">
                <div className="text-sm text-amber-800">
                  <div className="font-semibold">Profile Preview</div>
                  <div className="mt-1">
                    <div><span className="font-medium">Handle:</span> {preview.handle}</div>
                    <div className="text-slate-700"><span className="font-medium">Bio:</span> {preview.bio || "—"}</div>
                    <div className="mt-1 text-xs font-mono text-slate-600 break-all">
                      {preview.principal}
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="p-4 bg-blue-50 rounded-xl border border-blue-200">
              <div className="text-sm text-blue-700">
                <strong>Coming Soon:</strong> We’ll add a user directory here once the backend exposes user listing APIs.
              </div>
            </div>
          </div>
        </div>

        {/* Suggested People Section */}
        <div className="bg-white/80 backdrop-blur-sm p-8 rounded-2xl shadow-lg border border-white/50">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-600 rounded-full flex items-center justify-center">
              <span className="text-white text-2xl">✨</span>
            </div>
            <div>
              <h2 className="text-2xl font-bold text-slate-800">Suggested People</h2>
              <p className="text-slate-600">Popular users you might want to follow</p>
            </div>
          </div>

          <div className="grid gap-4">
            {suggestions.map((person, index) => (
              <div
                key={index}
                className="group bg-gradient-to-r from-white to-slate-50 border-2 border-slate-200 rounded-xl p-6 hover:border-purple-300 hover:shadow-lg transition-all duration-200"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <div className="w-10 h-10 bg-gradient-to-br from-purple-400 to-pink-500 rounded-full flex items-center justify-center">
                        <span className="text-white font-bold text-lg">
                          {person.handle.charAt(0).toUpperCase()}
                        </span>
                      </div>
                      <div>
                        <h3 className="text-lg font-bold text-slate-800">{person.handle}</h3>
                        <p className="text-sm text-slate-600">{person.bio}</p>
                      </div>
                    </div>
                    <div className="mt-3 p-2 bg-slate-100 rounded-lg">
                      <div className="text-xs text-slate-500 mb-1">Principal ID</div>
                      <div className="text-sm font-mono text-slate-700 break-all">
                        {person.principal}
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => followSuggestion(person.principal)}
                    disabled={isFollowing}
                    className={`ml-4 px-6 py-3 rounded-xl font-semibold transition-all duration-200 ${
                      isFollowing
                        ? "bg-slate-200 text-slate-500 cursor-not-allowed"
                        : "bg-gradient-to-r from-purple-500 to-pink-600 hover:from-purple-600 hover:to-pink-700 text-white shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 group-hover:scale-105"
                    }`}
                  >
                    {isFollowing ? "Following…" : "Follow"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Additional Info */}
        <div className="text-center">
          <div className="inline-flex items-center gap-2 px-6 py-3 bg-white/60 backdrop-blur-sm rounded-full border border-white/50">
            <span className="text-2xl">💡</span>
            <span className="text-slate-600">Tip: Following users helps you see their posts in your feed</span>
          </div>
        </div>
      </div>
    </div>
  );
}
