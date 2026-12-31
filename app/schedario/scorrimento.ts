export function scorrimento(nodo: HTMLElement | null) {
  if (!nodo) return;
  const misura = () => {
    if (
      nodo.scrollHeight > nodo.clientHeight ||
      nodo.scrollWidth > nodo.clientWidth
    )
      nodo.tabIndex = 0;
    else nodo.removeAttribute('tabindex');
  };
  const osserva = new ResizeObserver(misura);
  osserva.observe(nodo);
  for (const figlio of nodo.children) osserva.observe(figlio);
  return () => osserva.disconnect();
}
