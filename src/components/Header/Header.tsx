'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { CloseIcon, InstagramIcon, MenuIcon, PenIcon } from '@/components/Icons/Icons';
import { INSTAGRAM_URL, ROUTES } from '@/lib/constants';
import { useSavedGiftCard } from '@/lib/savedGiftCard';
import useIsAdmin from '@/lib/useIsAdmin';
import styles from './Header.module.scss';

const isActive = (pathname: string, href: string) => (href === ROUTES.HOME ? pathname === href : pathname.startsWith(href));

export default function Header() {
  const pathname = usePathname();
  const isAdmin = useIsAdmin();
  // Gift Card is only linked once this browser has opened a card that is still valid.
  const { card: savedGiftCard } = useSavedGiftCard();
  const [openMenuPath, setOpenMenuPath] = useState<string | null>(null);
  // Storing the path the menu was opened on closes it automatically after navigating.
  const isMenuOpen = openMenuPath === pathname;

  // While the phone menu is open the page behind it doesn't scroll. The menu closes if the screen
  // becomes wide enough for the desktop navigation.
  useEffect(() => {
    if (!isMenuOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const phoneQuery = window.matchMedia('(max-width: 767px)');
    const closeOnDesktop = () => {
      if (!phoneQuery.matches) setOpenMenuPath(null);
    };
    phoneQuery.addEventListener('change', closeOnDesktop);

    return () => {
      document.body.style.overflow = previousOverflow;
      phoneQuery.removeEventListener('change', closeOnDesktop);
    };
  }, [isMenuOpen]);

  const links = [
    { href: ROUTES.HOME, label: 'Home' },
    { href: ROUTES.BOOK, label: 'Sketchbook' },
    ...(savedGiftCard ? [{ href: ROUTES.CARD, label: 'Gift Card' }] : []),
    ...(isAdmin ? [{ href: ROUTES.ADMIN, label: 'Admin' }] : []),
  ];

  const renderLinks = () => links.map(({ href, label }) => (
    <Link
      key={href}
      href={href}
      className={styles.navLink}
      aria-current={isActive(pathname, href) ? 'page' : undefined}
      onClick={() => setOpenMenuPath(null)}
    >
      {label}
    </Link>
  ));

  return (
    <>
      {/* Outside the header so it dims the page but not the header. */}
      <div
        className={`${styles.backdrop} ${isMenuOpen ? styles.backdropVisible : ''}`}
        aria-hidden="true"
        onClick={() => setOpenMenuPath(null)}
      />
      <header className={styles.header}>
        <div className={styles.inner}>
          <Link href={ROUTES.HOME} className={styles.logo}>
            <span className={styles.logoMark}>
              <PenIcon />
            </span>
            <span className={styles.logoText}>Anastasi.Tattoo</span>
          </Link>

          <nav aria-label="Primary" className={styles.nav}>
            {renderLinks()}
          </nav>

          <div className={styles.actions}>
            <a
              className={styles.instagram}
              href={INSTAGRAM_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Instagram @anastasi.tattoo"
            >
              <InstagramIcon />
              <span className={styles.instagramLabel}>@anastasi.tattoo</span>
            </a>
            <button
              type="button"
              className={styles.menuButton}
              aria-label={isMenuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={isMenuOpen}
              aria-controls="mobile-menu"
              onClick={() => setOpenMenuPath(isMenuOpen ? null : pathname)}
            >
              {isMenuOpen ? <CloseIcon /> : <MenuIcon />}
            </button>
          </div>
        </div>

        {/* Always rendered so it can slide open and closed; `inert` hides it from keyboard and screen readers while closed. */}
        <div className={`${styles.mobileMenu} ${isMenuOpen ? styles.mobileMenuOpen : ''}`} inert={!isMenuOpen}>
          <div className={styles.mobileMenuClip}>
            <nav id="mobile-menu" aria-label="Mobile" className={styles.mobileMenuLinks}>
              {renderLinks()}
            </nav>
          </div>
        </div>
      </header>
    </>
  );
}
