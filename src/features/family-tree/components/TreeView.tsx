import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { usePersonStore } from '../../../store/personStore';
import { useTreeStore } from '../../../store/treeStore';
import type { Relationship } from '../../../core/db/schema';
import {
  computeLayout,
  childrenOf,
  spousesOf,
  NODE_W,
  NODE_H,
  type Mode,
} from '../../tree/utils/treeLayout';

const MIN_ZOOM = 0.4;
const MAX_ZOOM = 2;
const MINIMAP_SIZE = 150;

const getYearText = (val?: number | { year: number } | null): string | null => {
  if (!val) return null;
  if (typeof val === 'object') return String(val.year);
  if (val > 0 && val < 3000) return String(val);
  const year = new Date(val).getFullYear();
  return Number.isFinite(year) ? String(year) : null;
};

export const TreeView: React.FC = () => {
  const { persons, relationships, selectedPersonId, setSelectedPerson } = usePersonStore();
  const { activeTreeId, trees } = useTreeStore();
  const navigate = useNavigate();

  const containerRef = useRef<HTMLDivElement | null>(null);
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isAnimating, setIsAnimating] = useState<boolean>(false);
  const [mode, setMode] = useState<Mode>('branch');
  const [viewport, setViewport] = useState<{ width: number; height: number }>({
    width: 800,
    height: 540,
  });

  const dragRef = useRef({
    active: false,
    startX: 0,
    startY: 0,
    originX: 0,
    originY: 0,
  });

  const currentTree = useMemo(
    () =>
      trees.find((t) => t.id === activeTreeId && !t.deletedAt) ??
      trees.find((t) => !t.deletedAt) ??
      null,
    [trees, activeTreeId]
  );

  const activePersons = useMemo(
    () =>
      persons.filter(
        (p) => !p.deletedAt && (!currentTree || p.treeId === currentTree.id)
      ),
    [persons, currentTree]
  );

  const rootPerson = useMemo(
    () =>
      activePersons.find((p) => p.id === selectedPersonId) ??
      activePersons[0] ??
      null,
    [activePersons, selectedPersonId]
  );

  const personMap = useMemo(() => {
    const map = new Map<string, (typeof activePersons)[number]>();
    activePersons.forEach((p) => map.set(p.id, p));
    return map;
  }, [activePersons]);

  const rels = useMemo(
    () => relationships as unknown as Relationship[],
    [relationships]
  );

  // Medir contenedor para centrar con precisión
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => {
      setViewport({
        width: el.clientWidth || 800,
        height: el.clientHeight || 540,
      });
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Layout con useMemo usando tu treeLayout.ts real
  const layoutResult = useMemo(() => {
    if (!rootPerson) {
      return {
        pos: new Map<string, { x: number; y: number }>(),
        width: 800,
        height: 540,
        minX: 0,
        minY: 0,
        maxX: 800,
        maxY: 540,
      };
    }
    return computeLayout(rootPerson.id, 4, mode, rels);
  }, [rootPerson, mode, rels]);

  // Paths SVG memoizados
  const edges = useMemo(() => {
    const list: Array<{
      id: string;
      fromId: string;
      toId: string;
      kind: 'parent-child' | 'spouse';
      d: string;
      x1: number;
      y1: number;
      x2: number;
      y2: number;
    }> = [];
    const seen = new Set<string>();

    for (const id of layoutResult.pos.keys()) {
      const fromPt = layoutResult.pos.get(id);
      if (!fromPt) continue;

      for (const childId of childrenOf(id, rels)) {
        const toPt = layoutResult.pos.get(childId);
        if (!toPt) continue;
        const key = `pc:${id}->${childId}`;
        if (seen.has(key)) continue;
        seen.add(key);

        const x1 = fromPt.x;
        const y1 = fromPt.y + NODE_H / 2;
        const x2 = toPt.x;
        const y2 = toPt.y - NODE_H / 2;
        const midY = (y1 + y2) / 2;

        list.push({
          id: key,
          fromId: id,
          toId: childId,
          kind: 'parent-child',
          d: `M ${x1} ${y1} C ${x1} ${midY}, ${x2} ${midY}, ${x2} ${y2}`,
          x1: fromPt.x,
          y1: fromPt.y,
          x2: toPt.x,
          y2: toPt.y,
        });
      }

      for (const spouseId of spousesOf(id, rels)) {
        const toPt = layoutResult.pos.get(spouseId);
        if (!toPt) continue;
        const [a, b] = id < spouseId ? [id, spouseId] : [spouseId, id];
        const key = `sp:${a}<->${b}`;
        if (seen.has(key)) continue;
        seen.add(key);

        const left = fromPt.x <= toPt.x ? fromPt : toPt;
        const right = fromPt.x <= toPt.x ? toPt : fromPt;
        const x1 = left.x + NODE_W / 2;
        const y1 = left.y;
        const x2 = right.x - NODE_W / 2;
        const y2 = right.y;
        const midX = (x1 + x2) / 2;

        list.push({
          id: key,
          fromId: a,
          toId: b,
          kind: 'spouse',
          d: `M ${x1} ${y1} C ${midX} ${y1 - 14}, ${midX} ${y2 - 14}, ${x2} ${y2}`,
          x1: fromPt.x,
          y1: fromPt.y,
          x2: toPt.x,
          y2: toPt.y,
        });
      }
    }

    return list;
  }, [layoutResult, rels]);

  const centerOnWorldPoint = useCallback(
    (worldX: number, worldY: number, targetZoom?: number, animate = true) => {
      const z = targetZoom ?? zoom;
      setIsAnimating(animate);
      setPan({
        x: viewport.width / 2 - (worldX - layoutResult.minX) * z,
        y: viewport.height / 2 - (worldY - layoutResult.minY) * z,
      });
      if (targetZoom !== undefined) {
        setZoom(targetZoom);
      }
    },
    [zoom, viewport.width, viewport.height, layoutResult.minX, layoutResult.minY]
  );

  const centerOnPerson = useCallback(
    (personId: string, targetZoom?: number, animate = true) => {
      const pt = layoutResult.pos.get(personId);
      if (!pt) return;
      centerOnWorldPoint(pt.x, pt.y, targetZoom, animate);
    },
    [layoutResult.pos, centerOnWorldPoint]
  );

  // Centrar al cargar o cambiar de modo
  useEffect(() => {
    if (rootPerson) {
      centerOnPerson(rootPerson.id, undefined, false);
    }
  }, [rootPerson?.id, mode, viewport.width, viewport.height]); // eslint-disable-line react-hooks/exhaustive-deps

  const applyZoom = (nextZoomRaw: number, anchorX: number, anchorY: number, animate: boolean) => {
    const nextZoom = Number(Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, nextZoomRaw)).toFixed(2));
    if (nextZoom === zoom) return;

    const localX = (anchorX - pan.x) / zoom;
    const localY = (anchorY - pan.y) / zoom;

    setIsAnimating(animate);
    setZoom(nextZoom);
    setPan({
      x: anchorX - localX * nextZoom,
      y: anchorY - localY * nextZoom,
    });
  };

  const handleZoomIn = () =>
    applyZoom(zoom + 0.15, viewport.width / 2, viewport.height / 2, true);

  const handleZoomOut = () =>
    applyZoom(zoom - 0.15, viewport.width / 2, viewport.height / 2, true);

  const handleReset = () => {
    if (rootPerson) {
      centerOnPerson(rootPerson.id, 1, true);
    } else {
      setIsAnimating(true);
      setZoom(1);
      setPan({ x: 0, y: 0 });
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    const rect = containerRef.current?.getBoundingClientRect();
    const ax = rect ? e.clientX - rect.left : viewport.width / 2;
    const ay = rect ? e.clientY - rect.top : viewport.height / 2;
    const delta = e.deltaY < 0 ? 0.1 : -0.1;
    applyZoom(zoom + delta, ax, ay, false);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    setIsAnimating(false);
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      originX: pan.x,
      originY: pan.y,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    setPan({
      x: dragRef.current.originX + (e.clientX - dragRef.current.startX),
      y: dragRef.current.originY + (e.clientY - dragRef.current.startY),
    });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragRef.current.active) {
      dragRef.current.active = false;
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  if (!currentTree || !rootPerson) {
    return (
      <div className="w-full h-[420px] flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 p-6 text-center">
        <p className="font-semibold text-slate-800 mb-1">No hay personas para mostrar</p>
        <p className="text-sm">Selecciona o agrega una persona al árbol para visualizarlo aquí.</p>
      </div>
    );
  }

  const activeId = selectedPersonId ?? rootPerson.id;
  const defaultEdges = edges.filter((e) => e.fromId !== activeId && e.toId !== activeId);
  const highlightedEdges = edges.filter((e) => e.fromId === activeId || e.toId === activeId);

  const minimapScale = Math.min(
    MINIMAP_SIZE / layoutResult.width,
    MINIMAP_SIZE / layoutResult.height
  );
  const miniPadX = (MINIMAP_SIZE - layoutResult.width * minimapScale) / 2;
  const miniPadY = (MINIMAP_SIZE - layoutResult.height * minimapScale) / 2;

  return (
    <div className="relative w-full h-[calc(100vh-8rem)] min-h-[520px] bg-slate-50 rounded-xl border border-slate-200 overflow-hidden select-none">
      {/* Controles superiores */}
      <div className="absolute top-3 left-3 right-3 z-20 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <div className="pointer-events-auto flex items-center gap-1 bg-white/95 backdrop-blur p-1 rounded-lg shadow-sm border border-slate-200">
          {(['branch', 'ancestors', 'descendants'] as Mode[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition ${
                mode === m
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {m === 'branch' ? 'Rama' : m === 'ancestors' ? 'Ancestros' : 'Descendientes'}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => {
            setSelectedPerson(rootPerson.id);
            centerOnPerson(rootPerson.id, zoom, true);
          }}
          className="pointer-events-auto px-3 py-1.5 text-xs font-medium bg-blue-600 text-white rounded-lg shadow-sm hover:bg-blue-700"
        >
          Centrar en mí
        </button>
      </div>

      {/* Lienzo interactivo */}
      <div
        ref={containerRef}
        onWheel={handleWheel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="w-full h-full cursor-grab active:cursor-grabbing touch-none"
      >
        <div
          style={{
            width: layoutResult.width,
            height: layoutResult.height,
            transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
            transformOrigin: '0 0',
            transition: isAnimating
              ? 'transform 300ms cubic-bezier(0.22, 1, 0.36, 1)'
              : 'none',
          }}
        >
          <svg
            width={layoutResult.width}
            height={layoutResult.height}
            viewBox={`${layoutResult.minX} ${layoutResult.minY} ${layoutResult.width} ${layoutResult.height}`}
            className="overflow-visible"
          >
            {/* Líneas normales */}
            {defaultEdges.map((edge) => (
              <path
                key={edge.id}
                d={edge.d}
                fill="none"
                stroke="#CBD5E1"
                strokeWidth={2}
                strokeLinecap="round"
              />
            ))}

            {/* Líneas activas */}
            {highlightedEdges.map((edge) => (
              <path
                key={edge.id}
                d={edge.d}
                fill="none"
                stroke="#3B82F6"
                strokeWidth={2}
                strokeLinecap="round"
              />
            ))}

            {/* Nodos de personas */}
            {Array.from(layoutResult.pos.entries()).map(([id, pt]) => {
              const p = personMap.get(id);
              const isSelected = id === activeId;
              const fullName = p ? `${p.firstName} ${p.lastName ?? ''}`.trim() : id.slice(0, 8);
              const initials = p
                ? `${p.firstName?.[0] ?? ''}${p.lastName?.[0] ?? ''}`.toUpperCase() || '?'
                : '?';
              const birthY = getYearText(p?.birthDate);
              const deathY = getYearText(p?.deathDate);
              const dates = birthY ? `${birthY}${deathY ? ` – ${deathY}` : ''}` : '';

              return (
                <g
                  key={id}
                  transform={`translate(${pt.x - NODE_W / 2}, ${pt.y - NODE_H / 2})`}
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedPerson(id);
                    if (e.ctrlKey || e.metaKey) {
                      centerOnPerson(id, zoom, true);
                    }
                  }}
                  onDoubleClick={(e) => {
                    e.stopPropagation();
                    navigate(`/tree/${currentTree.id}/person/${id}`);
                  }}
                  className="cursor-pointer"
                >
                  <rect
                    width={NODE_W}
                    height={NODE_H}
                    rx={16}
                    fill={isSelected ? '#EFF6FF' : '#FFFFFF'}
                    stroke={isSelected ? '#3B82F6' : '#CBD5E1'}
                    strokeWidth={isSelected ? 2.5 : 1.5}
                  />
                  <circle
                    cx={NODE_W / 2}
                    cy={44}
                    r={24}
                    fill={isSelected ? '#3B82F6' : '#E2E8F0'}
                  />
                  <text
                    x={NODE_W / 2}
                    y={49}
                    textAnchor="middle"
                    fontSize="14"
                    fontWeight="700"
                    fill={isSelected ? '#FFFFFF' : '#334155'}
                  >
                    {initials}
                  </text>
                  <text
                    x={NODE_W / 2}
                    y={92}
                    textAnchor="middle"
                    fontSize="14"
                    fontWeight="700"
                    fill="#0F172A"
                  >
                    {fullName.slice(0, 18)}
                  </text>
                  {dates && (
                    <text
                      x={NODE_W / 2}
                      y={114}
                      textAnchor="middle"
                      fontSize="11"
                      fill="#64748B"
                    >
                      {dates}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* Controles de zoom */}
      <div className="absolute bottom-3 left-3 z-20 flex flex-col gap-1 bg-white/95 backdrop-blur p-1 rounded-xl shadow-md border border-slate-200">
        <button
          type="button"
          onClick={handleZoomIn}
          disabled={zoom >= MAX_ZOOM}
          className="w-8 h-8 hover:bg-slate-100 disabled:opacity-40 rounded font-bold"
        >
          +
        </button>
        <span className="text-[10px] text-center text-slate-500 font-medium">
          {Math.round(zoom * 100)}%
        </span>
        <button
          type="button"
          onClick={handleZoomOut}
          disabled={zoom <= MIN_ZOOM}
          className="w-8 h-8 hover:bg-slate-100 disabled:opacity-40 rounded font-bold"
        >
          −
        </button>
        <button
          type="button"
          onClick={handleReset}
          className="w-8 h-8 hover:bg-slate-100 rounded text-xs border-t border-slate-100"
        >
          ✕
        </button>
      </div>

      {/* Minimapa 150x150 */}
      <svg
        width={MINIMAP_SIZE}
        height={MINIMAP_SIZE}
        viewBox={`${layoutResult.minX} ${layoutResult.minY} ${layoutResult.width} ${layoutResult.height}`}
        onClick={(e) => {
          e.stopPropagation();
          const rect = e.currentTarget.getBoundingClientRect();
          const cx = e.clientX - rect.left;
          const cy = e.clientY - rect.top;
          const worldX = layoutResult.minX + (cx - miniPadX) / minimapScale;
          const worldY = layoutResult.minY + (cy - miniPadY) / minimapScale;
          centerOnWorldPoint(worldX, worldY, zoom, true);
        }}
        className="absolute bottom-3 right-3 z-20 bg-white/95 backdrop-blur rounded-xl shadow-md border border-slate-200 cursor-pointer"
      >
        {edges.map((e) => (
          <line
            key={`mini-${e.id}`}
            x1={e.x1}
            y1={e.y1}
            x2={e.x2}
            y2={e.y2}
            stroke="#CBD5E1"
            strokeWidth={6}
          />
        ))}
        {Array.from(layoutResult.pos.entries()).map(([id, pt]) => (
          <rect
            key={`mini-n-${id}`}
            x={pt.x - NODE_W / 2}
            y={pt.y - NODE_H / 2}
            width={NODE_W}
            height={NODE_H}
            rx={16}
            fill={id === activeId ? '#3B82F6' : '#64748B'}
          />
        ))}
        <rect
          x={layoutResult.minX - pan.x / zoom}
          y={layoutResult.minY - pan.y / zoom}
          width={viewport.width / zoom}
          height={viewport.height / zoom}
          fill="rgba(59, 130, 246, 0.12)"
          stroke="#3B82F6"
          strokeWidth={8}
        />
      </svg>
    </div>
  );
};