import { create } from 'zustand';
import { SAMPLE_NFA } from '../utils/automataAlgorithms';

/**
 * Global application state using Zustand.
 * Manages NFA definition, mode, step playback, and results.
 */
const useStore = create((set, get) => ({
  // ─── Current NFA ────────────────────────────────
  nfa: { ...SAMPLE_NFA },

  setNFA: (nfa) => set({ nfa }),

  // ─── Active Mode ─────────────────────────────────
  // 'nfa' | 'string-test' | 'nfa-to-dfa' | 'minimize'
  mode: 'nfa',
  setMode: (mode) => set({ mode, currentStep: 0, isPlaying: false }),

  // ─── Conversion Results ──────────────────────────
  dfaResult: null,        // { dfa, steps, dfaStates, dfaTransitions }
  setDFAResult: (r) => set({ dfaResult: r }),

  minimizeResult: null,   // { minimizedDFA, steps, finalPartitions }
  setMinimizeResult: (r) => set({ minimizeResult: r }),

  stringTestResult: null, // { accepted, steps, finalStates }
  setStringTestResult: (r) => set({ stringTestResult: r }),

  testString: '',
  setTestString: (s) => set({ testString: s }),

  // ─── Step Control ────────────────────────────────
  currentStep: 0,
  isPlaying: false,
  playSpeed: 1200, // ms per step

  setCurrentStep: (step) => set({ currentStep: step }),
  setIsPlaying: (v) => set({ isPlaying: v }),
  setPlaySpeed: (v) => set({ playSpeed: v }),

  nextStep: () => {
    const { currentStep, activeSteps } = get();
    const steps = activeSteps();
    if (currentStep < steps.length - 1) {
      set({ currentStep: currentStep + 1 });
    } else {
      set({ isPlaying: false });
    }
  },

  prevStep: () => {
    const { currentStep } = get();
    if (currentStep > 0) set({ currentStep: currentStep - 1 });
  },

  resetSteps: () => set({ currentStep: 0, isPlaying: false }),

  // ─── Active Steps Selector ───────────────────────
  activeSteps: () => {
    const { mode, dfaResult, minimizeResult, stringTestResult } = get();
    if (mode === 'nfa-to-dfa') return dfaResult?.steps || [];
    if (mode === 'minimize') return minimizeResult?.steps || [];
    if (mode === 'string-test') return stringTestResult?.steps || [];
    return [];
  },

  // ─── Highlighted States (for current step) ───────
  highlightedStates: () => {
    const { mode, currentStep, activeSteps: getSteps } = get();
    const steps = getSteps();
    if (!steps || currentStep >= steps.length) return [];
    const step = steps[currentStep];

    if (mode === 'string-test') return step.states || [];
    if (mode === 'nfa-to-dfa') {
      const current = step.currentSet ? step.currentSet.split(',') : [];
      const toSet = step.toSet ? step.toSet.split(',') : [];
      return [...current, ...toSet];
    }
    if (mode === 'minimize') {
      return step.splitGroup || step.partitions?.flat() || [];
    }
    return [];
  },
}));

export default useStore;
