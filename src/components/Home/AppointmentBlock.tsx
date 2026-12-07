import { ArrowUpRightIcon } from '@/components/Icons/Icons';
import { INSTAGRAM_URL } from '@/lib/constants';
import styles from './Home.module.scss';

const STEPS = [
  <>Choose an available sketch from the Book or share your idea.</>,
  <>Message <strong>@anastasi.tattoo</strong> with size in cm and preferred dates.</>,
  <>Align on realistic tattoo size and placement.</>,
  <>Receive studio address details and session prep notes.</>,
];

export default function AppointmentBlock() {
  return (
    <article className={styles.infoCard}>
      <div className={styles.infoCardBody}>
        <header className={styles.infoCardHeader}>
          <div className={styles.infoCardTitles}>
            <span className={styles.eyebrow}>Private Studio</span>
            <h2 className={styles.infoCardTitle}>Session Booking</h2>
          </div>
        </header>
        <p className={styles.infoCardText}>
          All appointments—from single-claim sketchbook pieces to custom botanical and celestial concepts—are booked
          directly via Instagram.
        </p>
        <ol className={styles.steps}>
          {STEPS.map((step, index) => (
            <li key={index} className={styles.step}>
              <span className={`${styles.mono} ${styles.stepNumber}`}>{index + 1}</span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
      </div>
      <footer className={styles.infoCardFooter}>
        <span className={styles.infoCardNote}>Replies within 48h</span>
        <a className={`${styles.button} ${styles.primary}`} href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer">
          Message on Instagram
          <ArrowUpRightIcon />
        </a>
      </footer>
    </article>
  );
}
