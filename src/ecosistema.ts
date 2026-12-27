// Menú común de las cuatro apps. Este archivo es el original: Enfoque, Atlas y Cuadernos llevan una copia.
export function menuEcosistema(actual: string) {
  const APPS = [
    ['Enfoque', 'Tu bóveda: notas, diario y tareas', 'W73Q6DtGvaxFVwfhEo2FS6', '#1a1a1a', '#ffbd59', '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="3.5"/>'],
    ['Atlas', 'Leyes artículo por artículo y sus notas', 'SCZN9ayCPME6d5MUMfuFbT', '#1e2a44', '#f8b028', '<path d="M12 4v16M5 20h14M5 7h14M5 7l-2.5 6h5zM19 7l-2.5 6h5z"/>'],
    ['Cuadernos', 'Investigar, estudiar y crear materiales', 'SqQkP4HLtsjh3WXRrxEYDh', '#f8b028', '#14110a', '<path d="M7 3.5h11.5v17H7zM4.5 8H9M4.5 12H9M4.5 16H9"/>'],
    ['Editorial', 'Componer y publicar libros', '4LKKeMfNKwcxF1mDNYrmyb', '#c4155a', '#ffffff', '<path d="M12 6.5C10 5 7 4.5 3.5 4.5v13.5c3.5 0 6.5.5 8.5 2 2-1.5 5-2 8.5-2V4.5C17 4.5 14 5 12 6.5zM12 6.5V20"/>'],
  ];
  const MAPA = ['Mapa del ecosistema', 'Cómo se conecta todo', 'QBCMK8bNkPxFW5Apaq9P2b', 'transparent', 'currentColor', '<circle cx="5.5" cy="6" r="2.5"/><circle cx="18.5" cy="6" r="2.5"/><circle cx="12" cy="18.5" r="2.5"/><path d="M8 6h8M6.8 8.2l4 8M17.2 8.2l-4 8"/>'];
  const fila = ([nombre, que, id, fondo, tinta, trazo]: string[]) => {
    const dentro = '<span class="eco-i" style="background:' + fondo + ';color:' + tinta + '"><svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + trazo + '</svg></span><span class="eco-t"><b>' + nombre + '</b><small>' + que + '</small>';
    return nombre === actual ? '<div class="eco-aqui" aria-current="page">' + dentro + '<small>Estás aquí</small></span></div>'
      : '<a href="https://claude.ai/artifact/' + id + '" target="_blank" rel="noopener">' + dentro + '</span></a>';
  };
  const m = document.createElement('nav');
  m.id = 'eco-menu'; m.setAttribute('popover', 'auto'); m.setAttribute('aria-label', 'Apps del ecosistema');
  m.innerHTML = APPS.map(fila).join('') + '<hr>' + fila(MAPA);
  document.body.append(m);
  // Se ubica junto al botón que lo abre, hacia arriba si el botón está en la mitad inferior.
  document.addEventListener('click', (e) => {
    const b = e.target instanceof Element && e.target.closest('[popovertarget="eco-menu"]');
    if (!b) return;
    const r = b.getBoundingClientRect(), abajo = r.top > innerHeight / 2;
    m.style.left = Math.max(8, Math.min(r.left, document.documentElement.clientWidth - 338)) + 'px';
    m.style.top = abajo ? 'auto' : r.bottom + 6 + 'px';
    m.style.bottom = abajo ? innerHeight - r.top + 6 + 'px' : 'auto';
  }, true);
  m.addEventListener('click', (e) => { if ((e.target as Element).closest('a')) m.hidePopover(); });
}
