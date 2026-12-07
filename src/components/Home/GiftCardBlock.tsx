'use client';

import Link from 'next/link';
import { ChatIcon, GiftIcon } from '@/components/Icons/Icons';
import Spinner from '@/components/Spinner/Spinner';
import { INSTAGRAM_URL, ROUTES } from '@/lib/constants';
import { useSavedGiftCard } from '@/lib/savedGiftCard';
import styles from './Home.module.scss';

const MIN_GIFT_CARD_PRICE = 40;

function OrderGiftCard() {
  return (
    <div className={`${styles.giftBanner} ${styles.giftBannerOrder}`}>
      <div className={styles.giftBannerText}>
        <span className={styles.giftIcon} aria-hidden="true"><GiftIcon /></span>
        <div className={styles.giftBannerCopy}>
          <span className={styles.giftBannerTitle}>Gift a fine-line tattoo</span>
          <span className={styles.giftBannerDescription}>
            Send a DM to <strong>@anastasi.tattoo</strong> with the amount you&apos;d like to gift.
          </span>
          <span className={styles.giftBannerDescription}>
            You&apos;ll receive a personal gift card link to share.
          </span>
          <span className={`${styles.badge} ${styles.giftMinimum}`}>Minimum gift card price: €{MIN_GIFT_CARD_PRICE}</span>
        </div>
      </div>
      <a className={`${styles.button} ${styles.primary}`} href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer">
        <ChatIcon />
        Order via Instagram DM
      </a>
    </div>
  );
}

export default function GiftCardBlock() {
  const { code: savedCode, card, isLoading: isWaiting } = useSavedGiftCard();

  return (
    <section className={styles.section}>
      {isWaiting ? (
        <div className={`${styles.giftBanner} ${styles.giftBannerLoading}`}>
          <Spinner variant="inline" />
        </div>
      ) : savedCode && card ? (
        <div className={styles.giftBanner}>
          <div className={styles.giftBannerText}>
            <span className={styles.giftHeart} aria-hidden="true">♥</span>
            <div className={styles.giftBannerCopy}>
              <span className={styles.giftBannerTitle}>Your Gift Card</span>
              <span className={`${styles.mono} ${styles.giftSummary}`}>
                Code #{savedCode} • €{card.price} off for tattoo
              </span>
            </div>
          </div>
          <Link className={`${styles.button} ${styles.primary}`} href={`${ROUTES.CARD}?code=${encodeURIComponent(savedCode)}`}>
            View Your Card
          </Link>
        </div>
      ) : (
        <OrderGiftCard />
      )}
    </section>
  );
}
