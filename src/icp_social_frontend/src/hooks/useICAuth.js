import { useCallback, useEffect, useState } from "react";
import { HttpAgent } from "@dfinity/agent";
import { AuthClient } from "@dfinity/auth-client";
import { createSocialActor } from "../ic/social";

// Use environment variable or default to localhost (not 127.0.0.1)
const AGENT_HOST = import.meta.env.VITE_IC_HOST || "http://localhost:4943";
const II_HOST = import.meta.env.VITE_INTERNET_IDENTITY_HOST || "https://identity.ic0.app";

export function useICAuth() {
  const [authClient, setAuthClient] = useState(null);
  const [identity, setIdentity] = useState(null);
  const [principalText, setPrincipalText] = useState("");
  const [actor, setActor] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // Helper function to create actor
  const createActorFromIdentity = useCallback(async (id) => {
    try {
      console.log("Creating actor with host:", AGENT_HOST);
      const agent = new HttpAgent({ host: AGENT_HOST, identity: id });
      if (AGENT_HOST) {
        await agent.fetchRootKey();
      }
      return await createSocialActor(agent);
    } catch (err) {
      console.error("Failed to create actor:", err);
      throw err;
    }
  }, []);

  // Initialize auth client and check existing authentication
  useEffect(() => {
    let isMounted = true;

    (async () => {
      try {
        setError(null);
        const client = await AuthClient.create({
          idleOptions: {
            // Auto-logout after 8 hours of inactivity
            idleTimeout: 1000 * 60 * 60 * 8,
            onIdle: () => {
              if (isMounted) logout();
            },
          },
        });

        if (!isMounted) return;
        setAuthClient(client);

        if (await client.isAuthenticated()) {
          const id = client.getIdentity();
          const principal = id.getPrincipal().toText();
          const socialActor = await createActorFromIdentity(id);

          if (isMounted) {
            setIdentity(id);
            setPrincipalText(principal);
            setActor(socialActor);
          }
        }
      } catch (err) {
        console.error("Auth initialization failed:", err);
        if (isMounted) {
          setError(err.message);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    })();

    return () => {
      isMounted = false;
    };
  }, [createActorFromIdentity]);

  const login = useCallback(async () => {
    if (!authClient) {
      throw new Error("Auth client not initialized");
    }

    try {
      setError(null);
      setIsLoading(true);

      await authClient.login({
        identityProvider: II_HOST,
        // Optional: Set max time to live (7 days)
        maxTimeToLive: BigInt(7 * 24 * 60 * 60 * 1000 * 1000 * 1000),
        onSuccess: async () => {
          try {
            const id = authClient.getIdentity();
            const principal = id.getPrincipal().toText();
            const socialActor = await createActorFromIdentity(id);

            setIdentity(id);
            setPrincipalText(principal);
            setActor(socialActor);
          } catch (err) {
            console.error("Post-login setup failed:", err);
            setError(err.message);
            // Cleanup on failure
            await authClient.logout();
          }
        },
        onError: (err) => {
          console.error("Login failed:", err);
          setError(err);
        },
      });
    } catch (err) {
      console.error("Login error:", err);
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  }, [authClient, createActorFromIdentity]);

  const logout = useCallback(async () => {
    try {
      setError(null);
      await authClient?.logout();
    } catch (err) {
      console.error("Logout failed:", err);
      setError(err.message);
    } finally {
      // Always clear state regardless of logout success/failure
      setIdentity(null);
      setPrincipalText("");
      setActor(null);
    }
  }, [authClient]);

  const isAuthenticated = Boolean(identity && principalText && actor);

  return {
    // State
    identity,
    principalText,
    actor,
    isLoading,
    error,
    isAuthenticated,
    
    // Actions
    login,
    logout,
    
    // Utils
    clearError: () => setError(null),
    
    // Debug info
    agentHost: AGENT_HOST,
  };
}