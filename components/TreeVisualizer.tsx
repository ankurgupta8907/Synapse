import React, { useEffect, useRef, useMemo } from 'react';
import * as d3 from 'd3';
import { LearningNode } from '../types';

interface TreeVisualizerProps {
  nodes: LearningNode[];
  selectedNodeId: string | null;
  onNodeSelect: (id: string) => void;
  onNodeDelete: (id: string) => void;
}

// Helper to convert flat list to hierarchy
const buildHierarchy = (nodes: LearningNode[]) => {
  if (nodes.length === 0) return null;
  
  // Create a map for fast lookup
  const nodeMap = new Map<string, any>();
  nodes.forEach(n => nodeMap.set(n.id, { ...n, children: [] }));

  let root = null;
  nodeMap.forEach(node => {
    if (node.parentId === null) {
      root = node;
    } else {
      const parent = nodeMap.get(node.parentId);
      if (parent) {
        parent.children.push(node);
      }
    }
  });
  
  return root ? d3.hierarchy(root) : null;
};

export const TreeVisualizer: React.FC<TreeVisualizerProps> = ({ nodes, selectedNodeId, onNodeSelect, onNodeDelete }) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const data = useMemo(() => buildHierarchy(nodes), [nodes]);

  useEffect(() => {
    if (!data || !svgRef.current || !containerRef.current) return;

    const width = containerRef.current.clientWidth;
    const height = containerRef.current.clientHeight;

    // Clear previous
    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();

    // Setup zoom
    const g = svg.append("g");
    const zoom = d3.zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.1, 4])
      .on("zoom", (event) => {
        g.attr("transform", event.transform);
      });
    
    svg.call(zoom);

    // Tree layout
    const treeLayout = d3.tree().nodeSize([280, 140]); // Spacing
    const root = treeLayout(data);

    // Center the tree
    const initialTransform = d3.zoomIdentity.translate(width / 2, 80).scale(0.85);
    svg.call(zoom.transform, initialTransform);


    // Links
    g.selectAll(".link")
      .data(root.links())
      .enter()
      .append("path")
      .attr("class", "link")
      .attr("fill", "none")
      .attr("stroke", "#cbd5e1")
      .attr("stroke-width", 2)
      .attr("d", d3.linkVertical()
        .x((d: any) => d.x)
        .y((d: any) => d.y) as any
      );

    // Node Groups
    const nodeGroup = g.selectAll(".node")
      .data(root.descendants())
      .enter()
      .append("g")
      .attr("class", (d: any) => `node cursor-pointer group ${d.data.id === selectedNodeId ? 'selected' : ''}`)
      .attr("transform", (d: any) => `translate(${d.x},${d.y})`)
      .on("click", (event, d: any) => {
        event.stopPropagation();
        onNodeSelect(d.data.id);
      });

    // 1. Append Text first to measure it
    nodeGroup.append("text")
      .attr("dy", "0.35em")
      .attr("text-anchor", "middle")
      .text((d: any) => d.data.label)
      .attr("fill", (d: any) => d.data.id === selectedNodeId ? "#ffffff" : "#1e293b")
      .style("font-size", "14px")
      .style("font-weight", "500")
      .style("pointer-events", "none")
      .style("user-select", "none")
      .each(function(d: any) {
        // Measure text width for dynamic rect sizing
        d.bbox = this.getBBox();
      });

    // 2. Insert Rectangles BEHIND the text
    const rectPaddingX = 40;
    const rectHeight = 44;
    
    nodeGroup.insert("rect", "text")
      .attr("width", (d: any) => d.bbox.width + rectPaddingX)
      .attr("height", rectHeight)
      .attr("x", (d: any) => -(d.bbox.width + rectPaddingX) / 2)
      .attr("y", -rectHeight / 2)
      .attr("rx", rectHeight / 2) // Full pill shape
      .attr("fill", (d: any) => {
          if (d.data.id === selectedNodeId) return "#4f46e5";
          return d.data.isLoading ? "#f1f5f9" : "#ffffff";
      })
      .attr("stroke", (d: any) => {
          if (d.data.id === selectedNodeId) return "#4338ca";
          return d.data.isLoading ? "#cbd5e1" : "#e2e8f0";
      })
      .attr("stroke-width", 2)
      .attr("stroke-dasharray", (d: any) => d.data.isLoading ? "4 2" : "0")
      .style("filter", "drop-shadow(0px 2px 4px rgba(0,0,0,0.05))")
      .style("transition", "all 0.2s ease");

    // Loading Spinner
    nodeGroup.filter((d: any) => d.data.isLoading)
        .append("circle")
        .attr("cx", (d: any) => -(d.bbox.width + rectPaddingX) / 2 + 10)
        .attr("cy", 0)
        .attr("r", 4)
        .attr("fill", "none")
        .attr("stroke", (d: any) => d.data.id === selectedNodeId ? "#ffffff" : "#6366f1")
        .attr("stroke-width", 2)
        .append("animateTransform")
        .attr("attributeName", "transform")
        .attr("type", "rotate")
        .attr("from", "0 0 0")
        .attr("to", "360 0 0")
        .attr("dur", "1s")
        .attr("repeatCount", "indefinite");


    // 3. Delete Button (Only for non-root nodes)
    const deleteGroup = nodeGroup.filter((d: any) => d.parent !== null) // Filter out root
      .append("g")
      .attr("class", "delete-btn opacity-0 group-hover:opacity-100 transition-opacity duration-200")
      .attr("transform", (d: any) => {
          const w = d.bbox.width + rectPaddingX;
          // Position at top-right edge
          return `translate(${w / 2 - 2}, ${-rectHeight / 2 + 2})`; 
      })
      .style("cursor", "pointer")
      .on("click", (event, d: any) => {
        event.stopPropagation();
        onNodeDelete(d.data.id);
      });

    // Hit area (invisible circle)
    deleteGroup.append("circle")
        .attr("r", 12)
        .attr("fill", "transparent");

    // Visible circle background
    deleteGroup.append("circle")
      .attr("r", 9)
      .attr("fill", "#94a3b8")
      .attr("stroke", "#ffffff")
      .attr("stroke-width", 2)
      .attr("class", "circle-bg transition-colors duration-200");

    // X icon
    deleteGroup.append("text")
      .attr("text-anchor", "middle")
      .attr("dy", "0.3em")
      .text("×")
      .attr("fill", "white")
      .style("font-size", "14px")
      .style("font-weight", "bold")
      .style("pointer-events", "none");
    
    // Add hover effect using D3 since CSS hover on child of SVG group is sometimes tricky
    deleteGroup.on("mouseover", function() {
        d3.select(this).select(".circle-bg").attr("fill", "#ef4444");
    }).on("mouseout", function() {
        d3.select(this).select(".circle-bg").attr("fill", "#94a3b8");
    });

  }, [data, selectedNodeId, onNodeSelect, onNodeDelete]);

  return (
    <div ref={containerRef} className="w-full h-full bg-slate-50 relative overflow-hidden">
        <svg ref={svgRef} className="w-full h-full block" />
        {nodes.length === 0 && (
             <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <p className="text-slate-400">Start your learning journey on the right.</p>
             </div>
        )}
    </div>
  );
};