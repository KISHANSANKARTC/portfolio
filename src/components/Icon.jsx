// Line icons (48×48) that draw themselves in when scrolled into view (see App + styles: .icon path).
const P = {
  target: ['M24 6a18 18 0 1 0 18 18', 'M24 14a10 10 0 1 0 10 10', 'M24 24l16-16', 'M34 8h6v6'],
  layers: ['M24 6l18 9-18 9-18-9z', 'M6 24l18 9 18-9', 'M6 33l18 9 18-9'],
  rocket: ['M28 8c8 0 12 4 12 12l-12 12-8-8z', 'M20 24l-8 2-4 6 10-2', 'M24 28l-2 8 6-4 2-10', 'M10 38c0-4 2-6 4-6', 'M31 17a2 2 0 1 0 0.1 0'],
  spark: ['M24 6v8', 'M24 34v8', 'M6 24h8', 'M34 24h8', 'M24 16l3 5 5 3-5 3-3 5-3-5-5-3 5-3z', 'M12 12l4 4', 'M32 32l4 4'],
  plug: ['M16 6v10', 'M28 6v10', 'M10 16h24v6a12 12 0 0 1-24 0z', 'M22 34v8'],
  shield: ['M24 5l16 6v11c0 10-7 17-16 21C15 39 8 32 8 22V11z', 'M17 24l5 5 9-10'],
  cycle: ['M38 18A15 15 0 0 0 10 16', 'M10 8v8h8', 'M10 30a15 15 0 0 0 28 2', 'M38 40v-8h-8'],
  book: ['M8 10c6-2 11-1 16 3 5-4 10-5 16-3v28c-6-2-11-1-16 3-5-4-10-5-16-3z', 'M24 13v28'],
  brain: ['M24 8v32', 'M24 12c-2-4-10-4-11 1-5 0-7 6-4 9-3 3-1 9 4 9 1 5 9 5 11 1', 'M24 12c2-4 10-4 11 1 5 0 7 6 4 9 3 3 1 9-4 9-1 5-9 5-11 1', 'M17 20h4', 'M27 28h4'],
  flow: ['M6 12h10v8H6z', 'M32 28h10v8H32z', 'M16 16h8v16h8', 'M28 28l4 4-4 4'],
  wave: ['M6 24h4', 'M14 16v16', 'M20 10v28', 'M26 18v12', 'M32 12v24', 'M38 20v8', 'M42 24h0'],
  code: ['M16 14L6 24l10 10', 'M32 14l10 10-10 10', 'M27 8l-6 32'],
  api: ['M8 10h32v10H8z', 'M8 28h32v10H8z', 'M14 15h0.1', 'M14 33h0.1', 'M24 20v8'],
  grid: ['M8 8h13v13H8z', 'M27 8h13v13H27z', 'M8 27h13v13H8z', 'M27 27h13v13H27z'],
}

export default function Icon({ name }) {
  return (
    <svg className="icon" viewBox="0 0 48 48" aria-hidden="true">
      {(P[name] || P.spark).map((d, i) => <path key={i} d={d} pathLength="1" />)}
    </svg>
  )
}

export const WHY_ICONS = ['target', 'layers', 'rocket', 'spark', 'plug', 'shield', 'cycle', 'book']
export const STACK_ICONS = ['brain', 'flow', 'wave', 'code', 'api', 'grid']
