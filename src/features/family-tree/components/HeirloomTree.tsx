import { useMemo, useState } from 'react';
import type { Person, Relationship } from '../../../core/db/schema';
import { childrenOf, parentsOf, siblingsOf, spousesOf } from '../../tree/utils/treeLayout';

interface HeirloomTreeProps {
  treeName: string;
  persons: Person[];
  relationships: Relationship[];
  photos: Record<string, string>;
  treeCenterId?: string;
  onSelectPerson: (personId: string) => void;
}

const NODE_W = 196;
const NODE_H = 148;
const COUPLE_GAP = 54;
const SIBLING_GAP = 46;
const GEN_GAP = 96;
const SIDE_PAD = 110;
const TOP_PAD = 96;
const TRUNK_SPACE = 135;

interface FamilyUnit {
  id: string;
  partners: string[];
  children: FamilyUnit[];
  width: number;
  depth: number;
}

interface PlacedNode {
  id: string;
  x: number;
  y: number;
  cx: number;
  cy: number;
}

interface CoupleBranch {
  id: string;
  x1: number;
  x2: number;
  y: number;
  cx: number;
}

interface TreeBranch {
  id: string;
  fromId: string;
  toIds: string[];
  dList: Array<{ toId: string; d: string }>;
}

interface SiblingBranch {
  id: string;
  d: string;
}

function formatYearSpan(person: Person): string {
  const b = person.birthDate?.year;
  const d = person.deathDate?.year;
  if (b && d) return `${b} – ${d}`;
  if (b && person.lifeStatus === 'deceased') return `${b} – †`;
  if (b) return `n. ${b}`;
  if (d) return `† ${d}`;
  if (person.lifeStatus === 'deceased') return 'En memoria';
  return '';
}

export function HeirloomTree({
  treeName,
  persons,
  relationships,
  photos,
  treeCenterId,
  onSelectPerson,
}: HeirloomTreeProps) {
  const [zoom, setZoom] = useState(1);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const layout = useMemo(() => {
    const personMap = new Map<string, Person>();
    persons.forEach((p) => personMap.set(p.id, p));

    const getParents = (id: string) =>
      parentsOf(id, relationships).filter((pid) => personMap.has(pid));

    const getChildren = (id: string) =>
      childrenOf(id, relationships).filter((cid) => personMap.has(cid));

    const getPartners = (id: string): string[] => {
      const set = new Set<string>(
        spousesOf(id, relationships).filter((sid) => personMap.has(sid))
      );
      for (const cid of getChildren(id)) {
        for (const coParent of getParents(cid)) {
          if (coParent !== id) set.add(coParent);
        }
      }
      return Array.from(set);
    };

    const visited = new Set<string>();
    let maxDepth = 0;

    const buildUnit = (
      seedId: string,
      depth: number,
      guard = new Set<string>()
    ): FamilyUnit | null => {
      if (visited.has(seedId) || guard.has(seedId)) return null;
      const nextGuard = new Set(guard);
      nextGuard.add(seedId);
      maxDepth = Math.max(maxDepth, depth);

      const partners = [seedId];
      for (const pId of getPartners(seedId)) {
        if (!visited.has(pId) && !partners.includes(pId) && partners.length < 2) {
          partners.push(pId);
        }
      }
      partners.forEach((id) => visited.add(id));

      const childIdSet = new Set<string>();
      for (const pId of partners) {
        for (const cId of getChildren(pId)) {
          if (!visited.has(cId)) childIdSet.add(cId);
        }
      }

      const children: FamilyUnit[] = [];
      for (const cId of childIdSet) {
        const childUnit = buildUnit(cId, depth + 1, nextGuard);
        if (childUnit) children.push(childUnit);
      }

      const partnersWidth =
        partners.length * NODE_W + Math.max(0, partners.length - 1) * COUPLE_GAP;
      const childrenWidth =
        children.reduce((acc, c) => acc + c.width, 0) +
        Math.max(0, children.length - 1) * SIBLING_GAP;

      return {
        id: partners.join('-'),
        partners,
        children,
        width: Math.max(partnersWidth, childrenWidth, NODE_W),
        depth,
      };
    };

    const roots = persons.filter((p) => getParents(p.id).length === 0);
    const orderedSeeds = [
      ...roots.map((r) => r.id),
      ...(treeCenterId ? [treeCenterId] : []),
      ...persons.map((p) => p.id),
    ];

    const rootUnits: FamilyUnit[] = [];
    for (const seed of orderedSeeds) {
      if (!visited.has(seed)) {
        const unit = buildUnit(seed, 0);
        if (unit) rootUnits.push(unit);
      }
    }

    const placedNodes: PlacedNode[] = [];
    const coupleBranches: CoupleBranch[] = [];
    const treeBranches: TreeBranch[] = [];
    const siblingBranches: SiblingBranch[] = [];
    const rootCenters: Array<{ x: number; y: number }> = [];

    let maxX = 0;
    let maxY = 0;

    // De abajo hacia arriba: raíces/fundadores en la base del tronco, hijos subiendo hacia la copa
    const placeUnit = (
      unit: FamilyUnit,
      startX: number
    ): { unionX: number; anchorY: number } => {
      const visualLevel = maxDepth - unit.depth;
      const y = TOP_PAD + visualLevel * (NODE_H + GEN_GAP);

      const partnersW =
        unit.partners.length * NODE_W + Math.max(0, unit.partners.length - 1) * COUPLE_GAP;
      let px = startX + (unit.width - partnersW) / 2;

      const partnerPositions: Array<{ id: string; cx: number; cy: number }> = [];
      for (const pId of unit.partners) {
        const cx = px + NODE_W / 2;
        const cy = y + 44; // centro del medallón circular
        placedNodes.push({ id: pId, x: px, y, cx, cy });
        partnerPositions.push({ id: pId, cx, cy });
        maxX = Math.max(maxX, px + NODE_W);
        maxY = Math.max(maxY, y + NODE_H);
        px += NODE_W + COUPLE_GAP;
      }

      let unionX = partnerPositions[0]?.cx ?? startX + unit.width / 2;
      const unionY = partnerPositions[0]?.cy ?? y + 44;

      if (partnerPositions.length >= 2) {
        const p1 = partnerPositions[0];
        const p2 = partnerPositions[1];
        unionX = (p1.cx + p2.cx) / 2;
        coupleBranches.push({
          id: `couple-${p1.id}-${p2.id}`,
          x1: p1.cx,
          x2: p2.cx,
          y: unionY,
          cx: unionX,
        });
      }

      if (unit.children.length > 0) {
        const childrenTotalW =
          unit.children.reduce((acc, c) => acc + c.width, 0) +
          (unit.children.length - 1) * SIBLING_GAP;
        let childX = startX + (unit.width - childrenTotalW) / 2;
        const dList: Array<{ toId: string; d: string }> = [];
        const toIds: string[] = [];

        for (const child of unit.children) {
          const childAnchor = placeUnit(child, childX);
          const x1 = unionX;
          const y1 = unionY - 10;
          const x2 = childAnchor.unionX;
          const y2 = childAnchor.anchorY + 34;
          const midY = (y1 + y2) / 2;

          // Rama orgánica curva subiendo desde los padres hacia el hijo
          const d = `M ${x1} ${y1} C ${x1} ${midY + 12}, ${x2} ${midY - 12}, ${x2} ${y2}`;
          dList.push({ toId: child.id, d });
          toIds.push(...child.partners);
          childX += child.width + SIBLING_GAP;
        }

        treeBranches.push({
          id: `branch-${unit.id}`,
          fromId: unit.id,
          toIds,
          dList,
        });
      }

      return { unionX, anchorY: unionY };
    };

    let currentRootX = SIDE_PAD;
    for (const rUnit of rootUnits) {
      const anchor = placeUnit(rUnit, currentRootX);
      rootCenters.push({ x: anchor.unionX, y: anchor.anchorY + 36 });
      currentRootX += rUnit.width + SIBLING_GAP * 1.4;
    }

    const placedById = new Map(placedNodes.map((node) => [node.id, node]));
    const seenSiblingPairs = new Set<string>();
    for (const person of persons) {
      for (const siblingId of siblingsOf(person.id, relationships)) {
        const pair: [string, string] = person.id <= siblingId
          ? [person.id, siblingId]
          : [siblingId, person.id];
        const pairId = pair.join(':');
        if (seenSiblingPairs.has(pairId)) continue;
        seenSiblingPairs.add(pairId);

        const first = placedById.get(pair[0]);
        const second = placedById.get(pair[1]);
        if (!first || !second) continue;
        const left = first.cx <= second.cx ? first : second;
        const right = left === first ? second : first;
        const x1 = left.x + NODE_W;
        const x2 = right.x;
        const y1 = left.cy;
        const y2 = right.cy;
        const curve = Math.max(40, (x2 - x1) / 2);
        siblingBranches.push({
          id: `sibling-${pairId}`,
          d: `M ${x1} ${y1} C ${x1 + curve} ${y1}, ${x2 - curve} ${y2}, ${x2} ${y2}`,
        });
      }
    }

    const canvasW = Math.max(820, maxX + SIDE_PAD);
    const canvasH = Math.max(540, maxY + TRUNK_SPACE);
    const groundY = canvasH - 34;
    const trunkCenterX =
      rootCenters.length > 0
        ? rootCenters.reduce((sum, c) => sum + c.x, 0) / rootCenters.length
        : canvasW / 2;
    const trunkForkY =
      rootCenters.length > 0
        ? Math.max(...rootCenters.map((c) => c.y)) + 28
        : groundY - 80;

    return {
      personMap,
      placedNodes,
      coupleBranches,
      treeBranches,
      siblingBranches,
      rootCenters,
      trunkCenterX,
      trunkForkY,
      groundY,
      canvasW,
      canvasH,
      generations: maxDepth + 1,
    };
  }, [persons, relationships, treeCenterId]);

  const handleZoomIn = () => setZoom((z) => Math.min(1.35, Number((z + 0.1).toFixed(2))));
  const handleZoomOut = () => setZoom((z) => Math.max(0.55, Number((z - 0.1).toFixed(2))));
  const handleZoomReset = () => setZoom(1);

  const canopyWidth = layout.canvasW - 80;
  const canopyCenterX = layout.canvasW / 2;
  const canopyBottomY = Math.max(240, layout.trunkForkY - 50);

  return (
    <div className="flex flex-col h-full bg-bg-primary">
      {/* Barra de controles sencilla (no se imprime) */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-bg-card border-b border-border no-print">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleZoomOut}
            className="px-3.5 py-2 rounded-xl border border-border bg-parchment hover:bg-border-light text-base font-semibold text-fg-primary"
          >
            − Alejar
          </button>
          <span className="px-2 text-sm font-medium text-fg-secondary">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={handleZoomIn}
            className="px-3.5 py-2 rounded-xl border border-border bg-parchment hover:bg-border-light text-base font-semibold text-fg-primary"
          >
            + Acercar
          </button>
          <button
            type="button"
            onClick={handleZoomReset}
            className="px-3.5 py-2 rounded-xl border border-border bg-bg-card hover:bg-parchment text-sm font-medium text-fg-secondary"
          >
            Tamaño normal
          </button>
        </div>

        <div className="flex items-center gap-3">
          <span className="hidden md:inline text-sm text-fg-secondary">
            Toca cualquier retrato para ver su historia y fechas
          </span>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-4 py-2.5 rounded-xl bg-primary-500 hover:bg-primary-600 text-white text-base font-semibold shadow-sm transition"
          >
            🖨️ Imprimir Árbol para Enmarcar
          </button>
        </div>
      </div>

      {/* Lámina pergamino ilustrada */}
      <div className="flex-1 overflow-auto p-4 sm:p-8 print:overflow-visible print:p-0">
        <div className="mx-auto w-fit min-w-full bg-[#FFFDF8] border-4 border-double border-[#CBB898] rounded-2xl shadow-md p-6 sm:p-8 print:border-[#9E8866] print:shadow-none print:rounded-none">
          {/* Título caligráfico */}
          <div className="text-center mb-4 pb-3 border-b border-[#E6DAC4]">
            <p className="text-xs uppercase tracking-[0.25em] text-[#8B6B43] font-semibold">
              Legado Familiar
            </p>
            <h1 className="text-2xl sm:text-4xl font-bold font-serif-titles text-[#2B2118] mt-1">
              Árbol Genealógico · {treeName || 'Nuestra Familia'}
            </h1>
            <p className="text-sm font-serif-content italic text-[#6E5A47] mt-1">
              {persons.length} familiares en {layout.generations}{' '}
              {layout.generations === 1 ? 'generación' : 'generaciones'}
            </p>
          </div>

          <div
            className="mx-auto print:!w-full"
            style={{
              width: layout.canvasW * zoom,
              height: layout.canvasH * zoom,
            }}
          >
            <div
              className="relative print:!transform-none"
              style={{
                width: layout.canvasW,
                height: layout.canvasH,
                transform: `scale(${zoom})`,
                transformOrigin: 'top left',
              }}
            >
              {/* Ilustración SVG de árbol (copa frondosa, tronco, raíces y ramas) */}
              <svg
                width={layout.canvasW}
                height={layout.canvasH}
                className="absolute inset-0 pointer-events-none"
              >
                {/* 1. Copa frondosa tipo acuarela vintage detrás */}
                <g opacity={0.85}>
                  <ellipse
                    cx={canopyCenterX}
                    cy={canopyBottomY * 0.52}
                    rx={canopyWidth * 0.48}
                    ry={canopyBottomY * 0.48}
                    fill="#E9EFE0"
                  />
                  <ellipse
                    cx={canopyCenterX - canopyWidth * 0.24}
                    cy={canopyBottomY * 0.56}
                    rx={canopyWidth * 0.28}
                    ry={canopyBottomY * 0.36}
                    fill="#DCE7D1"
                  />
                  <ellipse
                    cx={canopyCenterX + canopyWidth * 0.24}
                    cy={canopyBottomY * 0.56}
                    rx={canopyWidth * 0.28}
                    ry={canopyBottomY * 0.36}
                    fill="#DCE7D1"
                  />
                  <ellipse
                    cx={canopyCenterX}
                    cy={canopyBottomY * 0.42}
                    rx={canopyWidth * 0.34}
                    ry={canopyBottomY * 0.35}
                    fill="#D2E0C5"
                  />
                </g>

                {/* Hojitas decorativas sutiles en la copa */}
                {[0.18, 0.32, 0.5, 0.68, 0.82].map((ratio, idx) => (
                  <g
                    key={`leaf-${idx}`}
                    transform={`translate(${layout.canvasW * ratio}, ${
                      42 + (idx % 2) * 28
                    }) rotate(${idx % 2 === 0 ? -20 : 22})`}
                    opacity={0.55}
                  >
                    <path
                      d="M 0 0 C 8 -10, 20 -10, 26 0 C 20 10, 8 10, 0 0 Z"
                      fill="#7D9B76"
                    />
                  </g>
                ))}

                {/* 2. Suelo / pasto suave bajo las raíces */}
                <ellipse
                  cx={layout.trunkCenterX}
                  cy={layout.groundY + 6}
                  rx={Math.min(260, layout.canvasW * 0.34)}
                  ry={18}
                  fill="#DDE4CE"
                />

                {/* 3. Tronco y raíces orgánicas en la base */}
                <path
                  d={`
                    M ${layout.trunkCenterX - 110} ${layout.groundY + 8}
                    C ${layout.trunkCenterX - 55} ${layout.groundY + 4},
                      ${layout.trunkCenterX - 30} ${layout.groundY - 24},
                      ${layout.trunkCenterX - 24} ${layout.trunkForkY}
                    L ${layout.trunkCenterX + 24} ${layout.trunkForkY}
                    C ${layout.trunkCenterX + 30} ${layout.groundY - 24},
                      ${layout.trunkCenterX + 55} ${layout.groundY + 4},
                      ${layout.trunkCenterX + 110} ${layout.groundY + 8}
                    C ${layout.trunkCenterX + 45} ${layout.groundY + 14},
                      ${layout.trunkCenterX + 12} ${layout.groundY + 2},
                      ${layout.trunkCenterX} ${layout.groundY + 10}
                    C ${layout.trunkCenterX - 12} ${layout.groundY + 2},
                      ${layout.trunkCenterX - 45} ${layout.groundY + 14},
                      ${layout.trunkCenterX - 110} ${layout.groundY + 8}
                    Z
                  `}
                  fill="#7D5836"
                />

                {/* Veta sutil del tronco */}
                <path
                  d={`M ${layout.trunkCenterX - 4} ${layout.groundY - 4} Q ${
                    layout.trunkCenterX + 5
                  } ${(layout.groundY + layout.trunkForkY) / 2}, ${
                    layout.trunkCenterX - 2
                  } ${layout.trunkForkY + 4}`}
                  fill="none"
                  stroke="#5C3E23"
                  strokeWidth={3}
                  strokeLinecap="round"
                  opacity={0.45}
                />

                {/* Ramas iniciales del tronco hacia los fundadores */}
                {layout.rootCenters.map((rc, i) => (
                  <path
                    key={`root-branch-${i}`}
                    d={`M ${layout.trunkCenterX} ${layout.trunkForkY + 6} C ${layout.trunkCenterX} ${
                      layout.trunkForkY - 12
                    }, ${rc.x} ${rc.y + 18}, ${rc.x} ${rc.y - 24}`}
                    fill="none"
                    stroke="#7D5836"
                    strokeWidth={11}
                    strokeLinecap="round"
                  />
                ))}

                {/* 4. Ramas orgánicas de padres hacia hijos (creciendo hacia arriba) */}
                {layout.treeBranches.map((branch) => {
                  const isActive =
                    hoveredId !== null &&
                    (branch.fromId.includes(hoveredId) ||
                      branch.toIds.includes(hoveredId));
                  return (
                    <g key={branch.id}>
                      {branch.dList.map((item) => (
                        <path
                          key={`${branch.id}-${item.toId}`}
                          d={item.d}
                          fill="none"
                          stroke={isActive ? '#2D5A3D' : '#855E3B'}
                          strokeWidth={isActive ? 6.5 : 5.5}
                          strokeLinecap="round"
                        />
                      ))}
                    </g>
                  );
                })}

                {/* Vínculos explícitos entre hermanos, distintos de filiación y pareja */}
                {layout.siblingBranches.map((branch) => (
                  <path
                    key={branch.id}
                    d={branch.d}
                    fill="none"
                    stroke="#527A57"
                    strokeWidth={3}
                    strokeDasharray="7 6"
                    strokeLinecap="round"
                  />
                ))}

                {/* 5. Rama horizontal de unión entre pareja */}
                {layout.coupleBranches.map((cl) => (
                  <g key={cl.id}>
                    <path
                      d={`M ${cl.x1} ${cl.y} Q ${cl.cx} ${cl.y + 10}, ${cl.x2} ${cl.y}`}
                      fill="none"
                      stroke="#855E3B"
                      strokeWidth={6}
                      strokeLinecap="round"
                    />
                    <circle
                      cx={cl.cx}
                      cy={cl.y + 5}
                      r={13}
                      fill="#FFFDF8"
                      stroke="#B08444"
                      strokeWidth={2}
                    />
                    <text
                      x={cl.cx}
                      y={cl.y + 9}
                      textAnchor="middle"
                      fontSize="12"
                      fill="#8B3A3A"
                    >
                      ♥
                    </text>
                  </g>
                ))}
              </svg>

              {/* Medallones circulares y cintillas de pergamino (sin recuadros) */}
              {layout.placedNodes.map((node) => {
                const p = layout.personMap.get(node.id);
                if (!p) return null;

                const photoUrl = photos[p.id];
                const initials =
                  `${p.firstName?.[0] ?? ''}${p.lastName?.[0] ?? ''}`.toUpperCase() || '?';
                const yearText = formatYearSpan(p);
                const isCenter = p.id === treeCenterId;
                const isDeceased = p.lifeStatus === 'deceased';

                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onSelectPerson(p.id)}
                    onMouseEnter={() => setHoveredId(p.id)}
                    onMouseLeave={() => setHoveredId(null)}
                    style={{
                      left: node.x,
                      top: node.y,
                      width: NODE_W,
                      height: NODE_H,
                    }}
                    className="group absolute flex flex-col items-center justify-start bg-transparent border-0 p-0 focus:outline-none"
                  >
                    {/* Medallón circular camafeo */}
                    {photoUrl ? (
                      <img
                        src={photoUrl}
                        alt={`${p.firstName} ${p.lastName || ''}`}
                        className={`w-[84px] h-[84px] rounded-full object-cover shadow-md transition-transform duration-200 group-hover:scale-105 ring-4 ring-[#FFFDF8] border-2 ${
                          isCenter ? 'border-[#2D5A3D]' : 'border-[#B08444]'
                        }`}
                      />
                    ) : (
                      <div
                        className={`w-[84px] h-[84px] rounded-full flex items-center justify-center font-serif-titles text-2xl font-bold shadow-md transition-transform duration-200 group-hover:scale-105 ring-4 ring-[#FFFDF8] border-2 ${
                          isCenter
                            ? 'bg-[#E9F1EB] border-[#2D5A3D] text-[#2D5A3D]'
                            : isDeceased
                            ? 'bg-[#EFE6D5] border-[#9E8866] text-[#5E4E3E]'
                            : 'bg-[#F5ECD9] border-[#B08444] text-[#7D5836]'
                        }`}
                      >
                        {initials}
                      </div>
                    )}

                    {/* Cintilla ovalada de pergamino (en vez de caja cuadrada) */}
                    <div
                      className={`-mt-3 px-3.5 py-1.5 rounded-full bg-[#FFFDF8] border-2 shadow-sm max-w-[192px] transition-colors ${
                        isCenter
                          ? 'border-[#2D5A3D]'
                          : 'border-[#CBB898] group-hover:border-[#2D5A3D]'
                      }`}
                    >
                      <p className="font-serif-titles font-bold text-[13.5px] leading-tight text-[#2B2118] truncate">
                        {p.firstName} {p.lastName || ''}
                      </p>
                      {yearText && (
                        <p className="text-[11px] text-[#6E5A47] leading-tight mt-0.5 truncate">
                          {yearText}
                        </p>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-[#E6DAC4] flex items-center justify-between text-xs text-[#8C7A68] font-serif-content italic">
            <span>Archivo Familiar · Árbol Gen Pro</span>
            <span>Conservado para las próximas generaciones</span>
          </div>
        </div>
      </div>
    </div>
  );
}