'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRightIcon } from '@/components/Icons/Icons';
import Spinner from '@/components/Spinner/Spinner';
import { ROUTES } from '@/lib/constants';
import { useImage, useImageLoader, usePages } from '@/store/DataStore';
import styles from './Home.module.scss';

const SKETCH_COUNT = 3;

interface Sketch {
  name: string;
  label: string;
}

function SketchPreview({ name, label }: Sketch) {
  const { data, isLoading } = useImage(name);

  return (
    <div className={styles.sketch}>
      <div className={styles.sketchImage}>
        {data ? <img src={data} alt={label || 'Sketch from the book'} /> : isLoading && <Spinner variant="inline" />}
      </div>
      {label && <span className={styles.sketchLabel}>{label}</span>}
    </div>
  );
}

export default function SketchbookBlock() {
  const { data: pages, isLoading } = usePages();
  const { loadImages } = useImageLoader();
  const sketchTotal = pages?.reduce((count, page) => count + page.imageNames.length, 0);
  // A random seed per visit, so different sketches are shown each time.
  const [seed] = useState(Math.random);

  const sketches = useMemo<Sketch[]>(() => {
    const all = (pages ?? []).flatMap((page) => page.imageNames.map((name) => ({
      name,
      label: page.imageDescriptions[name] ?? '',
    })));
    const start = Math.floor(seed * all.length);
    // Rotating from a random start in even steps gives different, spread-out picks.
    const step = Math.max(1, Math.floor(all.length / SKETCH_COUNT));
    return Array.from({ length: Math.min(SKETCH_COUNT, all.length) }, (_, index) => all[(start + index * step) % all.length]);
  }, [pages, seed]);

  useEffect(() => {
    if (sketches.length) loadImages(sketches.map(({ name }) => name));
  }, [sketches, loadImages]);

  return (
    <article className={styles.infoCard}>
      <div className={styles.infoCardBody}>
        <header className={styles.infoCardHeader}>
          <div className={styles.infoCardTitles}>
            <span className={styles.eyebrow}>Sketch Archive</span>
            <h2 className={styles.infoCardTitle}>The Sketchbook</h2>
          </div>
          <span className={styles.badge}>
            {sketchTotal != null ? `${sketchTotal} ${sketchTotal === 1 ? 'Sketch' : 'Sketches'}` : '— Sketches'}
          </span>
        </header>
        <p className={styles.infoCardText}>
          Flip through original fine-line sketches ready to be claimed once. Each piece is drawn on dotted archival pages
          and tattooed exclusively.
        </p>
        <div className={styles.sketches}>
          {isLoading ? (
            <div className={styles.sketchesLoading}><Spinner variant="inline" /></div>
          ) : sketches.length ? (
            sketches.map((sketch) => <SketchPreview key={sketch.name} {...sketch} />)
          ) : (
            <span className={styles.sketchesEmpty}>New sketches are coming soon.</span>
          )}
        </div>
      </div>
      <footer className={styles.infoCardFooter}>
        <span className={styles.infoCardNote}>Updated weekly</span>
        <Link className={`${styles.button} ${styles.primary}`} href={ROUTES.BOOK}>
          Open Sketchbook
          <ArrowRightIcon />
        </Link>
      </footer>
    </article>
  );
}
