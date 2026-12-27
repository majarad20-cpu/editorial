import type { Contrato } from './tipos'

export const regaliaVenta = (unidades: number, base: number, porcentaje: number) => Math.round((unidades * base * porcentaje) / 100)

/** El anticipo se descuenta de las regalías; el saldo nunca queda negativo. */
export function liquidar(c: Contrato) {
  const devengado = c.ventas.reduce((a, v) => a + regaliaVenta(v.unidades, v.base, c.porcentaje), 0)
  const unidades = c.ventas.reduce((a, v) => a + v.unidades, 0)
  return { unidades, devengado, porPagar: Math.max(0, devengado - c.anticipo), anticipoPendiente: Math.max(0, c.anticipo - devengado) }
}
export const pesos = (n: number) => '$' + new Intl.NumberFormat('es-CL', { maximumFractionDigits: 0 }).format(n)
