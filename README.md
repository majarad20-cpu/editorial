# Editorial

App para crear libros: escribir, diseñar el interior, hacer la tapa y exportar a PDF de imprenta y EPUB. Vive como artefacto de Claude: cada persona guarda sus libros en su propia parte de la base de datos del artefacto. Fuera de Claude también funciona, y ahí guarda en el navegador (IndexedDB).

```bash
npm install
npm run dev     # desarrollo
npm test        # pruebas
npm run build   # deja la app en dist/, lista para publicar como artefacto o en cualquier hosting estático
```

## Cómo está armada

- `src/compilar.ts` convierte los capítulos guardados en secciones: limpia el HTML, numera asientos y ejercicios, y arma el solucionario. Lo usan el PDF y el EPUB.
- `maqueta.html` + `src/maqueta.ts` componen las páginas reales con Paged.js. La app la muestra en un marco y le habla por mensajes.
- `src/vistas/Lector.tsx` es el lector (`#libro-<id>-leer`): «Páginas» muestra las mismas páginas de la maqueta, de a una o de a dos, y «Texto» (`LecturaTexto.tsx`) el libro corrido con letra ajustable. `src/lectura.ts` guarda el punto de lectura como sección y avance, para que sirva en ambos modos; `src/buscar.ts` busca y marca palabras. El PDF que se descarga aquí lleva la portada delante; el de imprenta sale en Publicar.
- `src/pdfInterior.ts` pasa esas páginas a PDF leyendo la posición de cada palabra, porque un artefacto no puede imprimir.
- `src/dibujos.ts` trae los íconos planos de la portada «Cinta». El estilo «Creando Gestión» (`diseno.estilo: 'cinta'`) se elige en Diseño y vale para cualquier libro: sus reglas están en `estiloLibro.ts` y sus valores en `plantillas.ts`.
- `src/datos.ts` guarda los libros: textos en la base del artefacto, en trozos, e imágenes en su almacén de archivos. `src/claude.ts` envuelve lo que ofrece el visor.
- `src/letras/` tiene las letras en TTF (licencia OFL), convertidas desde Fontsource.
- `src/estiloLibro.ts` tiene los estilos del libro, compartidos entre impreso y digital.
- `src/portada.ts` dibuja la tapa en un canvas: frente, tapa extendida con lomo y código de barras.
- `src/editor/extensiones.tsx` define los bloques propios del editor (TipTap): recuadros, asientos contables y notas al pie.
- `src/revision.ts` busca problemas antes de publicar.

El artefacto necesita declarar `db`, `user`, `assets`, `downloads`, `ui` (`claims: all`) y `mcp` (conector «Google Drive», herramientas `search_files`, `download_file_content` y `create_file`).

La bóveda (`src/boveda.ts`) se lee desde la carpeta «MATRIZ DE NOTAS» de Google Drive y nunca se modifica. Al insertar, se citan solo los artículos que el texto nombra; el libro recuerda qué notas usó para avisar si cambian.

Los materiales de Cuadernos (`src/materiales.ts`) llegan por la carpeta «Cuadernos - materiales para Editorial» de Google Drive: un archivo HTML por publicación o material, con una ficha en la etiqueta `cuadernos-editorial`. Cada `h1` es un capítulo. Editorial solo los lee; `src/drive.ts` reúne esa lectura.

Lo que vuelve a la bóveda (`src/hallazgo.ts`) sale por el panel «Enviar a Enfoque»: un título, una idea y el texto seleccionado se guardan como un archivo Markdown nuevo en la carpeta «Notas para Enfoque - por revisar» de Google Drive. En la Bandeja de Enfoque la persona decide si se convierte en nota, siempre con `estado: borrador`. Cuadernos usa la misma carpeta y la misma ficha (`origen`, `fuentes`, `revisado`, `tags`, `creada`).

El botón «Apps» (`src/ecosistema.ts` y `src/ecosistema.css`) es el menú común para pasar entre Enfoque, Atlas, Cuadernos y Editorial. Aquí está el original; las otras tres llevan una copia, así que un cambio debe repetirse en ellas.

Las citas de leyes (`src/leyes.ts`) se reconocen en el texto y abren su artículo en el artefacto Atlas (`#lir-31`). El panel «Leyes» lista las del capítulo; los enlaces nunca pasan al libro. Lo que se copia en Atlas con «Copiar texto» se pega como cita con su fuente al pie. `LEYES` guarda qué artículos existen: hay que rehacer esa lista si Atlas suma normas o artículos. `enlazarLeyes` va copiada también dentro de Cuadernos y Enfoque.
