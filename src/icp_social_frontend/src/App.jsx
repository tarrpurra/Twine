import React, { Suspense } from "react";
import { Routes, Route, Navigate } from "react-router";
import { useICAuth } from "./hooks/useICAuth";
import NavBar from "./components/NavBar";

// You can keep direct imports, or switch to lazy imports below
import Landing from "./pages/LandingPage";
import Feed from "./pages/FeedPage";
import Profile from "./pages/ProfilePage";
import People from "./pages/PeoplePage";

// If you want lazy loading instead, uncomment:
// const Landing = React.lazy(() => import("./pages/Landing"));
// const Feed = React.lazy(() => import("./pages/Feed"));
// const Profile = React.lazy(() => import("./pages/Profile"));
// const People = React.lazy(() => import("./pages/People"));

export default function App() {
  const { identity, principalText, actor, login, logout } = useICAuth();

  // Not logged in → show landing
  if (!identity || !actor) {
    return <Landing onLogin={login} />;
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <NavBar onLogout={logout} />
      <main className="max-w-3xl mx-auto px-4 py-6">
        <Suspense fallback={<div className="text-center text-slate-500">Loading…</div>}>
          <Routes>
            <Route path="/" element={<Feed actor={actor} principalText={principalText} />} />
            <Route path="/feed" element={<Feed actor={actor} principalText={principalText} />} />
            <Route path="/profile" element={<Profile actor={actor} principalText={principalText} />} />
            <Route path="/people" element={<People actor={actor} />} />
            {/* Unknown routes → Home */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </main>
    </div>
  );
}
