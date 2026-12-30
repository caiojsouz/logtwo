/** Cor de fundo escolhida por cada pessoa, sempre escurecida para o texto branco continuar legível. */
export const DEFAULT_COLOR = '#12356f';
const STORAGE_KEY = 'logtwo_theme';
const HEX = /^#[0-9a-f]{6}$/i;

// Luminância máxima de cada camada do fundo, do brilho no topo até a base.
const LAYERS = { glow: 0.045, top: 0.012, base: 0.005, deep: 0.002 };

const toLinear = (value) =>
  value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
const toSrgb = (value) =>
  value <= 0.0031308 ? value * 12.92 : 1.055 * value ** (1 / 2.4) - 0.055;

function darken(linear, limit) {
  const luminance = 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
  const factor = luminance > limit ? limit / luminance : 1;
  return `rgb(${linear.map((value) => Math.round(toSrgb(value * factor) * 255)).join(' ')})`;
}

export function applyTheme(color) {
  const hex = HEX.test(color || '') ? color : DEFAULT_COLOR;
  const linear = [1, 3, 5].map((start) => toLinear(parseInt(hex.slice(start, start + 2), 16) / 255));

  for (const [layer, limit] of Object.entries(LAYERS)) {
    document.documentElement.style.setProperty(`--theme-${layer}`, darken(linear, limit));
  }

  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', darken(linear, LAYERS.top));
}

/** Guarda a cor no aparelho para o login e o convite abrirem já com ela. */
export function rememberTheme(color) {
  try {
    if (color) localStorage.setItem(STORAGE_KEY, color);
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Armazenamento bloqueado: só não lembra a cor.
  }
}

export function applyRememberedTheme() {
  try {
    applyTheme(localStorage.getItem(STORAGE_KEY));
  } catch {
    applyTheme(null);
  }
}
