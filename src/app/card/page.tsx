'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { FlipIcon } from '@/components/Icons/Icons';
import Spinner from '@/components/Spinner/Spinner';
import { INSTAGRAM_URL, ROUTES } from '@/lib/constants';
import { formatDate, isExpired } from '@/lib/dates';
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
  const [isFlipped, setIsFlipped] = useState(false);

  const code = codeFromUrl || savedCode;
  const card = code ? cards?.[code] : undefined;
  // Expired cards are treated as if there were no card.
  const price = card && !isExpired(card.expiresAt) ? card.price : undefined;

  useEffect(() => {
    if (code && price !== undefined) saveCardCode(code);
  }, [code, price]);

  if (isLoading || savedCode === undefined) return <Spinner />;
  if (!code || price === undefined) return <EmptyCard />;

  const flip = () => setIsFlipped(!isFlipped);

  return (
    <div className={styles.cardPage}>
      <section className={styles.showcase}>
        <div className={styles.cardColumn}>
          <div className={styles.cardScene}>
            <div
              className={`${styles.card} ${isFlipped ? styles.cardFlipped : ''}`}
              role="button"
              tabIndex={0}
              aria-label="Flip gift card to view amount and gift code"
              onClick={flip}
              onKeyDown={(e) => {
                if (e.key !== 'Enter' && e.key !== ' ') return;
                e.preventDefault();
                flip();
              }}
            >
              <div className={styles.cardFace}>
                <img className={styles.cardImage} src="/assets/images/front.png" alt="Gift card front side" />
              </div>
              <div className={`${styles.cardFace} ${styles.cardFaceBack}`}>
                <img className={styles.cardImage} src="/assets/images/back.png" alt="Gift card back side" />
                <div className={styles.cardDataPrice}>€{price}</div>
                <div className={styles.cardDataCode}>{code}</div>
              </div>
            </div>
          </div>

          <button type="button" className={styles.flipButton} onClick={flip}>
            <FlipIcon />
            Click on card to flip it
          </button>
        </div>

        <article className={styles.details}>
          <header className={styles.detailsHeader}>
            <span className={styles.eyebrow}>Artist-Issued Voucher</span>
            <h2 className={styles.detailsTitle}>Gift Card Details</h2>
            <p className={styles.detailsText}>
              This card was issued directly by Anastasi.Tattoo. Flip the card to view its QR code and gift code.
            </p>
          </header>

          <dl className={styles.facts}>
            <div className={styles.fact}>
              <dt className={styles.factLabel}>Gift Code</dt>
              <dd className={`${styles.factValue} ${styles.mono}`}>{code}</dd>
            </div>
            <div className={styles.fact}>
              <dt className={styles.factLabel}>Value</dt>
              <dd className={`${styles.factValue} ${styles.mono}`}>€{price} off for tattoo</dd>
            </div>
            <div className={styles.fact}>
              <dt className={styles.factLabel}>Validity</dt>
              <dd className={styles.factValue}>
                {card?.expiresAt ? `Valid until ${formatDate(card.expiresAt)}` : '1 year from issue'}
              </dd>
            </div>
          </dl>

          <div className={styles.redeem}>
            <h3 className={styles.redeemTitle}>How to Redeem</h3>
            <ol className={styles.redeemSteps}>
              <li>
                Pick a sketch from the <Link className={styles.redeemLink} href={ROUTES.BOOK}>Sketchbook</Link> or
                prepare your custom idea.
              </li>
              <li>
                Message <strong>@anastasi.tattoo</strong> on Instagram with your gift code.
              </li>
              <li>Present your card code at the studio—valid for one year from issue.</li>
            </ol>
          </div>
        </article>
      </section>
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
