'use client';

import dynamic from 'next/dynamic';
import Spinner from '@/components/Spinner/Spinner';
import styles from './page.module.scss';

// page-flip relies on browser APIs, so the book is only rendered on the client.
const Book = dynamic(() => import('@/components/Book/Book'), { ssr: false, loading: () => <Spinner /> });

export default function BookPage() {
  return (
    <div className={styles.bookPage}>
      <Book />
    </div>
  );
}
