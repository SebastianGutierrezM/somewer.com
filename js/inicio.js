// Se ejecuta antes de pintar: activa las animaciones y une la portada de un
// proyecto con su tarjeta al navegar (View Transitions entre páginas).
document.documentElement.classList.add('js');
{
  const id = (u) => (u && new URL(u).pathname.match(/^\/proyectos\/([\w-]+)\/$/) || [])[1];
  const visible = (e) => { const r = e.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; };
  const unir = (otra) => {
    const ids = [id(otra), id(location.href)].filter(Boolean);
    for (const i of ids) {
      const e = [...document.querySelectorAll(`[data-vt="${i}"]`)].find(visible);
      if (e) { e.classList.add('visto'); e.style.viewTransitionName = 'proyecto'; return e; }
    }
  };
  addEventListener('pageswap', (e) => { if (e.viewTransition && e.activation) unir(e.activation.entry.url); });
  addEventListener('pagereveal', (e) => {
    if (!e.viewTransition) return;
    const desde = window.navigation?.activation?.from?.url;
    const el = unir(desde);
    e.viewTransition.finished.finally(() => { if (el) el.style.viewTransitionName = ''; });
  });
  addEventListener('pageshow', (e) => { if (e.persisted) document.querySelectorAll('[data-vt]').forEach((x) => { x.style.viewTransitionName = ''; }); });
}
