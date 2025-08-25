import React from "react";
import { Actor } from "@dfinity/agent";
import { Principal } from "@dfinity/principal";
// Use both idl + canisterId from dfx-generated declarations
import {
  idlFactory,
  canisterId as DECLARATIONS_CANISTER_ID,
  canisterId,
} from "../../../declarations/icp_social_backend";

/* ----------------------------
   Canister ID (env or fallback)
   ---------------------------- */
const ENV_CANISTER_ID =
  import.meta.env?.VITE_SOCIAL_CANISTER_ID ||
  import.meta.env?.CANISTER_ID_ICP_SOCIAL_BACKEND ||
  // CRA-style vars (if any)
  import.meta.env?.REACT_APP_SOCIAL_CANISTER_ID ||
  "u6s2n-gx777-77774-qaaba-cai";

export const SOCIAL_CANISTER_ID = ENV_CANISTER_ID || DECLARATIONS_CANISTER_ID;

/* ----------------------------
   Actor factories
   ---------------------------- */
export async function createSocialActor(agent) {
  if (!agent) throw new Error("Agent is required to create social actor");
  console.log(canisterId)

  return Actor.createActor(idlFactory, {
    agent,
    canisterId: SOCIAL_CANISTER_ID,
  });
}

export async function createAnonymousSocialActor(agent) {
  if (!agent) throw new Error("Agent is required to create anonymous social actor");

  return Actor.createActor(idlFactory, {
    agent,
    canisterId: SOCIAL_CANISTER_ID,
  });
}

/* ----------------------------
   Validation & health
   ---------------------------- */
export function validateSocialActor(actor) {
  const requiredMethods = [
    "create_post",
    "follow",
    "unfollow",
    "get_followers",
    "get_following",
    "get_post",
    "get_profile",
    "get_timeline",
    "like",
    "register_user",
    "claim_rewards",
    // optional:
    // "get_pending_rewards",
  ];

  const missing = requiredMethods.filter((m) => typeof actor?.[m] !== "function");
  if (missing.length > 0) {
    console.warn(`Actor is missing methods: ${missing.join(", ")}`);
    return false;
  }
  return true;
}

export async function checkCanisterHealth(actor) {
  try {
    // Optional<nat64> is encoded as [] (none) in candid-js
    await actor.get_timeline([], 1);
    return true;
  } catch (error) {
    console.warn("Canister health check failed:", error);
    return false;
  }
}

/* ----------------------------
   Helpers
   ---------------------------- */
export function principalToString(principal) {
  if (typeof principal === "string") return principal;
  if (principal && typeof principal.toText === "function") return principal.toText();
  if (principal && typeof principal.toString === "function") return principal.toString();
  return String(principal);
}

export function stringToPrincipal(principalText) {
  if (typeof principalText === "string") {
    return Principal.fromText(principalText);
  }
  return principalText;
}

export function formatTimestamp(timestamp) {
  try {
    const ms =
      typeof timestamp === "bigint"
        ? Number(timestamp / BigInt(1_000_000))
        : Number(timestamp);
    return new Date(ms).toLocaleString();
  } catch {
    return "Unknown time";
  }
}

export function getRelativeTime(timestamp) {
  try {
    const ms =
      typeof timestamp === "bigint"
        ? Number(timestamp / BigInt(1_000_000))
        : Number(timestamp);
    const diff = Date.now() - ms;
    const seconds = Math.floor(diff / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (days > 0) return `${days}d ago`;
    if (hours > 0) return `${hours}h ago`;
    if (minutes > 0) return `${minutes}m ago`;
    return `${seconds}s ago`;
  } catch {
    return "Unknown time";
  }
}

/* ----------------------------
   Hook: useSocialActor(agent)
   ---------------------------- */
export function useSocialActor(agent) {
  const [actor, setActor] = React.useState(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState(null);

  React.useEffect(() => {
    let cancelled = false;

    async function init() {
      if (!agent) {
        setLoading(false);
        return;
      }
      try {
        setLoading(true);
        setError(null);

        const newActor = await createSocialActor(agent);

        if (!validateSocialActor(newActor)) {
          throw new Error("Actor is missing required methods");
        }

        // Non-fatal check
        await checkCanisterHealth(newActor);

        if (!cancelled) setActor(newActor);
      } catch (err) {
        console.error("Failed to initialize social actor:", err);
        if (!cancelled) setError(err?.message || String(err));
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    init();
    return () => {
      cancelled = true;
    };
  }, [agent]);

  const retry = React.useCallback(() => {
    if (agent) {
      setError(null);
      setLoading(true);
      setActor(null);
    }
  }, [agent]);

  return { actor, loading, error, retry };
}

/* ----------------------------
   Error & Result helpers
   ---------------------------- */
export async function withErrorHandling(operation, errorContext = "Actor operation") {
  try {
    return await operation();
  } catch (error) {
    console.error(`${errorContext} failed:`, error);
    const enhanced = new Error(`${errorContext}: ${error?.message || error}`);
    enhanced.originalError = error;
    enhanced.context = errorContext;
    throw enhanced;
  }
}

export function handleResult(result) {
  if (!result) return { success: false, error: "No result received" };
  if ("Ok" in result) return { success: true, data: result.Ok };
  if ("Err" in result) return { success: false, error: result.Err };
  return { success: false, error: "Invalid result format" };
}

/* ----------------------------
   Post & User utilities
   ---------------------------- */
export const PostUtils = {
  validatePostText: (text) => {
    if (!text || typeof text !== "string") {
      return { valid: false, error: "Post text is required" };
    }
    const trimmed = text.trim();
    if (trimmed.length === 0) return { valid: false, error: "Post cannot be empty" };
    if (trimmed.length > 280) return { valid: false, error: "Post cannot exceed 280 characters" };
    return { valid: true };
  },

  formatPost: (post) => ({
    id: post.id,
    text: post.text,
    likeCount: Number(post.like_count),
    author: principalToString(post.author),
    createdAt: formatTimestamp(post.created_at),
    relativeTime: getRelativeTime(post.created_at),
    rawTimestamp: post.created_at,
  }),
};

export const UserUtils = {
  validateUserData: (handle, bio) => {
    if (!handle || typeof handle !== "string") {
      return { valid: false, error: "Handle is required" };
    }
    const trimmedHandle = handle.trim();
    if (trimmedHandle.length === 0) {
      return { valid: false, error: "Handle cannot be empty" };
    }
    if (trimmedHandle.length > 50) {
      return { valid: false, error: "Handle cannot exceed 50 characters" };
    }
    if (bio && bio.length > 500) {
      return { valid: false, error: "Bio cannot exceed 500 characters" };
    }
    return { valid: true };
  },

  formatUser: (user) => ({
    handle: user.handle,
    bio: user.bio,
    principal: principalToString(user.principal),
    createdAt: formatTimestamp(user.created_at),
    joinDate: getRelativeTime(user.created_at),
    rawTimestamp: user.created_at,
  }),
};

/* ----------------------------
   Default export (back-compat)
   ---------------------------- */
export default createSocialActor;
