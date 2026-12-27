import { nuevoId, type Capitulo, type Diseno, type Libro, type Portada, type TipoLibro, type Zona } from './tipos'

const cap = (zona: Zona, titulo: string, html = ''): Capitulo => ({ id: nuevoId(), zona, titulo, html })

const disenoBase: Diseno = {
  formato: '170x240', fuente: 'Source Sans 3', fuenteTitulos: 'Archivo', cuerpo: 10.5, interlinea: 1.45,
  margenes: { sup: 22, inf: 22, int: 24, ext: 18 }, parrafo: 'espacio', aperturaDerecha: false,
  numerarCapitulos: true, capitular: false, indice: true, solucionario: true, acento: '#0b5c7a',
}
const portadaBase: Portada = {
  composicion: 'columnas', fondo: '#12324a', tinta: '#ffffff', acento: '#f2b233', fuente: 'Archivo', grosorHoja: 0.1, sangrado: 3,
}

/** El estilo de Creando Gestión, completo: se elige en Diseño y vale para cualquier libro. */
export const CINTA: { diseno: Partial<Diseno>; portada: Partial<Portada> } = {
  diseno: { estilo: 'cinta', fuente: 'Montserrat', fuenteTitulos: 'Montserrat', cuerpo: 9, interlinea: 1.55, parrafo: 'espacio', capitular: false, acento: '#f8b028' },
  portada: { composicion: 'cinta', fuente: 'Montserrat', fondo: '#fcf0c4', tinta: '#14110a', acento: '#f8b028' },
}
export const CLASICO = (tipo: TipoLibro): typeof CINTA => {
  const { diseno: d, portada: p } = PLANTILLAS[tipo]
  return {
    diseno: { estilo: 'clasico', fuente: d.fuente, fuenteTitulos: d.fuenteTitulos, cuerpo: d.cuerpo, interlinea: d.interlinea, parrafo: d.parrafo, capitular: d.capitular, acento: d.acento },
    portada: { composicion: p.composicion, fuente: p.fuente, fondo: p.fondo, tinta: p.tinta, acento: p.acento },
  }
}

export const PLANTILLAS: Record<TipoLibro, { nombre: string; detalle: string; diseno: Diseno; portada: Portada; capitulos: () => Capitulo[] }> = {
  tecnico: {
    nombre: 'Manual contable o tributario',
    detalle: 'Asientos contables, recuadros de base legal y ejemplos, tablas y notas al pie.',
    diseno: disenoBase, portada: portadaBase,
    capitulos: () => [cap('preliminar', 'Presentación'), cap('cuerpo', 'Primer capítulo'), cap('final', 'Glosario')],
  },
  educativo: {
    nombre: 'Texto o cuaderno de estudio',
    detalle: 'Definiciones y ejercicios. Las soluciones se juntan solas al final del libro.',
    diseno: { ...disenoBase, formato: 'carta', cuerpo: 11.5, margenes: { sup: 24, inf: 24, int: 28, ext: 24 }, acento: '#a83208' },
    portada: { ...portadaBase, composicion: 'geometrica', fondo: '#f4c430', tinta: '#1b1b1b', acento: '#d6401f' },
    capitulos: () => [cap('preliminar', 'Cómo usar este libro'), cap('cuerpo', 'Unidad 1')],
  },
  literatura: {
    nombre: 'Novela, cuento o ensayo',
    detalle: 'Página clásica con sangría, letra capitular y capítulos que abren en página derecha.',
    diseno: {
      ...disenoBase, formato: '140x216', fuente: 'EB Garamond', fuenteTitulos: 'EB Garamond', cuerpo: 11.5, interlinea: 1.35,
      margenes: { sup: 20, inf: 24, int: 21, ext: 17 }, parrafo: 'sangria', aperturaDerecha: true, numerarCapitulos: false,
      capitular: true, indice: false, solucionario: false, acento: '#1b1b1b',
    },
    portada: { ...portadaBase, composicion: 'tipografica', fondo: '#1f3d36', tinta: '#eef3ea', acento: '#e58a6b', fuente: 'EB Garamond' },
    capitulos: () => [cap('preliminar', 'Dedicatoria'), cap('cuerpo', 'Uno'), cap('final', 'Agradecimientos')],
  },
}

export function crearLibro(tipo: TipoLibro, datos: Partial<Libro> = {}): Libro {
  const p = structuredClone({ d: PLANTILLAS[tipo].diseno, p: PLANTILLAS[tipo].portada })
  const ahora = Date.now()
  return {
    id: nuevoId(), version: 1, tipo, titulo: 'Libro sin título', subtitulo: '', autor: '', sello: '', edicion: 'Primera edición',
    anio: String(new Date().getFullYear()), ciudad: 'Santiago de Chile', isbn: '', contraportada: '', creditos: '',
    estado: 'En edición', capitulos: PLANTILLAS[tipo].capitulos(), diseno: p.d, portada: p.p,
    contrato: { externo: false, contacto: '', porcentaje: 10, anticipo: 0, ventas: [], notas: '' },
    creado: ahora, modificado: ahora, ...datos,
  }
}
