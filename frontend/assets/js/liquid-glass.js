/**
 * Refração "vidro líquido" para elementos com [data-liquid].
 *
 * O CSS já entrega um vidro fosco em qualquer navegador. Onde `backdrop-filter`
 * aceita filtros SVG (Chromium), geramos um mapa de deslocamento do tamanho exato
 * do elemento: o centro fica neutro e a borda curva o que passa por trás.
 */
const SVG_NS = 'http://www.w3.org/2000/svg';
const MAX_SIDE = 640;

// Safari e Firefox ignoram url() em backdrop-filter e perderiam até o desfoque.
function supportsRefraction() {
  const brands = navigator.userAgentData?.brands || [];
  return (
    brands.some(({ brand }) => brand === 'Chromium') &&
    CSS.supports('backdrop-filter', 'url(#lens) blur(2px)') &&
    !window.matchMedia('(prefers-reduced-transparency: reduce)').matches
  );
}

/** R e G guardam o deslocamento em x e y; 128 significa "sem deslocamento". */
function lensMap(width, height, bezel) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const context = canvas.getContext('2d');
  const image = context.createImageData(width, height);
  const radius = Math.min(width, height) / 2;
  const halfW = width / 2 - radius;
  const halfH = height / 2 - radius;

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const px = x + 0.5 - width / 2;
      const py = y + 0.5 - height / 2;
      const dx = px - Math.max(-halfW, Math.min(halfW, px));
      const dy = py - Math.max(-halfH, Math.min(halfH, py));
      const distance = Math.hypot(dx, dy) || 1;
      const edge = Math.max(0, Math.min(1, 1 - (radius - distance) / bezel));
      const force = edge * edge;
      const index = (y * width + x) * 4;

      image.data[index] = 128 - (dx / distance) * force * 127;
      image.data[index + 1] = 128 - (dy / distance) * force * 127;
      image.data[index + 2] = 128;
      image.data[index + 3] = 255;
    }
  }

  context.putImageData(image, 0, 0);
  return canvas.toDataURL();
}

function svgElement(name, attributes) {
  const element = document.createElementNS(SVG_NS, name);
  for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
  return element;
}

export function setupLiquidGlass() {
  if (!supportsRefraction()) return;

  const svg = svgElement('svg', { width: 0, height: 0, 'aria-hidden': 'true' });
  svg.style.position = 'absolute';
  document.body.append(svg);

  const filters = new Map();

  const observer = new ResizeObserver((entries) => {
    for (const { target } of entries) {
      const width = Math.round(target.offsetWidth);
      const height = Math.round(target.offsetHeight);

      // Elemento oculto (ex.: barra inferior no desktop) mede zero.
      if (!width || !height || width > MAX_SIDE || height > MAX_SIDE) continue;

      const { filter, image } = filters.get(target);
      const size = { x: 0, y: 0, width, height };

      for (const [key, value] of Object.entries(size)) {
        filter.setAttribute(key, value);
        image.setAttribute(key, value);
      }

      image.setAttribute('href', lensMap(width, height, Math.min(width, height) * 0.42));
      target.style.setProperty('--liquid-lens', `url(#${filter.id})`);
    }
  });

  [...document.querySelectorAll('[data-liquid]')].forEach((target, index) => {
    const filter = svgElement('filter', {
      id: `liquid-lens-${index}`,
      filterUnits: 'userSpaceOnUse',
      'color-interpolation-filters': 'sRGB',
    });
    const image = svgElement('feImage', { result: 'map', preserveAspectRatio: 'none' });
    const displace = svgElement('feDisplacementMap', {
      in: 'SourceGraphic',
      in2: 'map',
      scale: 56,
      xChannelSelector: 'R',
      yChannelSelector: 'G',
    });

    filter.append(image, displace);
    svg.append(filter);
    filters.set(target, { filter, image });
    observer.observe(target);
  });
}

/** Posiciona a gota (.glass-drop) sob a aba ativa de cada cápsula. */
export function moveGlassDrops() {
  for (const tabs of document.querySelectorAll('.glass-tabs')) {
    const active = tabs.querySelector('.is-active');
    if (!active?.offsetWidth) continue;

    tabs.style.setProperty('--drop-x', `${active.offsetLeft}px`);
    tabs.style.setProperty('--drop-w', `${active.offsetWidth}px`);
  }
}

export function setupGlassDrops() {
  // Também cobre a cápsula que estava oculta e a troca de fonte depois do carregamento.
  const observer = new ResizeObserver(moveGlassDrops);
  for (const tabs of document.querySelectorAll('.glass-tabs')) observer.observe(tabs);
}
