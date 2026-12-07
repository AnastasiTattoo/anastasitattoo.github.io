'use client';

import { Suspense, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import AppointmentBlock from '@/components/Home/AppointmentBlock';
import GiftCardBlock from '@/components/Home/GiftCardBlock';
import InstagramHero from '@/components/Home/InstagramHero';
import SketchbookBlock from '@/components/Home/SketchbookBlock';
import { ROUTES } from '@/lib/constants';
import styles from '@/components/Home/Home.module.scss';

const LEGACY_PAGES: Record<string, string> = {
  home: ROUTES.HOME,
  book: ROUTES.BOOK,
  card: ROUTES.CARD,
  admin: ROUTES.ADMIN,
};

/** Redirects old `/?page=card&code=2305` style links to `/card?code=2305`. */
function useLegacyRedirect() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const legacyPage = searchParams.get('page');

  useEffect(() => {
    if (legacyPage === null) return;

    const params = new URLSearchParams(searchParams);
    params.delete('page');
    const query = params.toString();
    const path = LEGACY_PAGES[legacyPage] ?? ROUTES.HOME;

    router.replace(query ? `${path}?${query}` : path);
  }, [legacyPage, router, searchParams]);

  return legacyPage !== null;
}

function HomeContent() {
  const isRedirecting = useLegacyRedirect();
  if (isRedirecting) return null;

  return (
    <div className={styles.home}>
      <InstagramHero />
      <GiftCardBlock />
      <section className={`${styles.section} ${styles.infoSection}`}>
        <div className={styles.infoGrid}>
          <SketchbookBlock />
          <AppointmentBlock />
        </div>
      </section>
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense>
      <HomeContent />
    </Suspense>
  );
}
