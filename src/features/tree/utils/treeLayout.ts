import type { Relationship } from '../../../core/db/schema';


export const NODE_W = 190;
export const NODE_H = 150;
export const H_GAP = 40;
export const V_GAP = 180;

export type Pt = { x: number; y: number };
export type Layout = Map<string, Pt>;

function isParentType(t: string): boolean {
  return t.includes('parent') || t.includes('father') || t.includes('mother') ||
    t.includes('padre') || t.includes('madre');
}
function isChildType(t: string): boolean {
  return t.includes('child') || t.includes('son') || t.includes('daughter') ||
    t.includes('hijo') || t.includes('hija');
}
function isSpouseType(t: string): boolean {
  return t.includes('spouse') || t.includes('partner') || t.includes('marriage') ||
    t.includes('husband') || t.includes('wife') || t.includes('union') ||
    t.includes('esposo') || t.includes('esposa') || t.includes('pareja') ||
    t.includes('matrimonio');
}
function isSiblingType(t: string): boolean {
  return t.includes('sibling') || t.includes('hermano') || t.includes('hermana');
}


export function parentsOf(personId: string, rels: Relationship[]): string[] {
  const out: string[] = [];
  for (const r of rels) {
    if (r.deletedAt) continue;
    const from = r.person1Id ?? r.personId;
    const to = r.person2Id ?? r.relativeId;
    if (!from || !to) continue;
    const t = String(r.type ?? '').toLowerCase();
    if (isParentType(t)) {
      if (to === personId) out.push(from);
    } else if (isChildType(t)) {
      if (from === personId) out.push(to);
    }
  }
  return Array.from(new Set(out));
}

export function childrenOf(personId: string, rels: Relationship[]): string[] {
  const out: string[] = [];
  for (const r of rels) {
    if (r.deletedAt) continue;
    const from = r.person1Id ?? r.personId;
    const to = r.person2Id ?? r.relativeId;
    if (!from || !to) continue;
    const t = String(r.type ?? '').toLowerCase();
    if (isParentType(t)) {
      if (from === personId) out.push(to);
    } else if (isChildType(t)) {
      if (to === personId) out.push(from);
    }
  }
  return Array.from(new Set(out));
}

export function spousesOf(personId: string, rels: Relationship[]): string[] {
  const out: string[] = [];
  for (const r of rels) {
    if (r.deletedAt) continue;
    const from = r.person1Id ?? r.personId;
    const to = r.person2Id ?? r.relativeId;
    if (!from || !to) continue;
    const t = String(r.type ?? '').toLowerCase();
    if (isSpouseType(t)) {
      if (from === personId) out.push(to);
      if (to === personId) out.push(from);
    }
  }
  return Array.from(new Set(out));
}

export function siblingsOf(personId: string, rels: Relationship[]): string[] {
  const out: string[] = [];
  for (const r of rels) {
    if (r.deletedAt) continue;
    const from = r.person1Id ?? r.personId;
    const to = r.person2Id ?? r.relativeId;
    if (!from || !to || !isSiblingType(String(r.type ?? '').toLowerCase())) continue;
    if (from === personId) out.push(to);
    if (to === personId) out.push(from);
  }
  return Array.from(new Set(out));
}


export type Mode = 'ancestors' | 'descendants' | 'branch';

function familyMembers(rootId: string, rels: Relationship[]): string[] {
  const out = [rootId];
  for (const s of spousesOf(rootId, rels)) {
    if (!out.includes(s)) out.push(s);
  }
  return out;
}

function childrenOfFamily(members: string[], rels: Relationship[]): string[] {
  const set = new Set<string>();
  for (const m of members) {
    for (const c of childrenOf(m, rels)) {
      if (!members.includes(c)) set.add(c);
    }
  }
  return Array.from(set);
}

export function layoutDescendants(rootId: string, depth: number, rels: Relationship[], pos: Layout, startX = 0, y = 0, nodeW = NODE_W, nodeH = NODE_H): number {
  const members = familyMembers(rootId, rels);
  const kids = depth > 0 ? childrenOfFamily(members, rels) : [];
  if (kids.length === 0) {
    const groupW = members.length * nodeW + (members.length - 1) * H_GAP;
    let cx = startX;
    for (const m of members) {
      pos.set(m, { x: cx + nodeW / 2, y: y + nodeH / 2 });
      cx += nodeW + H_GAP;
    }
    return Math.max(groupW, nodeW);
  }
  let x = startX;
  for (const c of kids) {
    const w = layoutDescendants(c, depth - 1, rels, pos, x, y + V_GAP, nodeW, nodeH);
    x += w + H_GAP;
  }
  const totalW = x - startX - H_GAP;
  const groupW = members.length * nodeW + (members.length - 1) * H_GAP;
  const groupStart = startX + (totalW - groupW) / 2;
  let cx = groupStart;
  for (const m of members) {
    pos.set(m, { x: cx + nodeW / 2, y: y + nodeH / 2 });
    cx += nodeW + H_GAP;
  }
  return Math.max(totalW, groupW, nodeW);
}

export function layoutAncestors(rootId: string, depth: number, rels: Relationship[], pos: Layout, startX = 0, y = 0): number {
  const pars = depth > 0 ? parentsOf(rootId, rels) : [];
  if (pars.length === 0) {
    const cx = startX + NODE_W / 2;
    if (!pos.has(rootId)) pos.set(rootId, { x: cx, y: y - NODE_H / 2 });
    return NODE_W;
  }
  let x = startX;
  for (const p of pars) {
    const w = layoutAncestors(p, depth - 1, rels, pos, x, y - V_GAP);
    x += w + H_GAP;
  }
  const totalW = x - startX - H_GAP;
  const rootCx = startX + totalW / 2;
  if (!pos.has(rootId)) pos.set(rootId, { x: rootCx, y: y - NODE_H / 2 });
  return Math.max(totalW, NODE_W);
}

export interface LayoutResult {
  pos: Layout;
  width: number;
  height: number;
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

export function computeLayout(centerId: string, depth: number, mode: Mode, rels: Relationship[]): LayoutResult {
  const pos: Layout = new Map();
  const d = Math.max(1, Math.min(10, depth));

  if (mode === 'descendants') {
    layoutDescendants(centerId, d, rels, pos, 0, 0);
  } else if (mode === 'ancestors') {
    layoutAncestors(centerId, d, rels, pos, 0, 0);
  } else {
    layoutDescendants(centerId, d, rels, pos, 0, 0);
    const centerX = pos.get(centerId)!.x;
    const ancPos: Layout = new Map();
    const ancW = layoutAncestors(centerId, d, rels, ancPos, 0, 0);
    const ancRootCx = ancPos.get(centerId)!.x;
    const shift = centerX - ancRootCx;
    for (const [id, pt] of ancPos) {
      if (id === centerId) continue;
      pos.set(id, { x: pt.x + shift, y: pt.y });
    }
    const sps = spousesOf(centerId, rels);
    let sx = centerX + NODE_W + H_GAP;
    for (const s of sps) {
      if (pos.has(s)) continue;
      pos.set(s, { x: sx + NODE_W / 2, y: pos.get(centerId)!.y });
      sx += NODE_W + H_GAP;
    }
    void ancW;
  }

  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const pt of pos.values()) {
    minX = Math.min(minX, pt.x - NODE_W / 2);
    minY = Math.min(minY, pt.y - NODE_H / 2);
    maxX = Math.max(maxX, pt.x + NODE_W / 2);
    maxY = Math.max(maxY, pt.y + NODE_H / 2);
  }
  if (!isFinite(minX)) { minX = 0; minY = 0; maxX = NODE_W; maxY = NODE_H; }
  const pad = 40;
  return {
    pos,
    width: maxX - minX + pad * 2,
    height: maxY - minY + pad * 2,
    minX: minX - pad,
    minY: minY - pad,
    maxX: maxX + pad,
    maxY: maxY + pad,
  };
}
