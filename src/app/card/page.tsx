'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Spinner from '@/components/Spinner/Spinner';
import { INSTAGRAM_URL } from '@/lib/constants';
import { isExpired } from '@/lib/dates';
import { saveCardCode, useSavedCardCode } from '@/lib/savedGiftCard';
import { useCards } from '@/store/DataStore';
import styles from './page.module.scss';

function EmptyCard() {
  return (
    <div className={styles.empty}>
      <p className={styles.emptyTitle}>There is no Gift Card for you :(</p>
      <div className={styles.emptySubtitle}>
        <p className={styles.emptySubtitleText}>Order one by contacting</p>
        <a className={styles.emptySubtitleLink} href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer">
          anastasi.tattoo
        </a>
      </div>
    </div>
  );
}

function CardContent() {
  const codeFromUrl = useSearchParams().get('code');
  const { data: cards, isLoading } = useCards();
  // Kept across visits so the Homepage and navigation can link back to the card.
  const savedCode = useSavedCardCode();
  const [side, setSide] = useState<'front' | 'back'>('front');

  const code = codeFromUrl || savedCode;
  const card = code ? cards?.[code] : undefined;
  // Expired cards are treated as if there were no card.
  const price = card && !isExpired(card.expiresAt) ? card.price : undefined;

  useEffect(() => {
    if (code && price !== undefined) saveCardCode(code);
  }, [code, price]);

  if (isLoading || savedCode === undefined) return <Spinner />;
  if (!code || price === undefined) return <EmptyCard />;

  return (
    <div>
      <div
        className={styles.card}
        data-side={side}
        onClick={() => setSide(side === 'front' ? 'back' : 'front')}
      >
        <img className={`${styles.cardSide} ${styles.cardSideBack}`} src="/assets/images/back.png" alt="BackCardSide" />
        <img className={`${styles.cardSide} ${styles.cardSideFront}`} src="/assets/images/front.png" alt="FrontCardSide" />
        <div className={`${styles.cardSide} ${styles.cardSideBack}`}>
          <div className={styles.cardDataPrice}>€{price}</div>
          <div className={styles.cardDataCode}>{code}</div>
        </div>
      </div>
      <p className={styles.cardSubtext}>Click on card to flip it</p>
    </div>
  );
}

export default function CardPage() {
  return (
    <Suspense fallback={<Spinner />}>
      <CardContent />
    </Suspense>
  );
}
