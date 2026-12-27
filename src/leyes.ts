/**
 * Citas de leyes: las encuentra en un texto y da la dirección de cada artículo en Atlas.
 * El mismo código va dentro de Cuadernos y Enfoque, así que no depende de nada más.
 */
export const ATLAS = 'https://claude.ai/artifact/SCZN9ayCPME6d5MUMfuFbT'
export interface Cita { ley: string; art: string }
/** Dónde está la cita en el texto. */
export interface CitaEn extends Cita { desde: number; hasta: number }

const LEYES: Record<string, [string, string, string]> = {
  // id en Atlas: [sigla, nombre, artículos]. Los artículos van por tramos y, tras «|», los que llevan sufijo.
  cdt: ['CdT', 'Código del Trabajo', '1-411,415-519|9:bis,10:bis,15:bis,18:bis/ter/quater/quinquies,22:bis,25:bis/ter,26:bis,34:bis,35:bis/ter,38:bis/ter,40:bis/bis A/bis B/bis C/bis D/bis E,54:bis,62:bis,63:bis,66:bis/ter/quater/quinquies,75:bis,76:bis,92:bis,95:bis,133:bis,145:bis A/bis B/bis C/bis D/bis E/bis F/bis G/A/B/C/D/E/F/G/H/I/J/K/L,146:bis/ter,151:bis,152:bis/bis A/bis B/bis C/bis D/bis E/bis F/bis G/bis H/bis I/bis J/bis K/bis L/ter/ter A/ter B/ter C/ter D/ter E/ter F/ter G/ter H/ter I/ter J/ter K/ter L/ter M/quater/quater A/quater B/quater C/quater D/quater E/quater F/quater G/quater H/quater I/quater J/quater K/quater L/quater M/quater N/quater Ñ/quater O/quater O bis/quater O ter/quater P/quater Q/quater R/quater S/quater T/quater U/quater V/quater W/quater X/quater Y/quater Z/quinquies A/quinquies B/quinquies C/quinquies D/quinquies E/quinquies F/quinquies G/quinquies H/quinquies I,154:bis/ter,157:bis/ter/quater/quinquies/sexies/septies,161:bis,163:bis,183:bis/A/B/C/D/E/F/G/H/I/J/K/L/M/N/Ñ/O/P/Q/R/S/T/U/V/W/X/Y/Z/AA/AB/AC/AD/AE,184:bis,197:bis,199:bis,206:bis,207:bis/ter,211:A/B/B bis/C/D/E/F/G/H/I/J,233:bis,294:bis,377:bis,427:bis,439:bis,483:A/B/C,489:bis,505:bis/A,506:bis/ter/quater'],
  lir: ['LIR', 'Ley sobre Impuesto a la Renta', '1-110|14:bis/ter/quater,18:bis/ter/quater,20:bis,26:bis,33:bis/ter/quater,34:bis,37:bis,38:bis,41:bis/A/B/C/D/E/F/G/H,42:bis/ter/quater,52:bis,54:bis,55:bis/ter,57:bis,59:bis,64:bis/ter,68:bis'],
  iva: ['DL 825', 'Ley del IVA (DL 825)', '1-87|3:bis,27:bis/ter,35:A/B/C/D/E/F/G/H/I/J/K/L/M/N/Ñ,43:bis,46:bis,47:bis,50:A/B'],
  ctrib: ['CT', 'Código Tributario (DL 830)', '1-207|4:bis/ter/quater/quinquies,6:bis,8:bis/ter/quater,11:bis/ter,26:bis,33:bis,36:bis,59:bis/ter,60:bis/ter/quater/quinquies,62:bis/ter,65:bis/ter,66:bis,75:bis,84:bis,85:bis/ter/quater,88:bis,92:bis/ter,100:bis/ter/quater/quinquies/sexies,111:bis,123:bis,131:bis,132:bis/ter,137:bis,160:bis,197:bis'],
  dl3063: ['DL 3.063', 'Ley de Rentas Municipales', '1-66|2:bis,26:bis,34:bis,38:bis/ter,39:bis,46:A/B/C/D/E/F/G/H/I/J/K,47:bis/ter/quater,58:bis,60:bis'],
  l19983: ['Ley 19.983', 'Factura: cesión y mérito ejecutivo', '1-11|2:bis/ter/quater/quinquies'],
  ds55: ['DS 55', 'Reglamento de la Ley del IVA', '1-84,86-114|83:bis'],
  dl3475: ['DL 3.475', 'Ley de Timbres y Estampillas', '1-32|2:bis'],
  l16271: ['Ley 16.271', 'Impuesto a las herencias y donaciones', '1-79|30:bis,46:bis,50:bis'],
  l17235: ['Ley 17.235', 'Impuesto territorial (contribuciones)', '1-29|7:bis'],
  l20322: ['Ley 20.322', 'Tribunales Tributarios y Aduaneros (ley orgánica)', '1-25'],
  l20727: ['Ley 20.727', 'Factura electrónica obligatoria (ley modificatoria)', '1-6'],
  l21210: ['Ley 21.210', 'Modernización tributaria (ley modificatoria)', '1-34'],
  l21713: ['Ley 21.713', 'Cumplimiento tributario (ley modificatoria)', '1-16'],
  dfl2: ['DFL 2', 'DFL 2 de 1959 (viviendas económicas)', '1-96|24:bis/ter'],
  l18502: ['Ley 18.502', 'Impuestos a los combustibles', '1-9|4:bis'],
  l19764: ['Ley 19.764', 'Reintegro de peajes y fiscalización de combustibles', '1-5'],
  dl3500: ['DL 3.500', 'Sistema de pensiones (AFP)', '1-181|4:bis,5:bis,11:bis,17:bis,20:A/B/C/D/E/F/G/H/I/J/K/L/M/N/O,22:bis,23:bis,24:A,45:bis,47:bis,50:bis,59:bis,61:bis,62:bis,65:bis,68:bis,70:bis/ter,72:bis,92:A/B/C/D/E/F/G/H/I/J/K/L/M/N,94:bis,98:bis,152:bis,156:bis,159:bis,165:bis,166:bis'],
  l19728: ['Ley 19.728', 'Seguro de cesantía', '1-74|25:bis/ter,26:bis,34:A/B/C,58:A/B/C/D/E/F/G/H/I/J/K'],
  l21133: ['Ley 21.133', 'Cotización de trabajadores a honorarios (ley modificatoria)', '1-5'],
  l16744: ['Ley 16.744', 'Accidentes del trabajo y enfermedades profesionales', '1-100|24:bis,66:bis/ter,77:bis'],
  l17322: ['Ley 17.322', 'Cobranza de cotizaciones previsionales', '1-35|2:bis/ter/quater,4:bis,13:bis,22:A/D/E'],
  ds57: ['DS 57', 'Reglamento del DL 3.500 (AFP)', '1-91,95-113|11:A/B/C/D/E/F/G/H/I/J/K/L/M,22:bis/ter,36:bis,38:bis/ter,70:bis,91:bis'],
  ds22: ['DS 22', 'Modifica el DS 57 para independientes (decreto modificatorio)', '1'],
  l20255: ['Ley 20.255', 'Reforma previsional de 2008', '1-102|9:bis,23:bis,35:bis,55:bis,92:J/K/L/M/N'],
  l21419: ['Ley 21.419', 'Pensión Garantizada Universal (PGU)', '1-26'],
  dfl44: ['DFL 44', 'Subsidios por incapacidad laboral', '1-28|8:bis'],
  dfl1sal: ['DFL 1 Salud', 'Fonasa, Isapres y subsidios (DFL 1 de 2005)', '1-232|8:bis,17:bis/ter/quater,50:bis,68:bis,70:bis/ter/quater,79:bis,130:bis/ter/quater/quinquies/sexies/septies/octies,134:bis,140:bis/ter/quater/quinquies/sexies/septies/octies,141:bis,144:bis/ter/quinquies/sexies/septies/octies,152:bis,173:bis,198:bis,206:bis'],
  ds3: ['DS 3', 'Reglamento de licencias médicas', '1-72'],
  l20585: ['Ley 20.585', 'Otorgamiento y uso de licencias médicas', '1-12|1:bis/ter,8:bis,9:bis/ter/quater/quinquies/sexies/septies'],
  l21063: ['Ley 21.063', 'Seguro SANNA', '1-46|11:bis'],
  l21561: ['Ley 21.561', 'Ley de 40 horas (ley modificatoria)', '1-3'],
  l18046: ['Ley 18.046', 'Ley de Sociedades Anónimas', '1-149|5:A,6:A,18:bis,27:A/B/C/D,31:bis/ter,50:bis,69:bis,71:bis,92:bis,133:bis,134:bis,137:bis'],
  l20659: ['Ley 20.659', 'Empresas en un día', '1-22|13:bis/ter'],
  l19857: ['Ley 19.857', 'Empresa individual de responsabilidad limitada (EIRL)', '1-18'],
  l20720: ['Ley 20.720', 'Reorganización y liquidación de empresas', '1-402|6:A/B,60:A,96:A,169:A,272:A/B,273:A/B,277:A/B/C/D/E/F,278:A,279:A/B,281:A/B,286:A/B/C/D/E/F/G/H/I/J/K/L/M/N/O/P/Q/R/S'],
  l21131: ['Ley 21.131', 'Pago a 30 días (ley modificatoria)', '1-3'],
  ccivil: ['C. Civil', 'Código Civil', '1-137,141-2524|58:bis/ter,138:bis,199:bis'],
  ccom: ['C. Comercio', 'Código de Comercio', '1-11,13-21,23-530,532-1250|355:A,507:bis,520:bis,538:bis,781:bis'],
  l3918: ['Ley 3.918', 'Sociedades de responsabilidad limitada', '1-5'],
  l20190: ['Ley 20.190', 'Mercado de capitales II, SpA y prenda (ley modificatoria)', '1-23'],
  l21000: ['Ley 21.000', 'Comisión para el Mercado Financiero', '1-81|31:bis'],
  l20712: ['Ley 20.712', 'Fondos de inversión y fondos mutuos', '1-103|26:bis,38:bis,80:bis'],
  l18045: ['Ley 18.045', 'Ley de Mercado de Valores', '1-249|4:bis,8:bis/ter,44:bis,54:A/B,61:bis,82:bis,91:bis,132:bis,137:bis,144:bis,153:bis,199:bis'],
  l18010: ['Ley 18.010', 'Operaciones de crédito de dinero', '1-37|6:bis/ter,19:bis/ter'],
  l18092: ['Ley 18.092', 'Letra de cambio y pagaré', '1-115'],
  dfl707: ['DFL 707', 'Cuentas corrientes bancarias y cheques', '1-50'],
  l20416: ['Ley 20.416', 'Estatuto Pyme (empresas de menor tamaño)', '1-14'],
  l19496: ['Ley 19.496', 'Protección de los derechos de los consumidores', '1-62|2:bis/ter,3:bis/ter/quater,11:bis/ter,12:A/B/C/D,15:bis/A/B/C,16:A/B/C,17:A/B/C/D/E/F/G/H/I/J/K/L/N,23:bis,24:A,25:A,28:A/B,39:A/B/C,49:bis,50:A/B/C/D/E/F/G/H/I,53:A/B/C,54:A/B/C/D/E/F/G/H/I/J/K/L/M/N/Ñ/O/P/Q/R/S,55:A/B/C/D,56:A/B/C/D/E/F/G/H,58:bis,59:bis/ter'],
  l19913: ['Ley 19.913', 'UAF y lavado de activos', '1-41|22:bis,33:bis'],
  l20393: ['Ley 20.393', 'Responsabilidad penal de las personas jurídicas', '1-29|11:bis,17:bis/ter/quater/quinquies,18:bis,19:bis,20:bis'],
  l21719: ['Ley 21.719', 'Protección de datos personales (ley modificatoria, rige desde 15-10-2027)', '1-3'],
  l21595: ['Ley 21.595', 'Delitos económicos', '1-68'],
  l13011: ['Ley 13.011', 'Colegio de Contadores', '1-40'],
}

// ── Artículos que existen ──────────────────────────────────────────────────
const existe = (ley: string, art: string): boolean => {
  const [tramos, sufijos = ''] = LEYES[ley][2].split('|'), [n, ...resto] = art.split(' '), suf = resto.join(' ')
  if (suf) return sufijos.split(',').some((x) => { const [k, v = ''] = x.split(':'); return k === n && v.split('/').includes(suf) })
  return tramos.split(',').some((x) => { const [a, b = a] = x.split('-').map(Number); return +n >= a && +n <= b })
}
/** El artículo tal como está en Atlas, o nada. «LIR 14 A» es la letra A del art. 14; «CdT 145 A» sí es un artículo propio. */
const hallar = (ley: string, art: string): string => (existe(ley, art) ? art : existe(ley, art.replace(/ [A-ZÑ]{1,2}$/, '')) ? art.replace(/ [A-ZÑ]{1,2}$/, '') : '')

// ── Cómo se nombra cada ley ────────────────────────────────────────────────
const N = '(?:\\s*N\\s?[°º.])?\\s*'
const con = (antes: string, n: string, ademas = '') => `(?:${antes})${N}${n.replace('.', '\\.?')}(?!\\d|[.,]\\d)` + (ademas && `|${ademas}`)
const DL = '\\bD\\.?\\s?L\\.?|\\bdecreto\\s+ley', DFL = '\\bD\\.?\\s?F\\.?\\s?L\\.?|\\bdecreto\\s+con\\s+fuerza\\s+de\\s+ley', DS = '\\bD\\.?\\s?S\\.?|\\bdecreto(?:\\s+supremo)?', LEY = '\\bley'
const de = (x: string) => `,?\\s*\\(?(?:del?\\s*)?(?:${x})`
const NOMBRES: [string, string][] = [
  ['cdt', 'c[oó]digo del trabajo|\\bCdT\\b|\\bC\\.\\s?del\\s?T\\.'],
  ['lir', con(DL, '824', '\\bLIR\\b|\\bley (?:sobre |de |del )?(?:el )?impuestos? a la renta|\\bley de(?: la)? renta')],
  ['iva', con(DL, '825', '\\bLIVS\\b|\\bley (?:del?|sobre)(?: el)? IVA\\b|\\bley (?:sobre|del?) (?:el )?impuesto a las ventas(?: y servicios)?')],
  ['ctrib', con(DL, '830', 'c[oó]digo tributario|\\bCT\\b')],
  ['dl3063', con(DL, '3.063', '\\bley de rentas municipales')], ['dl3475', con(DL, '3.475', '\\bley (?:sobre |de )?(?:impuesto de )?timbres y estampillas')],
  ['dl3500', con(DL, '3.500')],
  ['ds55', con(DS, '55') + de('hacienda|1977') + '|\\breglamento de la ley (?:del? |sobre )?(?:el )?(?:IVA|impuesto a las ventas(?: y servicios)?)'],
  ['ds57', con(DS, '57') + de('trabajo|1990') + '|\\breglamento del ' + con('D\\.?\\s?L\\.?|decreto ley', '3.500')],
  ['ds22', con(DS, '22') + de('trabajo|2019')], ['ds3', con(DS, '3') + de('salud|1984') + '|\\breglamento de (?:autorizaci[oó]n de )?licencias m[eé]dicas'],
  ['dfl2', con(DFL, '2') + '(?!,?\\s*del?\\s*(?:a[ñn]o\\s*)?(?!1959)\\d{4})'], ['dfl44', con(DFL, '44')], ['dfl1sal', con(DFL, '1') + de('2005|salud')],
  ['dfl707', con(DFL, '707', '\\bley (?:de|sobre) cuentas corrientes bancarias y cheques')],
  ['ccivil', 'c[oó]digo civil'], ['ccom', 'c[oó]digo de comercio'],
  ['l16271', con(LEY, '16.271', '\\bley (?:sobre |de )?(?:impuesto a las )?herencias(?:,? asignaciones)?(?:(?: y|,) donaciones)?')], ['l17235', con(LEY, '17.235', '\\bley (?:de|sobre) impuesto territorial')],
  ['l19728', con(LEY, '19.728', '\\bley (?:del? )?seguro de cesant[ií]a')], ['l18046', con(LEY, '18.046', '\\bley (?:sobre |de )sociedades an[oó]nimas|\\bLSA\\b')],
  ['l19857', con(LEY, '19.857', '\\bley (?:de|sobre) (?:la )?EIRL')], ['l20712', con(LEY, '20.712', '\\bley [uú]nica de fondos')], ['l18045', con(LEY, '18.045', '\\bley (?:de|sobre) mercado de valores')],
  ['l18010', con(LEY, '18.010', '\\bley (?:de|sobre) operaciones de cr[eé]dito(?: de dinero)?')], ['l20416', con(LEY, '20.416', '\\bestatuto pyme')],
  ['l19496', con(LEY, '19.496', '\\bley (?:de|del|sobre) (?:protecci[oó]n (?:de los derechos )?(?:del|de los) )?consumidor(?:es)?')],
  ['l21595', con(LEY, '21.595', '\\bley de delitos econ[oó]micos')], ['l21063', con(LEY, '21.063', '\\bley SANNA')], ['l21561', con(LEY, '21.561', '\\bley (?:de(?: las)? )?40 horas')],
]
for (const [id, [sigla]] of Object.entries(LEYES)) if (/^Ley /.test(sigla) && !NOMBRES.some((x) => x[0] === id)) NOMBRES.push([id, con(LEY, sigla.slice(4))])
// «CT» y «LSA» solo en mayúsculas: en minúsculas son otra cosa. Lo demás vale como se escriba.
const reglas = NOMBRES.map(([id, r]) => ({ id, en: new RegExp(r, 'i'), antes: new RegExp(`(?:${r})[)\\s,:(]*$`, 'i') }))
const SIGLA = /^(?:CT|LSA)[)\s,:(]*$/i
const vale = (s: string) => !SIGLA.test(s) || /^[A-Z]{2}/.test(s)
interface Nombre { ley: string; desde: number; hasta: number; ct: boolean }
const nombre = (ley: string, m: RegExpExecArray): Nombre => ({ ley, desde: m.index, hasta: m.index + m[0].replace(/[)\s,:(]+$/, (x) => (x.startsWith(')') && m[0].includes('(') ? ')' : '')).length, ct: /^CT\b/.test(m[0]) })
/** La ley que el texto nombra primero. A igual posición, la de nombre más largo. */
function primera(t: string): Nombre | null {
  let mejor: Nombre | null = null
  for (const r of reglas) {
    const m = r.en.exec(t)
    if (!m || !vale(m[0])) continue
    const x = nombre(r.id, m)
    if (!mejor || x.desde < mejor.desde || (x.desde === mejor.desde && x.hasta > mejor.hasta)) mejor = x
  }
  return mejor
}
/** La ley nombrada justo al final del texto: «Código Tributario, | art. 21». */
function ultima(t: string): Nombre | null {
  let mejor: Nombre | null = null
  for (const r of reglas) {
    const m = r.antes.exec(t)
    if (m && vale(m[0]) && (!mejor || m.index < mejor.desde)) mejor = nombre(r.id, m)
  }
  return mejor
}

// ── Citas ──────────────────────────────────────────────────────────────────
const LATIN = 'bis|ter|qu[aá]ter|quinquies|sexies|septies|octies|BIS|TER|QU[AÁ]TER|QUINQUIES'
const FIN = '(?![\\wáéíóúñÁÉÍÓÚÑ°º])'
const SUF = `(?:\\s?(?:${LATIN})${FIN}(?:\\s[A-ZÑ]${FIN}(?:\\s(?:bis|ter)${FIN})?)?|\\s?-?\\s?(?:A[A-E]|[A-ZÑ])${FIN}(?!\\.\\s?[A-ZÑ])(?:\\s?bis${FIN})?)?`
const NUM = `(?:\\d\\.\\d{3}|\\d{1,4})(?!\\d)[°º]?${SUF}`
const Y = '\\s*(?:,|\\by\\b|\\be\\b|\\bal?\\b|\\bo\\b|-|–)\\s*'
const LARGA = new RegExp(`\\b(?:[Aa]rt(?:[íi]culos?|s?\\.|s?(?=\\s\\d))|ART(?:[ÍI]CULOS?|S?\\.))\\s*(${NUM}(?:${Y}${NUM})*)`, 'g')
const CORTA = new RegExp(`\\b(LIR|CdT|CT|D\\.?L\\.? ?82[45]|D\\.?L\\.? ?830)\\s+(${NUM})(?!\\s*%|[.,]?\\d)`, 'g')
const CADA = new RegExp(NUM, 'g')
const clave = (t: string) => {
  const m = /^([\d.]+)[°º]?\s?-?\s?(.*)$/s.exec(t.trim())!
  const s = m[2].replace(/á/gi, 'a').replace(new RegExp(`^(${LATIN})\\s?`, 'i'), (_, l: string) => l.toLowerCase() + ' ').replace(/ ?bis$/i, (x) => x.toLowerCase()).trim()
  return Number(m[1].replace('.', '')) + (s && ' ' + (/^[a-zñ]{1,2}$/.test(s) ? s.toUpperCase() : s))
}
// Entre el artículo y su ley: «N° 5 de la», «letra b) del», «inciso segundo de la», «, ambos del».
const NEXO = /^(?:[\s,;()]|N\s?[°º.]|n[úu]meros?|letras?|incisos?|inc\.|literal|numeral|primero|segundo|tercero|cuarto|quinto|sexto|final|y|e|ambos|todos|del?|la|el|en|\p{L}\)|\d+[°º]?|[A-Za-z](?=[\s,)]))*$/iu
const LABORAL = /c[oó]digo del trabajo|trabajador|empleador|remuneraci|finiquito|jornada|feriado|sindic|despido|indemnizaci|fuero|gratificaci|contrato de trabajo|direcci[oó]n del trabajo/gi
const TRIBUTARIO = /tribut|impuest|contribuyente|\bSII\b|\bIVA\b|\bLIR\b|prescripci/gi
const cuantas = (t: string, r: RegExp) => (t.match(r) ?? []).length

/** Encuentra las citas que nombran su ley: «art. 31 N° 5 de la LIR», «Código Tributario, arts. 21 y 59», «CdT 162». */
export function citasEn(texto: string): CitaEn[] {
  const res: CitaEn[] = []
  if (!/\bart|\b(?:LIR|CdT|CT)\b|D\.?L/i.test(texto)) return res
  // «CT» es el Código Tributario, salvo en un texto laboral que lo usa para el Código del Trabajo.
  let laboral: boolean | undefined
  const poner = (l: Nombre | { ley: string; ct: boolean }, art: string, desde: number, hasta: number) => {
    let ley = l.ley
    if (l.ct) {
      laboral ??= !/c[oó]digo tributario|\bD\.?L\.? ?830\b/i.test(texto) && cuantas(texto, LABORAL) > cuantas(texto, TRIBUTARIO)
      if (laboral || !hallar('ctrib', art)) ley = 'cdt'
    }
    const a = hallar(ley, art)
    if (a) res.push({ ley, art: a, desde, hasta })
  }
  for (const m of texto.matchAll(LARGA)) {
    const ini = m.index, fin = ini + m[0].length, numeros = ini + m[0].length - m[1].length
    const cola = texto.slice(fin, fin + 90).split(/\n|;|\bart(?:[íi]culos?|s?\.)|\.\s+(?=[A-ZÁÉÍÓÚ¿][a-záéíóú])/i)[0]
    if (/^\s*transitori/i.test(cola)) continue
    const l = primera(cola), junto = !!l && NEXO.test(cola.slice(0, l.desde)) && !/(?:\b[ye]|,)\s*$/.test(cola.slice(0, l.desde)), previa = junto ? null : ultima(texto.slice(Math.max(0, ini - 90), ini).split('\n').at(-1)!)
    const ley = previa ?? l
    if (!ley) continue
    const cada = [...m[1].matchAll(CADA)]
    cada.forEach((n, i) => {
      const en = numeros + n.index
      poner(ley, clave(n[0]), i ? en : ini, cada.length === 1 && junto ? fin + l!.hasta : en + n[0].trimEnd().length)
    })
  }
  for (const m of texto.matchAll(CORTA)) {
    const ini = m.index, fin = ini + m[0].trimEnd().length
    if (res.some((r) => r.desde < fin && ini < r.hasta)) continue
    const s = m[1].replace(/[. ]/g, '')
    poner({ ley: s === 'CdT' ? 'cdt' : s === 'DL825' ? 'iva' : /^(CT|DL830)$/.test(s) ? 'ctrib' : 'lir', ct: s === 'CT' }, clave(m[2]), ini, fin)
  }
  return res.sort((a, b) => a.desde - b.desde)
}

// Abreviaturas de la ficha de las notas: «DS3 11», «DFL1S 149», «L20255 87».
const FICHA: Record<string, string> = { ds3: 'ds3', ds55: 'ds55', ds57: 'ds57', ds22: 'ds22', dfl1s: 'dfl1sal', dfl1: 'dfl1sal', cc: 'ccivil', cciv: 'ccivil' }
/** Lee una sola cita escrita de cualquier forma, como «lir 31», «162 código del trabajo» o «L20255 87». */
export function citaDe(texto: string): Cita | null {
  const t = texto.trim().replace(/^ct\b/i, 'CT'), m = /^([a-z]+\d*[a-z]*)\s+(.*)$/i.exec(t), corta = m && m[1].toLowerCase()
  let ley = corta ? FICHA[corta] ?? (LEYES[corta] && !/^(cdt|iva)$/.test(corta) ? corta : '') : '', resto = m?.[2] ?? ''
  if (corta === 'iva') ley = 'iva'
  if (!ley) {
    const l = primera(t)
    if (!l) return null
    ley = l.ley; resto = t.slice(0, l.desde) + ' ' + t.slice(l.hasta)
  }
  const n = new RegExp(NUM, 'i').exec(resto.replace(/\s+([a-zñ])$/, (x) => x.toUpperCase()))
  const art = n && hallar(ley, clave(n[0]))
  return art ? { ley, art } : null
}

const quater = (a: string) => a.replace('quater', 'quáter')
export const urlAtlas = (c: Cita) => `${ATLAS}#${c.ley}-${c.art.replace(/ /g, '-')}`
export const nombreCita = (c: Cita) => `${LEYES[c.ley][0]}, art. ${quater(c.art)}`
export const nombreLey = (c: Cita) => LEYES[c.ley][1]

/** Convierte en enlaces a Atlas las citas de un trozo de página. Solo cambia lo que se ve, nunca el texto guardado. */
export function enlazarLeyes(raiz: Element, clase = 'atlas'): number {
  const doc = raiz.ownerDocument, NO = 'a,button,code,pre,textarea,input,select,label,script,style,svg,iframe,[contenteditable=true]'
  const BLOQUE = /^(ADDRESS|ARTICLE|ASIDE|BLOCKQUOTE|BR|DD|DETAILS|DIV|DL|DT|FIGCAPTION|FIGURE|H\d|HR|LI|OL|P|SECTION|SUMMARY|TABLE|TBODY|TD|TFOOT|TH|THEAD|TR|UL)$/
  if (raiz.closest(NO)) return 0
  const trozos: { n: Text; en: number }[] = []
  let t = ''
  const leer = (e: Node) => {
    for (const h of e.childNodes) {
      if (h.nodeType === 3) {
        trozos.push({ n: h as Text, en: t.length })
        t += (h as Text).data.replace(/\n(?!\s*\n)/g, ' ')
      } else if (h.nodeType === 1) {
        const b = BLOQUE.test((h as Element).tagName), no = (h as Element).matches(NO)
        if (b || no) t += '\n'
        if (!no) leer(h)
        if (b) t += '\n'
      }
    }
  }
  leer(raiz)
  const citas = citasEn(t)
  let k = 0
  for (const { n, en } of trozos) {
    while (k && citas[k - 1].hasta > en) k--
    const fin = en + n.data.length, partes: Node[] = [], original = n.data
    let va = 0
    for (; k < citas.length && citas[k].desde < fin; k++) {
      const c = citas[k], a = Math.max(0, c.desde - en), b = Math.min(original.length, c.hasta - en)
      if (b <= a || a < va) continue
      const e = doc.createElement('a')
      e.className = clase; e.href = urlAtlas(c); e.target = '_blank'; e.rel = 'noopener'
      e.title = `Abrir en Atlas: ${nombreLey(c)}, art. ${quater(c.art)}`
      if (c.desde < en) e.dataset.sigue = '' // la cita viene partida por una negrita o cursiva
      e.textContent = original.slice(a, b)
      partes.push(doc.createTextNode(original.slice(va, a)), e)
      va = b
    }
    if (partes.length) n.replaceWith(...partes, doc.createTextNode(original.slice(va)))
  }
  return citas.length
}

/** Las citas de un texto con formato, incluidas sus notas al pie, sin repetir y en orden. */
export function citasDeHtml(raiz: Element): (Cita & { veces: number })[] {
  raiz.querySelectorAll('[data-nota]').forEach((e) => { e.textContent = ''; const p = raiz.ownerDocument.createElement('p'); p.textContent = e.getAttribute('data-nota'); raiz.append(p) })
  enlazarLeyes(raiz)
  const res = new Map<string, Cita & { veces: number }>()
  raiz.querySelectorAll<HTMLAnchorElement>('a.atlas:not([data-sigue])').forEach((a) => {
    const [, ley, art] = /#(\w+)-(.+)$/.exec(a.href)!, k = `${ley} ${art}`, x = res.get(k)
    if (x) x.veces++
    else res.set(k, { ley, art: art.replace(/-/g, ' '), veces: 1 })
  })
  return [...res.values()]
}

/** Lo que copia el botón «Copiar texto» de Atlas: ley, artículo, versión y su texto. */
export function textoDeAtlas(pegado: string): { cita: string; version: string; parrafos: string[] } | null {
  const m = /^\s*([^\n]{3,120}, art\. [^\n(]{1,30}) \(texto BCN, versión ([^)\n]{1,40})\):[ \t]*\n+([\s\S]+)$/.exec(pegado.replace(/\r\n?/g, '\n'))
  const parrafos = m?.[3].split(/\n+/).map((x) => x.trim()).filter(Boolean) ?? []
  return m && parrafos.length ? { cita: m[1].trim(), version: m[2], parrafos } : null
}
