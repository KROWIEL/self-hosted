export type Pos = { x: number; y: number };

export const NODE_W = 236;
export const NODE_H = 88;
/** Room above a service for its public domain pill. */
export const DOMAIN_GAP = 64;

const COL = NODE_W + 56;
const PAD = 40;
const SERVICE_Y = PAD + DOMAIN_GAP;
const DATABASE_Y = SERVICE_Y + NODE_H + 150;

/**
 * Default positions: services in a row with their domains above, databases in
 * a row below, each under the services that use it so the wires stay short.
 */
export function autoLayout(
  serviceIds: string[],
  databaseIds: string[],
  links: { serviceId: string; databaseId: string }[],
): Record<string, Pos> {
  const pos: Record<string, Pos> = {};
  serviceIds.forEach((id, i) => {
    pos[id] = { x: PAD + i * COL, y: SERVICE_Y };
  });

  const wanted = databaseIds.map((id, i) => {
    const users = links.filter((l) => l.databaseId === id && pos[l.serviceId]);
    const x = users.length
      ? users.reduce((sum, l) => sum + pos[l.serviceId].x, 0) / users.length
      : PAD + (serviceIds.length + i) * COL;
    return { id, x };
  });
  wanted.sort((a, b) => a.x - b.x);
  let minX = PAD;
  for (const d of wanted) {
    const x = Math.max(d.x, minX);
    pos[d.id] = { x, y: DATABASE_Y };
    minX = x + COL;
  }
  return pos;
}

/** Saved positions win; anything new or forgotten falls back to the layout. */
export function mergePositions(
  auto: Record<string, Pos>,
  saved: Record<string, Pos>,
): Record<string, Pos> {
  const out: Record<string, Pos> = {};
  for (const id of Object.keys(auto)) {
    const s = saved[id];
    out[id] = s && Number.isFinite(s.x) && Number.isFinite(s.y) ? s : auto[id];
  }
  return out;
}

/** A soft vertical S-curve between two points. */
export function wire(from: Pos, to: Pos): string {
  const mid = (from.y + to.y) / 2;
  return `M ${from.x} ${from.y} C ${from.x} ${mid}, ${to.x} ${mid}, ${to.x} ${to.y}`;
}
