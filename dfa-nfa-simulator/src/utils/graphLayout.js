import dagre from 'dagre';

/**
 * Compute auto-layout positions for nodes using Dagre (directed graph layout).
 * Returns nodes with updated position fields.
 */
export function getLayoutedElements(nodes, edges, direction = 'LR') {
  const dagreGraph = new dagre.graphlib.Graph();
  dagreGraph.setDefaultEdgeLabel(() => ({}));
  dagreGraph.setGraph({
    rankdir: direction,
    nodesep: 80,
    ranksep: 120,
    marginx: 40,
    marginy: 40,
  });

  const nodeWidth = 80;
  const nodeHeight = 80;

  nodes.forEach((node) => {
    dagreGraph.setNode(node.id, { width: nodeWidth, height: nodeHeight });
  });

  edges.forEach((edge) => {
    dagreGraph.setEdge(edge.source, edge.target);
  });

  dagre.layout(dagreGraph);

  const layoutedNodes = nodes.map((node) => {
    const nodeWithPosition = dagreGraph.node(node.id);
    return {
      ...node,
      position: {
        x: nodeWithPosition.x - nodeWidth / 2,
        y: nodeWithPosition.y - nodeHeight / 2,
      },
    };
  });

  return layoutedNodes;
}

/** Convert an NFA/DFA definition to ReactFlow nodes and edges */
export function automatonToFlow(automaton, type = 'nfa', options = {}) {
  const {
    highlightStates = [],
    partitionColors = {},
    stateLabels = {},
  } = options;

  const nodes = automaton.states.map((state) => {
    const isStart = state === automaton.startState;
    const isFinal = automaton.finalStates.includes(state);
    const isHighlighted = highlightStates.includes(state);

    return {
      id: state,
      type: 'automataNode',
      data: {
        label: stateLabels[state] || state,
        state,
        isStart,
        isFinal,
        isHighlighted,
        partitionColor: partitionColors[state],
        nodeType: type,
      },
      position: { x: 0, y: 0 }, // will be set by layout
    };
  });

  // Build edges: group multiple transitions between same pair
  const edgeMap = new Map();
  for (const [from, trans] of Object.entries(automaton.transitions)) {
    for (const [symbol, targets] of Object.entries(trans)) {
      if (!targets) continue;
      const targetList = Array.isArray(targets) ? targets : [targets];
      for (const to of targetList) {
        if (to === '∅') continue;
        const key = `${from}→${to}`;
        if (!edgeMap.has(key)) edgeMap.set(key, { from, to, symbols: [] });
        edgeMap.get(key).symbols.push(symbol);
      }
    }
  }

  const edges = [...edgeMap.entries()].map(([key, { from, to, symbols }]) => {
    const isSelfLoop = from === to;
    const isEpsilon = symbols.includes('ε') || symbols.includes('eps');
    const label = symbols.join(', ');

    return {
      id: `e-${key}-${label}`,
      source: from,
      target: to,
      label,
      type: isSelfLoop ? 'selfLoop' : 'floating',
      data: { symbols, isEpsilon },
      style: {
        stroke: isEpsilon ? '#bf00ff' : '#606080',
        strokeWidth: 2,
      },
      labelStyle: {
        fill: isEpsilon ? '#bf00ff' : '#9090aa',
        fontFamily: 'JetBrains Mono, monospace',
        fontSize: 12,
        fontWeight: 500,
      },
      labelBgStyle: { fill: '#0a0a18', fillOpacity: 0.9 },
      markerEnd: {
        type: 'arrowclosed',
        color: isEpsilon ? '#bf00ff' : '#606080',
      },
      animated: false,
    };
  });

  // Auto-layout
  const layoutedNodes = getLayoutedElements(nodes, edges);

  return { nodes: layoutedNodes, edges };
}
