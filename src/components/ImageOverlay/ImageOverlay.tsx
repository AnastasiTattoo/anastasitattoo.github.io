'use client';

import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import styles from './ImageOverlay.module.scss';

interface ImageOverlayProps {
  src: string;
  alt: string;
  caption?: string;
  onClose: () => void;
}

export default function ImageOverlay({ src, alt, caption, onClose }: ImageOverlayProps) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const trigger = document.activeElement as HTMLElement | null;
    const previousBodyOverflow = document.body.style.overflow;

    const handleKeydown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      } else if (event.key === 'Tab') {
        event.preventDefault();
        closeButtonRef.current?.focus();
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
      className={styles.overlay}
      role="dialog"
      aria-modal="true"
      aria-label={`Expanded image: ${alt}`}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <button ref={closeButtonRef} className={styles.close} type="button" aria-label="Close image" onClick={onClose}>
        ×
      </button>
      <figure className={styles.wrapper}>
        <img src={src} alt={alt} />
        {caption && <figcaption className={styles.caption}>{caption}</figcaption>}
      </figure>
    </div>,
    document.body,
  );
}
