declare module 'pagedjs' {
  export class Handler { constructor(chunker: unknown, polisher: unknown, caller: unknown) }
  export function registerHandlers(...clases: unknown[]): void
  export class Previewer {
    preview(contenido: DocumentFragment | string, estilos: Array<string | Record<string, string>>, destino: Element): Promise<{ total: number }>
  }
}
