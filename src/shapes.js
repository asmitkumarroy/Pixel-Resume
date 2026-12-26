// Every scene is the same COUNT blocks in a different arrangement. No Three.js here, so it can be tested in Node.
export const COUNT = 650

const INK = '#14171f', WHITE = '#ffffff', RED = '#f2402b', GOLD = '#ffc42e', SKY = '#58bdf2'

const block = (x, y, z, c, scale = 0.94) => ({ x, y, z, c, scale: Array.isArray(scale) ? scale : [scale, scale, scale] })

// '#' cells become blocks, repeated `depth` times backwards; colour(row, layer) picks each block's colour
const extrude = (rows, depth, colour, scale) =>
  rows.flatMap((row, y) => [...row].flatMap((cell, x) =>
    cell === '#' ? Array.from({ length: depth }, (_, z) => block(x, -y, -z, colour(y, z), scale)) : []))

const box = (w, h, d, cx, cy, cz, c) =>
  Array.from({ length: w * h * d }, (_, i) =>
    block(cx + (i % w) - (w - 1) / 2, cy + (Math.floor(i / w) % h) - (h - 1) / 2, cz + Math.floor(i / (w * h)) - (d - 1) / 2, c))

const NAME = [
  '.###....####..#...#..#####..#####',
  '#...#..#......##.##....#......#..',
  '#...#..#......#.#.#....#......#..',
  '#####...###...#.#.#....#......#..',
  '#...#......#..#...#....#......#..',
  '#...#......#..#...#....#......#..',
  '#...#..####...#...#..#####....#..',
]

const LOCK = [
  '...#####...',
  '..#######..',
  '..##...##..',
  '..##...##..',
  '..##...##..',
  '###########',
  '###########',
  '#####.#####',
  '####...####',
  '#####.#####',
  '#####.#####',
  '###########',
  '###########',
]

const HASH = ['..##..##..', '..##..##..', '##########', '##########', '..##..##..', '..##..##..', '##########', '##########', '..##..##..', '..##..##..']

// A real QR code for https://secure-print-beta.vercel.app/ (version 3, level L)
export const QR = [
  '#######...#..####.##..#######',
  '#.....#..#....##.###..#.....#',
  '#.###.#.#..#....#..##.#.###.#',
  '#.###.#..#..##.##.##..#.###.#',
  '#.###.#..#..####...#..#.###.#',
  '#.....#...###.##.####.#.....#',
  '#######.#.#.#.#.#.#.#.#######',
  '........#..#...#.#.##........',
  '###.#####...#....#.####...#..',
  '#.##.#.###.###..##....#..#..#',
  '#.###.#...###.#...#.#.###.###',
  '#.#....####.####.######....#.',
  '##.#####..##..#.###..###.#.##',
  '.#.###...###..#.#...###..#..#',
  '#...###.###..#..##..####.#.##',
  '####.#.#.#.#....##..#..#.#.#.',
  '.#.#######..#..###.##.#..#.##',
  '.##....#...###...##.###..##.#',
  '#.###.##.#.##.#.##...#.##..##',
  '.#.###......######.#.....#.#.',
  '#..#.##.##.#..####.######....',
  '........#.##..#.##.##...#.###',
  '#######.###..#.....##.#.##.##',
  '#.....#.#.##...####.#...##...',
  '#.###.#.##..#...##..#####..##',
  '#.###.#...####..#####..##.###',
  '#.###.#.#.###.#..##.##.###..#',
  '#.....#.#...###..#..##..#..#.',
  '#######.#..#..#.##.##.#.##.##',
]

// One tower per CRM module; heights are decorative
const towers = () => Array.from({ length: 20 }, (_, i) => {
  const h = 4 + ((i * 7) % 8), c = [WHITE, INK, WHITE, RED, SKY][(i * 3 + Math.floor(i / 5)) % 5]
  return box(2, h, 2, (i % 5) * 3, h / 2, Math.floor(i / 5) * 3, c)
}).flat()

// One layer is 20 ms, so 800 ms is 40 layers and 120 ms is 6
const bars = () => [...box(4, 40, 3, 0, 20, 0, INK), ...box(4, 6, 3, 11, 3, 0, RED)].map(b => ({ ...b, scale: [0.96, 1, 0.96] }))

const SPOKES = ['AI agents over MCP', 'Google Ads', 'Google Sheets', 'Razorpay', 'Microsoft Graph', 'Meta Ads']
const spokeAt = i => {
  const a = Math.PI / 2 - (i * Math.PI) / 3
  return [Math.cos(a) * 11, Math.sin(a) * 11]
}
const hub = () => [
  ...box(5, 5, 5, 0, 0, 0, INK),
  ...SPOKES.flatMap((_, i) => {
    const [x, y] = spokeAt(i)
    return [...box(3, 3, 3, x, y, 0, i ? WHITE : RED), ...[0.36, 0.46, 0.56, 0.66, 0.76].map(k => block(x * k, y * k, 0, INK, 0.5))]
  }),
]

const TICK = [[6, 13], [7, 14], [8, 15], [9, 16], [10, 17], [11, 16], [12, 15], [13, 14], [14, 13], [15, 12], [16, 11], [17, 10], [18, 9], [19, 8]]
const wall = () => Array.from({ length: COUNT }, (_, i) => {
  const x = i % 26, y = Math.floor(i / 26)
  const on = TICK.some(([tx, ty]) => x === tx && y >= ty - 1 && y <= ty + 1)
  return block(x, -y, on ? 1 : 0, on ? INK : WHITE)
})

// 650 teams, 20 finalists raised
const field = () => Array.from({ length: COUNT }, (_, i) => {
  const up = i % 32 === 9 && i < 640
  const h = up ? 5 : 0.9
  return block(i % 26, h / 2, Math.floor(i / 26), up ? RED : WHITE, [0.9, h, 0.9])
})

// Blocks leave through the top of the screen while the About section is read
const away = () => Array.from({ length: COUNT }, (_, i) => block(((i * 37) % 60) - 30, 45 + ((i * 53) % 40), ((i * 17) % 20) - 10, WHITE, 0.8))

const plane = () => Array.from({ length: 20 }, (_, x) => {
  const half = Math.round((19 - x) * 0.5)
  const wings = Array.from({ length: half * 2 + 1 }, (_, k) => block(x, Math.abs(k - half) * 0.45, k - half, WHITE))
  const keel = Array.from({ length: Math.round((19 - x) * 0.36) }, (_, k) => block(x, -1 - k, 0, RED))
  return [...wings, ...keel]
}).flat()

// rot: resting rotation [x, y, z]. still: hold flat so the QR code scans. shade: shadow strength. fit: shrink to allow for perspective.
export const shapes = {
  name: { ground: SKY, blocks: extrude(NAME, 2, (y, z) => (z ? RED : WHITE)), rot: [-0.1, -0.2, 0] },
  towers: { ground: GOLD, blocks: towers(), rot: [0.55, -0.7, 0] },
  bars: { ground: GOLD, blocks: bars(), rot: [0.2, -0.5, 0], labels: [{ text: '800 ms', at: [0, 43, 0] }, { text: '120 ms', at: [11, 9, 0] }] },
  hub: { ground: GOLD, blocks: hub(), rot: [0.1, -0.25, 0], labels: SPOKES.map((text, i) => ({ text, at: [spokeAt(i)[0], spokeAt(i)[1] + (i ? -2.9 : 2.6), 0] })) },
  lock: { ground: GOLD, blocks: extrude(LOCK, 4, y => (y < 5 ? INK : WHITE)), rot: [0.12, -0.5, 0] },
  wall: { ground: GOLD, blocks: wall(), rot: [0.08, -0.38, 0] },
  qr: { ground: WHITE, blocks: extrude(QR, 1, () => INK, [1, 1, 0.35]), rot: [0, 0, 0], still: true, shade: 0.03 },
  hash: { ground: '#ff5f49', blocks: extrude(HASH, 4, (y, z) => (z ? INK : WHITE)), rot: [0.15, -0.5, 0.1] },
  field: { ground: GOLD, blocks: field(), rot: [0.65, -0.7, 0], shade: 0.12 },
  away: { ground: WHITE, blocks: away(), rot: [0, 0, 0], offscreen: true },
  plane: { ground: SKY, blocks: plane(), rot: [0.3, -0.5, 0.3], fit: 0.86 },
}
