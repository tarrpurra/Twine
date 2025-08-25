import React from "react";

export default function Landing({ onLogin }) {
  return (
    <div className="min-h-screen relative overflow-hidden bg-gradient-to-br from-indigo-50 via-white to-purple-50">
      {/* Animated background elements */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-gradient-to-br from-blue-400/20 to-purple-400/20 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-gradient-to-br from-purple-400/20 to-pink-400/20 rounded-full blur-3xl animate-pulse delay-1000"></div>
        <div className="absolute top-1/3 left-1/3 w-60 h-60 bg-gradient-to-br from-indigo-400/10 to-blue-400/10 rounded-full blur-2xl animate-pulse delay-500"></div>
      </div>

      <div className="relative z-10 min-h-screen flex items-center justify-center p-6">
        <div className="w-full max-w-lg">
          {/* Main card */}
          <div className="bg-white/80 backdrop-blur-lg p-10 rounded-3xl shadow-2xl border border-white/50 text-center transform hover:scale-105 transition-all duration-300">
            {/* Logo/Icon */}
            <div className="mb-8 flex justify-center">
              <div className="w-20 h-20 bg-gradient-to-br from-blue-500 to-purple-600 rounded-2xl flex items-center justify-center shadow-lg">
                <span className="text-3xl text-white font-bold">T</span>
              </div>
            </div>

            {/* Title */}
            <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent mb-4">
              Welcome to Twine
            </h1>

            {/* Subtitle */}
            <p className="text-lg text-slate-600 mb-8 leading-relaxed">
              A decentralized social platform built on the 
              <span className="font-semibold text-blue-600"> Internet Computer</span>
            </p>

            {/* Features list */}
            <div className="mb-8 space-y-3">
              <div className="flex items-center justify-center gap-3 text-sm text-slate-600">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                <span>Decentralized & censorship-resistant</span>
              </div>
              <div className="flex items-center justify-center gap-3 text-sm text-slate-600">
                <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                <span>Own your data & identity</span>
              </div>
              <div className="flex items-center justify-center gap-3 text-sm text-slate-600">
                <div className="w-2 h-2 bg-purple-500 rounded-full"></div>
                <span>Connect with like-minded people</span>
              </div>
            </div>

            {/* Login button */}
            <button 
              onClick={onLogin}
              className="w-full group relative overflow-hidden bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-semibold py-4 px-8 rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1"
            >
              <span className="relative z-10 flex items-center justify-center gap-3">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-8.707l-3-3a1 1 0 00-1.414 1.414L10.586 9H7a1 1 0 100 2h3.586l-1.293 1.293a1 1 0 101.414 1.414l3-3a1 1 0 000-1.414z" clipRule="evenodd" />
                </svg>
                Sign in with Internet Identity
              </span>
              <div className="absolute inset-0 bg-gradient-to-r from-white/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
            </button>

            {/* Tagline */}
            <p className="mt-6 text-sm text-slate-500">
              Join the future of social networking ✨
            </p>
          </div>

          {/* Additional info */}
          <div className="mt-8 flex flex-col sm:flex-row gap-4 justify-center">
            <div className="bg-white/60 backdrop-blur-sm px-6 py-3 rounded-2xl border border-white/50 text-center">
              <div className="text-2xl mb-1">🔒</div>
              <div className="text-xs text-slate-600 font-medium">Secure</div>
            </div>
            <div className="bg-white/60 backdrop-blur-sm px-6 py-3 rounded-2xl border border-white/50 text-center">
              <div className="text-2xl mb-1">⚡</div>
              <div className="text-xs text-slate-600 font-medium">Fast</div>
            </div>
            <div className="bg-white/60 backdrop-blur-sm px-6 py-3 rounded-2xl border border-white/50 text-center">
              <div className="text-2xl mb-1">🌐</div>
              <div className="text-xs text-slate-600 font-medium">Decentralized</div>
            </div>
          </div>
        </div>
      </div>

      {/* Floating particles effect */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-20 left-20 w-2 h-2 bg-blue-400/30 rounded-full animate-bounce delay-0"></div>
        <div className="absolute top-40 right-32 w-1 h-1 bg-purple-400/40 rounded-full animate-bounce delay-200"></div>
        <div className="absolute bottom-32 left-40 w-1.5 h-1.5 bg-indigo-400/35 rounded-full animate-bounce delay-400"></div>
        <div className="absolute bottom-20 right-20 w-2 h-2 bg-pink-400/30 rounded-full animate-bounce delay-600"></div>
      </div>
    </div>
  );
}