import React, { useState, useEffect } from "react";
import ReactFlow, {
  Background,
  Controls,
  useNodesState,
  useEdgesState,
} from "reactflow";
import "reactflow/dist/style.css";
import "./App.css";

/**
 * Transforms hierarchical data into a clean, layered layout for React Flow.
 * It positions parent nodes centered above their children.
 * @param {object} rootNode The root of the organizational tree.
 * @returns {{nodes: Array, edges: Array}}
 */
function transformToHierarchicalLayout(rootNode) {
  const nodes = [];
  const edges = [];
  let globalX = 0; // Tracks the rightmost horizontal position used.

  const NODE_WIDTH = 250;
  const HORIZONTAL_SPACING = 40;
  const VERTICAL_SPACING = 140;

  // A recursive function that positions nodes from the bottom-up (post-order traversal).
  function positionNode(node) {
    if (!node) return;

    // For leaf nodes (no children), position them at the current globalX.
    if (!node.children || node.children.length === 0) {
      node.x = globalX;
      globalX += NODE_WIDTH + HORIZONTAL_SPACING; // Advance cursor for the next leaf
    }
    // For parent nodes, first position all their children recursively.
    else {
      node.children.forEach((child) => positionNode(child));

      // Then, calculate the parent's x-position as the midpoint
      // of its first and last child's positions.
      const firstChild = node.children[0];
      const lastChild = node.children[node.children.length - 1];
      const childrenWidth = lastChild.x - firstChild.x;
      node.x = firstChild.x + childrenWidth / 2;
    }

    // --- Create the React Flow Node ---
    nodes.push({
      id: String(node.id),
      data: {
        label: (
          <div className="node-label">
            <div className="node-name">{node.name}</div>
            <div className="node-position">{node.position}</div>
            <div className="node-level">Level: {node.level}</div>
          </div>
        ),
      },
      position: { x: node.x, y: node.level * VERTICAL_SPACING },
      sourcePosition: "bottom",
      targetPosition: "top",
    });

    // --- Create Edges to Children ---
    if (node.children) {
      node.children.forEach((child) => {
        edges.push({
          id: `e-${node.id}-${child.id}`,
          source: String(node.id),
          target: String(child.id),
          type: "smoothstep",
        });
      });
    }
  }

  positionNode(rootNode);
  return { nodes, edges };
}

// --- Main App Component ---
function App() {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [chartType, setChartType] = useState("administrative");
  const [originalData, setOriginalData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      const url =
        "http://127.0.0.1:3001/api/1.0/job/all_structure?active=1&id_organization=58&id_administrative_job=1&flow_structure=1";
      const headers = {
        Authorization:
          "bearer NDY4OQ.3DQy_hZ9K7VVrsFZS-ao1j7CwSWvGm4VzW-yPWwcC85Nfk1Q6bUbumPGjdvA",
        Tokentap: "bMwRmtqpH9fg3WnHgZxxFv4yG00YxVe5",
      };
      try {
        const response = await fetch(url, { headers });
        if (!response.ok)
          throw new Error(`HTTP error! Status: ${response.status}`);
        const result = await response.json();
        setOriginalData(result.structures);
      } catch (e) {
        setError(
          `Failed to fetch data: ${e.message}. Make sure the local server is running.`
        );
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  useEffect(() => {
    if (!originalData) return;
    const rootNode = originalData[`${chartType}`];
    if (rootNode) {
      const { nodes: transformedNodes, edges: transformedEdges } =
        transformToHierarchicalLayout(rootNode);
      setNodes(transformedNodes);
      setEdges(transformedEdges);
    } else {
      setNodes([]);
      setEdges([]);
    }
  }, [originalData, chartType, setNodes, setEdges]);

  const handleToggleChart = () => {
    setChartType((t) =>
      t === "administrative" ? "functional" : "administrative"
    );
  };

  const chartTypeName = chartType.charAt(0).toUpperCase() + chartType.slice(1);
  const nextChartTypeName =
    chartType === "administrative" ? "Functional" : "Administrative";

  if (loading)
    return <div className="status-message">Loading chart data...</div>;
  if (error) return <div className="status-message error">{error}</div>;

  return (
    <div className="App">
      <header className="App-header">
        <h1>{chartTypeName} Chart (Hierarchical Layout)</h1>
        <button onClick={handleToggleChart}>
          Switch to {nextChartTypeName} Chart
        </button>
      </header>
      <div className="chart-container">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          fitView>
          <Background />
          <Controls />
        </ReactFlow>
      </div>
    </div>
  );
}

export default App;
