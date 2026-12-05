import { motion, useReducedMotion } from 'framer-motion';

const NODES = [
  { id: 'center', cx: 180, cy: 110, r: 9, label: 'UBA Core' },
  { id: 'n1', cx: 70, cy: 52, r: 6, label: 'Identity' },
  { id: 'n2', cx: 292, cy: 48, r: 6, label: 'Telemetry' },
  { id: 'n3', cx: 55, cy: 158, r: 6, label: 'Endpoint' },
  { id: 'n4', cx: 300, cy: 162, r: 6, label: 'ML Engine' },
  { id: 'n5', cx: 180, cy: 26, r: 5, label: 'Policy' },
  { id: 'n6', cx: 180, cy: 194, r: 5, label: 'Audit' },
];

const EDGES = [
  { x1: 180, y1: 110, x2: 70, y2: 52 },
  { x1: 180, y1: 110, x2: 292, y2: 48 },
  { x1: 180, y1: 110, x2: 55, y2: 158 },
  { x1: 180, y1: 110, x2: 300, y2: 162 },
  { x1: 180, y1: 110, x2: 180, y2: 26 },
  { x1: 180, y1: 110, x2: 180, y2: 194 },
  { x1: 70, y1: 52, x2: 180, y2: 26 },
  { x1: 180, y1: 26, x2: 292, y2: 48 },
  { x1: 55, y1: 158, x2: 180, y2: 194 },
  { x1: 180, y1: 194, x2: 300, y2: 162 },
];

export default function CyberNetworkIllustration() {
  const shouldReduceMotion = useReducedMotion();

  return (
    <div className="auth-illustration-wrap" aria-hidden="true">
      <svg
        viewBox="0 0 360 220"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="auth-network-svg"
      >
        {/* Subtle concentric baseline rings */}
        <circle
          cx="180"
          cy="110"
          r="52"
          stroke="rgba(37, 99, 235, 0.16)"
          strokeWidth="1"
          strokeDasharray="4 4"
        />
        <circle
          cx="180"
          cy="110"
          r="94"
          stroke="rgba(37, 99, 235, 0.1)"
          strokeWidth="1"
        />

        {/* Connection lines */}
        {EDGES.map((edge, idx) => (
          <g key={idx}>
            <line
              x1={edge.x1}
              y1={edge.y1}
              x2={edge.x2}
              y2={edge.y2}
              stroke="rgba(37, 99, 235, 0.22)"
              strokeWidth="1.25"
            />
            {!shouldReduceMotion && idx < 6 && (
              <motion.circle
                r="2.5"
                fill="#2563EB"
                initial={{ cx: edge.x2, cy: edge.y2, opacity: 0 }}
                animate={{
                  cx: [edge.x2, edge.x1],
                  cy: [edge.y2, edge.y1],
                  opacity: [0, 0.85, 0],
                }}
                transition={{
                  duration: 2.6,
                  repeat: Infinity,
                  delay: idx * 0.45,
                  ease: 'easeInOut',
                }}
              />
            )}
          </g>
        ))}

        {/* Network nodes */}
        {NODES.map((node, idx) => (
          <g key={node.id}>
            {!shouldReduceMotion && node.id === 'center' && (
              <motion.circle
                cx={node.cx}
                cy={node.cy}
                r={18}
                fill="rgba(37, 99, 235, 0.12)"
                animate={{ scale: [1, 1.35, 1], opacity: [0.55, 0.15, 0.55] }}
                transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
              />
            )}
            <circle
              cx={node.cx}
              cy={node.cy}
              r={node.r + 4}
              fill="#FFFFFF"
              stroke="rgba(37, 99, 235, 0.2)"
              strokeWidth="1"
            />
            <motion.circle
              cx={node.cx}
              cy={node.cy}
              r={node.r}
              fill={node.id === 'center' ? '#2563EB' : '#EFF6FF'}
              stroke="#2563EB"
              strokeWidth={node.id === 'center' ? 0 : 1.75}
              initial={shouldReduceMotion ? false : { scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.35, delay: idx * 0.05 }}
            />
            <text
              x={node.cx}
              y={node.cy + node.r + 16}
              textAnchor="middle"
              fill="#475569"
              fontSize="9.5"
              fontWeight="600"
              fontFamily="Inter, sans-serif"
            >
              {node.label}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}
