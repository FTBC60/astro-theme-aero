import { siteConfig } from '../config/site.config';
import { getUi } from '../i18n/ui';
import { withBase } from './paths';

const ui = getUi(siteConfig.lang);
let dispose = () => {};

function mountSidebar(doc: Document = document) {
  const mainLayout = doc.querySelector<HTMLElement>('.main-layout');
  if (mainLayout && !doc.querySelector('#mobile-menu-btn')) {
    const button = doc.createElement('button');
    button.className = 'button mobile-menu-btn';
    button.id = 'mobile-menu-btn';
    button.type = 'button';
    button.setAttribute('aria-label', ui.openSidebar);
    button.setAttribute('aria-controls', 'sidebar');
    button.setAttribute('aria-expanded', 'false');
    const icon = doc.createElement('span');
    icon.className = 'menu-icon ri-menu-fill';
    icon.setAttribute('aria-hidden', 'true');
    button.append(icon);
    mainLayout.before(button);
  }

  const avatarMount = doc.querySelector<HTMLElement>('[data-avatar-mount]');
  if (avatarMount && avatarMount.childElementCount === 0) {
    const avatarSrc = siteConfig.avatar.trim();
    const avatarInitial = Array.from(siteConfig.author.trim())[0]?.toUpperCase() || '?';
    const avatarBg = doc.createElement('div');
    avatarBg.className = avatarSrc ? 'avatar-bg' : 'avatar-bg is-fallback';

    const link = doc.createElement('a');
    link.href = withBase(siteConfig.avatarLink);
    link.setAttribute('aria-label', siteConfig.avatarLink === '/' ? ui.backHome : ui.visitAuthor(siteConfig.author));

    if (avatarSrc) {
      const img = doc.createElement('img');
      img.src = withBase(avatarSrc);
      img.alt = ui.authorAvatar(siteConfig.author);
      img.className = 'profile-img';
      img.width = 110;
      img.height = 110;
      link.append(img);
    }

    const fallback = doc.createElement('span');
    fallback.className = 'avatar-fallback';
    fallback.setAttribute('aria-hidden', 'true');
    fallback.textContent = avatarInitial;

    link.append(fallback);
    avatarBg.append(link);
    avatarMount.append(avatarBg);
  }
}

function initializeSidebar() {
  dispose();
  mountSidebar();
  const controller = new AbortController();
  const { signal } = controller;
  dispose = () => controller.abort();

  const button = document.querySelector<HTMLButtonElement>('#mobile-menu-btn');
  const sidebar = document.querySelector<HTMLElement>('#sidebar');
  const mask = document.querySelector<HTMLElement>('#sidebar-mask');
  const main = document.querySelector<HTMLElement>('#main-content');
  const avatarBg = document.querySelector<HTMLElement>('.avatar-bg');
  const avatarImg = avatarBg?.querySelector<HTMLImageElement>('.profile-img');
  const mobile = window.matchMedia('(max-width: 768px)');

  if (avatarBg && avatarImg) {
    const showFallback = () => avatarBg.classList.add('is-fallback');
    if (avatarImg.complete && avatarImg.naturalWidth === 0) showFallback();
    else avatarImg.addEventListener('error', showFallback, { signal });
  }

  if (button && sidebar && mask && main) {
    const targets = () => Array.from(sidebar.querySelectorAll<HTMLElement>('a[href], button:not(:disabled), input:not(:disabled)'))
      .filter((element) => !element.closest('[hidden], [inert]') && element.getClientRects().length > 0);
    const setOpen = (open: boolean, restoreFocus = false, keyboard = false) => {
      sidebar.classList.toggle('open', open);
      mask.classList.toggle('open', open);
      button.setAttribute('aria-expanded', String(open));
      button.setAttribute('aria-label', open ? ui.closeSidebar : ui.openSidebar);
      document.body.classList.toggle('sidebar-open', open);
      sidebar.inert = mobile.matches && !open;
      main.inert = open;
      if (open) (keyboard ? targets()[0] ?? sidebar : sidebar).focus({ preventScroll: true });
      if (!open && restoreFocus) button.focus({ preventScroll: true });
    };

    let pointerActivation = false;
    button.addEventListener('pointerdown', () => { pointerActivation = true; }, { signal });
    button.addEventListener('pointercancel', () => { pointerActivation = false; }, { signal });
    button.addEventListener('keydown', () => { pointerActivation = false; }, { signal });
    button.addEventListener('click', (event) => {
      setOpen(!sidebar.classList.contains('open'), false, !pointerActivation && event.detail === 0);
      pointerActivation = false;
    }, { signal });
    mask.addEventListener('click', () => setOpen(false, true), { signal });
    document.addEventListener('keydown', (event) => {
      if (!sidebar.classList.contains('open')) return;
      if (event.key === 'Escape') setOpen(false, true);
      if (event.key === 'Tab') {
        const controls = targets();
        const first = controls[0];
        const last = controls.at(-1);
        if (!first) { event.preventDefault(); sidebar.focus(); }
        else if (event.shiftKey && (document.activeElement === first || document.activeElement === sidebar)) { event.preventDefault(); last?.focus(); }
        else if (!event.shiftKey && (document.activeElement === last || document.activeElement === sidebar)) { event.preventDefault(); first.focus(); }
      }
    }, { signal });
    mobile.addEventListener('change', () => setOpen(false), { signal });
    setOpen(false);
  }
}

if (window.CSS?.supports?.('--a', '0')) {
  initializeSidebar();
  document.addEventListener('astro:before-swap', (event) => {
    dispose();
    mountSidebar(event.newDocument);
  });
  document.addEventListener('astro:page-load', initializeSidebar);
}
