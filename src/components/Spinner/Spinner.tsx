import styles from './Spinner.module.scss';

interface SpinnerProps {
  /** `page` centers a large spinner in the page area; `inline` inherits the surrounding font size and color. */
  variant?: 'page' | 'inline';
}

export default function Spinner({ variant = 'page' }: SpinnerProps) {
  if (variant === 'inline') {
    return <span className={styles.spinner} role="status" aria-label="Loading" />;
  }

  return (
    <div className={styles.page}>
      <span className={`${styles.spinner} ${styles.large}`} role="status" aria-label="Loading" />
    </div>
  );
}
