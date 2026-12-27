import type { PropsVista } from '../App'
import { isbnValido } from '../isbn'
import { ESTADOS, type Estado, type Libro } from '../tipos'
import { Campo, Texto } from './comunes'

export function Ficha({ libro, cambiar }: PropsVista) {
  const t = (k: 'titulo' | 'subtitulo' | 'autor' | 'sello' | 'edicion' | 'anio' | 'ciudad' | 'isbn' | 'contraportada' | 'creditos') => ({ valor: libro[k], alCambiar: (v: string) => cambiar((l): Libro => ({ ...l, [k]: v })) })
  return (
    <main className="formulario">
      <h2>El libro</h2>
      <Texto rotulo="Título" {...t('titulo')} />
      <Texto rotulo="Subtítulo" {...t('subtitulo')} />
      <Texto rotulo="Autor" {...t('autor')} />
      <Campo rotulo="Etapa">{(id) => <select id={id} value={libro.estado} onChange={(e) => cambiar((l) => ({ ...l, estado: e.target.value as Estado }))}>{ESTADOS.map((e) => <option key={e}>{e}</option>)}</select>}</Campo>
      <Texto rotulo="Texto de contraportada" largo={6} {...t('contraportada')} />
      <h2>Página de créditos</h2>
      <Texto rotulo="Sello editorial" ayuda="El nombre de tu editorial. Aparece en la portada y en los créditos." {...t('sello')} />
      <div className="par"><Texto rotulo="Edición" {...t('edicion')} /><Texto rotulo="Año" inputMode="numeric" {...t('anio')} /></div>
      <Texto rotulo="Ciudad" {...t('ciudad')} />
      <Texto rotulo="ISBN" placeholder="978-…" ayuda={!libro.isbn.trim() ? 'Escribe el ISBN-13 que te asigne la agencia. Con él se genera el código de barras de la tapa.' : isbnValido(libro.isbn) ? 'ISBN válido.' : <span className="descuadra">Este ISBN no es válido. Debe tener 13 dígitos y empezar con 978 o 979.</span>} {...t('isbn')} />
      <Texto rotulo="Otros créditos" largo={4} placeholder={'Edición: …\nCorrección: …\nImpreso en …'} {...t('creditos')} />
    </main>
  )
}
