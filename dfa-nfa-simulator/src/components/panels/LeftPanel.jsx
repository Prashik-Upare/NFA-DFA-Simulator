import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Trash2, Shuffle, Upload, Download, Play, ChevronRight } from 'lucide-react';
import useStore from '../../store/useStore';
import { generateRandomNFA, subsetConstruction, minimizeDFA, simulateNFA } from '../../utils/automataAlgorithms';

/**
 * Left panel: NFA definition form + action controls.
 * Users can define states, alphabet, transitions, start/final states.
 */
export default function LeftPanel() {
  const { nfa, setNFA, setMode, mode, setDFAResult, setMinimizeResult, setStringTestResult, testString, setTestString } = useStore();
  const [newState, setNewState] = useState('');
  const [newSymbol, setNewSymbol] = useState('');
  const [transFrom, setTransFrom] = useState('');
  const [transSymbol, setTransSymbol] = useState('');
  const [transTo, setTransTo] = useState('');
  const [error, setError] = useState('');

  const showError = (msg) => {
    setError(msg);
    setTimeout(() => setError(''), 2500);
  };

  // ─── State Management ────────────────────────────────────────────────────────

  const addState = () => {
    const name = newState.trim();
    if (!name) return showError('State name cannot be empty');
    if (nfa.states.includes(name)) return showError(`State '${name}' already exists`);
    setNFA({
      ...nfa,
      states: [...nfa.states, name],
      transitions: { ...nfa.transitions, [name]: {} },
    });
    setNewState('');
  };

  const removeState = (state) => {
    if (state === nfa.startState) return showError('Cannot remove start state');
    const newTransitions = { ...nfa.transitions };
    delete newTransitions[state];
    // Remove transitions pointing to this state
    for (const s of Object.keys(newTransitions)) {
      for (const sym of Object.keys(newTransitions[s])) {
        newTransitions[s][sym] = (newTransitions[s][sym] || []).filter(t => t !== state);
      }
    }
    setNFA({
      ...nfa,
      states: nfa.states.filter(s => s !== state),
      finalStates: nfa.finalStates.filter(s => s !== state),
      transitions: newTransitions,
    });
  };

  const toggleFinal = (state) => {
    const isFinal = nfa.finalStates.includes(state);
    setNFA({
      ...nfa,
      finalStates: isFinal
        ? nfa.finalStates.filter(s => s !== state)
        : [...nfa.finalStates, state],
    });
  };

  const setStart = (state) => {
    setNFA({ ...nfa, startState: state });
  };

  // ─── Alphabet Management ─────────────────────────────────────────────────────

  const addSymbol = () => {
    const sym = newSymbol.trim();
    if (!sym) return showError('Symbol cannot be empty');
    if (sym.length > 3) return showError('Symbol too long');
    if (nfa.alphabet.includes(sym)) return showError(`Symbol '${sym}' already exists`);
    setNFA({ ...nfa, alphabet: [...nfa.alphabet, sym] });
    setNewSymbol('');
  };

  const removeSymbol = (sym) => {
    if (sym === 'ε') return showError("Cannot remove epsilon");
    setNFA({ ...nfa, alphabet: nfa.alphabet.filter(s => s !== sym) });
  };

  // ─── Transition Management ───────────────────────────────────────────────────

  const addTransition = () => {
    if (!transFrom || !transSymbol || !transTo) return showError('Fill all transition fields');
    if (!nfa.states.includes(transFrom)) return showError(`State '${transFrom}' not found`);
    if (!nfa.states.includes(transTo)) return showError(`State '${transTo}' not found`);
    if (!nfa.alphabet.includes(transSymbol)) return showError(`Symbol '${transSymbol}' not in alphabet`);

    const current = nfa.transitions[transFrom]?.[transSymbol] || [];
    if (current.includes(transTo)) return showError('Transition already exists');

    setNFA({
      ...nfa,
      transitions: {
        ...nfa.transitions,
        [transFrom]: {
          ...nfa.transitions[transFrom],
          [transSymbol]: [...current, transTo],
        },
      },
    });
    setTransTo('');
  };

  const removeTransition = (from, sym, to) => {
    const current = nfa.transitions[from]?.[sym] || [];
    const updated = current.filter(t => t !== to);
    setNFA({
      ...nfa,
      transitions: {
        ...nfa.transitions,
        [from]: { ...nfa.transitions[from], [sym]: updated },
      },
    });
  };

  // ─── Actions ─────────────────────────────────────────────────────────────────

  const runConvert = () => {
    try {
      const result = subsetConstruction(nfa);
      setDFAResult(result);
      setMode('nfa-to-dfa');
    } catch (e) {
      showError('Conversion failed: ' + e.message);
    }
  };

  const runMinimize = () => {
    try {
      const convResult = subsetConstruction(nfa);
      setDFAResult(convResult);
      const minResult = minimizeDFA(convResult.dfa);
      setMinimizeResult(minResult);
      setMode('minimize');
    } catch (e) {
      showError('Minimization failed: ' + e.message);
    }
  };

  const runStringTest = () => {
    try {
      const result = simulateNFA(nfa, testString);
      setStringTestResult(result);
      setMode('string-test');
    } catch (e) {
      showError('Simulation failed: ' + e.message);
    }
  };

  const handleRandomNFA = () => {
    const random = generateRandomNFA(4, 2);
    setNFA(random);
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(nfa, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'automaton.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const imported = JSON.parse(ev.target.result);
        if (!imported.states || !imported.transitions) throw new Error('Invalid format');
        setNFA(imported);
      } catch {
        showError('Invalid JSON file');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // Build flat transition list for display
  const transitionList = [];
  for (const [from, syms] of Object.entries(nfa.transitions)) {
    for (const [sym, tos] of Object.entries(syms)) {
      for (const to of (tos || [])) {
        transitionList.push({ from, sym, to });
      }
    }
  }

  return (
    <div className="flex flex-col h-full gap-3 overflow-y-auto p-3 text-sm">
      {/* Header */}
      <div>
        <div className="section-title mb-1">NFA Designer</div>
        <div className="flex gap-2">
          <button onClick={handleRandomNFA} className="btn-ghost flex items-center gap-1 flex-1 justify-center">
            <Shuffle size={12} /> Random
          </button>
          <button onClick={handleExport} className="btn-ghost flex items-center gap-1 flex-1 justify-center">
            <Download size={12} /> Export
          </button>
          <label className="btn-ghost flex items-center gap-1 flex-1 justify-center cursor-pointer">
            <Upload size={12} /> Import
            <input type="file" accept=".json" className="hidden" onChange={handleImport} />
          </label>
        </div>
      </div>

      {/* Error */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="bg-red-950 border border-red-800 text-red-400 text-xs font-mono px-3 py-2 rounded-lg"
          >
            {error}
          </motion.div>
        )}
      </AnimatePresence>

      {/* States */}
      <Section title="Q — States">
        <div className="flex flex-wrap gap-1 mb-2">
          {nfa.states.map(s => (
            <StateChip
              key={s}
              state={s}
              isStart={s === nfa.startState}
              isFinal={nfa.finalStates.includes(s)}
              onRemove={() => removeState(s)}
              onToggleFinal={() => toggleFinal(s)}
              onSetStart={() => setStart(s)}
            />
          ))}
        </div>
        <div className="flex gap-2">
          <input
            value={newState}
            onChange={e => setNewState(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && addState()}
            placeholder="q3..."
            className="input-field text-xs flex-1"
          />
          <button onClick={addState} className="btn-primary px-2">
            <Plus size={14} />
          </button>
        </div>
        <div className="text-xs text-ink-500 font-mono mt-1">
          Right-click chip: set start • Click F: toggle final
        </div>
      </Section>

      {/* Alphabet */}
      <Section title="Σ — Alphabet">
        <div className="flex flex-wrap gap-1 mb-2">
          {nfa.alphabet.map(sym => (
            <motion.span
              key={sym}
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded font-mono text-xs border"
              style={{
                borderColor: sym === 'ε' ? '#bf00ff' : '#303050',
                color: sym === 'ε' ? '#bf00ff' : '#9090aa',
                background: '#0a0a18',
              }}
            >
              {sym}
              {sym !== 'ε' && (
                <button onClick={() => removeSymbol(sym)} className="text-ink-600 hover:text-red-400 transition-colors">
                  <Trash2 size={8} />
                </button>
              )}
            </motion.span>
          ))}
        </div>
        <div className="flex gap-2">
          <input
            value={newSymbol}
            onChange={e => setNewSymbol(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && addSymbol()}
            placeholder="a, b, 0, 1..."
            className="input-field text-xs flex-1"
          />
          <button onClick={addSymbol} className="btn-primary px-2">
            <Plus size={14} />
          </button>
        </div>
      </Section>

      {/* Transitions */}
      <Section title="δ — Transitions">
        <div className="space-y-1 mb-2 max-h-28 overflow-y-auto">
          {transitionList.map(({ from, sym, to }, i) => (
            <div key={i} className="flex items-center gap-1 text-xs font-mono group">
              <span className="text-neon-cyan">{from}</span>
              <span className="text-ink-500">—</span>
              <span className={sym === 'ε' ? 'text-purple-400' : 'text-ink-300'}>{sym}</span>
              <span className="text-ink-500">→</span>
              <span className="text-neon-green">{to}</span>
              <button
                onClick={() => removeTransition(from, sym, to)}
                className="ml-auto opacity-0 group-hover:opacity-100 text-red-500 hover:text-red-300 transition-all"
              >
                <Trash2 size={10} />
              </button>
            </div>
          ))}
          {transitionList.length === 0 && (
            <div className="text-xs text-ink-600 font-mono italic">No transitions defined</div>
          )}
        </div>
        <div className="grid grid-cols-3 gap-1 mb-1">
          <select value={transFrom} onChange={e => setTransFrom(e.target.value)} className="input-field text-xs">
            <option value="">From</option>
            {nfa.states.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <select value={transSymbol} onChange={e => setTransSymbol(e.target.value)} className="input-field text-xs">
            <option value="">Via</option>
            {nfa.alphabet.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <select value={transTo} onChange={e => setTransTo(e.target.value)} className="input-field text-xs">
            <option value="">To</option>
            {nfa.states.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <button onClick={addTransition} className="btn-ghost w-full text-xs flex items-center justify-center gap-1">
          <Plus size={12} /> Add Transition
        </button>
      </Section>

      {/* String Tester */}
      <Section title="String Tester">
        <input
          value={testString}
          onChange={e => setTestString(e.target.value)}
          placeholder="Enter string, e.g. abab"
          className="input-field text-xs mb-2"
          onKeyDown={e => e.key === 'Enter' && runStringTest()}
        />
        <button onClick={runStringTest} className="btn-primary w-full text-xs flex items-center justify-center gap-1">
          <Play size={12} /> Test String
        </button>
      </Section>

      {/* Main Actions */}
      <div className="mt-auto space-y-2">
        <button
          onClick={() => setMode('nfa')}
          className={`w-full text-xs font-mono py-2 rounded-lg border transition-all flex items-center justify-between px-3 ${mode === 'nfa' ? 'border-neon-cyan text-neon-cyan bg-neon-cyan/5' : 'border-ink-700 text-ink-400 hover:border-ink-500'}`}
        >
          View NFA <ChevronRight size={12} />
        </button>
        <button
          onClick={runConvert}
          className={`w-full text-xs font-mono py-2 rounded-lg border transition-all flex items-center justify-between px-3 ${mode === 'nfa-to-dfa' ? 'border-purple-500 text-purple-400 bg-purple-500/5' : 'border-ink-700 text-ink-400 hover:border-purple-600'}`}
        >
          NFA → DFA <ChevronRight size={12} />
        </button>
        <button
          onClick={runMinimize}
          className={`w-full text-xs font-mono py-2 rounded-lg border transition-all flex items-center justify-between px-3 ${mode === 'minimize' ? 'border-amber-500 text-amber-400 bg-amber-500/5' : 'border-ink-700 text-ink-400 hover:border-amber-600'}`}
        >
          Minimize DFA <ChevronRight size={12} />
        </button>
      </div>
    </div>
  );
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function Section({ title, children }) {
  return (
    <div className="panel-card p-3">
      <div className="section-title mb-2">{title}</div>
      {children}
    </div>
  );
}

function StateChip({ state, isStart, isFinal, onRemove, onToggleFinal, onSetStart }) {
  return (
    <motion.div
      initial={{ scale: 0 }}
      animate={{ scale: 1 }}
      className="inline-flex items-center gap-1 px-2 py-0.5 rounded border font-mono text-xs group relative"
      style={{
        borderColor: isStart ? '#00ffdd' : isFinal ? '#ffaa00' : '#303050',
        color: isStart ? '#00ffdd' : isFinal ? '#ffaa00' : '#9090aa',
        background: '#0a0a18',
      }}
      onContextMenu={(e) => { e.preventDefault(); onSetStart(); }}
    >
      {isStart && <span className="text-neon-cyan" style={{ fontSize: 8 }}>▶</span>}
      <span>{state}</span>
      <button
        onClick={onToggleFinal}
        title="Toggle final"
        className={`text-xs transition-colors ${isFinal ? 'text-amber-400' : 'text-ink-700 hover:text-amber-600'}`}
        style={{ fontSize: 9, lineHeight: 1 }}
      >
        F
      </button>
      <button
        onClick={onRemove}
        className="opacity-0 group-hover:opacity-100 text-red-600 hover:text-red-400 transition-all"
      >
        <Trash2 size={8} />
      </button>
    </motion.div>
  );
}
