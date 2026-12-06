import type { Locale } from '../i18n/ui';

interface NavigationItem {
  /** Button text (a single string or per-locale mapping). */
  label: string | Record<Locale, string>;
  /** Internal route starting with / or full HTTPS URL. */
  href?: string;
  /** Icon path under public/ (leading /) or full HTTPS URL. */
  icon: string;
}

interface SiteConfig {
  /** Site name and browser title suffix. */
  title: string;
  /** Short header subtitle; set '' to hide. */
  subtitle: string;
  /** Author name shown in the sidebar and footer. */
  author: string;
  /** Theme interface language ('zh-CN' or 'en'). */
  lang: Locale;
  /** Sidebar signature lines (one line per item). */
  signature: string[];
  /** Avatar image path under public/ or full HTTPS URL; set '' to use the author initial badge. */
  avatar: string;
  /** Destination opened when clicking the avatar. */
  avatarLink: string;
  /** Browser tab icon path under public/ or full HTTPS URL. */
  favicon: string;
  /** Posts per page on home and tag pages (must be > 0). */
  postsPerPage: number;
  /** Header navigation buttons in display order. */
  navigation: NavigationItem[];
}

export const siteConfig: SiteConfig = {
  title: 'Aero Blog',
  subtitle: 'Hello, World!',
  author: 'Author',
  lang: 'zh-CN',
  signature: ['A place for notes and stories.'],
  avatar: '/image/avatar.svg',
  avatarLink: '/about/',
  favicon: '/image/icon/vista_pc_1.jpg',
  postsPerPage: 10,
  navigation: [
    { label: { 'zh-CN': '首页', en: 'Home' }, href: '/', icon: '/image/icon/vista_messenger.jpg' },
    { label: { 'zh-CN': '归档', en: 'Archives' }, href: '/archives/', icon: '/image/icon/vista_book_1.jpg' },
    { label: { 'zh-CN': '关于', en: 'About' }, href: '/about/', icon: '/image/icon/vista_pc_1.jpg' },
  ],
};
