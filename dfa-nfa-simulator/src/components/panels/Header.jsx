import React from 'react';
import { motion } from 'framer-motion';
import { Activity } from 'lucide-react';
import useStore from '../../store/useStore';

const MODE_LABELS = {
  'nfa': 'NFA Designer',
  'string-test': 'String Tester',
  'nfa-to-dfa': 'NFA → DFA Conversion',
  'minimize': 'DFA Minimization',
};

const MODE_COLORS = {
  'nfa': '#00ffdd',
  'string-test': '#00ff88',
  'nfa-to-dfa': '#bf00ff',
  'minimize': '#ffaa00',
};

export default function Header() {
  const { mode, nfa } = useStore();
  const color = MODE_COLORS[mode] || '#00ffdd';

  return (
    <motion.header
      className="flex items-center justify-between px-4 py-2.5 border-b border-ink-700 flex-shrink-0"
      style={{ background: '#0a0a18' }}
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
    >
      {/* Logo */}
      <div className="flex items-center gap-2.5">
        <div
          className="w-7 h-7 rounded-lg flex items-center justify-center"
          style={{
            background: 'linear-gradient(135deg, #00ffdd22, #bf00ff22)',
            border: '1px solid #00ffdd44',
          }}
        >
          <Activity size={14} style={{ color: '#00ffdd' }} />
        </div>
        <div>
          <div className="text-sm font-display font-semibold text-ink-100 tracking-tight">
            AutomataLab
          </div>
          <div className="text-xs font-mono text-ink-500 leading-none">DFA/NFA Simulator</div>
        </div>
      </div>

      {/* Mode indicator */}
      <motion.div
        key={mode}
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="flex items-center gap-2"
      >
        <div
          className="w-1.5 h-1.5 rounded-full animate-pulse"
          style={{ background: color, boxShadow: `0 0 6px ${color}` }}
        />
        <span className="text-xs font-mono" style={{ color }}>
          {MODE_LABELS[mode] || mode}
        </span>
      </motion.div>

      {/* Stats */}
      <div className="flex items-center gap-4 text-xs font-mono text-ink-500">
        <span>
          <span className="text-ink-600">Q=</span>
          <span className="text-neon-cyan">{nfa.states?.length || 0}</span>
        </span>
        <span>
          <span className="text-ink-600">Σ=</span>
          <span className="text-purple-400">{(nfa.alphabet?.filter(a => a !== 'ε') || []).length}</span>
        </span>
        <span>
          <span className="text-ink-600">F=</span>
          <span className="text-amber-400">{nfa.finalStates?.length || 0}</span>
        </span>
      </div>
    </motion.header>
  );
}
