export const limpiarIsbn = (s: string) => s.replace(/[^0-9Xx]/g, '').toUpperCase()

/** ISBN-13: 13 dígitos, prefijo 978/979 y dígito de control correcto. */
export function isbnValido(s: string): boolean {
  const d = limpiarIsbn(s)
  if (!/^97[89]\d{10}$/.test(d)) return false
  const suma = [...d].reduce((a, c, i) => a + Number(c) * (i % 2 ? 3 : 1), 0)
  return suma % 10 === 0
}

const L = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011']
const PARIDAD = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL']
const invertir = (s: string) => [...s].map((c) => (c === '1' ? '0' : '1')).join('')

/** Los 95 módulos del código de barras EAN-13. */
export function modulosEan13(codigo: string): string {
  const d = limpiarIsbn(codigo)
  const izq = [...d.slice(1, 7)].map((c, i) => {
    const l = L[+c]
    return PARIDAD[+d[0]][i] === 'L' ? l : [...invertir(l)].reverse().join('')
  }).join('')
  const der = [...d.slice(7)].map((c) => invertir(L[+c])).join('')
  return `101${izq}01010${der}101`
}
