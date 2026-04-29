import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle, XCircle, ArrowRight, Layers, GitBranch, Minimize2 } from 'lucide-react';
import useStore from '../../store/useStore';

/**
 * Right panel: shows step-by-step explanations and algorithm state.
 * Dynamically renders content based on active mode.
 */
export default function RightPanel() {
  const { mode, currentStep, activeSteps, dfaResult, minimizeResult, stringTestResult, nfa } = useStore();
  const steps = activeSteps();
  const step = steps[currentStep];

  return (
    <div className="flex flex-col h-full overflow-y-auto p-3 gap-3">

      {/* Mode Header */}
      <ModeHeader mode={mode} />

      {/* Step Explanation */}
      <AnimatePresence mode="wait">
        {step && (
          <motion.div
            key={currentStep}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.2 }}
            className="panel-card p-3"
          >
            <div className="section-title mb-2">Current Step</div>
            <div className="text-xs font-mono text-neon-cyan mb-1">
              Step {currentStep + 1} / {steps.length}
            </div>
            <div className="text-xs font-mono text-ink-200 leading-relaxed">
              {step.description}
            </div>
            {step.type && (
              <div className="mt-2">
                <StepTypeBadge type={step.type} />
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mode-specific panels */}
      {mode === 'nfa' && <NFASummary nfa={nfa} />}
      {mode === 'string-test' && <StringTestPanel result={stringTestResult} currentStep={currentStep} />}
      {mode === 'nfa-to-dfa' && <DFAConversionPanel result={dfaResult} currentStep={currentStep} />}
      {mode === 'minimize' && <MinimizePanel result={minimizeResult} currentStep={currentStep} />}

      {/* Algorithm Info */}
      <AlgorithmInfo mode={mode} />
    </div>
  );
}

// ─── Sub-panels ───────────────────────────────────────────────────────────────

function ModeHeader({ mode }) {
  const configs = {
    'nfa': { icon: <GitBranch size={14} />, label: 'NFA Viewer', color: '#00ffdd' },
    'string-test': { icon: <ArrowRight size={14} />, label: 'String Simulation', color: '#00ff88' },
    'nfa-to-dfa': { icon: <Layers size={14} />, label: 'Subset Construction', color: '#bf00ff' },
    'minimize': { icon: <Minimize2 size={14} />, label: 'DFA Minimization', color: '#ffaa00' },
  };
  const config = configs[mode] || configs['nfa'];

  return (
    <div className="flex items-center gap-2 px-1">
      <span style={{ color: config.color }}>{config.icon}</span>
      <span className="text-xs font-mono font-semibold" style={{ color: config.color }}>
        {config.label}
      </span>
    </div>
  );
}

function NFASummary({ nfa }) {
  return (
    <div className="panel-card p-3 space-y-2">
      <div className="section-title">NFA Tuple (Q, Σ, δ, q₀, F)</div>
      <Row label="Q" value={nfa.states.join(', ')} />
      <Row label="Σ" value={nfa.alphabet.join(', ')} />
      <Row label="q₀" value={nfa.startState} color="#00ffdd" />
      <Row label="F" value={nfa.finalStates.join(', ') || '∅'} color="#ffaa00" />
      <div>
        <span className="label-tag">δ (transitions)</span>
        <div className="space-y-0.5">
          {Object.entries(nfa.transitions).map(([from, syms]) =>
            Object.entries(syms).map(([sym, tos]) =>
              (tos || []).map(to => (
                <div key={`${from}-${sym}-${to}`} className="text-xs font-mono text-ink-300">
                  δ(<span className="text-neon-cyan">{from}</span>,{' '}
                  <span className={sym === 'ε' ? 'text-purple-400' : 'text-ink-200'}>{sym}</span>) = {'{'}
                  <span className="text-green-400">{to}</span>{'}'}
                </div>
              ))
            )
          )}
        </div>
      </div>
    </div>
  );
}

function StringTestPanel({ result, currentStep }) {
  if (!result) return null;
  const { accepted, steps } = result;
  const step = steps[currentStep];

  return (
    <div className="space-y-2">
      {/* Accept/Reject banner */}
      <motion.div
        initial={{ scale: 0.95 }}
        animate={{ scale: 1 }}
        className="panel-card p-3 flex items-center gap-3"
        style={{ borderColor: accepted ? '#00ff88' : '#ff4444' }}
      >
        {accepted
          ? <CheckCircle size={20} className="text-green-400 flex-shrink-0" />
          : <XCircle size={20} className="text-red-400 flex-shrink-0" />}
        <div>
          <div className="text-xs font-mono font-semibold" style={{ color: accepted ? '#00ff88' : '#ff4444' }}>
            {accepted ? 'STRING ACCEPTED ✓' : 'STRING REJECTED ✗'}
          </div>
          <div className="text-xs font-mono text-ink-400 mt-0.5">
            Final states: {result.finalStates.join(', ') || '∅'}
          </div>
        </div>
      </motion.div>

      {/* Step trace */}
      <div className="panel-card p-3">
        <div className="section-title mb-2">Traversal Trace</div>
        <div className="space-y-1.5 max-h-48 overflow-y-auto">
          {steps.map((s, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: i * 0.05 }}
              className="flex gap-2 text-xs font-mono"
              style={{ opacity: i > currentStep ? 0.3 : 1 }}
            >
              <span className="text-ink-600 w-4 text-right flex-shrink-0">{i}</span>
              <span className="text-ink-400">{s.symbol ? `'${s.symbol}'` : '—'}</span>
              <span className="text-neon-cyan">{'{' + s.states.join(',') + '}'}</span>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}

function DFAConversionPanel({ result, currentStep }) {
  if (!result) return null;
  const { steps, dfaStates, dfa } = result;
  const step = steps[currentStep];
  const stepDfaStates = step?.dfaStates || dfaStates;

  return (
    <div className="space-y-2">
      {/* State mapping table */}
      <div className="panel-card p-3">
        <div className="section-title mb-2">State Mapping (NFA→DFA)</div>
        <div className="space-y-1 max-h-36 overflow-y-auto">
          {[...stepDfaStates.values()].map(({ name, states, isFinal }) => (
            <div key={name} className="flex items-center gap-2 text-xs font-mono">
              <span className="text-purple-400 w-6">{name}</span>
              <span className="text-ink-500">←</span>
              <span className="text-ink-300">{'{'}{[...states].join(',')+'}'}</span>
              {isFinal && <span className="text-amber-400 text-xs">★</span>}
            </div>
          ))}
        </div>
      </div>

      {/* DFA Summary */}
      {dfa && (
        <div className="panel-card p-3">
          <div className="section-title mb-1">Result DFA</div>
          <Row label="States" value={dfa.states.length} />
          <Row label="Start" value={dfa.startState} color="#00ffdd" />
          <Row label="Final" value={dfa.finalStates.join(', ') || '∅'} color="#ffaa00" />
        </div>
      )}
    </div>
  );
}

function MinimizePanel({ result, currentStep }) {
  if (!result) return null;
  const { steps, finalPartitions } = result;
  const step = steps[currentStep];
  const partitions = step?.partitions || finalPartitions?.map(p => [...p]) || [];

  const PARTITION_COLORS = ['#00ffdd', '#bf00ff', '#ffaa00', '#00ff88', '#ff00aa'];

  return (
    <div className="space-y-2">
      {/* Partitions */}
      <div className="panel-card p-3">
        <div className="section-title mb-2">
          Partition Groups ({partitions.length})
        </div>
        <div className="space-y-1.5">
          {partitions.map((group, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.05 }}
              className="flex items-center gap-2"
            >
              <div
                className="w-2 h-2 rounded-full flex-shrink-0"
                style={{ background: PARTITION_COLORS[i % PARTITION_COLORS.length] }}
              />
              <span
                className="text-xs font-mono"
                style={{ color: PARTITION_COLORS[i % PARTITION_COLORS.length] }}
              >
                P{i} = {'{' + group.join(', ') + '}'}
              </span>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Split info */}
      {step?.type === 'split' && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="panel-card p-3 border-amber-800"
        >
          <div className="section-title text-amber-400 mb-1">Split Detected!</div>
          <div className="text-xs font-mono text-ink-300">
            Symbol: <span className="text-amber-400">'{step.symbol}'</span>
          </div>
          <div className="text-xs font-mono text-ink-300 mt-1">
            {step.subGroups?.map((g, i) => (
              <div key={i}>→ {'{' + g.join(',') + '}'}</div>
            ))}
          </div>
        </motion.div>
      )}

      {/* Final minimized DFA */}
      {result.minimizedDFA && step?.type === 'complete' && (
        <div className="panel-card p-3 border-green-900">
          <div className="section-title text-green-400 mb-2">Minimized DFA ✓</div>
          <Row label="States" value={result.minimizedDFA.states.length} />
          <Row label="Start" value={result.minimizedDFA.startState} color="#00ffdd" />
          <Row label="Final" value={result.minimizedDFA.finalStates.join(', ')} color="#ffaa00" />
        </div>
      )}
    </div>
  );
}

function AlgorithmInfo({ mode }) {
  const info = {
    'nfa': {
      title: 'Non-deterministic Finite Automaton',
      desc: 'An NFA can be in multiple states simultaneously. ε-transitions allow state changes without consuming input.',
    },
    'nfa-to-dfa': {
      title: 'Subset Construction',
      desc: 'Each DFA state = a SET of NFA states. Start: ε-closure(q₀). For each set T and symbol a: compute ε-closure(move(T,a)).',
    },
    'string-test': {
      title: 'NFA Simulation',
      desc: 'Track the SET of all states the NFA could be in. Accept if any final state is in the set after reading all input.',
    },
    'minimize': {
      title: 'Partition Refinement',
      desc: 'Start: P = {F, Q∖F}. Repeatedly split groups where states differ on some symbol. Stop when stable.',
    },
  };

  const item = info[mode];
  if (!item) return null;

  return (
    <div className="panel-card p-3 mt-auto border-ink-700/50">
      <div className="section-title mb-1.5">ℹ Algorithm</div>
      <div className="text-xs font-mono font-semibold text-ink-300 mb-1">{item.title}</div>
      <div className="text-xs text-ink-500 leading-relaxed">{item.desc}</div>
    </div>
  );
}

function StepTypeBadge({ type }) {
  const badges = {
    init: { label: 'INITIALIZE', color: '#00ff88' },
    transition: { label: 'TRANSITION', color: '#00ffdd' },
    split: { label: 'SPLIT', color: '#ffaa00' },
    iteration: { label: 'ITERATE', color: '#bf00ff' },
    complete: { label: 'COMPLETE', color: '#00ff88' },
  };
  const b = badges[type] || { label: type.toUpperCase(), color: '#606080' };
  return (
    <span
      className="text-xs font-mono px-2 py-0.5 rounded"
      style={{ background: b.color + '22', color: b.color, border: `1px solid ${b.color}44` }}
    >
      {b.label}
    </span>
  );
}

function Row({ label, value, color }) {
  return (
    <div className="flex items-start gap-2 text-xs font-mono mb-1">
      <span className="text-ink-500 w-12 flex-shrink-0">{label}:</span>
      <span style={{ color: color || '#c1c1d1' }}>{value}</span>
    </div>
  );
}
