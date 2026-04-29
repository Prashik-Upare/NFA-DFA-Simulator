import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import useStore from '../../store/useStore';
import AutomataGraph from '../graph/AutomataGraph';
import TransitionTable from '../graph/TransitionTable';
import StepControls from '../controls/StepControls';

const PARTITION_COLORS = ['#00ffdd', '#bf00ff', '#ffaa00', '#00ff88', '#ff00aa'];

/**
 * Center area: graph + table + step controls.
 * Switches view based on active mode.
 */
export default function CenterPanel() {
  const {
    mode, nfa, dfaResult, minimizeResult, stringTestResult,
    currentStep, activeSteps,
  } = useStore();

  const [activeTab, setActiveTab] = useState('graph');
  const steps = activeSteps();
  const step = steps[currentStep];

  // ─── Determine what to render ─────────────────────────────────────────────

  const { automaton, highlightStates, partitionColors, graphTitle, graphSubtitle } = useMemo(() => {
    if (mode === 'nfa' || !step) {
      return {
        automaton: nfa,
        highlightStates: [],
        partitionColors: {},
        graphTitle: 'NFA',
        graphSubtitle: `${nfa.states?.length || 0} states`,
      };
    }

    if (mode === 'string-test') {
      const stepData = steps[currentStep];
      return {
        automaton: nfa,
        highlightStates: stepData?.states || [],
        partitionColors: {},
        graphTitle: 'NFA — String Test',
        graphSubtitle: stepData ? `Step ${currentStep}: reading '${stepData.symbol || '—'}'` : '',
      };
    }

    if (mode === 'nfa-to-dfa') {
      const stepData = steps[currentStep];
      // Build DFA from step's accumulated state
      const stepDfaStates = stepData?.dfaStates || dfaResult?.dfaStates;
      const stepTrans = stepData?.dfaTransitions || dfaResult?.dfaTransitions;

      if (!stepDfaStates) return { automaton: nfa, highlightStates: [], partitionColors: {} };

      const dfaAutomaton = buildDFAFromStepData(stepDfaStates, stepTrans, dfaResult?.dfa);

      // Highlight the currently processing DFA states
      const highlighted = stepData?.currentSet ? stepData.currentSet.split(',') : [];
      const toHighlighted = stepData?.toSet ? stepData.toSet.split(',') : [];
      const allNFAHighlighted = [...highlighted, ...toHighlighted];

      // Find DFA state names corresponding to highlighted NFA sets
      const highlightedDFAStates = [];
      for (const [, info] of stepDfaStates) {
        const stateSet = setToKey(info.states);
        if (stateSet === stepData?.currentSet || stateSet === stepData?.toSet) {
          highlightedDFAStates.push(info.name);
        }
      }

      return {
        automaton: dfaAutomaton,
        highlightStates: highlightedDFAStates,
        partitionColors: {},
        graphTitle: 'DFA (Subset Construction)',
        graphSubtitle: `Step ${currentStep + 1} / ${steps.length}`,
      };
    }

    if (mode === 'minimize') {
      const stepData = steps[currentStep];
      const partitions = stepData?.partitions || minimizeResult?.finalPartitions?.map(p => [...p]) || [];

      // Determine which DFA to show
      const dfaToShow = stepData?.minimizedDFA || dfaResult?.dfa;

      // Build partition color map
      const pColors = {};
      partitions.forEach((group, i) => {
        group.forEach(state => {
          pColors[state] = PARTITION_COLORS[i % PARTITION_COLORS.length];
        });
      });

      return {
        automaton: dfaToShow,
        highlightStates: stepData?.splitGroup || [],
        partitionColors: pColors,
        graphTitle: stepData?.type === 'complete' ? 'Minimized DFA' : 'DFA Minimization',
        graphSubtitle: `Step ${currentStep + 1}: ${partitions.length} partition groups`,
      };
    }

    return { automaton: nfa, highlightStates: [], partitionColors: {} };
  }, [mode, currentStep, nfa, dfaResult, minimizeResult, stringTestResult, steps]);

  // Current DFA for table
  const tableAutomaton = mode === 'nfa' ? nfa
    : mode === 'string-test' ? nfa
    : mode === 'nfa-to-dfa' ? (dfaResult?.dfa || nfa)
    : mode === 'minimize' ? (minimizeResult?.minimizedDFA || dfaResult?.dfa || nfa)
    : nfa;

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Tabs */}
      <div className="flex items-center gap-1 px-3 pt-2 pb-0 border-b border-ink-700 flex-shrink-0">
        {['graph', 'table'].map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className="text-xs font-mono px-3 py-1.5 rounded-t-lg transition-all capitalize"
            style={{
              color: activeTab === tab ? '#00ffdd' : '#606080',
              background: activeTab === tab ? '#00ffdd0d' : 'transparent',
              borderBottom: activeTab === tab ? '2px solid #00ffdd' : '2px solid transparent',
            }}
          >
            {tab === 'graph' ? '⬡ Graph' : '⊞ Table'}
          </button>
        ))}
      </div>

      {/* Graph or Table */}
      <div className="flex-1 overflow-hidden">
        <AnimatePresence mode="wait">
          {activeTab === 'graph' ? (
            <motion.div
              key="graph"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="w-full h-full"
            >
              <AutomataGraph
                automaton={automaton}
                highlightStates={highlightStates}
                partitionColors={partitionColors}
                title={graphTitle}
                subtitle={graphSubtitle}
              />
            </motion.div>
          ) : (
            <motion.div
              key="table"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="w-full h-full overflow-auto p-3"
            >
              <TransitionTable
                automaton={tableAutomaton}
                title={`Transition Table — ${mode === 'nfa' ? 'NFA' : mode === 'nfa-to-dfa' ? 'DFA' : 'Minimized DFA'}`}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Step Controls */}
      <StepControls />
    </div>
  );
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function setToKey(set) {
  return [...set].sort().join(',');
}

function buildDFAFromStepData(dfaStates, dfaTransitions, fullDFA) {
  if (!dfaStates) return null;
  const states = [];
  const finalStates = [];
  const stateLabels = {};
  let startState = null;

  let minCounter = Infinity;
  for (const [, info] of dfaStates) {
    states.push(info.name);
    stateLabels[info.name] = '{' + [...info.states].join(',') + '}';
    if (info.isFinal) finalStates.push(info.name);
    // Start state is the one with smallest index (D0)
    const idx = parseInt(info.name.replace('D', ''));
    if (idx < minCounter) { minCounter = idx; startState = info.name; }
  }

  return {
    states,
    alphabet: fullDFA?.alphabet || [],
    transitions: dfaTransitions || {},
    startState,
    finalStates,
    stateLabels,
  };
}
