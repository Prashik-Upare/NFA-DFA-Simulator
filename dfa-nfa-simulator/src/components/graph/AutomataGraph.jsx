import React, { useCallback, useMemo } from 'react';
import ReactFlow, {
  Background,
  Controls,
  MiniMap,
  BackgroundVariant,
  useNodesState,
  useEdgesState,
  getBezierPath,
  EdgeLabelRenderer,
  BaseEdge,
} from 'reactflow';
import 'reactflow/dist/style.css';
import AutomataNode from './AutomataNode';
import { automatonToFlow } from '../../utils/graphLayout';

// ─── Custom Edge: Self-loop ───────────────────────────────────────────────────

function SelfLoopEdge({ id, source, sourceX, sourceY, label, style, labelStyle, labelBgStyle, markerEnd }) {
  const r = 30;
  // Draw a loop above the node
  const path = `M ${sourceX - 20},${sourceY - 32} 
    C ${sourceX - 50},${sourceY - 90} ${sourceX + 50},${sourceY - 90} 
      ${sourceX + 20},${sourceY - 32}`;

  return (
    <>
      <path
        id={id}
        d={path}
        fill="none"
        style={style}
        markerEnd={markerEnd ? `url(#${markerEnd.type}__${markerEnd.color?.replace('#', '')})` : undefined}
        {...style}
        stroke={style?.stroke || '#606080'}
        strokeWidth={style?.strokeWidth || 2}
      />
      {label && (
        <EdgeLabelRenderer>
          <div
            style={{
              position: 'absolute',
              transform: `translate(-50%, -50%) translate(${sourceX}px,${sourceY - 75}px)`,
              padding: '2px 6px',
              borderRadius: '4px',
              ...labelBgStyle,
              background: labelBgStyle?.fill || '#0a0a18',
              ...labelStyle,
              color: labelStyle?.fill || '#9090aa',
              fontFamily: labelStyle?.fontFamily || 'JetBrains Mono, monospace',
              fontSize: labelStyle?.fontSize || 12,
              pointerEvents: 'all',
            }}
          >
            {label}
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
}

// ─── Custom Edge: Floating (curved bezier) ────────────────────────────────────

function FloatingEdge({
  id, source, target, sourceX, sourceY, targetX, targetY,
  sourcePosition, targetPosition, label, style, labelStyle, labelBgStyle, markerEnd,
}) {
  const [edgePath, labelX, labelY] = getBezierPath({
    sourceX, sourceY, sourcePosition,
    targetX, targetY, targetPosition,
    curvature: 0.3,
  });

  return (
    <>
      <BaseEdge
        id={id}
        path={edgePath}
        style={style}
        markerEnd={`url(#react-flow__arrowclosed)`}
      />
      {label && (
        <EdgeLabelRenderer>
          <div
            style={{
              position: 'absolute',
              transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
              padding: '2px 8px',
              borderRadius: '4px',
              background: labelBgStyle?.fill || '#0a0a18',
              color: labelStyle?.fill || '#9090aa',
              fontFamily: 'JetBrains Mono, monospace',
              fontSize: 11,
              border: `1px solid #20203a`,
              pointerEvents: 'all',
              zIndex: 10,
            }}
          >
            {label}
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
}

const nodeTypes = { automataNode: AutomataNode };
const edgeTypes = { selfLoop: SelfLoopEdge, floating: FloatingEdge };

/**
 * Main graph visualization component.
 * Renders the automaton using ReactFlow with custom nodes and edges.
 */
export default function AutomataGraph({ automaton, highlightStates = [], partitionColors = {}, title, subtitle }) {
  if (!automaton || !automaton.states || automaton.states.length === 0) {
    return (
      <div className="flex items-center justify-center h-full text-ink-500 font-mono text-sm">
        <div className="text-center">
          <div className="text-4xl mb-3 opacity-20">∅</div>
          <div>No automaton defined</div>
        </div>
      </div>
    );
  }

  const { nodes: initialNodes, edges: initialEdges } = useMemo(() => {
    return automatonToFlow(automaton, 'nfa', {
      highlightStates,
      partitionColors,
      stateLabels: automaton.stateLabels || {},
    });
  }, [automaton, highlightStates, partitionColors]);

  const [nodes, , onNodesChange] = useNodesState(initialNodes);
  const [edges, , onEdgesChange] = useEdgesState(initialEdges);

  // Re-sync when automaton changes
  const syncedNodes = useMemo(() => {
    return initialNodes.map(n => ({
      ...n,
      data: {
        ...n.data,
        isHighlighted: highlightStates.includes(n.id),
        partitionColor: partitionColors[n.id],
      }
    }));
  }, [initialNodes, highlightStates, partitionColors]);

  return (
    <div className="relative w-full h-full">
      {/* Title overlay */}
      {(title || subtitle) && (
        <div className="absolute top-3 left-3 z-10 pointer-events-none">
          {title && <div className="text-xs font-mono font-semibold text-neon-cyan tracking-widest uppercase">{title}</div>}
          {subtitle && <div className="text-xs font-mono text-ink-400">{subtitle}</div>}
        </div>
      )}

      <ReactFlow
        nodes={syncedNodes}
        edges={initialEdges}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        fitView
        fitViewOptions={{ padding: 0.3 }}
        attributionPosition="bottom-right"
        proOptions={{ hideAttribution: true }}
        nodesDraggable={true}
        elementsSelectable={true}
        panOnDrag={true}
        zoomOnScroll={true}
        defaultViewport={{ x: 0, y: 0, zoom: 1 }}
      >
        <Background
          variant={BackgroundVariant.Dots}
          gap={24}
          size={1}
          color="#1a1a2e"
        />
        <Controls
          position="bottom-left"
          showZoom={true}
          showFitView={true}
          showInteractive={false}
        />
        <MiniMap
          position="bottom-right"
          nodeColor={(node) => {
            if (node.data?.isHighlighted) return '#00ffdd';
            if (node.data?.isFinal) return '#ffaa00';
            if (node.data?.isStart) return '#00ff88';
            return '#303050';
          }}
          maskColor="rgba(5, 5, 15, 0.8)"
        />
      </ReactFlow>
    </div>
  );
}
