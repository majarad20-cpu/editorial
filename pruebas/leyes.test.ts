import { describe, expect, it } from 'vitest'
import { citaLiteral } from '../src/boveda'
import { aDom } from '../src/compilar'
import { citaDe, citasDeHtml, citasEn, nombreCita, textoDeAtlas, urlAtlas } from '../src/leyes'

const en = (t: string) => citasEn(t).map((c) => `${c.ley} ${c.art} «${t.slice(c.desde, c.hasta)}»`)
const de = (t: string) => { const c = citaDe(t); return c && `${c.ley} ${c.art}` }

describe('citas de leyes', () => {
  it('reconoce la ley después del artículo', () => {
    expect(en('Según el art. 31 N° 5 de la LIR, procede.')).toEqual(['lir 31 «art. 31 N° 5 de la LIR»'])
    expect(en('Ver artículos 21 y 59 del Código Tributario.')).toEqual(['ctrib 21 «artículos 21»', 'ctrib 59 «59»'])
    expect(en('El artículo 14 letra D) N° 3 de la Ley sobre Impuesto a la Renta')).toEqual(['lir 14 «artículo 14 letra D) N° 3 de la Ley sobre Impuesto a la Renta»'])
    expect(en('art. 27 bis del D.L. N° 825 de 1974')).toEqual(['iva 27 bis «art. 27 bis del D.L. N° 825»'])
    expect(en('art. 1.545 del Código Civil')).toEqual(['ccivil 1545 «art. 1.545 del Código Civil»'])
    expect(en('El art. 2° de la Ley N° 19.983')).toEqual(['l19983 2 «art. 2° de la Ley N° 19.983»'])
    expect(en('art. 152 quáter G del Código del Trabajo')).toEqual(['cdt 152 quater G «art. 152 quáter G del Código del Trabajo»'])
  })
  it('reconoce la ley antes del artículo', () => {
    expect(en('Ley sobre Impuesto a la Renta, art. 17; Ley sobre Impuesto a las Ventas y Servicios (DL 825), arts. 8 y 27 bis.')).toEqual(['lir 17 «art. 17»', 'iva 8 «arts. 8»', 'iva 27 bis «27 bis»'])
    expect(en('LIR, art. 21 y Código Tributario, art. 97 N° 4')).toEqual(['lir 21 «art. 21»', 'ctrib 97 «art. 97»'])
    expect(en('DFL 2, art. 24 bis')).toEqual(['dfl2 24 bis «art. 24 bis»'])
    expect(en('Modifica la LIR, art. 5 de la Ley 21.210.')).toEqual(['l21210 5 «art. 5 de la Ley 21.210»'])
  })
  it('reconoce la forma corta y las letras', () => {
    expect(en('LIR 14 A, CdT 145 A y DL 825 23 N° 2')).toEqual(['lir 14 «LIR 14 A»', 'cdt 145 A «CdT 145 A»', 'iva 23 «DL 825 23»'])
    expect(en('LIR 41 A')).toEqual(['lir 41 A «LIR 41 A»'])
  })
  it('distingue el CT tributario del laboral', () => {
    expect(en('La multa del contribuyente: CT 97 N° 11.')).toEqual(['ctrib 97 «CT 97»'])
    expect(en('El empleador avisa al trabajador el despido (art. 162 CT).')).toEqual(['cdt 162 «art. 162 CT»'])
    expect(en('El trabajador puede ir a huelga: CT 345')).toEqual(['cdt 345 «CT 345»'])
  })
  it('no inventa citas', () => {
    for (const t of ['El art. 31 permite rebajar gastos.', 'art. 3 transitorio de la Ley 21.210', 'art. 900 de la LIR', 'LIR 2026', 'DL 825 10%', 'DL 825 de 1974', 'El ct 97 y la parte 3 de la LIR', 'art. 5. Otra frase nombra la LIR.', 'Parte 31 de la LIR', 'art. 5 de la Ley 99.999', 'artes 4 LIR']) expect(en(t), t).toEqual([])
  })
  it('lee una cita escrita a mano o en la ficha de una nota', () => {
    expect(['lir 31', '162 código del trabajo', 'ct 97', 'CdT 162', 'cdt 145 a', 'L20255 87', 'DS3 11', 'DFL1S 149', 'DL 825 27 bis', 'iva 23', 'art. 31 n° 5 de la lir', 'ley 19983 2', 'DFL 2 24 bis', 'c.c.', 'lir', 'lir 900', '31', '', 'LIR 14 ter'].map(de))
      .toEqual(['lir 31', 'cdt 162', 'ctrib 97', 'cdt 162', 'cdt 145 A', 'l20255 87', 'ds3 11', 'dfl1sal 149', 'iva 27 bis', 'iva 23', 'lir 31', 'l19983 2', 'dfl2 24 bis', null, null, null, null, null, 'lir 14 ter'])
  })
  it('da la dirección de Atlas', () => {
    expect(urlAtlas({ ley: 'cdt', art: '152 quater G' })).toMatch(/#cdt-152-quater-G$/)
    expect(nombreCita({ ley: 'cdt', art: '152 quater G' })).toBe('CdT, art. 152 quáter G')
  })
  it('reconoce el texto copiado de Atlas', () => {
    expect(textoDeAtlas('Código Tributario (DL 830), art. 8 bis (texto BCN, versión 01-11-2026):\n\nPrimer inciso.\n\n1°.- Segundo.')).toEqual({ cita: 'Código Tributario (DL 830), art. 8 bis', version: '01-11-2026', parrafos: ['Primer inciso.', '1°.- Segundo.'] })
    expect(textoDeAtlas('Un texto cualquiera, art. 8 de algo:\n\nhola')).toBeNull()
  })
  it('lista las del capítulo con sus notas al pie, y enlaza sin cambiar el texto', () => {
    const d = aDom('<p>El <strong>art. 31</strong> de la LIR y el art. 21 de la LIR<span data-nota="LIR, art. 31."></span>.</p><p>Código</p><p>Tributario, art. 97. <a href="https://x.cl">art. 5 de la LIR</a></p>')
    expect(citasDeHtml(d).map((c) => [c.art, c.veces])).toEqual([['31', 2], ['21', 1]])
    expect(d.querySelector('p')!.textContent).toBe('El art. 31 de la LIR y el art. 21 de la LIR.')
  })
  it('deja el texto de la ley como cita con su fuente', () => {
    const h = citaLiteral(textoDeAtlas('Ley sobre Impuesto a la Renta, art. 20 (texto BCN, versión 01-11-2026):\n\nUno <b>.\n\nDos.')!)
    expect(h).toBe('<blockquote><p>Uno &lt;b&gt;.</p><p>Dos.<span data-nota="Ley sobre Impuesto a la Renta, art. 20. Texto de la Biblioteca del Congreso Nacional, versión 01-11-2026."></span></p></blockquote>')
  })
})
