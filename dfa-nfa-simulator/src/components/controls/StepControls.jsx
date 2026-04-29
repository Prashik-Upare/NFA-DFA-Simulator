import React, { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { Play, Pause, SkipBack, SkipForward, RotateCcw, FastForward } from 'lucide-react';
import useStore from '../../store/useStore';

/**
 * Playback controls for step-by-step visualization.
 * Handles play/pause timer, step navigation, speed control.
 */
export default function StepControls() {
  const {
    mode,
    currentStep,
    isPlaying,
    playSpeed,
    setIsPlaying,
    setPlaySpeed,
    nextStep,
    prevStep,
    resetSteps,
    activeSteps,
  } = useStore();

  const timerRef = useRef(null);
  const steps = activeSteps();
  const totalSteps = steps.length;
  const isAtEnd = currentStep >= totalSteps - 1;
  const hasSteps = totalSteps > 0 && mode !== 'nfa';

  // Auto-advance timer
  useEffect(() => {
    if (isPlaying && !isAtEnd) {
      timerRef.current = setInterval(() => {
        nextStep();
      }, playSpeed);
    } else {
      clearInterval(timerRef.current);
      if (isAtEnd) setIsPlaying(false);
    }
    return () => clearInterval(timerRef.current);
  }, [isPlaying, playSpeed, currentStep, isAtEnd]);

  if (!hasSteps) return null;

  const progress = totalSteps > 1 ? (currentStep / (totalSteps - 1)) * 100 : 0;

  const speeds = [
    { label: '0.5×', value: 2400 },
    { label: '1×', value: 1200 },
    { label: '2×', value: 600 },
    { label: '4×', value: 300 },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex items-center gap-3 px-4 py-2 bg-ink-800 border-t border-ink-700"
    >
      {/* Step info */}
      <div className="text-xs font-mono text-ink-400 w-20 flex-shrink-0">
        <span className="text-neon-cyan">{currentStep + 1}</span>
        <span className="text-ink-600"> / {totalSteps}</span>
      </div>

      {/* Progress bar */}
      <div className="flex-1 h-1 bg-ink-700 rounded-full overflow-hidden">
        <motion.div
          className="h-full rounded-full"
          style={{ background: 'linear-gradient(90deg, #00ffdd, #bf00ff)' }}
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.2 }}
        />
      </div>

      {/* Controls */}
      <div className="flex items-center gap-1">
        <ControlBtn onClick={resetSteps} title="Reset" disabled={currentStep === 0}>
          <RotateCcw size={12} />
        </ControlBtn>
        <ControlBtn onClick={prevStep} title="Previous" disabled={currentStep === 0}>
          <SkipBack size={12} />
        </ControlBtn>

        {/* Play/Pause */}
        <button
          onClick={() => setIsPlaying(!isPlaying)}
          disabled={isAtEnd}
          className="flex items-center justify-center w-8 h-8 rounded-lg transition-all active:scale-90"
          style={{
            background: isPlaying ? '#00ffdd22' : '#00ffdd',
            color: isPlaying ? '#00ffdd' : '#05050f',
            border: `1px solid #00ffdd`,
            opacity: isAtEnd ? 0.4 : 1,
          }}
        >
          {isPlaying ? <Pause size={14} /> : <Play size={14} />}
        </button>

        <ControlBtn onClick={nextStep} title="Next" disabled={isAtEnd}>
          <SkipForward size={12} />
        </ControlBtn>
      </div>

      {/* Speed control */}
      <div className="flex items-center gap-1">
        <FastForward size={11} className="text-ink-500" />
        {speeds.map(s => (
          <button
            key={s.value}
            onClick={() => setPlaySpeed(s.value)}
            className="text-xs font-mono px-1.5 py-0.5 rounded transition-all"
            style={{
              color: playSpeed === s.value ? '#00ffdd' : '#606080',
              background: playSpeed === s.value ? '#00ffdd18' : 'transparent',
              border: `1px solid ${playSpeed === s.value ? '#00ffdd44' : 'transparent'}`,
            }}
          >
            {s.label}
          </button>
        ))}
      </div>
    </motion.div>
  );
}

function ControlBtn({ onClick, children, title, disabled }) {
  return (
    <button
      onClick={onClick}
      title={title}
      disabled={disabled}
      className="flex items-center justify-center w-7 h-7 rounded-lg border border-ink-600 text-ink-400 hover:border-ink-400 hover:text-ink-200 transition-all active:scale-90 disabled:opacity-30 disabled:cursor-not-allowed"
    >
      {children}
    </button>
  );
}
