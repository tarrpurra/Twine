import React from "react";
import { Link, useLocation } from "react-router";

export default function NavBar({ onLogout }) {
  const { pathname } = useLocation();

  const tab = (to, label, icon) => (
    <Link
      to={to}
      className={`group relative px-4 py-2 rounded-xl font-medium text-sm transition-all duration-200 flex items-center gap-2 ${
        pathname === to 
          ? "bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-lg transform -translate-y-0.5" 
          : "text-slate-700 hover:text-slate-900 hover:bg-white/80 hover:shadow-md hover:-translate-y-0.5"
      }`}
    >
      <span className="text-lg">{icon}</span>
      <span>{label}</span>
      {pathname === to && (
        <div className="absolute -bottom-1 left-1/2 transform -translate-x-1/2 w-1 h-1 bg-white rounded-full"></div>
      )}
    </Link>
  );

  return (
    <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-lg border-b border-white/50 shadow-lg">
      <div className="max-w-6xl mx-auto px-6 py-4">
        <div className="flex items-center justify-between">
          {/* Logo */}
          <Link 
            to="/" 
            className="flex items-center gap-3 group"
          >
            <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-purple-600 rounded-xl flex items-center justify-center shadow-lg group-hover:shadow-xl transition-all duration-200 group-hover:scale-105">
              <span className="text-white font-bold text-lg">T</span>
            </div>
            <span className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              Twine
            </span>
          </Link>

          {/* Navigation */}
          <nav className="hidden md:flex items-center gap-2 bg-slate-100/80 backdrop-blur-sm p-2 rounded-2xl border border-slate-200/50">
            {tab("/feed", "Home", "🏠")}
            {tab("/people", "Discover", "👥")}
            {tab("/profile", "Profile", "👤")}
          </nav>

          {/* Mobile Navigation */}
          <nav className="flex md:hidden items-center gap-1 bg-slate-100/80 backdrop-blur-sm p-1 rounded-xl">
            {tab("/feed", "", "🏠")}
            {tab("/people", "", "👥")}
            {tab("/profile", "", "👤")}
          </nav>

          {/* Logout Button */}
          <div className="flex items-center">
            <button 
              onClick={onLogout}
              className="group px-4 py-2 rounded-xl font-medium text-sm text-slate-600 hover:text-red-600 hover:bg-red-50 border border-transparent hover:border-red-200 transition-all duration-200 flex items-center gap-2"
            >
              <span className="text-lg group-hover:animate-pulse">🚪</span>
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>

        {/* Mobile Navigation Labels */}
        <div className="md:hidden mt-3 flex justify-center">
          <div className="text-xs text-slate-500 font-medium">
            {pathname === "/feed" && "Home"}
            {pathname === "/people" && "Discover People"}
            {pathname === "/profile" && "My Profile"}
          </div>
        </div>
      </div>

      {/* Gradient border effect */}
      <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-blue-500/20 to-transparent"></div>
    </header>
  );
}