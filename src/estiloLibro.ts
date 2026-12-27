import { CREMA, DURAZNO, TINTA } from './dibujos'
import { FORMATOS, type Diseno } from './tipos'

const respaldo = (f: string) => (f === 'EB Garamond' || f === 'Literata' ? `"${f}", Georgia, serif` : `"${f}", Arial, sans-serif`)
const color = (c: string) => (/^#[0-9a-f]{6}$/i.test(c) ? c : '#1b1b1b')

/** Blanco o negro, el que mejor se lea sobre ese color. */
export function sobre(hex: string): string {
  const [r, g, b] = [1, 3, 5].map((i) => { const c = parseInt(color(hex).slice(i, i + 2), 16) / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4 })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.18 ? TINTA : '#ffffff'
}

/** Estilos del contenido, comunes al PDF y al EPUB. */
export function estiloContenido(d: Diseno): string {
  const ac = color(d.acento)
  return `
p { margin: 0; ${d.parrafo === 'sangria' ? 'text-indent: 1.4em;' : 'margin-bottom: .65em;'} orphans: 2; widows: 2; }
h1 + p, h2 + p, h3 + p, hr + p, .rotulo + p, .cuerpo > p:first-child, td p, th p, li p, blockquote p:first-child { text-indent: 0; }
h1, h2, h3 { font-family: ${respaldo(d.fuenteTitulos)}; line-height: 1.15; font-weight: 700; hyphens: none; text-align: left; break-after: avoid; }
h2 { font-size: 1.35em; margin: 1.5em 0 .5em; }
h3 { font-size: 1.1em; margin: 1.2em 0 .35em; }
ul, ol { margin: .4em 0 .9em; padding-left: 1.6em; }
li p { margin-bottom: .2em; }
blockquote { margin: 1em 1.8em; font-size: .95em; }
hr { border: 0; margin: 1.3em 0; text-align: center; height: 1em; }
hr::after { content: "*  *  *"; letter-spacing: .3em; }
.separador { text-align: center; letter-spacing: .3em; text-indent: 0; margin: 1.3em 0; }
.separador + p { text-indent: 0; }
img { display: block; max-width: 100%; height: auto; margin: 1em auto; }
a { color: inherit; }
table { width: 100%; border-collapse: collapse; margin: 1em 0; font-size: .92em; line-height: 1.3; }
th, td { border-bottom: .5pt solid #9aa3aa; padding: .4em .5em; text-align: left; vertical-align: top; hyphens: none; }
th { border-bottom: 1.2pt solid ${ac}; font-weight: 700; }
td p, th p { margin: 0; }
tr, table.entera { break-inside: avoid; }
.num { text-align: right; font-variant-numeric: tabular-nums lining-nums; white-space: nowrap; width: 20%; }
.cifra { text-align: right; font-variant-numeric: tabular-nums lining-nums; }
td.cifra { white-space: nowrap; }
.junto { break-inside: avoid; }
.asiento { margin: 0; }
.asiento-numerado { margin: 1em 0; break-inside: avoid; }
.rotulo-asiento { font-family: ${respaldo(d.fuenteTitulos)}; font-weight: 700; font-size: .85em; color: ${ac}; margin: 0; text-indent: 0; }
.al-haber { padding-left: 2.2em; }
.sumas td { font-weight: 700; border-top: .8pt solid #1b1b1b; border-bottom: 2.5pt double #1b1b1b; }
.glosa { font-size: .88em; font-style: italic; margin: .4em 0 0; text-indent: 0; }
.recuadro { margin: 1.1em 0; padding: .8em 1em .5em; background: #f1f4f5; break-inside: avoid; }
.recuadro p:last-child { margin-bottom: .3em; }
.recuadro .rotulo { font-family: ${respaldo(d.fuenteTitulos)}; font-weight: 700; color: ${ac}; margin: 0 0 .3em; text-indent: 0; break-after: avoid; }
.recuadro.importante { background: ${ac}; color: ${sobre(ac)}; }
.recuadro.importante .rotulo { color: inherit; }
.recuadro.ejercicio, .recuadro.solucion { background: none; border: .8pt solid ${ac}; }
.recuadro.base-legal { font-size: .93em; }
.respuesta { margin-bottom: 1em; }
.numero-cap { display: block; font-family: ${respaldo(d.fuenteTitulos)}; color: ${ac}; font-weight: 700; font-size: 1.15em; margin-bottom: .4em; text-indent: 0; }
.bajada { font-size: 1.12em; line-height: 1.35; margin: .7em 0 0; } .bajada p { margin: 0; text-indent: 0; text-align: left; }
.bajada .icono { width: 5em; margin: 0 0 .8em; }
.pie-figura { font-size: .85em; line-height: 1.35; text-indent: 0; text-align: left; margin-top: -.4em; }
.comparacion { display: flex; flex-wrap: wrap; gap: 0 1em; break-inside: avoid; }
.comparacion > .recuadro { flex: 1 1 14em; box-sizing: border-box; }
.recuadro.correcto .rotulo { color: #0f6b47; } .recuadro.incorrecto .rotulo { color: #ba0d0d; }
${d.estilo === 'cinta' ? estiloCinta(d, ac) : ''}`
}

/** El estilo de Creando Gestión: letra negra, crema de fondo y una cinta de color, siempre con esquinas rectas. */
function estiloCinta(d: Diseno, ac: string): string {
  const enCinta = `background: ${ac}; color: ${sobre(ac)}; width: fit-content;`
  return `
h1 { font-weight: 900; text-transform: uppercase; line-height: 1; }
h2 { font-weight: 900; font-size: 1.32em; line-height: 1.15; width: fit-content; border-bottom: 2.5pt solid ${ac}; padding-bottom: .16em; margin: 1.7em 0 .65em; }
h3 { font-size: 1.08em; }
.numero-cap { color: #5c4a24; font-size: .95em; margin-bottom: .5em; }
.bajada p { ${enCinta} font-family: ${respaldo(d.fuenteTitulos)}; font-weight: 700; padding: .32em .7em .36em; }
table { font-size: .9em; }
th { background: ${TINTA}; color: #fff; border-bottom: 0; }
td { border-bottom: .5pt solid #d9cca6; }
tr.grupo td { background: ${CREMA}; font-weight: 700; }
tr.total td { background: ${ac}; color: ${sobre(ac)}; border-bottom: 0; }
.rotulo-asiento { color: #7a4e00; }
.sumas td { background: ${CREMA}; border-top: 0; border-bottom: 2pt solid ${TINTA}; }
.recuadro { background: #fef8e3; padding: 1em 1.15em .65em; }
.recuadro .rotulo { ${enCinta} font-size: .88em; padding: .22em .7em .26em; margin: 0 0 .7em; }
.recuadro.definicion, .recuadro.ejercicio, .recuadro.solucion, .recuadro.correcto, .recuadro.incorrecto { background: #fff; border: 1pt solid ${TINTA}; }
.recuadro.importante { background: ${TINTA}; color: #fff; }
.recuadro.importante .rotulo { color: ${sobre(ac)}; }
.recuadro.aprende { background: ${CREMA}; }
.recuadro.resumen { background: ${DURAZNO}; }
.recuadro.base-legal { background: none; border-top: 1pt solid ${TINTA}; border-bottom: 1pt solid ${TINTA}; padding: .8em 0 .5em; }
.recuadro.correcto .rotulo { background: #0f6b47; color: #fff; }
.recuadro.incorrecto .rotulo { background: #ba0d0d; color: #fff; }
section.inicio { text-align: left; } .inicio .bajada { ${enCinta} font-weight: 700; padding: .32em .7em .36em; }
.pie-figura { color: #5c4a24; }
`
}

export function estiloEpub(d: Diseno): string {
  return `body { font-family: ${/Sans|Archivo|Montserrat/.test(d.fuente) ? 'sans-serif' : 'serif'}; line-height: ${d.interlinea}; }
h1 { font-size: 1.8em; margin: 1.5em 0 1em; }
.portadilla { text-align: center; margin-top: 25%; }
.legal p { font-size: .85em; margin-bottom: .8em; text-indent: 0; }
aside { font-size: .88em; border-top: 1px solid #999; margin-top: 1em; padding-top: .5em; }
nav ol { list-style: none; padding-left: 0; } nav li { margin-bottom: .5em; }
${estiloContenido(d)}`
}

/** Estilos de la página impresa: tamaño, márgenes en espejo, cabeceras, folios, índice y notas. */
export function estiloImpreso(d: Diseno): string {
  const f = FORMATOS[d.formato] ?? FORMATOS['170x240']
  const m = d.margenes
  const cab = `font-family: ${respaldo(d.fuenteTitulos)}; font-size: ${d.cuerpo * 0.76}pt; color: #444;`
  return `
@page { size: ${f.ancho}mm ${f.alto}mm; margin: ${m.sup}mm ${m.ext}mm ${m.inf}mm ${m.int}mm;
  @footnote { border-top: .5pt solid #777; padding-top: 4pt; margin-top: 8pt; } }
@page :left { margin-left: ${m.ext}mm; margin-right: ${m.int}mm; }
@page :right { margin-left: ${m.int}mm; margin-right: ${m.ext}mm; }
.folio, .cabecera { position: absolute; ${cab} line-height: 1.2; white-space: nowrap; }
.folio { bottom: ${m.inf * 0.45}mm; }
.cabecera { top: ${m.sup * 0.45}mm; }
.izq { left: ${m.ext}mm; }
.der { right: ${m.ext}mm; }
html { font-family: ${respaldo(d.fuente)}; font-size: ${d.cuerpo}pt; line-height: ${d.interlinea}; color: #111; }
section { break-before: page; }
section.titular, section.primera { break-before: right; }
/* Paged.js justifica la última línea de todo lo que se corta entre páginas, y las cajas se lo heredan a su contenido. */
[data-align-last-split-element]:not(p) { text-align-last: auto !important; }
section.cuerpo-libro { text-align: justify; hyphens: auto; }
${d.aperturaDerecha ? 'section.cap-cuerpo { break-before: right; }' : ''}
.apertura { padding-top: 14%; margin-bottom: 2.2em; }
.apertura h1 { font-size: 2.1em; margin: 0; }
.falsa { padding-top: 38%; text-align: center; font-size: 1.3em; }
.titular { text-align: center; }
.titular .autor { padding-top: 18%; font-size: 1.2em; text-indent: 0; }
.titular .titulo { font-family: ${respaldo(d.fuenteTitulos)}; font-weight: 700; font-size: 2.5em; line-height: 1.1; text-wrap: balance; margin: 1.4em 0 .4em; text-indent: 0; }
.titular .subtitulo { font-size: 1.25em; line-height: 1.3; text-indent: 0; }
.titular .sello { margin-top: 5em; text-indent: 0; }
.legal { padding-top: 60%; font-size: .8em; }
.legal p { margin-bottom: .7em; text-indent: 0; text-align: left; }
.indice h1 { font-size: 1.8em; margin: 0 0 1.4em; }
.indice ol { list-style: none; margin: 0; padding: 0; }
.indice li { margin-bottom: .55em; }
.indice a { display: flex; text-decoration: none; gap: .6em; }
.indice a .n { min-width: 1.4em; font-weight: 700; }
.indice a .t { flex: 1; }
.indice a .p { min-width: 2.2em; text-align: right; font-variant-numeric: tabular-nums; }
.nota-pie { float: footnote; font-size: .8em; line-height: 1.3; text-align: left; text-indent: 0; }
.llamada-nota { font-size: .68em; vertical-align: super; line-height: 0; }
.nota-pie::footnote-call { content: ""; }
.nota-pie::footnote-marker { content: ""; }
${d.capitular ? `.capitular { float: left; font-size: 3.35em; line-height: .78; padding: .06em .07em 0 0; }` : ''}
${estiloContenido(d)}
li { list-style: none; position: relative; }
${d.estilo === 'cinta' ? impresoCinta(d) : ''}
.vineta { position: absolute; right: 100%; margin-right: .5em; white-space: nowrap; }
`
}

function impresoCinta(d: Diseno): string {
  const ac = color(d.acento)
  return `
section.cuerpo-libro { text-align: left; hyphens: none; }
.apertura { background: ${CREMA}; padding: 9mm 8mm 8mm; margin-bottom: 1.8em; min-height: 62mm; box-sizing: border-box; display: flex; flex-direction: column; justify-content: flex-end; position: relative; }
.apertura h1 { font-size: 2.65em; line-height: .98; text-wrap: balance; }
.apertura.con-icono h1 { padding-right: 29mm; font-size: 2.4em; } .apertura .bajada { margin-top: 1.1em; }
.apertura .icono { position: absolute; top: 8mm; right: 8mm; width: 27mm; margin: 0; }
.cap-preliminar .apertura, .cap-final .apertura { min-height: 0; } .cap-preliminar .con-icono, .cap-final .con-icono { min-height: 43mm; }
.folio { background: ${ac}; color: ${sobre(ac)}; font-weight: 700; padding: .28em .75em; }
.cabecera { color: #5c4a24; }
.titular { text-align: left; }
.titular .autor { padding-top: 12%; }
.titular .titulo { font-weight: 900; text-transform: uppercase; font-size: 3.6em; line-height: .96; margin-top: 1.1em; }
.titular .subtitulo { background: ${ac}; color: ${sobre(ac)}; width: fit-content; max-width: 88%; font-weight: 700; padding: .35em .8em .4em; margin-top: 1.4em; }
.titular .sello { font-weight: 700; }
.falsa { text-align: left; font-weight: 700; }
.indice h1 { font-size: 2.4em; }
.indice li { border-bottom: .5pt solid #d9cca6; padding-bottom: .5em; margin-bottom: .5em; font-weight: 700; }
`
}
