'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { checkIsAdmin } from '@/lib/admin';
import { ROUTES } from '@/lib/constants';
import styles from './Nav.module.scss';

export default function Nav() {
  const pathname = usePathname();
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    const pwd = new URLSearchParams(window.location.search).get('pwd');
    checkIsAdmin(pwd).then(setIsAdmin).catch(() => setIsAdmin(false));
  }, [pathname]);

  return (
    <nav className={styles.nav}>
      <div className={styles.links}>
        <Link className={styles.link} href={ROUTES.HOME}>Anastasi.Tattoo</Link>
        <Link className={styles.link} href={ROUTES.CARD}>Gift Card</Link>
        {isAdmin && <Link className={styles.link} href={ROUTES.ADMIN}>Admin</Link>}
      </div>
      <div className={styles.underline} />
    </nav>
  );
}
