import { Handler, Previewer, registerHandlers } from 'pagedjs'
import { leerLibro } from './datos'
import { estiloImpreso } from './estiloLibro'
import { cargarFuentes } from './fuentes'
import { armarInterior } from './imprimir'
import './maqueta.css'

const aviso = document.getElementById('aviso')!
const params = new URLSearchParams(location.search)

/**
 * Paged.js corta mal las palabras al cambiar de página («reg-istros»), porque no conoce las sílabas.
 * Si el corte cae dentro de una palabra, la palabra entera pasa a la página siguiente.
 */
class PalabrasEnteras extends Handler {
  onOverflow(corte: Range | undefined) {
    if (!corte || corte.startContainer.nodeType !== Node.TEXT_NODE) return
    const texto = corte.startContainer.textContent ?? '', i = corte.startOffset
    if (!/^[\p{L}\p{N}]/u.test(texto.slice(i))) return
    const inicio = i - (/[^\s\u2014-]+$/u.exec(texto.slice(0, i))?.[0].length ?? 0)
    if (inicio > 0 && inicio < i) corte.setStart(corte.startContainer, inicio)
    return corte
  }
}
registerHandlers(PalabrasEnteras)

async function componer() {
  const libro = await leerLibro(params.get('libro') ?? '')
  if (!libro) throw new Error('No se encontró el libro en este navegador.')
  document.title = libro.titulo // es el nombre que propone «Guardar como PDF»
  await cargarFuentes([libro.diseno.fuente, libro.diseno.fuenteTitulos])
  const destino = document.getElementById('paginas')!
  await new Previewer().preview(armarInterior(libro), [{ 'libro.css': estiloImpreso(libro.diseno) }], destino)
  const paginas = [...destino.querySelectorAll('.pagedjs_page')]
  for (const p of paginas) if (p.querySelector('.sin-folio') || p.classList.contains('pagedjs_blank_page')) p.classList.add('muda')
  else if (p.querySelector('.apertura')) p.classList.add('abre')
  aviso.remove()
  const ajustar = () => {
    const una = innerWidth < 600
    document.body.classList.toggle('una', una)
    const ancho = paginas[0].getBoundingClientRect().width / (Number(destino.style.getPropertyValue('--zoom')) || 1)
    destino.style.setProperty('--zoom', String(Math.min(1, (innerWidth - 72) / (ancho * (una ? 1 : 2)))))
  }
  ajustar()
  addEventListener('resize', ajustar)
  document.body.dataset.listo = String(paginas.length)
  parent.postMessage({ tipo: 'maqueta', libro: libro.id, paginas: paginas.length }, location.origin)
}
componer().catch((e) => {
  console.error(e)
  aviso.textContent = `No se pudo componer el libro: ${e.message}`
  parent.postMessage({ tipo: 'maqueta-error', mensaje: e.message }, location.origin)
})
