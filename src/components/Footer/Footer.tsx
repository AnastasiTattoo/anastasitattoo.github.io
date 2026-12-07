import { PenIcon } from '@/components/Icons/Icons';
import { INSTAGRAM_URL } from '@/lib/constants';
import styles from './Footer.module.scss';

export default function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <div className={styles.brand}>
          <span className={styles.logo}>
            <span className={styles.logoMark}>
              <PenIcon />
            </span>
            <span className={styles.name}>Anastasi.Tattoo</span>
          </span>
          <span className={styles.tagline}>Fine-line &amp; illustrative tattoo studio</span>
        </div>
        <div className={styles.links}>
          <a className={`${styles.link} ${styles.instagram}`} href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer">
            @anastasi.tattoo
          </a>
        </div>
      </div>
    </footer>
  );
}
