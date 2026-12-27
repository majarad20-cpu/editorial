import { usar } from './claude'

/** Google Drive con el conector de cada persona. Lee la bóveda y los materiales; lo único que escribe son archivos nuevos (`archivoNuevo`). */
const ERRORES: Record<string, string> = {
  needs_reauth: 'Google Drive necesita reconectarse: en Claude, abre Ajustes y luego Conectores.',
  server_not_connected: 'Conecta Google Drive en Claude: abre Ajustes y luego Conectores.',
  server_not_found: 'Conecta Google Drive en Claude: abre Ajustes y luego Conectores.',
  selection_required: 'Tienes más de un Google Drive conectado. Elige cuál usar en el aviso de Claude.',
  not_in_manifest: 'Editorial no tiene permiso para usar Google Drive. Actívalo en el menú de permisos del artefacto.',
  approval_required: 'Falta tu permiso para usar Google Drive. Inténtalo de nuevo y acepta el aviso.',
  blocked_by_policy: 'Google Drive no está disponible para esta app en tu cuenta.',
}
export async function drive(tool: string, input: object): Promise<Record<string, unknown>> {
  const mcp = await usar('mcp')
  if (!mcp) throw new Error('Google Drive solo se puede usar desde el artefacto en Claude, con la conexión activada.')
  const pedir = async () => { const r = await mcp.callTool('Google Drive', tool, input, { cache: false }); return (r.payload ?? r) as Record<string, unknown> }
  try { return await pedir() } catch (e) {
    let x = e as { code?: string; retryable?: boolean; retryAfterMs?: number }
    if (x.retryable && tool !== 'create_file') { // repetir una escritura podría dejar el archivo dos veces
      await new Promise((ok) => setTimeout(ok, x.retryAfterMs ?? 1500))
      try { return await pedir() } catch (e2) { x = e2 as typeof x }
    }
    throw new Error(ERRORES[x.code ?? ''] ?? 'Google Drive no respondió. Inténtalo de nuevo en un momento.')
  }
}

export interface Archivo { id: string; title: string; modifiedTime?: string; createdTime?: string }
export const entre = (s: string) => `'${s.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`
const halladas = new Map<string, Promise<string | undefined>>()
/** Puede haber una copia antigua de la carpeta con el mismo nombre: la vigente es la que se creó después. */
export const carpeta = (nombre: string) => {
  const p = halladas.get(nombre) ?? drive('search_files', { query: `title = ${entre(nombre)} and mimeType = 'application/vnd.google-apps.folder'`, excludeContentSnippets: true })
    .then((r) => ((r.files ?? []) as Archivo[]).filter((f) => f.title === nombre).sort((a, b) => (b.createdTime ?? '').localeCompare(a.createdTime ?? ''))[0]?.id)
  halladas.set(nombre, p)
  p.then((id) => { if (!id) halladas.delete(nombre) }, () => halladas.delete(nombre))
  return p
}
/** Deja un archivo nuevo en una carpeta de Mi unidad, que se crea la primera vez. Nunca toca uno que ya existe. */
export async function archivoNuevo(nombre: string, titulo: string, tipo: string, texto: string): Promise<void> {
  let en = await carpeta(nombre)
  if (!en) {
    en = (await drive('create_file', { title: nombre, contentMimeType: 'application/vnd.google-apps.folder' })).id as string | undefined
    if (en) halladas.set(nombre, Promise.resolve(en))
  }
  const r = en && await drive('create_file', { title: titulo, parentId: en, contentMimeType: tipo, disableConversionToGoogleType: true, textContent: texto })
  if (!r || !r.id) throw new Error('Google Drive no guardó el archivo. Inténtalo de nuevo en un momento.')
}
export async function archivoTexto(id: string): Promise<string> {
  const r = await drive('download_file_content', { fileId: id })
  if (typeof r.content !== 'string') throw new Error('No se pudo leer ese archivo de Google Drive.')
  return new TextDecoder().decode(Uint8Array.from(atob(r.content), (c) => c.charCodeAt(0)))
}
