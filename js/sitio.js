const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const quieto = matchMedia('(prefers-reduced-motion: reduce)');
const fino = matchMedia('(hover: hover) and (pointer: fine)');
const entre = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n));

// Todo lo ligado al desplazamiento se registra aquí: medir() al cambiar el
// tamaño y pintar() una vez por cuadro, solo cuando hay movimiento.
const efectos = [];
let pedido = 0;
const pintar = () => { pedido = 0; for (const e of efectos) e.pintar(); };
const pedir = () => { pedido ||= requestAnimationFrame(pintar); };
const medir = () => { for (const e of efectos) e.medir?.(); pintar(); };
addEventListener('scroll', pedir, { passive: true });
let anchoPrevio = innerWidth, altoPrevio = innerHeight, espera;
addEventListener('resize', () => {
  // En el celular la barra del navegador cambia el alto al deslizar: eso no cuenta
  if (innerWidth === anchoPrevio && Math.abs(innerHeight - altoPrevio) < 140) return;
  anchoPrevio = innerWidth; altoPrevio = innerHeight;
  clearTimeout(espera); espera = setTimeout(medir, 80);
});
const arriba = (el) => el.getBoundingClientRect().top + scrollY;

// Cabecera: se retira al bajar y vuelve al subir
const cab = $('.cabecera');
let antes = scrollY;
efectos.push({ pintar() {
  const y = scrollY;
  if (Math.abs(y - antes) < 6 && y > 80) return;
  cab.classList.toggle('fuera', y > 80 && y > antes);
  antes = y;
} });
addEventListener('keydown', (e) => { if (e.key === 'Escape') $('.con-sub').classList.add('cerrado'); });
['pointerenter', 'focusin'].forEach((ev) => $('.con-sub').addEventListener(ev, (e) => { if (!e.currentTarget.contains(e.relatedTarget)) e.currentTarget.classList.remove('cerrado'); }));

// Navegación en celular
const panel = $('.panel');
$('.abrir').addEventListener('click', () => panel.showModal());
$('.cerrar').addEventListener('click', () => panel.close());
matchMedia('(min-width: 641px)').addEventListener('change', (e) => { if (e.matches && panel.open) panel.close(); });

// Portada: al bajar, el logo crece hasta cubrir la pantalla de azul
const portada = $('.portada');
if (portada && !quieto.matches) {
  const fija = $('.portada-fija'), hueco = $('.logo-grande'), CX = 222, CY = 194, R = 64;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'lienzo'); svg.setAttribute('aria-hidden', 'true');
  const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  g.append($('path', hueco).cloneNode()); svg.append(g); fija.append(svg);
  portada.classList.add('zoom');
  let x0, y0, s0, s1, w, h, largo;
  efectos.push({
    medir() {
      const f = fija.getBoundingClientRect(), r = hueco.getBoundingClientRect();
      w = f.width; h = f.height; s0 = r.width / 490.08;
      x0 = r.left - f.left + CX * s0; y0 = r.top - f.top + CY * s0;
      s1 = Math.hypot(w, h) / 2 / R; largo = portada.offsetHeight - h;
    },
    pintar() {
      const p = entre(scrollY / (largo * 0.7));
      if (scrollY > largo + h) return;
      const s = s0 * (s1 / s0) ** p, m = p * p * (3 - 2 * p);
      g.setAttribute('transform', `translate(${x0 + (w / 2 - x0) * m} ${y0 + (h / 2 - y0) * m}) scale(${s}) translate(${-CX} ${-CY})`);
    },
  });
}

// Propuesta de valor: las palabras se encienden al leer
const frase = $('.iluminar');
if (frase && !quieto.matches) {
  frase.classList.add('vivo');
  const p = $$('span', frase); let y, alto;
  efectos.push({ medir() { y = arriba(frase); alto = frase.offsetHeight; }, pintar() {
    const n = Math.round(entre((scrollY + innerHeight * 0.72 - y) / (alto + innerHeight * 0.12)) * p.length);
    p.forEach((x, i) => x.classList.toggle('si', i < n));
  } });
}

// Lema gigante: avanza de lado con el desplazamiento
if (!quieto.matches) $$('.lema').forEach((l) => {
  const p = $('p', l); let y;
  efectos.push({ medir() { y = arriba(l); }, pintar() {
    const t = (scrollY + innerHeight - y) / (innerHeight + l.offsetHeight);
    if (t > -0.1 && t < 1.1) p.style.transform = `translateX(${-t * innerWidth * 0.9}px)`;
  } });
});

// Muros de piezas: las columnas suben y bajan en sentidos opuestos
if (!quieto.matches) $$('.muro').forEach((m) => {
  const caja = m.parentElement, cols = [...m.children]; let y, h;
  efectos.push({ medir() { y = arriba(caja); h = caja.offsetHeight; }, pintar() {
    const t = (scrollY + innerHeight - y) / (innerHeight + h);
    if (t > -0.1 && t < 1.1) cols.forEach((c, i) => c.style.setProperty('--y', `${(i % 2 ? t - 1 : -t) * h * 0.24}px`));
  } });
});

// Viaje horizontal por categorías
const viaje = $('.viaje');
if (viaje) {
  const cabe = matchMedia('(min-width: 641px) and (min-height: 480px)');
  const pista = $('.pista', viaje), paradas = $('.paradas', viaje), marca = $('i', paradas);
  const tramos = $$('.tramo', viaje), botones = $$('button', paradas);
  let y = 0, recorrido = 0, x = 0, actual = -1;
  const RITMO = 1.35; // píxeles de lado por cada píxel que se baja
  const ir = (px) => scrollTo({ top: y + entre(px, 0, recorrido) / RITMO, behavior: quieto.matches ? 'instant' : 'smooth' });
  const senalar = (i) => {
    if (i === actual) return; actual = i;
    botones.forEach((b, k) => b.setAttribute('aria-current', k === i));
    marca.style.width = botones[i].offsetWidth + 'px'; marca.style.transform = `translateX(${botones[i].offsetLeft}px)`;
  };
  efectos.push({
    medir() {
      const si = cabe.matches && !quieto.matches;
      viaje.classList.toggle('activo', si); paradas.hidden = !si; actual = -1;
      if (!si) { viaje.style.height = pista.style.transform = ''; return; }
      recorrido = pista.scrollWidth - innerWidth;
      viaje.style.height = `${recorrido / RITMO + innerHeight}px`;
      y = arriba(viaje);
    },
    pintar() {
      if (!viaje.classList.contains('activo')) return;
      x = entre((scrollY - y) * RITMO, 0, recorrido);
      pista.style.transform = `translate3d(${-x}px,0,0)`;
      let i = 0; tramos.forEach((t, k) => { if (t.offsetLeft < x + innerWidth * 0.5) i = k; });
      senalar(i);
    },
  });
  botones.forEach((b, i) => b.addEventListener('click', () => ir(tramos[i].offsetLeft)));
  // Con el teclado, el enlace enfocado siempre queda a la vista
  viaje.addEventListener('focusin', (e) => {
    if (!viaje.classList.contains('activo') || !pista.contains(e.target) || !e.target.matches(':focus-visible')) return;
    const r = e.target.getBoundingClientRect();
    if (r.left < 20 || r.right > innerWidth - 20 || scrollY < y) scrollTo({ top: y + entre(x + r.left - innerWidth * 0.15, 0, recorrido) / RITMO, behavior: 'instant' });
  });
  new IntersectionObserver((es, o) => { if (es.some((e) => e.isIntersecting)) { $$('img', viaje).forEach((i) => { i.loading = 'eager'; }); o.disconnect(); } }, { rootMargin: '1200px 0px' }).observe(viaje);
}

// Casos: la página del cliente se recorre dentro del navegador
if (!quieto.matches) $$('.recorrido').forEach((r) => {
  const nav = $('.navegador', r), foto = $('img', nav), fijo = r.firstElementChild; let y, sobra;
  r.classList.add('activo'); nav.removeAttribute('tabindex');
  efectos.push({
    medir() {
      sobra = Math.max(0, foto.offsetHeight + 36 - nav.clientHeight);
      r.style.height = `${fijo.offsetHeight + Math.min(sobra * 0.7, innerHeight * 3)}px`; y = arriba(r);
    },
    pintar() {
      const largo = r.offsetHeight - fijo.offsetHeight, d = scrollY - y;
      if (d > -innerHeight && d < largo + innerHeight) foto.style.transform = `translate3d(0,${-entre(d / (largo || 1)) * sobra}px,0)`;
    },
  });
});

// Tiras: también se arrastran con el ratón
$$('.carril').forEach((c) => {
  let x0 = null, s0 = 0, v = 0, ux = 0, id = 0;
  c.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse' || e.button) return; x0 = ux = e.clientX; s0 = c.scrollLeft; v = 0; cancelAnimationFrame(id); c.setPointerCapture(e.pointerId); });
  c.addEventListener('pointermove', (e) => { if (x0 === null) return; v = 0.7 * v + 0.3 * (e.clientX - ux); ux = e.clientX; c.scrollLeft = s0 - (e.clientX - x0); });
  const soltar = () => {
    if (x0 === null) return; x0 = null; if (quieto.matches) return;
    const seguir = () => { v *= 0.95; c.scrollLeft -= v; if (Math.abs(v) > 0.4) id = requestAnimationFrame(seguir); }; seguir();
  };
  c.addEventListener('pointerup', soltar); c.addEventListener('pointercancel', soltar);
  c.addEventListener('wheel', () => cancelAnimationFrame(id), { passive: true });
  c.addEventListener('dragstart', (e) => e.preventDefault());
});

// Puntero con etiqueta sobre proyectos y tiras (solo ratón)
if (fino.matches) {
  const p = document.createElement('div'); p.className = 'puntero'; p.setAttribute('aria-hidden', 'true'); p.innerHTML = '<span></span>';
  document.body.append(p); document.documentElement.classList.add('con-puntero');
  const t = p.firstChild; let mx = 0, my = 0;
  const mirar = () => {
    const z = document.elementFromPoint(mx, my)?.closest?.('[data-puntero]');
    p.classList.toggle('activo', !!z); if (z) t.textContent = z.dataset.puntero;
  };
  addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; mx = e.clientX; my = e.clientY; p.style.transform = `translate3d(${mx}px,${my}px,0)`; mirar(); }, { passive: true });
  efectos.push({ pintar() { if (mx || my) mirar(); } });
  document.documentElement.addEventListener('pointerleave', () => p.classList.remove('activo'));
}

// Las fotos se descubren una sola vez. El margen de arriba cubre los saltos largos: lo ya pasado también se muestra.
const ver = new IntersectionObserver((es) => es.forEach((e) => {
  if (e.isIntersecting) { e.target.classList.add('visto'); ver.unobserve(e.target); }
}), { rootMargin: '99999px 0px -8% 0px' });
$$('.grupos .foto, .bloques .pieza, .servicio .foto').forEach((e) => { if (e.classList.contains('visto')) return; e.classList.add('revela'); ver.observe(e); });

// Videos de los casos: solo mientras se ven, y con botón para detenerlos
const videos = new IntersectionObserver((es) => es.forEach(({ target: v, isIntersecting: si }) => {
  if (!si) v.pause(); else if (!quieto.matches && !v.dataset.detenido) v.play().catch(() => {});
}), { threshold: 0.35 });
$$('.videos video').forEach((v) => {
  const b = v.nextElementSibling;
  const texto = () => { b.textContent = v.paused ? 'Reproducir' : 'Pausar'; };
  v.addEventListener('play', texto); v.addEventListener('pause', texto);
  b.addEventListener('click', () => { if (v.paused) { delete v.dataset.detenido; v.play().catch(() => {}); } else { v.dataset.detenido = 1; v.pause(); } });
  videos.observe(v);
});

// Listado: filtro por categoría y vista de imágenes o lista
const barra = $('.barra');
if (barra) {
  barra.hidden = false;
  const grupos = $$('.grupo'), filas = $$('.indice a'), cuenta = $('[data-cuenta]'), cajaFotos = $('.grupos'), cajaLista = $('.indice');
  const bf = $$('[data-filtro]', barra), bv = $$('[data-vista]', barra);
  let f = '', vista = 'fotos';
  const aplicar = () => {
    grupos.forEach((g) => { g.hidden = !!f && g.dataset.grupo !== f; });
    filas.forEach((a) => { a.hidden = !!f && a.dataset.grupo !== f; });
    cajaFotos.hidden = vista !== 'fotos'; cajaLista.hidden = vista !== 'lista';
    bf.forEach((b) => b.setAttribute('aria-pressed', b.dataset.filtro === f));
    bv.forEach((b) => b.setAttribute('aria-pressed', b.dataset.vista === vista));
    const n = filas.filter((a) => !a.hidden).length; cuenta.textContent = n === 1 ? '1 proyecto' : `${n} proyectos`;
    if (barra.getBoundingClientRect().top <= 0) scrollTo({ top: arriba(cajaFotos.hidden ? cajaLista : cajaFotos) - barra.offsetHeight, behavior: 'instant' });
  };
  barra.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if ('filtro' in b.dataset) { f = b.dataset.filtro; history.replaceState(null, '', f ? `?tipo=${f}` : location.pathname); b.scrollIntoView({ inline: 'center', block: 'nearest' }); } else vista = b.dataset.vista;
    // detail es 0 cuando se activa con el teclado: ahí el cambio es inmediato
    if (!document.startViewTransition || quieto.matches || !e.detail) { aplicar(); return; }
    const raiz = document.documentElement; raiz.classList.add('cambio');
    document.startViewTransition(aplicar).finished.finally(() => raiz.classList.remove('cambio'));
  });
  const pide = new URLSearchParams(location.search).get('tipo');
  if (bf.some((b) => b.dataset.filtro === pide)) { f = pide; aplicar(); if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' }); }
  // En la lista, la portada acompaña al puntero
  if (fino.matches) {
    const a = document.createElement('div'); a.className = 'asoma'; a.setAttribute('aria-hidden', 'true'); document.body.append(a);
    cajaLista.addEventListener('pointermove', (e) => { a.style.transform = `translate3d(${Math.min(e.clientX, innerWidth * 0.62)}px,${e.clientY}px,0)`; });
    filas.forEach((l) => l.addEventListener('pointerenter', () => { const i = new Image(); i.src = l.dataset.foto; i.alt = ''; a.append(i); while (a.children.length > 3) a.firstChild.remove(); a.classList.add('activo'); }));
    cajaLista.addEventListener('pointerleave', () => a.classList.remove('activo'));
  }
}

// Formulario: arma el mensaje y abre WhatsApp o el correo
const brief = $('#brief');
if (brief) {
  const s = new URLSearchParams(location.search).get('servicio');
  $$('[name=servicio]', brief).forEach((c) => { if (c.value === s) c.checked = true; });
  const revisar = (c) => { const mal = !c.value.trim(); c.setAttribute('aria-invalid', mal); $('#e-' + c.id).hidden = !mal; return !mal; };
  const obligatorios = $$('[required]', brief);
  obligatorios.forEach((c) => c.addEventListener('input', () => { if (c.getAttribute('aria-invalid') === 'true') revisar(c); }));
  brief.addEventListener('submit', (e) => {
    e.preventDefault();
    const malos = obligatorios.filter((c) => !revisar(c));
    if (malos.length) { malos[0].focus(); return; }
    const v = (n) => brief.elements[n].value.trim();
    const pide = $$('[name=servicio]:checked', brief).map((c) => c.nextElementSibling.textContent).join(', ');
    const texto = [
      `Hola, Somewer. Soy ${v('nombre')}${v('negocio') ? `, de ${v('negocio')}` : ''}.`,
      pide && `Necesito: ${pide}.`, `Quiero lograr: ${v('idea')}`,
      v('cliente') && `Mi cliente ideal: ${v('cliente')}`, v('problema') && `El problema que resuelvo: ${v('problema')}`, v('diferencia') && `Lo que me diferencia: ${v('diferencia')}`,
    ].filter(Boolean).join('\n');
    location.href = e.submitter?.value === 'correo'
      ? `mailto:${brief.dataset.correo}?subject=${encodeURIComponent('Proyecto de ' + (v('negocio') || v('nombre')))}&body=${encodeURIComponent(texto)}`
      : `https://wa.me/${brief.dataset.wa}?text=${encodeURIComponent(texto)}`;
  });
}

medir();
document.fonts?.ready.then(medir);
addEventListener("load", medir);
