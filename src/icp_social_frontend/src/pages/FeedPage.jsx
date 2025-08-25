import React, { useCallback, useEffect, useState } from "react";
import { 
  withErrorHandling, 
  handleResult, 
  PostUtils, 
  getRelativeTime, 
  principalToString 
} from "../ic/social.js"; // Adjust path as needed

export default function Feed({ actor, principalText }) {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [text, setText] = useState("");
  const [claiming, setClaiming] = useState(false);
  const [posting, setPosting] = useState(false);
  const [likingPosts, setLikingPosts] = useState(new Set());
  const [refreshing, setRefreshing] = useState(false);
  const [lastRefresh, setLastRefresh] = useState(Date.now());

  const fetchTimeline = useCallback(async () => {
    if (!actor) return;
    setLoading(true);
    try {
      const res = await withErrorHandling(
        () => actor.get_timeline([], 50),
        "Fetching timeline"
      );
      
      // Format posts with proper timestamps and data
      const formattedPosts = (res || []).map(post => ({
        ...post,
        formattedTime: getRelativeTime(post.created_at),
        authorString: principalToString(post.author),
        likeCount: Number(post.like_count),
        postId: Number(post.id)
      }));
      
      setPosts(formattedPosts);
      setLastRefresh(Date.now());
    } catch (error) {
      console.error("Failed to fetch timeline:", error);
      // Don't show alert for timeline fetch failures, just log
    } finally {
      setLoading(false);
    }
  }, [actor]);

  const refreshFeed = useCallback(async () => {
    if (!actor || refreshing) return;
    setRefreshing(true);
    try {
      await fetchTimeline();
    } finally {
      setRefreshing(false);
    }
  }, [actor, fetchTimeline, refreshing]);

  useEffect(() => { 
    fetchTimeline(); 
  }, [fetchTimeline]);

  // Auto-refresh feed every 30 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      if (actor && !loading && !refreshing) {
        refreshFeed();
      }
    }, 30000);

    return () => clearInterval(interval);
  }, [actor, loading, refreshing, refreshFeed]);

  const submitPost = async () => {
    if (!text.trim() || posting) return;
    
    // Validate post text
    const validation = PostUtils.validatePostText(text);
    if (!validation.valid) {
      alert(validation.error);
      return;
    }
    
    setPosting(true);
    try {
      const postId = await withErrorHandling(
        () => actor.create_post(text.trim()),
        "Creating post"
      );
      
      setText("");
      console.log("Created post with ID:", postId);
      
      // Refresh timeline to show new post
      await fetchTimeline();
      
      // Show success message
      const successMessage = document.createElement('div');
      successMessage.textContent = 'Post created successfully!';
      successMessage.className = 'fixed top-4 right-4 bg-green-100 border border-green-300 text-green-800 px-4 py-2 rounded-lg shadow-lg z-50';
      document.body.appendChild(successMessage);
      setTimeout(() => successMessage.remove(), 3000);
      
    } catch (error) {
      alert(`Failed to create post: ${error.message}`);
    } finally {
      setPosting(false);
    }
  };

  const like = async (postId) => {
    const numericId = Number(postId);
    if (likingPosts.has(numericId)) return;
    
    setLikingPosts(prev => new Set([...prev, numericId]));
    try {
      await withErrorHandling(
        () => actor.like(postId),
        "Liking post"
      );
      
      // Optimistic update - increment like count immediately
      setPosts(prevPosts => 
        prevPosts.map(post => 
          post.postId === numericId 
            ? { ...post, likeCount: post.likeCount + 1 }
            : post
        )
      );
      
      // Refresh timeline to get accurate data
      setTimeout(() => fetchTimeline(), 1000);
      
    } catch (error) {
      alert(`Failed to like post: ${error.message}`);
      
      // Revert optimistic update on error
      setPosts(prevPosts => 
        prevPosts.map(post => 
          post.postId === numericId 
            ? { ...post, likeCount: Math.max(0, post.likeCount - 1) }
            : post
        )
      );
    } finally {
      setLikingPosts(prev => {
        const newSet = new Set(prev);
        newSet.delete(numericId);
        return newSet;
      });
    }
  };

  const claim = async () => {
    setClaiming(true);
    try {
      const result = await withErrorHandling(
        () => actor.claim_rewards(),
        "Claiming rewards"
      );
      
      const { success, data, error } = handleResult(result);
      
      if (success) {
        alert(`Rewards claimed successfully! Block index: ${data}`);
      } else {
        alert(`Failed to claim rewards: ${error}`);
      }
    } catch (error) {
      alert(`Network error while claiming rewards: ${error.message}`);
    } finally { 
      setClaiming(false); 
    }
  };

  const formatPrincipal = (principal) => {
    const principalStr = principalToString(principal);
    if (principalStr.length > 12) {
      return `${principalStr.slice(0, 6)}...${principalStr.slice(-6)}`;
    }
    return principalStr;
  };

  const handleTextChange = (e) => {
    const newText = e.target.value;
    if (newText.length <= 280) {
      setText(newText);
    }
  };

  const getCharacterCountColor = () => {
    const length = text.length;
    if (length > 260) return "text-red-600";
    if (length > 240) return "text-orange-600";
    return "text-slate-500";
  };

  return (
    <div className="max-w-4xl mx-auto p-6 bg-gradient-to-br from-slate-50 to-blue-50 min-h-screen">
      <div className="space-y-6">
        {/* Header */}
        <div className="bg-white/80 backdrop-blur-sm p-6 rounded-2xl shadow-lg border border-white/50">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center">
                <span className="text-white font-bold">🏠</span>
              </div>
              <div>
                <h1 className="text-2xl font-bold text-slate-800">Feed</h1>
                <div className="text-sm text-slate-600">
                  Signed in as <span className="font-mono bg-slate-100 px-2 py-1 rounded">{formatPrincipal(principalText)}</span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <button 
                onClick={refreshFeed}
                disabled={refreshing || loading}
                className={`px-4 py-2 rounded-xl font-medium transition-all duration-200 ${
                  refreshing || loading
                    ? "bg-slate-200 text-slate-500 cursor-not-allowed"
                    : "bg-blue-100 hover:bg-blue-200 text-blue-700 border border-blue-200"
                }`}
              >
                {refreshing ? (
                  <span className="flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
                    Refreshing...
                  </span>
                ) : (
                  <span className="flex items-center gap-2">
                    🔄 Refresh
                  </span>
                )}
              </button>
              <button 
                onClick={claim} 
                disabled={claiming}
                className={`px-6 py-3 rounded-xl font-semibold transition-all duration-200 ${
                  claiming 
                    ? "bg-slate-200 text-slate-500 cursor-not-allowed"
                    : "bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
                }`}
              >
                {claiming ? (
                  <span className="flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-slate-400 border-t-transparent rounded-full animate-spin"></div>
                    Claiming...
                  </span>
                ) : (
                  <span className="flex items-center gap-2">
                    💎 Claim Rewards
                  </span>
                )}
              </button>
            </div>
          </div>
          {lastRefresh && (
            <div className="mt-2 text-xs text-slate-500">
              Last updated: {new Date(lastRefresh).toLocaleTimeString()}
            </div>
          )}
        </div>

        {/* Create Post */}
        <div className="bg-white/80 backdrop-blur-sm p-6 rounded-2xl shadow-lg border border-white/50">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-600 rounded-full flex items-center justify-center flex-shrink-0">
              <span className="text-white font-bold text-lg">
                {principalText.charAt(0).toUpperCase()}
              </span>
            </div>
            <div className="flex-1 space-y-4">
              <textarea
                className="w-full border-2 border-slate-200 rounded-xl px-4 py-3 text-slate-800 placeholder-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 focus:outline-none transition-all duration-200 resize-none"
                rows={3}
                placeholder="What's on your mind?"
                value={text}
                onChange={handleTextChange}
              />
              <div className="flex items-center justify-between">
                <div className={`text-sm font-medium ${getCharacterCountColor()}`}>
                  {text.length}/280 characters
                </div>
                <div className="flex items-center gap-3">
                  {text.length > 0 && (
                    <button 
                      onClick={() => setText("")}
                      className="text-sm text-slate-500 hover:text-slate-700 underline"
                    >
                      Clear
                    </button>
                  )}
                  <button 
                    onClick={submitPost} 
                    disabled={!text.trim() || posting || text.length > 280}
                    className={`px-6 py-2 rounded-xl font-semibold transition-all duration-200 ${
                      !text.trim() || posting || text.length > 280
                        ? "bg-slate-200 text-slate-500 cursor-not-allowed"
                        : "bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
                    }`}
                  >
                    {posting ? (
                      <span className="flex items-center gap-2">
                        <div className="w-4 h-4 border-2 border-slate-400 border-t-transparent rounded-full animate-spin"></div>
                        Posting...
                      </span>
                    ) : (
                      "Post"
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Feed */}
        {loading && posts.length === 0 ? (
          <div className="bg-white/80 backdrop-blur-sm p-12 rounded-2xl shadow-lg border border-white/50 text-center">
            <div className="flex items-center justify-center gap-3">
              <div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
              <span className="text-slate-600 font-medium">Loading your feed...</span>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {posts.map((post) => (
              <div key={post.postId} className="bg-white/80 backdrop-blur-sm p-6 rounded-2xl shadow-lg border border-white/50 hover:shadow-xl transition-all duration-200">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-full flex items-center justify-center flex-shrink-0">
                    <span className="text-white font-bold text-lg">
                      {post.authorString.charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-3">
                      <div className="font-mono text-sm bg-slate-100 px-2 py-1 rounded text-slate-700">
                        {formatPrincipal(post.author)}
                      </div>
                      <div className="text-sm text-slate-500">•</div>
                      <div className="text-sm text-slate-500">{post.formattedTime}</div>
                    </div>
                    <div className="text-slate-800 whitespace-pre-wrap leading-relaxed mb-4">
                      {post.text}
                    </div>
                    <div className="flex items-center gap-4">
                      <button 
                        onClick={() => like(post.id)}
                        disabled={likingPosts.has(post.postId)}
                        className={`flex items-center gap-2 px-4 py-2 rounded-xl font-medium transition-all duration-200 ${
                          likingPosts.has(post.postId)
                            ? "bg-slate-200 text-slate-500 cursor-not-allowed"
                            : "bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 hover:border-red-300 hover:scale-105"
                        }`}
                      >
                        {likingPosts.has(post.postId) ? (
                          <>
                            <div className="w-4 h-4 border-2 border-slate-400 border-t-transparent rounded-full animate-spin"></div>
                            Liking...
                          </>
                        ) : (
                          <>
                            <span className="text-lg">❤️</span>
                            <span>{post.likeCount}</span>
                          </>
                        )}
                      </button>
                      <button className="flex items-center gap-2 px-4 py-2 rounded-xl font-medium bg-blue-50 hover:bg-blue-100 text-blue-600 border border-blue-200 hover:border-blue-300 transition-all duration-200 hover:scale-105">
                        <span className="text-lg">💬</span>
                        <span>Reply</span>
                      </button>
                      <button className="flex items-center gap-2 px-4 py-2 rounded-xl font-medium bg-green-50 hover:bg-green-100 text-green-600 border border-green-200 hover:border-green-300 transition-all duration-200 hover:scale-105">
                        <span className="text-lg">🔄</span>
                        <span>Share</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
            {!posts.length && !loading && (
              <div className="bg-white/80 backdrop-blur-sm p-12 rounded-2xl shadow-lg border border-white/50 text-center">
                <div className="text-6xl mb-4">📝</div>
                <h3 className="text-xl font-semibold text-slate-700 mb-2">No posts yet</h3>
                <p className="text-slate-500">Be the first to share something with the community!</p>
                <button 
                  onClick={refreshFeed}
                  className="mt-4 px-4 py-2 bg-blue-100 hover:bg-blue-200 text-blue-700 rounded-xl font-medium transition-all duration-200"
                >
                  Refresh Feed
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}