/**
 * Core NFA/DFA algorithms
 * Implements: Epsilon Closure, Subset Construction, DFA Minimization
 */

// ─── Epsilon Closure ──────────────────────────────────────────────────────────

/**
 * Compute the epsilon-closure of a set of states.
 * Epsilon-closure(T) = all states reachable from any state in T via ε-transitions only.
 * @param {Set|Array} states - Starting states
 * @param {Object} transitions - {state: {symbol: [nextStates]}}
 * @returns {Set} - Epsilon closure
 */
export function epsilonClosure(states, transitions) {
  const closure = new Set(Array.isArray(states) ? states : [...states]);
  const stack = [...closure];

  while (stack.length > 0) {
    const state = stack.pop();
    const epsilonMoves = transitions[state]?.['ε'] || transitions[state]?.['eps'] || [];
    for (const next of epsilonMoves) {
      if (!closure.has(next)) {
        closure.add(next);
        stack.push(next);
      }
    }
  }
  return closure;
}

/**
 * Compute move(T, a) = all states reachable from T on symbol a (without epsilon).
 * @param {Set} states - Current state set
 * @param {string} symbol - Input symbol
 * @param {Object} transitions - Transition function
 * @returns {Set}
 */
export function move(states, symbol, transitions) {
  const result = new Set();
  for (const state of states) {
    const nexts = transitions[state]?.[symbol] || [];
    for (const next of nexts) result.add(next);
  }
  return result;
}

// ─── Subset Construction (NFA → DFA) ──────────────────────────────────────────

/**
 * Convert an NFA to a DFA using the Subset Construction Algorithm.
 * Records step-by-step history for visualization.
 *
 * Algorithm:
 * 1. Start state = ε-closure({q0})
 * 2. For each unmarked DFA state T and each symbol a:
 *    - Compute U = ε-closure(move(T, a))
 *    - Add transition T --a--> U
 * 3. Repeat until no unmarked states remain
 *
 * @param {Object} nfa - { states, alphabet, transitions, startState, finalStates }
 * @returns {Object} - { dfa, steps }
 */
export function subsetConstruction(nfa) {
  const { transitions, startState, finalStates, alphabet } = nfa;
  const steps = [];

  // Step 1: compute start state of DFA = ε-closure({q0})
  const startClosure = epsilonClosure(new Set([startState]), transitions);
  const startKey = setToKey(startClosure);

  // Map from key → {states Set, name, isFinal}
  const dfaStates = new Map();
  const dfaTransitions = {};

  let stateCounter = 0;
  const nameState = (set) => `D${stateCounter++}`;

  // Queue of unprocessed DFA states
  const queue = [];

  const addDfaState = (set) => {
    const key = setToKey(set);
    if (!dfaStates.has(key)) {
      const name = nameState(set);
      const isFinal = [...set].some(s => finalStates.includes(s));
      dfaStates.set(key, { name, states: set, isFinal, key });
      dfaTransitions[name] = {};
      queue.push(key);
      return { name, isNew: true };
    }
    return { name: dfaStates.get(key).name, isNew: false };
  };

  // Initialize with start state
  addDfaState(startClosure);

  steps.push({
    type: 'init',
    description: `Start: ε-closure({${startState}}) = {${[...startClosure].join(', ')}}`,
    currentSet: startKey,
    dfaStates: new Map(dfaStates),
    dfaTransitions: JSON.parse(JSON.stringify(dfaTransitions)),
  });

  // Step 2: Process each DFA state
  while (queue.length > 0) {
    const currentKey = queue.shift();
    const current = dfaStates.get(currentKey);

    for (const symbol of alphabet) {
      if (symbol === 'ε' || symbol === 'eps') continue;

      // move(T, a) then ε-closure
      const moved = move(current.states, symbol, transitions);
      const closure = epsilonClosure(moved, transitions);

      if (closure.size === 0) {
        // Dead state (trap state) - skip or add explicitly
        steps.push({
          type: 'transition',
          description: `δ({${[...current.states].join(',')}}, ${symbol}) = ∅ (dead state)`,
          from: current.name,
          symbol,
          toSet: null,
          toName: '∅',
          currentSet: currentKey,
          dfaStates: new Map(dfaStates),
          dfaTransitions: JSON.parse(JSON.stringify(dfaTransitions)),
        });
        dfaTransitions[current.name][symbol] = '∅';
        continue;
      }

      const { name: toName, isNew } = addDfaState(closure);
      dfaTransitions[current.name][symbol] = toName;

      steps.push({
        type: 'transition',
        description: `move({${[...current.states].join(',')}}, ${symbol}) then ε-closure = {${[...closure].join(', ')}} → ${toName}${isNew ? ' (new state)' : ''}`,
        from: current.name,
        symbol,
        toSet: setToKey(closure),
        toName,
        isNew,
        currentSet: currentKey,
        dfaStates: new Map(dfaStates),
        dfaTransitions: JSON.parse(JSON.stringify(dfaTransitions)),
      });
    }
  }

  // Build final DFA object
  const dfa = buildDFA(dfaStates, dfaTransitions, startKey, alphabet);

  steps.push({
    type: 'complete',
    description: `DFA construction complete! ${dfaStates.size} states created.`,
    dfaStates: new Map(dfaStates),
    dfaTransitions: JSON.parse(JSON.stringify(dfaTransitions)),
    dfa,
  });

  return { dfa, steps, dfaStates, dfaTransitions };
}

function buildDFA(dfaStates, dfaTransitions, startKey, alphabet) {
  const startName = dfaStates.get(startKey).name;
  const states = [];
  const finalStates = [];

  for (const [, info] of dfaStates) {
    states.push(info.name);
    if (info.isFinal) finalStates.push(info.name);
  }

  return {
    states,
    alphabet: alphabet.filter(a => a !== 'ε' && a !== 'eps'),
    transitions: dfaTransitions,
    startState: startName,
    finalStates,
    stateLabels: Object.fromEntries([...dfaStates.entries()].map(([k, v]) => [v.name, `{${[...v.states].join(',')}}`])),
  };
}

// ─── DFA Minimization (Partition Refinement) ──────────────────────────────────

/**
 * Minimize a DFA using the Partition Refinement (Myhill-Nerode / Hopcroft-like) method.
 *
 * Algorithm:
 * 1. Initial partition P = {F, Q\F} (final states, non-final states)
 * 2. For each partition group G and symbol a:
 *    - Split G into subgroups where states go to different partitions on a
 * 3. Repeat until stable
 * 4. Merge each equivalence class into one state
 *
 * @param {Object} dfa - { states, alphabet, transitions, startState, finalStates }
 * @returns {Object} - { minimizedDFA, steps }
 */
export function minimizeDFA(dfa) {
  const { states, alphabet, transitions, startState, finalStates } = dfa;
  const steps = [];

  // Filter out dead/trap states for partition (∅ states)
  const realStates = states.filter(s => s !== '∅');

  // Step 1: Initial partition
  const finals = new Set(finalStates);
  const nonFinals = realStates.filter(s => !finals.has(s));
  const finalsList = realStates.filter(s => finals.has(s));

  let partitions = [];
  if (finalsList.length > 0) partitions.push(new Set(finalsList));
  if (nonFinals.length > 0) partitions.push(new Set(nonFinals));

  steps.push({
    type: 'init',
    description: `Initial partition: P = {F={${finalsList.join(',')}}, Q\\F={${nonFinals.join(',')}}}`,
    partitions: partitions.map(p => [...p]),
    iteration: 0,
  });

  // Helper: find which partition index a state belongs to
  const findPartition = (state, parts) => {
    if (state === '∅') return -1; // dead state group
    return parts.findIndex(p => p.has(state));
  };

  // Step 2: Iterative refinement
  let iteration = 0;
  let changed = true;

  while (changed) {
    changed = false;
    iteration++;
    const newPartitions = [];

    for (const group of partitions) {
      if (group.size <= 1) {
        newPartitions.push(group);
        continue;
      }

      // Try to split this group on each symbol
      let splitOccurred = false;
      let remaining = new Set(group);

      for (const symbol of alphabet) {
        if (symbol === 'ε' || symbol === 'eps') continue;

        // Group states by which partition their successor belongs to
        const buckets = new Map();
        for (const state of remaining) {
          const next = transitions[state]?.[symbol];
          const partIdx = findPartition(next, partitions);
          const key = partIdx;
          if (!buckets.has(key)) buckets.set(key, new Set());
          buckets.get(key).add(state);
        }

        if (buckets.size > 1) {
          // Split occurred
          splitOccurred = true;
          changed = true;
          const subGroups = [...buckets.values()];

          steps.push({
            type: 'split',
            description: `Split on symbol '${symbol}': {${[...group].join(',')}} → ${subGroups.map(g => '{'+[...g].join(',')+'}'  ).join(' | ')}`,
            partitions: [...partitions.map(p => [...p])],
            splitGroup: [...group],
            subGroups: subGroups.map(g => [...g]),
            symbol,
            iteration,
          });

          // Replace group with subgroups in newPartitions
          for (const sg of subGroups) newPartitions.push(sg);
          remaining = new Set(); // done with this group
          break;
        }
      }

      if (!splitOccurred && remaining.size > 0) {
        newPartitions.push(remaining);
      }
    }

    partitions = newPartitions;

    steps.push({
      type: 'iteration',
      description: changed
        ? `Iteration ${iteration}: Partitions refined to ${partitions.length} groups`
        : `Iteration ${iteration}: No more splits — partition is stable!`,
      partitions: partitions.map(p => [...p]),
      iteration,
      stable: !changed,
    });
  }

  // Step 3: Build minimized DFA
  const minimizedDFA = buildMinimizedDFA(partitions, dfa);

  steps.push({
    type: 'complete',
    description: `Minimization complete! ${minimizedDFA.states.length} states (was ${realStates.length}).`,
    partitions: partitions.map(p => [...p]),
    minimizedDFA,
  });

  return { minimizedDFA, steps, finalPartitions: partitions };
}

function buildMinimizedDFA(partitions, dfa) {
  const { transitions, startState, finalStates, alphabet } = dfa;

  // Name each partition group
  const groupNames = partitions.map((_, i) => `M${i}`);

  // Map state → group index
  const stateToGroup = new Map();
  for (let i = 0; i < partitions.length; i++) {
    for (const s of partitions[i]) stateToGroup.set(s, i);
  }

  // Find start partition
  const startGroup = stateToGroup.get(startState);

  // Build transitions
  const minTransitions = {};
  const minFinals = [];

  for (let i = 0; i < partitions.length; i++) {
    const name = groupNames[i];
    minTransitions[name] = {};
    const rep = [...partitions[i]][0]; // representative state

    for (const symbol of alphabet) {
      if (symbol === 'ε' || symbol === 'eps') continue;
      const next = transitions[rep]?.[symbol];
      if (next && next !== '∅' && stateToGroup.has(next)) {
        minTransitions[name][symbol] = groupNames[stateToGroup.get(next)];
      } else {
        minTransitions[name][symbol] = '∅';
      }
    }

    if ([...partitions[i]].some(s => finalStates.includes(s))) {
      minFinals.push(name);
    }
  }

  return {
    states: groupNames,
    alphabet: alphabet.filter(a => a !== 'ε' && a !== 'eps'),
    transitions: minTransitions,
    startState: groupNames[startGroup],
    finalStates: minFinals,
    stateLabels: Object.fromEntries(partitions.map((p, i) => [groupNames[i], `{${[...p].join(',')}}`])),
  };
}

// ─── String Testing (NFA Simulation) ──────────────────────────────────────────

/**
 * Simulate an NFA on an input string, recording each step for visualization.
 * @param {Object} nfa - NFA definition
 * @param {string} inputString - The string to test
 * @returns {Object} - { accepted, steps }
 */
export function simulateNFA(nfa, inputString) {
  const { transitions, startState, finalStates } = nfa;
  const steps = [];

  // Start with ε-closure of start state
  let currentStates = epsilonClosure(new Set([startState]), transitions);

  steps.push({
    step: 0,
    symbol: null,
    states: [...currentStates],
    description: `Start: ε-closure({${startState}}) = {${[...currentStates].join(', ')}}`,
  });

  for (let i = 0; i < inputString.length; i++) {
    const symbol = inputString[i];
    const moved = move(currentStates, symbol, transitions);
    const closure = epsilonClosure(moved, transitions);

    steps.push({
      step: i + 1,
      symbol,
      inputPrefix: inputString.substring(0, i + 1),
      states: [...closure],
      description: closure.size === 0
        ? `Read '${symbol}': no transitions → dead (rejected)`
        : `Read '${symbol}': move→{${[...moved].join(',')}} → ε-closure={${[...closure].join(',')}}`,
    });

    currentStates = closure;

    if (closure.size === 0) break; // dead
  }

  const accepted = [...currentStates].some(s => finalStates.includes(s));

  return {
    accepted,
    steps,
    finalStates: [...currentStates],
  };
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Convert a Set to a canonical sorted string key */
export function setToKey(set) {
  return [...set].sort().join(',');
}

/** Generate a random valid NFA */
export function generateRandomNFA(numStates = 4, alphabetSize = 2) {
  const alpha = ['a', 'b', 'c', 'd'].slice(0, alphabetSize);
  const stateNames = Array.from({ length: numStates }, (_, i) => `q${i}`);
  const transitions = {};

  for (const state of stateNames) {
    transitions[state] = {};
    for (const sym of alpha) {
      // Random 0-2 transitions per symbol
      const count = Math.floor(Math.random() * 3);
      if (count > 0) {
        const targets = [];
        for (let i = 0; i < count; i++) {
          const t = stateNames[Math.floor(Math.random() * numStates)];
          if (!targets.includes(t)) targets.push(t);
        }
        transitions[state][sym] = targets;
      }
    }
    // ~30% chance of epsilon transition
    if (Math.random() < 0.3) {
      const t = stateNames[Math.floor(Math.random() * numStates)];
      transitions[state]['ε'] = [t];
    }
  }

  // Ensure at least one final state (not q0)
  const numFinals = Math.max(1, Math.floor(numStates / 3));
  const finals = [];
  const candidates = stateNames.slice(1);
  for (let i = 0; i < numFinals && candidates.length > 0; i++) {
    const idx = Math.floor(Math.random() * candidates.length);
    finals.push(candidates.splice(idx, 1)[0]);
  }

  return {
    states: stateNames,
    alphabet: [...alpha, 'ε'],
    transitions,
    startState: 'q0',
    finalStates: finals,
  };
}

/** Sample NFA for demo: accepts strings ending in 'ab' over {a, b} */
export const SAMPLE_NFA = {
  states: ['q0', 'q1', 'q2'],
  alphabet: ['a', 'b', 'ε'],
  transitions: {
    q0: { a: ['q0', 'q1'], b: ['q0'] },
    q1: { b: ['q2'] },
    q2: {},
  },
  startState: 'q0',
  finalStates: ['q2'],
};
