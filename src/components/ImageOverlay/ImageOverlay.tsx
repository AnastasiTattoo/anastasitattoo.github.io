'use client';

import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { ArrowOutwardIcon, MaterialCloseIcon } from '@/components/Icons/Icons';
import { INSTAGRAM_URL } from '@/lib/constants';
import styles from './ImageOverlay.module.scss';

export interface OverlaySketch {
  src: string;
  alt: string;
  name?: string;
  size?: string;
  isAvailable: boolean;
}

interface ImageOverlayProps {
  sketch: OverlaySketch;
  onClose: () => void;
}

/** Full-screen view of a sketch with its details and a link to claim it (or to ask for a similar one). */
export default function ImageOverlay({ sketch: { src, alt, name, size, isAvailable }, onClose }: ImageOverlayProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const trigger = document.activeElement as HTMLElement | null;
    const previousBodyOverflow = document.body.style.overflow;

    // Keeps keyboard focus inside the dialog.
    const handleKeydown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
        return;
      }
      if (event.key !== 'Tab') return;

      const focusable = Array.from(dialogRef.current?.querySelectorAll<HTMLElement>('button, a[href]') ?? []);
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const isInside = dialogRef.current?.contains(document.activeElement);
      if (event.shiftKey && (document.activeElement === first || !isInside)) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && (document.activeElement === last || !isInside)) {
        event.preventDefault();
        first?.focus();
      }
    };

    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', handleKeydown);
    closeButtonRef.current?.focus();

    return () => {
      document.removeEventListener('keydown', handleKeydown);
      document.body.style.overflow = previousBodyOverflow;
      if (trigger?.isConnected) trigger.focus();
    };
  }, [onClose]);

  return createPortal(
    <div
      ref={dialogRef}
      className={styles.overlay}
      role="dialog"
      aria-modal="true"
      aria-label={name ? undefined : `Full-screen sketch: ${alt}`}
      aria-labelledby={name ? 'sketch-overlay-title' : undefined}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className={styles.panel}>
        <div className={styles.header}>
          <div className={styles.titleGroup}>
            {name && <h2 id="sketch-overlay-title" className={styles.title}>{name}</h2>}
            <p className={styles.meta}>
              {size && <>{size} • </>}
              <span className={isAvailable ? undefined : styles.unavailable}>{isAvailable ? 'Available' : 'Not Available'}</span>
            </p>
          </div>
          <button ref={closeButtonRef} className={styles.close} type="button" aria-label="Close full-screen sketch" onClick={onClose}>
            <MaterialCloseIcon />
          </button>
        </div>

        <div className={styles.imageArea}>
          <img src={src} alt={alt} />
        </div>

        <div className={styles.footer}>
          <span className={styles.footerText}>
            {isAvailable ? 'Single-claim original sketch' : 'This sketch has already been claimed'}
          </span>
          <a className={styles.claim} href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer">
            <span>{isAvailable ? 'Claim via @anastasi.tattoo' : 'Ask for a similar one via @anastasi.tattoo'}</span>
            <ArrowOutwardIcon />
          </a>
        </div>
      </div>
    </div>,
    document.body,
  );
}
