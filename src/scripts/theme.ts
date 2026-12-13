import {
  win7PaintColors, themeStorageKey, customPaletteStorageKey, customSlotCount,
} from '../config/theme.config';
import { normalizeThemeColor, deriveThemeColors, applyThemeColors } from './theme-colors';
import { siteConfig } from '../config/site.config';
import { getUi } from '../i18n/ui';
const ui = getUi(siteConfig.lang);

const escapeHtml = (value: string) => value
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;');

const defaultColor = document.documentElement.dataset.aeroDefaultColor!;
let currentColor = normalizeThemeColor(document.documentElement.dataset.aeroColor) ?? defaultColor;
let customSlots: (string | null)[] = Array(customSlotCount).fill(null);
let selectedSlot = 0;

function mountSwitcher(doc: Document = document) {
  const switcher = doc.querySelector<HTMLElement>('[data-theme-switcher]');
  if (!switcher || switcher.querySelector('[data-palette-toggle]')) return;

  const presetButtons = win7PaintColors.map((hex) => `
    <button
      type="button"
      class="paint-swatch-cell"
      data-paint-color="${escapeHtml(hex)}"
      style="--swatch-color: ${escapeHtml(hex)}"
      aria-label="${escapeHtml(hex)}"
      aria-pressed="false"
      title="${escapeHtml(hex)}"
    >
      <span class="paint-swatch-inner" aria-hidden="true"></span>
    </button>
  `).join('');

  const customSlotButtons = Array.from({ length: customSlotCount }, (_, slotIndex) => {
    const label = escapeHtml(ui.emptyCustomSlot(slotIndex + 1));
    return `
      <button
        type="button"
        class="paint-swatch-cell is-custom-slot is-empty"
        data-custom-slot="${slotIndex}"
        aria-label="${label}"
        aria-pressed="false"
        title="${label}"
      >
        <span class="paint-swatch-inner" aria-hidden="true"></span>
      </button>
    `;
  }).join('');

  const wrapper = doc.createElement('div');
  wrapper.innerHTML = `
    <div class="theme-dock">
      <button
        type="button"
        class="button theme-circle-btn theme-toggle-btn"
        data-palette-toggle
        aria-expanded="false"
        aria-controls="aero-paint-palette"
        aria-label="${escapeHtml(ui.openPalette)}"
        title="${escapeHtml(ui.openPalette)}"
      >
        <svg class="theme-btn-svg" viewBox="2 3 30 25" width="24" height="24" aria-hidden="true">
          <defs>
            <linearGradient id="aero-board-grad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#f6fbff" />
              <stop offset="55%" stop-color="#dce9f5" />
              <stop offset="100%" stop-color="#b8cde0" />
            </linearGradient>
            <linearGradient id="aero-brush-wood" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#f3b664" />
              <stop offset="100%" stop-color="#c47122" />
            </linearGradient>
          </defs>
          <path
            d="M15.5 4.5C9.2 4.5 4 9.2 4 15.2c0 5.8 4.9 10.3 11 10.3 2 0 3.3-1 3.3-2.5 0-.8-.4-1.5-.8-2.1-.4-.6-.6-1.2-.6-1.8 0-1.4 1.1-2.4 2.6-2.4h1.9c3.6 0 6.6-2.7 6.6-6.2 0-3.5-5.6-6-12.5-6z"
            fill="url(#aero-board-grad)"
            stroke="#4f6b82"
            stroke-width="1.3"
          />
          <circle cx="9.8" cy="12.2" r="2" fill="#ed1c24" />
          <circle cx="14.5" cy="9.2" r="2" fill="#fff200" stroke="#b8a400" stroke-width="0.4" />
          <circle cx="19.8" cy="10.2" r="2" fill="#22b14c" />
          <circle cx="10.2" cy="17.8" r="2" fill="#00a2e8" />
          <circle cx="15.2" cy="21.2" r="1.4" fill="#88a2b8" />
          <path
            d="M20.5 18.2L27.8 7.5c.6-.8 1.7-.9 2.3-.3.6.6.4 1.7-.3 2.4L22.5 20.2z"
            fill="url(#aero-brush-wood)"
            stroke="#7c4310"
            stroke-width="0.9"
          />
          <path
            d="M17.2 21.8c1.1-2.1 2.2-2.6 3.5-3.4l1.8 1.8c-.9 1.4-2.1 2.5-5.3 1.6z"
            fill="#2aa7eb"
            stroke="#156799"
            stroke-width="0.7"
          />
        </svg>
      </button>

      <button
        type="button"
        class="button theme-circle-btn theme-reset-btn"
        data-palette-reset
        aria-label="${escapeHtml(ui.resetTheme)}"
        title="${escapeHtml(ui.resetTheme)}"
      >
        <svg class="theme-btn-svg" viewBox="4 4 24 24" width="24" height="24" aria-hidden="true">
          <defs>
            <radialGradient id="aero-red-orb" cx="35%" cy="30%" r="70%">
              <stop offset="0%" stop-color="#ff9a9a" />
              <stop offset="45%" stop-color="#df2525" />
              <stop offset="90%" stop-color="#8f0707" />
              <stop offset="100%" stop-color="#610000" />
            </radialGradient>
          </defs>
          <circle cx="16" cy="16" r="11" fill="url(#aero-red-orb)" stroke="#5a0000" stroke-width="1.2" />
          <ellipse cx="16" cy="10.5" rx="7.5" ry="3.8" fill="rgba(255,255,255,0.42)" />
          <path
            d="M11.8 11.8l8.4 8.4M20.2 11.8l-8.4 8.4"
            stroke="#ffffff"
            stroke-width="2.5"
            stroke-linecap="round"
          />
        </svg>
      </button>
    </div>

    <div class="theme-accordion" id="aero-paint-palette" data-palette-accordion hidden>
      <div class="theme-accordion-inner">
        <div class="win7-window glass" role="region" aria-labelledby="theme-title">
          <div class="win7-title-bar">
            <div class="win7-title-bar-text" id="theme-title">${escapeHtml(ui.themeTitle)}</div>
            <div class="win7-title-bar-controls">
              <button
                type="button"
                class="win7-close-btn"
                data-palette-close
                aria-label="${escapeHtml(ui.closePalette)}"
                title="${escapeHtml(ui.closePalette)}"
              ></button>
            </div>
          </div>

          <div class="win7-window-body">
            <div class="paint-ribbon">
              <div class="paint-top-bar">
                <div class="paint-color1-slot" title="${escapeHtml(ui.color1Label)}">
                  <span class="paint-color1-swatch" data-color1-swatch aria-hidden="true"></span>
                  <span class="paint-color1-label">${escapeHtml(ui.color1Label)}</span>
                </div>
              </div>

              <div class="paint-grid-section">
                <div class="paint-swatch-grid" role="group" aria-label="${escapeHtml(ui.basicColorsLabel)}">
                  ${presetButtons}
                  ${customSlotButtons}
                </div>
              </div>

              <div class="paint-footer-bar">
                <label class="win7-btn paint-edit-colors-btn" data-edit-colors-trigger>
                  <svg class="paint-edit-icon" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                    <rect x="2" y="2" width="9" height="9" fill="#ed1c24" stroke="#555" stroke-width="1" />
                    <rect x="13" y="2" width="9" height="9" fill="#22b14c" stroke="#555" stroke-width="1" />
                    <rect x="2" y="13" width="9" height="9" fill="#00a2e8" stroke="#555" stroke-width="1" />
                    <rect x="13" y="13" width="9" height="9" fill="#fff200" stroke="#555" stroke-width="1" />
                  </svg>
                  <span>${escapeHtml(ui.editColorsLabel)}</span>
                  <input
                    id="aero-custom-color"
                    type="color"
                    class="sr-only"
                    data-custom-color-input
                    value="#3c7fb1"
                    aria-label="${escapeHtml(ui.editColorsLabel)}"
                  />
                </label>
                <button type="button" class="win7-btn paint-clear-slot-btn" data-clear-slot disabled>${escapeHtml(ui.clearColorSlot)}</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
    <span class="sr-only" role="status" aria-live="polite" data-theme-status></span>
  `;
  switcher.replaceChildren(...wrapper.children);
}

function applyTheme(root: HTMLElement = document.documentElement) {
  const surface = getComputedStyle(document.documentElement).getPropertyValue('--white-main');
  applyThemeColors(root, currentColor, deriveThemeColors(currentColor, surface));
}

function syncSwitcher(doc: Document = document) {
  const switcher = doc.querySelector<HTMLElement>('[data-theme-switcher]');
  if (!switcher) return;
  const preview = switcher.querySelector<HTMLElement>('[data-color1-swatch]');
  if (preview) preview.style.backgroundColor = currentColor;
  const input = switcher.querySelector<HTMLInputElement>('[data-custom-color-input]');
  if (input) input.value = currentColor.toLowerCase();

  for (const cell of switcher.querySelectorAll<HTMLButtonElement>('[data-paint-color]')) {
    cell.setAttribute('aria-pressed', String(cell.dataset.paintColor === currentColor));
  }
  for (const cell of switcher.querySelectorAll<HTMLButtonElement>('[data-custom-slot]')) {
    const index = Number(cell.dataset.customSlot);
    const color = customSlots[index];
    cell.classList.toggle('is-empty', !color);
    cell.classList.toggle('is-editing', index === selectedSlot);
    cell.style.setProperty('--swatch-color', color ?? 'transparent');
    cell.setAttribute('aria-pressed', String(color === currentColor));
    const label = color ? ui.customSlotColor(index + 1, color) : ui.emptyCustomSlot(index + 1);
    cell.setAttribute('aria-label', index === selectedSlot ? `${label} · ${ui.editTarget}` : label);
    cell.title = label;
  }
  const clear = switcher.querySelector<HTMLButtonElement>('[data-clear-slot]');
  if (clear) clear.disabled = !customSlots[selectedSlot];
}

function saveSlots() {
  try {
    localStorage.setItem(customPaletteStorageKey, JSON.stringify(customSlots));
  } catch { /* The current page continues using the in-memory slots. */ }
}

function announce(switcher: HTMLElement, message: string) {
  const status = switcher.querySelector<HTMLElement>('[data-theme-status]');
  if (status) status.textContent = message;
}

function selectColor(color: string, switcher: HTMLElement) {
  if (color !== currentColor) {
    currentColor = color;
    applyTheme();
  }
  syncSwitcher();
  try {
    if (color === defaultColor) localStorage.removeItem(themeStorageKey);
    else localStorage.setItem(themeStorageKey, color);
  } catch { /* Navigation continues using the in-memory color. */ }
  announce(switcher, color === defaultColor ? ui.themeRestored(color) : ui.themeChanged(color));
}

function setPaletteOpen(switcher: HTMLElement, open: boolean) {
  const toggle = switcher.querySelector<HTMLButtonElement>('[data-palette-toggle]')!;
  const accordion = switcher.querySelector<HTMLElement>('[data-palette-accordion]')!;
  toggle.setAttribute('aria-expanded', String(open));
  toggle.setAttribute('aria-label', open ? ui.closePalette : ui.openPalette);
  toggle.title = open ? ui.closePalette : ui.openPalette;
  toggle.classList.toggle('active', open);
  accordion.hidden = !open;
}

function initializeThemeSwitcher() {
  if (!window.CSS?.supports?.('--a', '0')) return;
  try {
    const stored = JSON.parse(localStorage.getItem(customPaletteStorageKey) ?? 'null');
    if (Array.isArray(stored)) customSlots = customSlots.map((_, index) => normalizeThemeColor(stored[index]));
  } catch { /* Start with empty slots when storage is unavailable. */ }
  selectedSlot = Math.max(0, customSlots.indexOf(null));

  document.addEventListener('click', (event) => {
    if (!(event.target instanceof Element)) return;
    const switcher = event.target.closest<HTMLElement>('[data-theme-switcher]');
    const button = event.target.closest<HTMLButtonElement>('button');
    if (!switcher || !button) return;

    if (button.hasAttribute('data-palette-toggle')) {
      setPaletteOpen(switcher, button.getAttribute('aria-expanded') !== 'true');
    } else if (button.hasAttribute('data-palette-close')) {
      setPaletteOpen(switcher, false);
      switcher.querySelector<HTMLButtonElement>('[data-palette-toggle]')?.focus();
    } else if (button.hasAttribute('data-palette-reset')) {
      selectColor(defaultColor, switcher);
    } else if (button.hasAttribute('data-clear-slot')) {
      customSlots[selectedSlot] = null;
      saveSlots();
      syncSwitcher();
      switcher.querySelector<HTMLButtonElement>(`[data-custom-slot="${selectedSlot}"]`)?.focus();
      announce(switcher, ui.colorSlotCleared(selectedSlot + 1));
    } else if (button.hasAttribute('data-paint-color')) {
      const color = normalizeThemeColor(button.dataset.paintColor);
      if (color) selectColor(color, switcher);
    } else if (button.hasAttribute('data-custom-slot')) {
      selectedSlot = Number(button.dataset.customSlot);
      const color = customSlots[selectedSlot];
      if (color) selectColor(color, switcher);
      else {
        syncSwitcher();
        switcher.querySelector<HTMLInputElement>('[data-custom-color-input]')?.click();
      }
    }
  });

  document.addEventListener('change', (event) => {
    const input = event.target;
    if (!(input instanceof HTMLInputElement) || !input.matches('[data-custom-color-input]')) return;
    const switcher = input.closest<HTMLElement>('[data-theme-switcher]');
    const color = normalizeThemeColor(input.value);
    if (!switcher || !color) return;
    customSlots[selectedSlot] = color;
    saveSlots();
    selectColor(color, switcher);
  });

  document.addEventListener('astro:before-swap', (event) => {
    applyTheme(event.newDocument.documentElement);
    mountSwitcher(event.newDocument);
    syncSwitcher(event.newDocument);
  });
  document.addEventListener('astro:page-load', () => {
    mountSwitcher();
    syncSwitcher();
  });
  mountSwitcher();
  syncSwitcher();
}

initializeThemeSwitcher();
