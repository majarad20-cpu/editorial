import type { FuenteBoveda } from './boveda'
import type { MaterialUsado } from './materiales'

export type TipoLibro = 'tecnico' | 'educativo' | 'literatura'
export type Zona = 'preliminar' | 'cuerpo' | 'final'

export interface Capitulo { id: string; zona: Zona; titulo: string; html: string }

export type Fuente = 'EB Garamond' | 'Literata' | 'Source Sans 3' | 'Archivo' | 'Montserrat'

/** «cinta» es el estilo de Creando Gestión: crema, cinta de color con texto negro y títulos muy gruesos. */
export type EstiloLibro = 'clasico' | 'cinta'

export interface Diseno {
  estilo?: EstiloLibro // los libros anteriores no lo traen: son clásicos
  formato: string
  fuente: Fuente
  fuenteTitulos: Fuente
  cuerpo: number // puntos
  interlinea: number
  margenes: { sup: number; inf: number; int: number; ext: number } // mm
  parrafo: 'sangria' | 'espacio'
  aperturaDerecha: boolean
  numerarCapitulos: boolean
  capitular: boolean
  indice: boolean
  solucionario: boolean
  acento: string
}

export type Composicion = 'tipografica' | 'franja' | 'geometrica' | 'columnas' | 'cinta' | 'imagen'
export interface Portada {
  composicion: Composicion
  fondo: string
  tinta: string
  acento: string
  fuente: 'EB Garamond' | 'Literata' | 'Archivo' | 'Anton' | 'Montserrat'
  imagen?: string
  grosorHoja: number // mm por hoja (dos páginas)
  sangrado: number // mm
}

export interface Venta { id: string; periodo: string; unidades: number; base: number }
export interface Contrato { externo: boolean; contacto: string; porcentaje: number; anticipo: number; ventas: Venta[]; notas: string }

export const ESTADOS = ['Recibido', 'En evaluación', 'En edición', 'En corrección', 'En maquetación', 'Publicado'] as const
export type Estado = (typeof ESTADOS)[number]

export interface Libro {
  id: string
  version: 1
  tipo: TipoLibro
  titulo: string
  subtitulo: string
  autor: string
  sello: string
  edicion: string
  anio: string
  ciudad: string
  isbn: string
  contraportada: string
  creditos: string
  estado: Estado
  capitulos: Capitulo[]
  fuentes?: FuenteBoveda[]
  materiales?: MaterialUsado[]
  diseno: Diseno
  portada: Portada
  contrato: Contrato
  paginas?: number
  creado: number
  modificado: number
}

export const FORMATOS: Record<string, { nombre: string; ancho: number; alto: number }> = {
  '140x216': { nombre: 'Novela · 14 × 21,6 cm', ancho: 140, alto: 216 },
  '150x230': { nombre: 'Ensayo · 15 × 23 cm', ancho: 150, alto: 230 },
  '110x180': { nombre: 'Bolsillo · 11 × 18 cm', ancho: 110, alto: 180 },
  a5: { nombre: 'A5 · 14,8 × 21 cm', ancho: 148, alto: 210 },
  '170x240': { nombre: 'Manual · 17 × 24 cm', ancho: 170, alto: 240 },
  carta: { nombre: 'Carta · 21,6 × 27,9 cm', ancho: 216, alto: 279 },
}
export const nuevoId = () => crypto.randomUUID().slice(0, 8)
