import type { Fuente } from './tipos'

export type Familia = Fuente | 'Anton'
const CARPETAS: Record<Familia, string> = { 'EB Garamond': 'eb-garamond', Literata: 'literata', 'Source Sans 3': 'source-sans-3', Archivo: 'archivo', Montserrat: 'montserrat', Anton: 'anton' }
const archivos = import.meta.glob<string>('./letras/*.ttf', { query: '?url&no-inline', import: 'default', eager: true })

export type Juego = 'latin' | 'latin-ext'
/** Los mismos archivos sirven para la pantalla y para incrustarlos en el PDF. */
export const urlFuente = (familia: Familia, peso: number, cursiva: boolean, juego: Juego) => {
  const c = CARPETAS[familia]
  return archivos[`./letras/${c}-${juego}-${peso}-${cursiva ? 'italic' : 'normal'}.ttf`]
}
const RANGOS: Record<Juego, string> = {
  latin: 'U+0-FF,U+131,U+152-153,U+2BB-2BC,U+2C6,U+2DA,U+2DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD',
  'latin-ext': 'U+100-130,U+132-151,U+154-2BA,U+2BD-2C5,U+2C7-2CC,U+2CE-2D7,U+2DD-2FF,U+1E00-1E9F,U+1EF2-1EFF,U+20A0-20AB,U+20AD-20C0',
}
for (const familia of Object.keys(CARPETAS) as Familia[]) for (const peso of [400, 600, 700, 900]) for (const cursiva of [false, true]) for (const juego of ['latin', 'latin-ext'] as const) {
  const url = urlFuente(familia, peso, cursiva, juego)
  if (url) document.fonts?.add(new FontFace(familia, `url("${new URL(url, document.baseURI)}")`, { weight: String(peso), style: cursiva ? 'italic' : 'normal', unicodeRange: RANGOS[juego], display: 'swap' }))
}

/** Hay que esperar las letras antes de medir: si no, los cortes de página salen mal. */
export const cargarFuentes = (familias: string[]) =>
  Promise.all([...new Set(familias)].flatMap((f) => ['400', 'italic 400', '700', 'italic 700', '900'].map((v) => document.fonts.load(`${v} 16px "${f}"`, 'Aáñ—«ő'))))
