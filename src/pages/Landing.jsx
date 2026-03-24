import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';

function Landing() {
  return (
    <div className="min-h-screen bg-background-dark flex flex-col items-center justify-center p-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center mb-12"
      >
        <div className="w-20 h-20 bg-primary rounded-2xl flex items-center justify-center mx-auto mb-6 liquid-glow">
          <span className="material-symbols-outlined text-white text-4xl">nutrition</span>
        </div>
        <h1 className="text-3xl font-bold text-white mb-2">NutriLens AI</h1>
        <p className="text-slate-400 text-sm">Your personal nutrition assistant</p>
      </motion.div>

      <div className="w-full max-w-xs space-y-3">
        <Link
          to="/dashboard"
          className="block w-full p-4 bg-primary/10 border border-primary/20 rounded-xl text-white font-semibold text-center hover:bg-primary/20 transition-colors"
        >
          Open App
        </Link>
        <Link
          to="/onboarding"
          className="block w-full p-4 bg-transparent border border-slate-700 rounded-xl text-slate-400 font-semibold text-center hover:border-slate-500 transition-colors"
        >
          New User? Get Started
        </Link>
      </div>

      <div className="absolute bottom-6 text-xs text-slate-600">
        v1.0.0
      </div>
    </div>
  );
}

export default Landing;
