import React from 'react';
import { motion } from 'framer-motion';

/**
 * Displays the transition table for an automaton.
 * Highlights the current row/column during step playback.
 */
export default function TransitionTable({ automaton, highlightFrom = null, highlightSymbol = null, title }) {
  if (!automaton || !automaton.states || automaton.states.length === 0) return null;

  const { states, alphabet, transitions, startState, finalStates, stateLabels } = automaton;
  const displayAlpha = alphabet.filter(a => a !== 'ε' && a !== 'eps');

  const getCell = (state, symbol) => {
    const val = transitions[state]?.[symbol];
    if (!val) return '—';
    if (val === '∅') return '∅';
    if (Array.isArray(val)) return val.length === 0 ? '—' : '{' + val.join(',') + '}';
    return val;
  };

  return (
    <div className="panel-card overflow-hidden">
      {title && (
        <div className="px-3 py-2 border-b border-ink-700 section-title">
          {title}
        </div>
      )}
      <div className="overflow-x-auto">
        <table className="w-full text-xs font-mono">
          <thead>
            <tr className="border-b border-ink-700">
              <th className="px-3 py-2 text-left text-ink-500 font-normal w-10">→/F</th>
              <th className="px-3 py-2 text-left text-ink-400 font-semibold">State</th>
              {displayAlpha.map(sym => (
                <th
                  key={sym}
                  className="px-3 py-2 text-center"
                  style={{
                    color: sym === highlightSymbol ? '#00ffdd' : '#9090aa',
                    background: sym === highlightSymbol ? '#00ffdd0a' : 'transparent',
                  }}
                >
                  {sym}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {states.filter(s => s !== '∅').map((state, i) => {
              const isStart = state === startState;
              const isFinal = finalStates.includes(state);
              const isHighlighted = state === highlightFrom;

              return (
                <motion.tr
                  key={state}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.04 }}
                  className="border-b border-ink-700/50"
                  style={{
                    background: isHighlighted ? '#00ffdd08' : 'transparent',
                  }}
                >
                  {/* Start/Final indicators */}
                  <td className="px-2 py-1.5 text-center">
                    {isStart && <span className="text-neon-cyan text-xs">→</span>}
                    {isFinal && <span className="text-amber-400 text-xs">{isStart ? '*' : '*'}</span>}
                  </td>
                  {/* State name */}
                  <td
                    className="px-3 py-1.5"
                    style={{
                      color: isHighlighted ? '#00ffdd' : isFinal ? '#ffaa00' : '#c1c1d1',
                    }}
                  >
                    {stateLabels?.[state] || state}
                  </td>
                  {/* Transition cells */}
                  {displayAlpha.map(sym => {
                    const cell = getCell(state, sym);
                    const isCellHighlighted = isHighlighted && sym === highlightSymbol;
                    return (
                      <td
                        key={sym}
                        className="px-3 py-1.5 text-center"
                        style={{
                          color: isCellHighlighted ? '#00ffdd' : cell === '—' || cell === '∅' ? '#404060' : '#9090aa',
                          background: isCellHighlighted ? '#00ffdd18' : 'transparent',
                          fontWeight: isCellHighlighted ? 600 : 400,
                        }}
                      >
                        {cell}
                      </td>
                    );
                  })}
                </motion.tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
