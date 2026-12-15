import { CanvasEdge, CanvasNode } from '../types';

export interface MeasuredDims {
  width: number;
  height: number;
}

export interface AutoLayoutOptions {
  /** Restrict layout strictly to these node IDs (everything else stays untouched). */
  targetNodeIds?: string[];
}

function estimateNodeSize(
  node: CanvasNode,
  dims?: MeasuredDims
): { width: number; height: number } {
  const width = dims?.width && dims.width > 12 ? dims.width : node.width || 260;
  if (dims?.height && dims.height > 12) {
    return { width, height: dims.height };
  }
  if (node.height && node.height > 12) {
    return { width, height: node.height };
  }
  switch (node.type) {
    case 'mindmap':
      return { width: Math.min(width, 210), height: 44 };
    case 'text':
      return { width, height: 52 };
    case 'shape':
      return { width, height: 104 };
    case 'note':
      return { width, height: 132 };
    case 'chart':
      return { width, height: 260 };
    case 'table':
      return { width, height: 230 };
    case 'sales_funnel':
      return { width: Math.max(width, 460), height: 380 };
    case 'value_ladder':
      return { width: Math.max(width, 560), height: 410 };
    case 'checklist':
      return { width: Math.max(width, 320), height: 220 };
    default:
      return { width, height: 185 };
  }
}

/**
 * Returns all movable (non-frame, non-drawing) node IDs that belong to the same
 * connected flow(s) as any of the provided seed node IDs.
 */
export function getConnectedFlowNodeIds(
  seedIds: string[],
  nodes: CanvasNode[],
  edges: CanvasEdge[]
): string[] {
  if (seedIds.length === 0) return [];
  const movableSet = new Set(
    nodes.filter((n) => n.type !== 'frame' && n.type !== 'drawing').map((n) => n.id)
  );
  const adj = new Map<string, Set<string>>();
  movableSet.forEach((id) => adj.set(id, new Set()));

  const link = (a: string, b: string) => {
    if (a === b || !movableSet.has(a) || !movableSet.has(b)) return;
    adj.get(a)!.add(b);
    adj.get(b)!.add(a);
  };

  edges.forEach((e) => link(e.from, e.to));
  nodes.forEach((n) => {
    if (n.parentNodeId) link(n.parentNodeId, n.id);
  });

  const visited = new Set<string>();
  const queue: string[] = [];

  for (const id of seedIds) {
    if (movableSet.has(id) && !visited.has(id)) {
      visited.add(id);
      queue.push(id);
    }
  }

  while (queue.length > 0) {
    const cur = queue.shift()!;
    for (const nxt of adj.get(cur) ?? []) {
      if (!visited.has(nxt)) {
        visited.add(nxt);
        queue.push(nxt);
      }
    }
  }

  return Array.from(visited);
}

/**
 * Partitions all movable nodes into connected components (size >= 2).
 */
export function getConnectedFlowComponents(
  nodes: CanvasNode[],
  edges: CanvasEdge[]
): string[][] {
  const movable = nodes.filter((n) => n.type !== 'frame' && n.type !== 'drawing');
  const movableSet = new Set(movable.map((n) => n.id));
  const adj = new Map<string, Set<string>>();
  movable.forEach((n) => adj.set(n.id, new Set()));

  const link = (a: string, b: string) => {
    if (a === b || !movableSet.has(a) || !movableSet.has(b)) return;
    adj.get(a)!.add(b);
    adj.get(b)!.add(a);
  };

  edges.forEach((e) => link(e.from, e.to));
  movable.forEach((n) => {
    if (n.parentNodeId) link(n.parentNodeId, n.id);
  });

  const visited = new Set<string>();
  const components: string[][] = [];

  for (const n of movable) {
    if (visited.has(n.id)) continue;
    const comp: string[] = [];
    const queue = [n.id];
    visited.add(n.id);
    while (queue.length > 0) {
      const cur = queue.shift()!;
      comp.push(cur);
      for (const nxt of adj.get(cur) ?? []) {
        if (!visited.has(nxt)) {
          visited.add(nxt);
          queue.push(nxt);
        }
      }
    }
    if (comp.length >= 2) {
      components.push(comp);
    }
  }

  return components;
}

/**
 * Subtree-aware hierarchical layout for funnels, flowcharts, mindmaps, and selected groups:
 * - Generous horizontal & vertical separation so arrows, labels, and distinct branches breathe.
 * - Subtree height allocation keeps sibling branches visually grouped and separated from other branches.
 * - Strictly overlap-free per column, with right-to-left parent centering.
 * - Scoped via `options.targetNodeIds` so you can organize only selected nodes or a single flow in place.
 */
export function computeAutoLayout(
  nodes: CanvasNode[],
  edges: CanvasEdge[],
  nodeDims: Record<string, MeasuredDims>,
  options?: AutoLayoutOptions
): Record<string, Partial<CanvasNode>> {
  const targetSet =
    options?.targetNodeIds && options.targetNodeIds.length > 0
      ? new Set(options.targetNodeIds)
      : null;

  const movable = nodes.filter(
    (n) =>
      n.type !== 'frame' &&
      n.type !== 'drawing' &&
      (!targetSet || targetSet.has(n.id))
  );
  if (movable.length <= 1) return {};

  const nodeMap = new Map<string, CanvasNode>();
  const sizeMap = new Map<string, { width: number; height: number }>();
  movable.forEach((n) => {
    nodeMap.set(n.id, n);
    sizeMap.set(n.id, estimateNodeSize(n, nodeDims[n.id]));
  });

  const outAdj = new Map<string, string[]>();
  const inAdj = new Map<string, string[]>();
  const undirAdj = new Map<string, Set<string>>();

  movable.forEach((n) => {
    outAdj.set(n.id, []);
    inAdj.set(n.id, []);
    undirAdj.set(n.id, new Set());
  });

  const seenDirected = new Set<string>();
  const addDirected = (from: string, to: string) => {
    if (from === to) return;
    if (!nodeMap.has(from) || !nodeMap.has(to)) return;
    const key = `${from}->${to}`;
    if (seenDirected.has(key)) return;
    seenDirected.add(key);
    outAdj.get(from)!.push(to);
    inAdj.get(to)!.push(from);
    undirAdj.get(from)!.add(to);
    undirAdj.get(to)!.add(from);
  };

  edges.forEach((e) => addDirected(e.from, e.to));
  movable.forEach((n) => {
    if (n.parentNodeId) addDirected(n.parentNodeId, n.id);
  });

  // Partition movable nodes into connected components and isolated nodes
  const visited = new Set<string>();
  const connectedComponents: CanvasNode[][] = [];
  const isolatedNodes: CanvasNode[] = [];

  for (const n of movable) {
    if (visited.has(n.id)) continue;
    const comp: CanvasNode[] = [];
    const queue = [n.id];
    visited.add(n.id);
    while (queue.length > 0) {
      const cur = queue.shift()!;
      comp.push(nodeMap.get(cur)!);
      for (const nxt of undirAdj.get(cur) ?? []) {
        if (!visited.has(nxt)) {
          visited.add(nxt);
          queue.push(nxt);
        }
      }
    }
    if (comp.length >= 2) {
      connectedComponents.push(comp);
    } else {
      isolatedNodes.push(comp[0]);
    }
  }

  // Sort components top-to-bottom by their existing top Y
  connectedComponents.sort((a, b) => {
    const minYa = Math.min(...a.map((n) => n.y));
    const minYb = Math.min(...b.map((n) => n.y));
    return minYa - minYb;
  });

  const originX = Math.round(Math.min(...movable.map((n) => n.x)) / 10) * 10;
  const originY = Math.round(Math.min(...movable.map((n) => n.y)) / 10) * 10;

  const targetPos = new Map<string, { x: number; y: number }>();
  const isSingleFlowOnly =
    connectedComponents.length === 1 && isolatedNodes.length === 0;

  const COMP_GAP = 136;
  let cursorY = originY;

  for (const comp of connectedComponents) {
    const compIds = new Set(comp.map((n) => n.id));
    const isMindmapComp = comp.every((n) => n.type === 'mindmap');

    // Generous breathing room so edges, labels, and branches stay visually distinct
    const colGap = isMindmapComp ? 96 : 124;
    const rowGap = isMindmapComp ? 32 : 56;
    const branchGap = isMindmapComp ? 24 : 36;

    // Identify roots (in-degree 0 inside component); fallback to leftmost node on cycles
    let roots = comp.filter(
      (n) => (inAdj.get(n.id) ?? []).filter((p) => compIds.has(p)).length === 0
    );
    if (roots.length === 0) {
      roots = [[...comp].sort((a, b) => a.x - b.x || a.y - b.y)[0]];
    } else {
      roots.sort((a, b) => a.y - b.y || a.x - b.x);
    }

    // Assign column depth via cycle-safe longest-path relaxation
    const depth = new Map<string, number>();
    const maxDepth = comp.length - 1;
    const bfsQueue: string[] = [];

    roots.forEach((r) => {
      depth.set(r.id, 0);
      bfsQueue.push(r.id);
    });

    while (bfsQueue.length > 0) {
      const cur = bfsQueue.shift()!;
      const curD = depth.get(cur) ?? 0;
      for (const childId of outAdj.get(cur) ?? []) {
        if (!compIds.has(childId)) continue;
        const nextD = Math.min(curD + 1, maxDepth);
        const existing = depth.get(childId);
        if (existing === undefined || (nextD > existing && nextD <= maxDepth)) {
          depth.set(childId, nextD);
          if (nextD < maxDepth) {
            bfsQueue.push(childId);
          }
        }
      }
    }

    for (const n of comp) {
      if (!depth.has(n.id)) depth.set(n.id, 0);
    }

    // Build a clean spanning forest for subtree-aware vertical spacing
    const treeChildren = new Map<string, string[]>();
    const primaryParent = new Map<string, string>();
    comp.forEach((n) => treeChildren.set(n.id, []));

    const nodesByDepth = [...comp].sort(
      (a, b) => (depth.get(a.id) ?? 0) - (depth.get(b.id) ?? 0) || a.y - b.y || a.x - b.x
    );
    const rootSet = new Set(roots.map((r) => r.id));
    const treeRoots: string[] = roots.map((r) => r.id);

    for (const n of nodesByDepth) {
      if (rootSet.has(n.id)) continue;
      const myD = depth.get(n.id) ?? 0;
      const validParents = (inAdj.get(n.id) ?? []).filter(
        (p) => compIds.has(p) && (depth.get(p) ?? 0) < myD
      );
      if (validParents.length > 0) {
        // Prefer parent from closest previous layer, tie-breaking by vertical proximity
        validParents.sort((pa, pb) => {
          const da = depth.get(pa) ?? 0;
          const db = depth.get(pb) ?? 0;
          if (da !== db) return db - da;
          const na = nodeMap.get(pa)!;
          const nb = nodeMap.get(pb)!;
          return Math.abs(na.y - n.y) - Math.abs(nb.y - n.y);
        });
        const chosen = validParents[0];
        primaryParent.set(n.id, chosen);
        treeChildren.get(chosen)!.push(n.id);
      } else {
        treeRoots.push(n.id);
      }
    }

    // Sort each parent's children by existing vertical order so user ordering stays intact
    treeChildren.forEach((children) => {
      children.sort((a, b) => {
        const na = nodeMap.get(a)!;
        const nb = nodeMap.get(b)!;
        return na.y - nb.y || na.x - nb.x;
      });
    });

    // Compute subtree heights recursively (with extra branchGap between multi-child subtrees)
    const subtreeH = new Map<string, number>();
    const computeSubtreeHeight = (id: string, stack: Set<string>): number => {
      if (subtreeH.has(id)) return subtreeH.get(id)!;
      const ownH = sizeMap.get(id)!.height;
      const children = (treeChildren.get(id) ?? []).filter((c) => !stack.has(c));
      if (children.length === 0) {
        subtreeH.set(id, ownH);
        return ownH;
      }
      stack.add(id);
      let totalChildrenH = 0;
      children.forEach((c, idx) => {
        const ch = computeSubtreeHeight(c, stack);
        totalChildrenH += ch;
        if (idx < children.length - 1) {
          const nextHasKids = (treeChildren.get(children[idx + 1])?.length ?? 0) > 0;
          const curHasKids = (treeChildren.get(c)?.length ?? 0) > 0;
          totalChildrenH += rowGap + (curHasKids || nextHasKids ? branchGap : 0);
        }
      });
      stack.delete(id);
      const h = Math.max(ownH, totalChildrenH);
      subtreeH.set(id, h);
      return h;
    };

    treeRoots.forEach((r) => computeSubtreeHeight(r, new Set()));

    // Place nodes top-down inside their allocated subtree slots
    const localY = new Map<string, number>();
    const placeSubtree = (id: string, topY: number, stack: Set<string>) => {
      const ownH = sizeMap.get(id)!.height;
      const slotH = subtreeH.get(id) ?? ownH;
      const children = (treeChildren.get(id) ?? []).filter((c) => !stack.has(c));

      if (children.length === 0) {
        localY.set(id, topY + (slotH - ownH) / 2);
        return;
      }

      // Compute exact total span of children
      let childrenSpan = 0;
      children.forEach((c, idx) => {
        childrenSpan += subtreeH.get(c) ?? sizeMap.get(c)!.height;
        if (idx < children.length - 1) {
          const nextHasKids = (treeChildren.get(children[idx + 1])?.length ?? 0) > 0;
          const curHasKids = (treeChildren.get(c)?.length ?? 0) > 0;
          childrenSpan += rowGap + (curHasKids || nextHasKids ? branchGap : 0);
        }
      });

      let childY = topY + Math.max(0, (slotH - childrenSpan) / 2);
      stack.add(id);
      children.forEach((c, idx) => {
        const ch = subtreeH.get(c) ?? sizeMap.get(c)!.height;
        placeSubtree(c, childY, stack);
        childY += ch;
        if (idx < children.length - 1) {
          const nextHasKids = (treeChildren.get(children[idx + 1])?.length ?? 0) > 0;
          const curHasKids = (treeChildren.get(c)?.length ?? 0) > 0;
          childY += rowGap + (curHasKids || nextHasKids ? branchGap : 0);
        }
      });
      stack.delete(id);

      // Center parent visually across its direct children
      const firstChild = children[0];
      const lastChild = children[children.length - 1];
      const firstTop = localY.get(firstChild) ?? topY;
      const lastBottom =
        (localY.get(lastChild) ?? topY) + sizeMap.get(lastChild)!.height;
      const childrenMid = (firstTop + lastBottom) / 2;
      localY.set(id, childrenMid - ownH / 2);
    };

    let rootCursor = 0;
    treeRoots.forEach((r, idx) => {
      const rh = subtreeH.get(r) ?? sizeMap.get(r)!.height;
      placeSubtree(r, rootCursor, new Set());
      rootCursor += rh + (idx < treeRoots.length - 1 ? rowGap + branchGap : 0);
    });

    // Pull multi-parent merge nodes (e.g., 2 adsets -> 1 LP) toward the midpoint of ALL their parents
    for (const n of nodesByDepth) {
      const parents = (inAdj.get(n.id) ?? []).filter(
        (p) => compIds.has(p) && localY.has(p) && (depth.get(p) ?? 0) < (depth.get(n.id) ?? 0)
      );
      if (parents.length >= 2) {
        const avgCenter =
          parents.reduce(
            (sum, p) => sum + (localY.get(p)! + sizeMap.get(p)!.height / 2),
            0
          ) / parents.length;
        localY.set(n.id, avgCenter - sizeMap.get(n.id)!.height / 2);
      }
    }

    // Group into columns
    const columns = new Map<number, CanvasNode[]>();
    let highestCol = 0;
    for (const n of comp) {
      const d = depth.get(n.id) ?? 0;
      highestCol = Math.max(highestCol, d);
      if (!columns.has(d)) columns.set(d, []);
      columns.get(d)!.push(n);
    }

    // Helper: enforce strict non-overlap in a single column (with extra gap across different parent groups)
    const resolveColumnOverlaps = (c: number) => {
      const colNodes = columns.get(c) ?? [];
      if (colNodes.length <= 1) return;
      colNodes.sort((a, b) => {
        const ya = localY.get(a.id) ?? a.y;
        const yb = localY.get(b.id) ?? b.y;
        if (Math.abs(ya - yb) > 1) return ya - yb;
        return a.y - b.y;
      });
      for (let i = 1; i < colNodes.length; i++) {
        const prev = colNodes[i - 1];
        const curr = colNodes[i];
        const prevBottom = (localY.get(prev.id) ?? 0) + sizeMap.get(prev.id)!.height;
        const sameParent =
          primaryParent.get(prev.id) !== undefined &&
          primaryParent.get(prev.id) === primaryParent.get(curr.id);
        const minGap = sameParent ? rowGap : rowGap + branchGap;
        const curTop = localY.get(curr.id) ?? 0;
        if (curTop < prevBottom + minGap) {
          localY.set(curr.id, prevBottom + minGap);
        }
      }
    };

    // Pass 1: resolve overlaps forward column-by-column
    for (let c = 0; c <= highestCol; c++) {
      resolveColumnOverlaps(c);
    }

    // Pass 2: gently re-center parents over their resolved children (right-to-left) & re-verify overlaps
    for (let c = highestCol - 1; c >= 0; c--) {
      const colNodes = columns.get(c) ?? [];
      for (const n of colNodes) {
        const kids = (outAdj.get(n.id) ?? []).filter(
          (k) => compIds.has(k) && (depth.get(k) ?? 0) > c && localY.has(k)
        );
        if (kids.length > 0) {
          const minTop = Math.min(...kids.map((k) => localY.get(k)!));
          const maxBottom = Math.max(
            ...kids.map((k) => localY.get(k)! + sizeMap.get(k)!.height)
          );
          const mid = (minTop + maxBottom) / 2;
          localY.set(n.id, mid - sizeMap.get(n.id)!.height / 2);
        }
      }
      resolveColumnOverlaps(c);
    }

    // Compute horizontal column X offsets based on actual widest node in each column
    const colX: number[] = [];
    let accX = 0;
    for (let c = 0; c <= highestCol; c++) {
      colX[c] = accX;
      const colNodes = columns.get(c) ?? [];
      const maxW = colNodes.reduce(
        (m, n) => Math.max(m, sizeMap.get(n.id)!.width),
        180
      );
      accX += maxW + colGap;
    }

    // Normalize localY so minimum Y is 0
    const minLocalY = Math.min(...comp.map((n) => localY.get(n.id) ?? 0));
    const maxLocalBottom = Math.max(
      ...comp.map((n) => (localY.get(n.id) ?? 0) + sizeMap.get(n.id)!.height)
    );
    const compHeight = Math.max(100, maxLocalBottom - minLocalY);

    // Anchor component smartly:
    // - If organizing a single flow in isolation, keep its primary root anchored in place so it never jumps!
    // - Otherwise stack cleanly below cursorY at originX.
    let anchorX = originX;
    let anchorTopY = cursorY;

    if (isSingleFlowOnly) {
      anchorX = Math.round(Math.min(...comp.map((n) => n.x)) / 10) * 10;
      if (roots.length === 1) {
        const root = roots[0];
        const rootNormY = (localY.get(root.id) ?? 0) - minLocalY;
        const rootHeight = sizeMap.get(root.id)!.height;
        const desiredRootTop = root.y;
        anchorTopY = Math.round((desiredRootTop - rootNormY) / 10) * 10;
        // Guard against extreme negative drift if root height changed
        if (!Number.isFinite(anchorTopY) || rootHeight <= 0) {
          anchorTopY = originY;
        }
      } else {
        anchorTopY = Math.round(Math.min(...comp.map((n) => n.y)) / 10) * 10;
      }
    }

    for (const n of comp) {
      const c = depth.get(n.id) ?? 0;
      const normY = (localY.get(n.id) ?? 0) - minLocalY;
      targetPos.set(n.id, {
        x: Math.round((anchorX + colX[c]) / 10) * 10,
        y: Math.round((anchorTopY + normY) / 10) * 10,
      });
    }

    cursorY = anchorTopY + compHeight + COMP_GAP;
  }

  // Arrange isolated standalone blocks cleanly with generous gaps and smart orientation
  if (isolatedNodes.length > 0) {
    const gridColGap = 56;
    const gridRowGap = 48;

    const minIsoX = Math.min(...isolatedNodes.map((n) => n.x));
    const maxIsoX = Math.max(...isolatedNodes.map((n) => n.x));
    const minIsoY = Math.min(...isolatedNodes.map((n) => n.y));
    const maxIsoY = Math.max(...isolatedNodes.map((n) => n.y));
    const spanX = maxIsoX - minIsoX;
    const spanY = maxIsoY - minIsoY;

    let maxCols: number;
    if (connectedComponents.length === 0 && isolatedNodes.length <= 5 && spanY > spanX * 1.5) {
      // User already stacked them roughly vertically -> align into 1 crisp column
      maxCols = 1;
      isolatedNodes.sort((a, b) => a.y - b.y || a.x - b.x);
    } else if (
      connectedComponents.length === 0 &&
      isolatedNodes.length <= 5 &&
      spanX > spanY * 1.5
    ) {
      // User already placed them roughly horizontally -> align into 1 crisp row
      maxCols = isolatedNodes.length;
      isolatedNodes.sort((a, b) => a.x - b.x || a.y - b.y);
    } else {
      maxCols = Math.min(4, Math.max(2, Math.ceil(Math.sqrt(isolatedNodes.length))));
      isolatedNodes.sort((a, b) => {
        const rowDiff = Math.round(a.y / 160) - Math.round(b.y / 160);
        if (rowDiff !== 0) return rowDiff;
        return a.x - b.x;
      });
    }

    // Compute uniform column widths across rows so grid columns line up cleanly
    const colMaxWidths: number[] = Array(maxCols).fill(0);
    isolatedNodes.forEach((n, i) => {
      const col = i % maxCols;
      colMaxWidths[col] = Math.max(colMaxWidths[col], sizeMap.get(n.id)!.width);
    });

    const startX = connectedComponents.length === 0 ? originX : originX;
    let rowY = connectedComponents.length === 0 ? originY : cursorY;

    for (let rowStart = 0; rowStart < isolatedNodes.length; rowStart += maxCols) {
      const rowItems = isolatedNodes.slice(rowStart, rowStart + maxCols);
      let x = startX;
      let rowMaxH = 0;

      rowItems.forEach((n, colIdx) => {
        const { height } = sizeMap.get(n.id)!;
        targetPos.set(n.id, {
          x: Math.round(x / 10) * 10,
          y: Math.round(rowY / 10) * 10,
        });
        x += colMaxWidths[colIdx] + gridColGap;
        rowMaxH = Math.max(rowMaxH, height);
      });

      rowY += rowMaxH + gridRowGap;
    }
  }

  // Build minimal patch dictionary only for nodes whose positions changed
  const patches: Record<string, Partial<CanvasNode>> = {};
  for (const n of movable) {
    const pos = targetPos.get(n.id);
    if (!pos) continue;
    if (Math.abs(n.x - pos.x) > 1 || Math.abs(n.y - pos.y) > 1) {
      patches[n.id] = { x: pos.x, y: pos.y };
    }
  }

  return patches;
}
