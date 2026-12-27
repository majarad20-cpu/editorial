/** Lo que ofrece el visor de artefactos de Claude. Fuera de él, todo resuelve null y la app usa el navegador. */
interface Foto { id: string; exists: boolean; data(): Record<string, unknown> | undefined; metadata: { fromCache: boolean } }
interface Consulta { limit(n: number): Consulta; get(): Promise<{ docs: Foto[]; metadata: { fromCache: boolean } }> }
export interface Doc { get(): Promise<Foto>; set(d: object): Promise<void>; delete(): Promise<void>; collection(p: string): Coleccion }
export interface Coleccion extends Consulta { doc(id: string): Doc }
interface Capacidades {
  db: { collection(p: string): Coleccion }
  user: { id(): Promise<string | null> }
  assets: { upload(b: Blob): Promise<{ id: string }>; delete(id: string): Promise<unknown> }
  mcp: { callTool(server: string, tool: string, input: object, o?: object): Promise<{ payload?: unknown }> }
  downloads: { save(x: { filename: string; data: Blob }): Promise<unknown> }
}
declare global { interface Window { claude?: { use(n: string): Promise<unknown> } } }

export const enClaude = () => typeof window.claude?.use === 'function'
export const usar = async <K extends keyof Capacidades>(n: K): Promise<Capacidades[K] | null> =>
  enClaude() ? ((await window.claude!.use(n)) as Capacidades[K] | null) : null

const TEXTOS: Record<string, string> = {
  quota_exceeded: 'Tu biblioteca está llena. Elimina algún libro o imagen.', resource_exhausted: 'Demasiados cambios seguidos. Espera un momento.',
  revoked: 'Se perdió la conexión con tu biblioteca. Recarga la página.', unavailable: 'No hay conexión con tu biblioteca. Inténtalo de nuevo.',
  invalid_argument: 'No tienes permiso para guardar en este artefacto.', declined: 'Descarga cancelada.', rate_limited: 'Ya hay una descarga abierta. Ciérrala e inténtalo de nuevo.',
  host_unavailable: 'Esta app no permite descargar archivos. Abre el artefacto en un navegador.', quota_or_state: 'No queda espacio para más imágenes.', too_large: 'El archivo es demasiado grande.',
}
export const explicar = (e: unknown): string => {
  const x = e as { code?: string; message?: string }
  return (x?.code && TEXTOS[x.code]) || x?.message || 'Ocurrió un error inesperado.'
}
