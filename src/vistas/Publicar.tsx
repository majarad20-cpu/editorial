import { useMemo, useRef, useState } from 'react'
import { irA, type PropsVista } from '../App'
import { crearRespaldo, descargar, nombreArchivo } from '../datos'
import { crearEpub } from '../epub'
import { aPng, dibujarFrente, pdfPortada } from '../portada'
import { revisar } from '../revision'
import { Maqueta } from './Maqueta'

export function Publicar(p: PropsVista) {
  const { libro, avisar } = p, marco = useRef<HTMLIFrameElement>(null)
  const avisos = useMemo(() => revisar(libro), [libro])
  const [ocupado, setOcupado] = useState('')
  const nombre = nombreArchivo(libro.titulo)
  const hacer = async (que: string, f: () => Promise<void>) => { setOcupado(que); try { await f() } catch (e) { avisar(`No se pudo generar el archivo: ${(e as Error).message}`) } setOcupado('') }
  const blob = (b: Uint8Array, type: string) => new Blob([b as BlobPart], { type })
  const imprimir = () => {
    const v = marco.current?.contentWindow
    if (!v?.document.body.dataset.listo) return avisar('Espera a que terminen de componerse las páginas.')
    v.focus(); v.print()
  }
  return (
    <div className="dos">
      <div className="panel">
        <h2>Revisión</h2>
        {!avisos.length ? <p className="cuadra">Todo listo para publicar.</p> : (
          <ul className="avisos">{avisos.map((a, i) => (
            <li key={i} className={a.grave ? 'grave' : ''}>{a.texto} {(a.capitulo || a.ir) && <button className="b-texto" onClick={() => { if (a.capitulo) sessionStorage.setItem(`cap-${libro.id}`, a.capitulo); irA(libro.id, a.ir ?? 'escribir') }}>Corregir</button>}</li>))}</ul>
        )}
        <h2>Para imprenta</h2>
        <button className="b primario" onClick={imprimir}>Interior en PDF</button>
        <p className="nota-panel">Se abre la ventana de impresión. Elige «Guardar como PDF», márgenes predeterminados y activa los gráficos de fondo. Funciona mejor en Chrome o Edge desde un computador.</p>
        <button className="b" disabled={!!ocupado || !libro.paginas} onClick={() => hacer('tapa', async () => descargar(blob(await pdfPortada(libro), 'application/pdf'), `${nombre}-tapa.pdf`))}>{ocupado === 'tapa' ? 'Generando…' : 'Tapa completa en PDF'}</button>
        <p className="nota-panel">Contraportada, lomo y portada a 300 ppp, en RGB.</p>
        <h2>Libro digital</h2>
        <button className="b" disabled={!!ocupado} onClick={() => hacer('epub', async () => descargar(blob(await crearEpub(libro, await aPng(await dibujarFrente(libro, 1600))), 'application/epub+zip'), `${nombre}.epub`))}>{ocupado === 'epub' ? 'Generando…' : 'EPUB'}</button>
        <button className="b" disabled={!!ocupado} onClick={() => hacer('png', async () => descargar(blob(await aPng(await dibujarFrente(libro, 1600)), 'image/png'), `${nombre}-portada.png`))}>{ocupado === 'png' ? 'Generando…' : 'Portada en PNG'}</button>
        <h2>Respaldo</h2>
        <button className="b" onClick={() => descargar(new Blob([crearRespaldo([libro])], { type: 'application/json' }), `${nombre}.respaldo.json`)}>Descargar respaldo</button>
      </div>
      <Maqueta {...p} marco={marco} />
    </div>
  )
}
