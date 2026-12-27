import type { PropsVista } from '../App'
import { liquidar, pesos, regaliaVenta } from '../regalias'
import { nuevoId, type Contrato, type Venta } from '../tipos'
import { Numero, Opcion, Texto } from './comunes'

export function Autor({ libro, cambiar }: PropsVista) {
  const c = libro.contrato, r = liquidar(c)
  const poner = (x: Partial<Contrato>) => cambiar((l) => ({ ...l, contrato: { ...l.contrato, ...x } }))
  const venta = (id: string, x: Partial<Venta>) => poner({ ventas: c.ventas.map((v) => (v.id === id ? { ...v, ...x } : v)) })
  const entero = (s: string) => Number(s.replace(/\D/g, '').slice(0, 12))
  return (
    <main className="formulario ancho">
      <h2>Autor y contrato</h2>
      <Opcion rotulo="Es la obra de otro autor" valor={c.externo} alCambiar={(externo) => poner({ externo })} />
      {!c.externo ? <p className="nota-panel">Activa esta opción si publicas a otra persona. Podrás guardar sus datos, registrar ventas y calcular sus regalías.</p> : (
        <>
          <Texto rotulo="Contacto" placeholder="Correo o teléfono" valor={c.contacto} alCambiar={(contacto) => poner({ contacto })} />
          <div className="par">
            <Numero rotulo="Regalías" unidad="%" min={0} max={100} paso={0.5} valor={c.porcentaje} alCambiar={(porcentaje) => poner({ porcentaje })} />
            <Numero rotulo="Anticipo pagado" unidad="$" min={0} max={999999999} valor={c.anticipo} alCambiar={(anticipo) => poner({ anticipo })} />
          </div>
          <Texto rotulo="Condiciones acordadas" largo={3} valor={c.notas} alCambiar={(notas) => poner({ notas })} />
          <h2>Ventas</h2>
          <div className="tabla-ancha"><table>
            <thead><tr><th>Período o canal</th><th>Ejemplares</th><th>Precio base</th><th>Regalía</th><th><span className="oculto">Quitar</span></th></tr></thead>
            <tbody>{c.ventas.map((v) => (
              <tr key={v.id}>
                <td><input aria-label="Período o canal" value={v.periodo} onChange={(e) => venta(v.id, { periodo: e.target.value })} /></td>
                <td><input aria-label="Ejemplares" inputMode="numeric" className="monto" value={v.unidades || ''} onChange={(e) => venta(v.id, { unidades: entero(e.target.value) })} /></td>
                <td><input aria-label="Precio base" inputMode="numeric" className="monto" value={v.base ? v.base.toLocaleString('es-CL') : ''} onChange={(e) => venta(v.id, { base: entero(e.target.value) })} /></td>
                <td className="monto">{pesos(regaliaVenta(v.unidades, v.base, c.porcentaje))}</td>
                <td><button className="b-texto" onClick={() => poner({ ventas: c.ventas.filter((x) => x.id !== v.id) })}>Quitar</button></td>
              </tr>))}</tbody>
          </table></div>
          <button className="b" onClick={() => poner({ ventas: [...c.ventas, { id: nuevoId(), periodo: '', unidades: 0, base: 0 }] })}>Agregar venta</button>
          <dl className="cuentas">
            <div><dt>Ejemplares vendidos</dt><dd>{r.unidades.toLocaleString('es-CL')}</dd></div>
            <div><dt>Regalías ganadas</dt><dd>{pesos(r.devengado)}</dd></div>
            <div><dt>Anticipo por recuperar</dt><dd>{pesos(r.anticipoPendiente)}</dd></div>
            <div className="fuerte"><dt>Por pagar al autor</dt><dd>{pesos(r.porPagar)}</dd></div>
          </dl>
          <p className="nota-panel">El precio base es el que fije el contrato: con o sin IVA, antes o después del descuento de librería. Los montos son brutos, sin impuestos ni retenciones.</p>
        </>
      )}
    </main>
  )
}
