# Editorial

App para crear libros: escribir, diseñar el interior, hacer la tapa y exportar a PDF de imprenta y EPUB. Funciona por completo en el navegador, sin servidor. Los libros se guardan en IndexedDB y se respaldan en un archivo JSON.

```bash
npm install
npm run dev     # desarrollo
npm test        # pruebas
npm run build   # deja la app en dist/, lista para cualquier hosting estático
```

## Cómo está armada

- `src/compilar.ts` convierte los capítulos guardados en secciones: limpia el HTML, numera asientos y ejercicios, y arma el solucionario. Lo usan el PDF y el EPUB.
- `maqueta.html` + `src/maqueta.ts` componen las páginas reales con Paged.js. La app la muestra en un marco y la imprime desde ahí.
- `src/estiloLibro.ts` tiene los estilos del libro, compartidos entre impreso y digital.
- `src/portada.ts` dibuja la tapa en un canvas: frente, tapa extendida con lomo y código de barras.
- `src/editor/extensiones.tsx` define los bloques propios del editor (TipTap): recuadros, asientos contables y notas al pie.
- `src/revision.ts` busca problemas antes de publicar.
