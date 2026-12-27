/** Íconos planos de contorno grueso, en una caja de 100 × 100. Los usa la portada «Cinta» y sirven de base para figuras. */
export const TINTA = '#14110a', CREMA = '#fcf0c4', DURAZNO = '#fce0ac', MARINO = '#1e2a44'
export type Color = 'papel' | 'acento' | 'tinta' | 'marino' | 'durazno' | 'nada'
/** d: trazado; f: relleno; s: grosor del contorno (0 = sin contorno). */
export interface Trazo { d: string; f?: Color; s?: number }
const caja = (x: number, y: number, w: number, h: number, r = 0) => r
  ? `M${x + r} ${y}H${x + w - r}a${r} ${r} 0 0 1 ${r} ${r}V${y + h - r}a${r} ${r} 0 0 1 ${-r} ${r}H${x + r}a${r} ${r} 0 0 1 ${-r} ${-r}V${y + r}a${r} ${r} 0 0 1 ${r} ${-r}z`
  : `M${x} ${y}h${w}v${h}h${-w}z`
const circulo = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`
const peso = (x: number, y: number, e = 1) => `M${x + 8 * e} ${y - 8 * e}c${-2 * e} ${-6 * e} ${-16 * e} ${-6 * e} ${-16 * e} ${1 * e}c0 ${8 * e} ${16 * e} ${5 * e} ${16 * e} ${14 * e}c0 ${8 * e} ${-15 * e} ${8 * e} ${-17 * e} ${1 * e}M${x} ${y - 19 * e}v${38 * e}`

export const DIBUJOS = {
  formulario: [
    { d: 'M18 6H64L84 26V94H18z', f: 'papel' }, { d: 'M64 6V26H84', f: 'acento' },
    { d: caja(28, 18, 26, 12), f: 'tinta', s: 0 }, { d: 'M28 42H74M28 54H74M28 66H74', s: 4 }, { d: caja(28, 75, 46, 10), f: 'acento', s: 4 },
  ],
  calculadora: [
    { d: caja(18, 6, 64, 88, 8), f: 'marino' }, { d: caja(28, 17, 44, 17), f: 'papel', s: 4 },
    { d: [0, 1, 2].flatMap((i) => [0, 1, 2].map((j) => caja(28 + 16 * i, 44 + 15 * j, 11, 10, 2))).join(''), f: 'papel', s: 0 }, { d: caja(60, 59, 11, 25, 2), f: 'acento', s: 0 },
  ],
  calendario: [
    { d: caja(10, 16, 80, 76, 6), f: 'papel' }, { d: 'M10 22a6 6 0 0 1 6-6H84a6 6 0 0 1 6 6V38H10z', f: 'acento' }, { d: 'M30 7V25M70 7V25' },
    { d: [0, 1, 2, 3].flatMap((i) => [0, 1, 2].map((j) => (i === 2 && j === 1 ? '' : caja(20 + 16 * i, 47 + 14 * j, 9, 8)))).join(''), f: 'tinta', s: 0 }, { d: caja(48, 57, 17, 16), f: 'acento', s: 4 },
  ],
  barras: [{ d: caja(12, 58, 18, 32), f: 'papel' }, { d: caja(41, 38, 18, 52), f: 'marino' }, { d: caja(70, 14, 18, 76), f: 'acento' }, { d: 'M4 92H96' }],
  moneda: [{ d: circulo(50, 50, 40), f: 'acento' }, { d: circulo(50, 50, 29), f: 'papel', s: 4 }, { d: peso(50, 50, 1.05), s: 6 }],
  lupa: [{ d: 'M62 62L90 90', s: 13 }, { d: circulo(42, 42, 32), f: 'papel' }, { d: 'M27 43l11 11 20-23', s: 8 }],
  boleta: [
    { d: 'M22 6H78V94L69 86 59.500 94 50 86 40.500 94 31 86 22 94z', f: 'papel' }, { d: caja(32, 18, 36, 11), f: 'acento', s: 4 }, { d: 'M32 42H68M32 54H68', s: 4 }, { d: 'M32 69H46M58 69H68', s: 6 },
  ],
  auto: [
    { d: 'M8 66V50l12-4 12-20H66L80 46l12 5V66z', f: 'acento' }, { d: 'M29 45l8-12H48V45zM55 33h8l9 12H55z', f: 'papel', s: 4 }, { d: circulo(27, 67, 11), f: 'papel' }, { d: circulo(73, 67, 11), f: 'papel' },
  ],
  camion: [
    { d: caja(5, 24, 54, 44), f: 'acento' }, { d: 'M59 38H78L94 54V68H59z', f: 'papel' }, { d: 'M68 46h7l8 9H68z', f: 'marino', s: 0 }, { d: circulo(26, 70, 11), f: 'papel' }, { d: circulo(75, 70, 11), f: 'papel' },
  ],
  carpeta: [{ d: 'M8 20H40l8 10H92V86H8z', f: 'acento' }, { d: caja(22, 12, 54, 40), f: 'papel' }, { d: 'M32 24H66M32 35H56', s: 4 }, { d: 'M8 44H92V86H8z', f: 'acento' }, { d: 'M36 65l10 10 20-21', s: 8 }],
  alcancia: [
    { d: 'M24 78V90H36V82H62V90H74V77z', f: 'marino' }, { d: 'M14 56c0-19 17-29 37-29 6 0 11 1 16 3l12-9v17c4 4 6 8 7 12h8V68H84c-6 11-19 16-33 16C30 84 14 74 14 56z', f: 'acento' }, { d: circulo(71, 48, 1.5), f: 'tinta', s: 4 }, { d: 'M38 39h18', s: 6 }, { d: circulo(47, 14, 9), f: 'papel', s: 4 },
  ],
  alerta: [{ d: 'M50 8L94 88H6z', f: 'acento' }, { d: 'M50 36V60', s: 9 }, { d: circulo(50, 74, 2), f: 'tinta', s: 5 }],
  lapiz: [{ d: 'M8 92l6-24L68 14 86 32 32 86z', f: 'acento' }, { d: 'M68 14l8-8 18 18-8 8z', f: 'marino' }, { d: 'M14 68l18 18-24 6z', f: 'papel' }],
  reloj: [{ d: circulo(50, 50, 41), f: 'papel' }, { d: 'M50 24V52L68 62', s: 7 }, { d: circulo(50, 51, 2), f: 'acento', s: 4 }],
} satisfies Record<string, Trazo[]>
export type Dibujo = keyof typeof DIBUJOS

export function dibujar(ctx: CanvasRenderingContext2D, n: Dibujo, x: number, y: number, lado: number, acento: string, grosor = 5) {
  const color: Record<Color, string> = { papel: '#ffffff', acento, tinta: TINTA, marino: MARINO, durazno: DURAZNO, nada: 'transparent' }
  ctx.save()
  ctx.translate(x, y); ctx.scale(lado / 100, lado / 100)
  ctx.lineJoin = ctx.lineCap = 'round'; ctx.strokeStyle = TINTA
  for (const t of DIBUJOS[n] as Trazo[]) {
    const p = new Path2D(t.d), s = t.s ?? grosor
    if (t.f) { ctx.fillStyle = color[t.f]; ctx.fill(p) }
    if (s) { ctx.lineWidth = s; ctx.stroke(p) }
  }
  ctx.restore()
}
/** Tres trazos cortos alrededor de un ícono, como en las publicaciones de la marca. */
export function destellos(ctx: CanvasRenderingContext2D, x: number, y: number, giro: number, largo: number) {
  ctx.save(); ctx.translate(x, y); ctx.rotate((giro * Math.PI) / 180); ctx.fillStyle = TINTA
  for (const a of [-38, 0, 38]) { ctx.save(); ctx.rotate((a * Math.PI) / 180); ctx.beginPath(); ctx.roundRect(largo * 0.7, -largo * 0.13, largo, largo * 0.26, largo * 0.13); ctx.fill(); ctx.restore() }
  ctx.restore()
}
