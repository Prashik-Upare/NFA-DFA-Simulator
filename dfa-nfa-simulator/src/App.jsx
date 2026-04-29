import React from 'react';
import { motion } from 'framer-motion';
import Header from './components/panels/Header';
import LeftPanel from './components/panels/LeftPanel';
import CenterPanel from './components/panels/CenterPanel';
import RightPanel from './components/panels/RightPanel';

/**
 * Root application layout.
 * Three-column dashboard: Left (NFA Designer) | Center (Graph) | Right (Steps)
 */
export default function App() {
  return (
    <div className="flex flex-col w-full h-full bg-ink-950 text-ink-100 overflow-hidden">
      {/* Top header bar */}
      <Header />

      {/* Main three-column layout */}
      <div className="flex flex-1 overflow-hidden">

        {/* Left Panel — NFA Designer */}
        <motion.aside
          initial={{ x: -20, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ delay: 0.1 }}
          className="w-64 flex-shrink-0 border-r border-ink-700 overflow-hidden"
          style={{ background: '#0a0a18' }}
        >
          <LeftPanel />
        </motion.aside>

        {/* Center — Graph Visualization */}
        <motion.main
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="flex-1 overflow-hidden"
          style={{ background: '#05050f' }}
        >
          <CenterPanel />
        </motion.main>

        {/* Right Panel — Steps + Info */}
        <motion.aside
          initial={{ x: 20, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ delay: 0.1 }}
          className="w-64 flex-shrink-0 border-l border-ink-700 overflow-hidden"
          style={{ background: '#0a0a18' }}
        >
          <RightPanel />
        </motion.aside>
      </div>
    </div>
  );
}
