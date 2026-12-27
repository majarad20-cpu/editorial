import '@fontsource/eb-garamond/400.css'
import '@fontsource/eb-garamond/400-italic.css'
import '@fontsource/eb-garamond/700.css'
import '@fontsource/eb-garamond/700-italic.css'
import '@fontsource/literata/400.css'
import '@fontsource/literata/400-italic.css'
import '@fontsource/literata/700.css'
import '@fontsource/literata/700-italic.css'
import '@fontsource/source-sans-3/400.css'
import '@fontsource/source-sans-3/400-italic.css'
import '@fontsource/source-sans-3/700.css'
import '@fontsource/source-sans-3/700-italic.css'
import '@fontsource/archivo/400.css'
import '@fontsource/archivo/400-italic.css'
import '@fontsource/archivo/600.css'
import '@fontsource/archivo/700.css'
import '@fontsource/archivo/700-italic.css'
import '@fontsource/anton/400.css'

/** Hay que esperar las letras antes de medir: si no, los cortes de página salen mal. */
export const cargarFuentes = (familias: string[]) =>
  Promise.all([...new Set(familias)].flatMap((f) => ['400', 'italic 400', '700', 'italic 700'].map((v) => document.fonts.load(`${v} 16px "${f}"`, 'Aáñ—«'))))
