import { useCallback, useEffect, useRef, useState } from "react";
import Icon from "./Icon";

const WORLD_WIDTH = 3200;
const WORLD_HEIGHT = 2200;
const MIN_SCALE = 0.4;
const MAX_SCALE = 2;
const NODE_W = 220;
const NODE_H = 72;
const COL = 260;
const ROW = 110;

const newId = () => `n${Date.now()}${Math.floor(Math.random() * 1000)}`;

/**
 * Positions for nodes saved without x/y (older documents): roots at the left,
 * children one column right, stacked under their parent. Display only, never
 * saved unless the person drags the node.
 */
export function withPositions(nodes) {
  if (nodes.every((n) => Number.isFinite(n.x) && Number.isFinite(n.y))) return nodes;
  const byParent = {};
  for (const n of nodes) (byParent[n.parentId ?? "__root"] ||= []).push(n);
  const placed = {};
  let row = 0;
  const place = (n, depth) => {
    const kids = byParent[n.id] || [];
    const startRow = row;
    kids.forEach((k) => place(k, depth + 1));
    if (!kids.length) row += 1;
    const y = 40 + ((startRow + Math.max(row - 1, startRow)) / 2) * ROW;
    placed[n.id] = { x: 40 + depth * COL, y };
  };
  (byParent.__root || []).forEach((r) => place(r, 0));
  return nodes.map((n) =>
    Number.isFinite(n.x) && Number.isFinite(n.y) ? n : { ...n, ...(placed[n.id] || { x: 40, y: 40 + row++ * ROW }) }
  );
}

/**
 * Pan/zoom/drag tree canvas. Nodes are plain objects { id, text, x, y, parentId }.
 *
 * Props:
 *  - nodes, onNodesChange(nodes)
 *  - renderBadge(node): optional content under a node's text (tags)
 *  - onSelectionChange(id), toolbar: extra controls shown beside the zoom buttons
 *  - height: CSS height of the viewport (default 560px)
 *
 * Keyboard: double-click or Enter on a node edits it. While editing, Enter saves
 * and starts a sibling, Tab saves and starts a child, Escape cancels, and
 * Shift+Enter adds a line break. Delete removes the selected node (not the root).
 */
export default function TreeCanvas({
  nodes: rawNodes,
  onNodesChange,
  accentClass = "border-accent",
  emptyHint = "Click a node, then “Add node” to branch out.",
  renderBadge,
  onSelectionChange,
  toolbar,
  height = "560px",
}) {
  const nodes = withPositions(rawNodes);
  const [pan, setPan] = useState({ x: 40, y: 40 });
  const [scale, setScale] = useState(1);
  const [selectedId, setSelectedIdState] = useState(nodes[0]?.id ?? null);
  const [editingId, setEditingIdState] = useState(null);
  const editingRef = useRef(null);
  const setEditingId = (id) => {
    editingRef.current = id;
    setEditingIdState(id);
  };
  const viewportRef = useRef(null);
  const dragState = useRef(null);
  const nodesRef = useRef(nodes);
  const createdRef = useRef(new Set()); // points added in this visit (Escape may drop them while empty)
  nodesRef.current = nodes;

  const setSelectedId = useCallback(
    (id) => {
      setSelectedIdState(id);
      onSelectionChange?.(id);
    },
    [onSelectionChange]
  );

  useEffect(() => {
    onSelectionChange?.(selectedId);
    // Report the initial selection once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const updateNode = useCallback(
    (id, patch) => onNodesChange(nodesRef.current.map((n) => (n.id === id ? { ...n, ...patch } : n))),
    [onNodesChange]
  );

  function onBackgroundMouseDown(e) {
    if (e.target !== e.currentTarget) return;
    dragState.current = { type: "pan", startX: e.clientX, startY: e.clientY, origin: pan };
    document.addEventListener("mousemove", onDocMouseMove);
    document.addEventListener("mouseup", onDocMouseUp);
  }

  function onNodeMouseDown(e, node) {
    e.stopPropagation();
    setSelectedId(node.id);
    dragState.current = { type: "node", nodeId: node.id, startX: e.clientX, startY: e.clientY, origin: { x: node.x, y: node.y }, moved: false };
    document.addEventListener("mousemove", onDocMouseMove);
    document.addEventListener("mouseup", onDocMouseUp);
  }

  function onDocMouseMove(e) {
    const d = dragState.current;
    if (!d) return;
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    if (d.type === "pan") {
      setPan({ x: d.origin.x + dx, y: d.origin.y + dy });
    } else if (Math.abs(dx) + Math.abs(dy) > 2) {
      d.moved = true;
      updateNode(d.nodeId, { x: d.origin.x + dx / scale, y: d.origin.y + dy / scale });
    }
  }

  function onDocMouseUp() {
    dragState.current = null;
    document.removeEventListener("mousemove", onDocMouseMove);
    document.removeEventListener("mouseup", onDocMouseUp);
  }

  // Wheel zooms the canvas instead of scrolling the page (needs a non-passive listener).
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const onWheel = (e) => {
      e.preventDefault();
      setScale((s) => Math.min(MAX_SCALE, Math.max(MIN_SCALE, s - e.deltaY * 0.001)));
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  const zoomBy = (delta) => setScale((s) => Math.min(MAX_SCALE, Math.max(MIN_SCALE, +(s + delta).toFixed(2))));
  const resetView = () => {
    setPan({ x: 40, y: 40 });
    setScale(1);
  };

  /** Adds a node under parentId (after applying `base` edits) and starts editing it. */
  function addChild(parentId, base = nodesRef.current, text = "") {
    const parent = base.find((n) => n.id === parentId);
    const siblings = base.filter((n) => n.parentId === parentId);
    const id = newId();
    const newNode = { id, text, parentId, x: (parent?.x ?? 0) + COL, y: (parent?.y ?? 0) + siblings.length * ROW };
    createdRef.current.add(id);
    onNodesChange([...base, newNode]);
    setSelectedId(id);
    setEditingId(id);
  }

  function descendantsOf(id) {
    const found = new Set([id]);
    let changed = true;
    while (changed) {
      changed = false;
      for (const n of nodesRef.current) {
        if (found.has(n.parentId) && !found.has(n.id)) {
          found.add(n.id);
          changed = true;
        }
      }
    }
    found.delete(id);
    return found;
  }

  /** Deletes a point. A point with others under it asks first, since its whole branch goes too. */
  function confirmDelete(node) {
    const under = descendantsOf(node.id).size;
    if (under > 0) {
      const name = node.text ? `“${node.text}”` : "this point";
      if (!window.confirm(`Delete ${name} and its ${under} sub-point${under === 1 ? "" : "s"}?`)) return;
    }
    deleteNode(node.id);
  }

  function deleteNode(id) {
    const toDelete = new Set([id]);
    let changed = true;
    while (changed) {
      changed = false;
      for (const n of nodesRef.current) {
        if (toDelete.has(n.parentId) && !toDelete.has(n.id)) {
          toDelete.add(n.id);
          changed = true;
        }
      }
    }
    onNodesChange(nodesRef.current.filter((n) => !toDelete.has(n.id)));
    if (selectedId && toDelete.has(selectedId)) setSelectedId(null);
  }

  function commitText(node, value) {
    const text = value.trim() || node.text || "Untitled";
    return nodesRef.current.map((n) => (n.id === node.id ? { ...n, text } : n));
  }

  function onEditKeyDown(e, node) {
    if (e.key === "Escape") {
      e.preventDefault();
      setEditingId(null);
      // A point just added and left empty is dropped on Escape; an existing one never is.
      if (!node.text && createdRef.current.has(node.id) && descendantsOf(node.id).size === 0) deleteNode(node.id);
      return;
    }
    if (e.key === "Tab" && !e.shiftKey) {
      e.preventDefault();
      addChild(node.id, commitText(node, e.currentTarget.value));
      return;
    }
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      const next = commitText(node, e.currentTarget.value);
      if (node.parentId) addChild(node.parentId, next);
      else {
        onNodesChange(next);
        setEditingId(null);
      }
    }
  }

  function onNodeKeyDown(e, node) {
    if (editingId === node.id) return;
    if (e.key === "Enter" || e.key === "F2") {
      e.preventDefault();
      setEditingId(node.id);
    } else if ((e.key === "Delete" || e.key === "Backspace") && node.parentId) {
      e.preventDefault();
      confirmDelete(node);
    }
  }

  const nodeById = Object.fromEntries(nodes.map((n) => [n.id, n]));
  const iconBtn = "grid h-7 w-7 place-items-center rounded-md text-ink-2 hover:bg-bg-soft hover:text-ink";

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 rounded-[10px] border border-line bg-bg px-1.5 py-1">
          <button type="button" onClick={() => zoomBy(-0.1)} className={iconBtn} aria-label="Zoom out">
            <Icon name="remove" className="text-[18px]" />
          </button>
          <span className="mono w-11 text-center text-xs text-ink-3">{Math.round(scale * 100)}%</span>
          <button type="button" onClick={() => zoomBy(0.1)} className={iconBtn} aria-label="Zoom in">
            <Icon name="add" className="text-[18px]" />
          </button>
          <span className="mx-1 h-5 w-px bg-line" />
          <button type="button" onClick={resetView} className={iconBtn} aria-label="Reset view">
            <Icon name="center_focus_strong" className="text-[18px]" />
          </button>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {toolbar}
          <button
            type="button"
            onClick={() => addChild(selectedId ?? nodes[0]?.id)}
            disabled={!nodes.length}
            className="inline-flex items-center gap-1.5 rounded-[10px] border border-accent bg-accent px-3 py-1.5 text-[13px] font-semibold text-white hover:bg-accent-hover disabled:opacity-40"
          >
            <Icon name="add_circle" className="text-[18px]" />
            Add node
          </button>
        </div>
      </div>

      <div
        ref={viewportRef}
        onMouseDown={onBackgroundMouseDown}
        role="tree"
        aria-label="Tree"
        className="relative w-full cursor-grab overflow-hidden rounded-[16px] border border-line bg-bg-soft active:cursor-grabbing"
        style={{
          height,
          backgroundImage: "radial-gradient(var(--color-line-2) 1px, transparent 1px)",
          backgroundSize: "22px 22px",
        }}
      >
        {nodes.length === 0 && (
          <div className="absolute inset-0 flex items-center justify-center px-8 text-center text-sm text-ink-2">{emptyHint}</div>
        )}
        <div
          onMouseDown={onBackgroundMouseDown}
          className="absolute left-0 top-0"
          style={{ width: WORLD_WIDTH, height: WORLD_HEIGHT, transform: `translate(${pan.x}px, ${pan.y}px) scale(${scale})`, transformOrigin: "0 0" }}
        >
          <svg width={WORLD_WIDTH} height={WORLD_HEIGHT} className="pointer-events-none absolute left-0 top-0" aria-hidden="true">
            {nodes
              .filter((n) => n.parentId && nodeById[n.parentId])
              .map((n) => {
                const p = nodeById[n.parentId];
                const x1 = p.x + NODE_W;
                const y1 = p.y + NODE_H / 2;
                const x2 = n.x;
                const y2 = n.y + NODE_H / 2;
                const midX = (x1 + x2) / 2;
                return (
                  <path
                    key={n.id}
                    d={`M ${x1} ${y1} C ${midX} ${y1}, ${midX} ${y2}, ${x2} ${y2}`}
                    stroke={n.status === "ruled" ? "var(--color-line)" : "var(--color-line-2)"}
                    strokeWidth={1.5}
                    strokeDasharray={n.status === "ruled" ? "4 4" : undefined}
                    fill="none"
                  />
                );
              })}
          </svg>

          {nodes.map((node) => {
            const selected = selectedId === node.id;
            const isRoot = !node.parentId;
            return (
              <div
                key={node.id}
                role="treeitem"
                aria-selected={selected}
                aria-label={node.text || "New node"}
                data-parent={node.parentId ?? ""}
                tabIndex={0}
                onMouseDown={(e) => onNodeMouseDown(e, node)}
                onFocus={() => selectedId !== node.id && setSelectedId(node.id)}
                onDoubleClick={() => setEditingId(node.id)}
                onKeyDown={(e) => onNodeKeyDown(e, node)}
                style={{ left: node.x, top: node.y, width: isRoot ? NODE_W + 10 : NODE_W, minHeight: NODE_H }}
                className={`absolute select-none rounded-xl px-3 py-2.5 text-[13px] leading-snug ${
                  isRoot ? "border-[1.5px] border-accent font-semibold shadow-[var(--shadow-card)]" : "border border-line-2 shadow-[0_1px_2px_rgba(16,24,40,.05)]"
                } ${selected ? `ring-2 ring-accent/30 ${isRoot ? "" : accentClass}` : ""} ${node.status === "ruled" ? "border-dashed bg-bg-soft text-ink-2" : "bg-bg"}`}
              >
                {isRoot && <small className="mono mb-1 block text-[11px] font-medium text-accent">The question</small>}
                {editingId === node.id ? (
                  <textarea
                    autoFocus
                    aria-label="Node text"
                    defaultValue={node.text}
                    placeholder="Type, then Tab for a child or Enter for a sibling"
                    onMouseDown={(e) => e.stopPropagation()}
                    onKeyDown={(e) => onEditKeyDown(e, node)}
                    onBlur={(e) => {
                      // Tab/Enter already saved this text and moved on to a new node.
                      if (editingRef.current !== node.id) return;
                      onNodesChange(commitText(node, e.target.value));
                      setEditingId(null);
                    }}
                    className="w-full resize-none bg-transparent text-[13px] text-ink outline-none placeholder:text-ink-3"
                    rows={2}
                  />
                ) : (
                  <div className={`pr-5 ${node.parentId && nodeById[node.parentId] && !nodeById[node.parentId].parentId ? "font-semibold" : ""}`}>
                    {node.text}
                  </div>
                )}
                {renderBadge?.(node)}
                {!isRoot && (
                  <button
                    type="button"
                    tabIndex={-1}
                    onMouseDown={(e) => e.stopPropagation()}
                    onClick={() => confirmDelete(node)}
                    className="absolute right-1 top-1 grid h-5 w-5 place-items-center rounded text-ink-3 hover:bg-bg-soft hover:text-ink"
                    aria-label={`Delete ${node.text || "node"}`}
                  >
                    <Icon name="close" className="text-[14px]" />
                  </button>
                )}
                <button
                  type="button"
                  tabIndex={-1}
                  onMouseDown={(e) => e.stopPropagation()}
                  onClick={() => addChild(node.id)}
                  className="absolute -right-3 top-1/2 grid h-6 w-6 -translate-y-1/2 place-items-center rounded-full bg-accent text-white shadow hover:bg-accent-hover"
                  aria-label={`Add a branch under ${node.text || "this node"}`}
                >
                  <Icon name="add" className="text-[14px]" />
                </button>
              </div>
            );
          })}
        </div>
      </div>
      <p className="text-xs text-ink-3">
        Double-click a box to edit. While typing, Tab adds a branch under it and Enter adds one beside it.
      </p>
    </div>
  );
}
