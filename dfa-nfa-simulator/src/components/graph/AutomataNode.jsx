import React, { memo } from 'react';
import { Handle, Position } from 'reactflow';
import { motion } from 'framer-motion';

/**
 * Custom React Flow node for rendering automata states.
 * Supports: start state arrow, double-ring for final states, highlights, partition colors.
 */
const AutomataNode = memo(({ data }) => {
  const {
    label,
    state,
    isStart,
    isFinal,
    isHighlighted,
    partitionColor,
    nodeType = 'nfa',
  } = data;

  // Determine colors
  const glowColor = isHighlighted
    ? '#00ffdd'
    : partitionColor || (nodeType === 'dfa' ? '#bf00ff' : '#606080');

  const borderColor = isHighlighted
    ? '#00ffdd'
    : partitionColor || (isFinal ? '#ffaa00' : '#303050');

  const bgColor = isHighlighted ? '#0a2020' : '#141428';

  return (
    <motion.div
      initial={{ scale: 0.5, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 300, damping: 20 }}
      style={{ position: 'relative' }}
    >
      {/* Start state arrow indicator */}
      {isStart && (
        <div
          style={{
            position: 'absolute',
            left: '-28px',
            top: '50%',
            transform: 'translateY(-50%)',
            display: 'flex',
            alignItems: 'center',
            gap: '2px',
          }}
        >
          <div style={{
            width: '20px',
            height: '2px',
            background: '#00ffdd',
            boxShadow: '0 0 6px #00ffdd',
          }} />
          <div style={{
            width: 0,
            height: 0,
            borderTop: '5px solid transparent',
            borderBottom: '5px solid transparent',
            borderLeft: '8px solid #00ffdd',
            filter: 'drop-shadow(0 0 4px #00ffdd)',
          }} />
        </div>
      )}

      {/* Outer ring for final state */}
      {isFinal && (
        <div
          style={{
            position: 'absolute',
            inset: '-5px',
            borderRadius: '50%',
            border: `2px solid ${isHighlighted ? '#00ffdd' : '#ffaa00'}`,
            boxShadow: isHighlighted ? `0 0 12px #00ffdd` : `0 0 8px #ffaa0066`,
            pointerEvents: 'none',
          }}
        />
      )}

      {/* Main node circle */}
      <div
        style={{
          width: '64px',
          height: '64px',
          borderRadius: '50%',
          border: `2px solid ${borderColor}`,
          background: bgColor,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: isHighlighted
            ? `0 0 20px ${glowColor}88, 0 0 40px ${glowColor}44, inset 0 0 20px ${glowColor}22`
            : `0 0 8px ${glowColor}33`,
          transition: 'all 0.3s ease',
          cursor: 'default',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {/* Scanning animation for highlighted */}
        {isHighlighted && (
          <motion.div
            animate={{ y: ['−100%', '200%'] }}
            transition={{ duration: 1.5, repeat: Infinity, ease: 'linear' }}
            style={{
              position: 'absolute',
              width: '100%',
              height: '2px',
              background: `linear-gradient(90deg, transparent, ${glowColor}, transparent)`,
              top: 0,
            }}
          />
        )}

        {/* State name */}
        <span
          style={{
            fontFamily: 'JetBrains Mono, monospace',
            fontSize: label && label.length > 6 ? '8px' : label && label.length > 3 ? '10px' : '13px',
            fontWeight: 600,
            color: isHighlighted ? '#00ffdd' : '#e0e0e8',
            lineHeight: 1.2,
            textAlign: 'center',
            padding: '0 4px',
            wordBreak: 'break-all',
          }}
        >
          {label || state}
        </span>

        {/* Final state badge */}
        {isFinal && (
          <span style={{
            fontSize: '7px',
            fontFamily: 'JetBrains Mono, monospace',
            color: isHighlighted ? '#00ffdd' : '#ffaa00',
            marginTop: '1px',
            letterSpacing: '0.05em',
          }}>
            FINAL
          </span>
        )}
      </div>

      {/* Invisible handles for edges */}
      <Handle type="target" position={Position.Left} style={{ opacity: 0 }} />
      <Handle type="source" position={Position.Right} style={{ opacity: 0 }} />
      <Handle type="target" position={Position.Top} style={{ opacity: 0 }} />
      <Handle type="source" position={Position.Bottom} style={{ opacity: 0 }} />
    </motion.div>
  );
});

AutomataNode.displayName = 'AutomataNode';
export default AutomataNode;
