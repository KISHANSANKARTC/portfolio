// Shared gear maths: used by the 3D machine and by its flat fallback.
export const MODULE = 0.135
export const pitch = (n) => (MODULE * n) / 2
const CENTER = 20
export const HUB = { n: CENTER, x: 0, y: 0 }

// Five gears placed around the centre so their teeth meet its teeth exactly.
export const PARTS = [
  ['Your team', 16, 90],
  ['Your software', 14, 18],
  ['Your data', 15, -54],
  ['AI models', 14, -126],
  ['Your customers', 16, 162],
].map(([label, n, deg]) => {
  const a = (deg * Math.PI) / 180
  const d = pitch(CENTER) + pitch(n)
  return { label, n, a, x: Math.cos(a) * d, y: Math.sin(a) * d }
})

// Rotation of an outer gear that keeps it meshed when the hub is at angle `phi`.
export const meshed = (p, phi) => p.a + Math.PI + ((p.a - phi) * CENTER - Math.PI) / p.n

// Closed outline of a gear with trapezoid teeth, centred on 0,0. Tooth 0 points along +x.
export function outline(n) {
  const r = pitch(n)
  const top = r + MODULE * 0.82
  const root = r - MODULE * 0.98
  const s = (Math.PI * 2) / n
  const pts = []
  for (let i = 0; i < n; i++)
    [[-0.33, root], [-0.15, top], [0.15, top], [0.33, root]].forEach(([o, rad]) => pts.push([Math.cos((i + o) * s) * rad, Math.sin((i + o) * s) * rad]))
  return pts
}
