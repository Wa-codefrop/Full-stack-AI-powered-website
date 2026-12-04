import {
  ReactFlow,
  Background,
  Controls,
  Handle,
  Position,
  MarkerType,
  type NodeProps,
  type Node,
  type Edge,
} from '@xyflow/react';
import type { MemoryNode, MemoryEdge, KnowledgeState } from '@competencyprep/contracts';
import '@xyflow/react/dist/style.css';

export const stateLabels: Record<KnowledgeState, string> = {
  'not-started': '○ Not started',
  learning: '◉ Currently learning',
  'needs-practice': '△ Needs practice',
  mastered: '✓ Mastered',
  weak: '! Weak area',
  'revision-due': '↻ Revision due',
};
type FlowNode = Node<{ memory: MemoryNode }>;
function MemoryCard({ data }: NodeProps<FlowNode>) {
  const n = data.memory;
  return (
    <div className={`memory-flow-node memory-${n.progress.state}`}>
      <Handle type="target" position={Position.Top} />
      <strong title={n.name}>{n.name}</strong>
      <span>
        {n.kind} · {stateLabels[n.progress.state]}
      </span>
      <small>
        Mastery: {n.progress.score === null ? 'insufficient evidence' : `${n.progress.score}%`}
      </small>
      <Handle type="source" position={Position.Bottom} />
    </div>
  );
}
const nodeTypes = { memory: MemoryCard };
export default function MemoryGraph({
  nodes,
  edges,
  onSelect,
}: {
  nodes: MemoryNode[];
  edges: MemoryEdge[];
  onSelect: (n: MemoryNode) => void;
}) {
  const courses = [...new Set(nodes.map((n) => n.courseId))];
  const indexes = new Map<string, number>();
  const overview = nodes.every((n) => n.kind === 'subject');
  const flow: FlowNode[] = nodes.map((n, index) => {
    const row = indexes.get(n.courseId) ?? 0;
    indexes.set(n.courseId, row + 1);
    return {
      id: n.id,
      type: 'memory',
      data: { memory: n },
      position: {
        x: overview
          ? (index % 3) * 310
          : courses.indexOf(n.courseId) * 310 + (n.kind === 'subtopic' ? 35 : 0),
        y: overview ? Math.floor(index / 3) * 155 : row * 155,
      },
      ariaLabel: `${n.name}: ${stateLabels[n.progress.state]}`,
      draggable: false,
    };
  });
  const ids = new Set(flow.map((n) => n.id));
  const links: Edge[] = edges
    .filter((e) => ids.has(e.source) && ids.has(e.target))
    .map((e) => ({
      id: e.id,
      source: e.source,
      target: e.target,
      label: e.kind === 'contains' ? undefined : e.kind,
      animated: false,
      markerEnd: { type: MarkerType.ArrowClosed, color: '#64748b' },
      style: {
        stroke: e.kind === 'related' ? '#a855f7' : '#64748b',
        strokeDasharray: e.origin === 'application' ? '5 5' : undefined,
      },
    }));
  return (
    <div className="memory-graph" aria-label="Interactive knowledge graph">
      <ReactFlow
        key={nodes.map((n) => n.id).join('|')}
        nodes={flow}
        edges={links}
        nodeTypes={nodeTypes}
        defaultViewport={{ x: 20, y: 20, zoom: 1 }}
        minZoom={0.15}
        maxZoom={2}
        nodesConnectable={false}
        nodesDraggable={false}
        edgesReconnectable={false}
        deleteKeyCode={null}
        onNodeClick={(_event, node) => onSelect(node.data.memory)}
        onlyRenderVisibleElements
        ariaLabelConfig={{
          'controls.zoomIn.ariaLabel': 'Zoom in on memory map',
          'controls.zoomOut.ariaLabel': 'Zoom out of memory map',
          'controls.fitView.ariaLabel': 'Fit memory map',
        }}
      >
        <Background />
        <Controls showInteractive={false} />
      </ReactFlow>
    </div>
  );
}
