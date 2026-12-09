'use client';

import { useCallback, useEffect, useId, useMemo, useRef, useState, type Ref } from 'react';
import HTMLFlipBook from 'react-pageflip';
import { OpenInFullIcon } from '@/components/Icons/Icons';
import ImageOverlay, { type OverlaySketch } from '@/components/ImageOverlay/ImageOverlay';
import Spinner from '@/components/Spinner/Spinner';
import { INSTAGRAM_URL, MAX_SKETCHES_PER_PAGE } from '@/lib/constants';
import { useImage, useImageLoader, usePages } from '@/store/DataStore';
import type { Page } from '@/lib/types';
import styles from './Book.module.scss';

interface PageFlipApi {
  flipNext: () => void;
  flipPrev: () => void;
  getCurrentPageIndex: () => number;
  getPageCount: () => number;
  getOrientation: () => 'portrait' | 'landscape';
}

interface FlipBookHandle {
  pageFlip: () => PageFlipApi | undefined;
}

type SwipeDirection = 'next' | 'prev';

// Same limits page-flip uses for its own swipe detection (swipeTimeout is page-flip's internal default).
const SWIPE_DISTANCE = 30;
const SWIPE_TIMEOUT = 250;

/**
 * Keeps page-flip from turning the page when a sketch or link is clicked or tapped: its native mousedown/touchstart
 * listeners on the book treat a press on the right/left half as "flip". Click isn't stopped, so React's onClick
 * (and link navigation) still works. Since page-flip no longer sees touches that start there, swipes starting
 * there are detected here instead.
 */
const createPressableRef = (onSwipe: (direction: SwipeDirection) => void) => (element: HTMLElement | null) => {
  if (!element) return;

  let touchStart: { x: number; y: number; time: number } | null = null;

  const stopMouseDown = (event: MouseEvent) => event.stopPropagation();

  const handleTouchStart = (event: TouchEvent) => {
    event.stopPropagation();
    const touch = event.changedTouches[0];
    touchStart = touch ? { x: touch.clientX, y: touch.clientY, time: Date.now() } : null;
  };

  const handleTouchEnd = (event: TouchEvent) => {
    const touch = event.changedTouches[0];
    if (!touchStart || !touch) return;

    const dx = touch.clientX - touchStart.x;
    const dy = Math.abs(touch.clientY - touchStart.y);
    const isSwipe = Math.abs(dx) > SWIPE_DISTANCE && dy < SWIPE_DISTANCE * 2 && Date.now() - touchStart.time < SWIPE_TIMEOUT;
    touchStart = null;

    if (isSwipe) onSwipe(dx > 0 ? 'prev' : 'next');
  };

  element.addEventListener('mousedown', stopMouseDown);
  element.addEventListener('touchstart', handleTouchStart);
  element.addEventListener('touchend', handleTouchEnd);

  return () => {
    element.removeEventListener('mousedown', stopMouseDown);
    element.removeEventListener('touchstart', handleTouchStart);
    element.removeEventListener('touchend', handleTouchEnd);
  };
};

/** Only the first sketches of a page are shown; Admin doesn't allow adding more. */
const getPageSketches = (page: Page) => page.imageNames.slice(0, MAX_SKETCHES_PER_PAGE);

const formatPageNumber = (index: number) => String(index + 1).padStart(2, '0');

/**
 * A hand-drawn marker cross: two slightly curved strokes with a thinner second pass each, roughened by a
 * displacement filter. Each stroke is semi-transparent, so the ink gets darker where the strokes overlap.
 */
function CrossOut() {
  const filterId = `marker-${useId().replace(/:/g, '')}`;

  return (
    <svg className={styles.crossOut} viewBox="0 0 100 100" aria-hidden="true">
      <defs>
        <filter id={filterId} x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="0.09" numOctaves="2" seed="7" result="noise" />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="2.4" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </defs>
      <g filter={`url(#${filterId})`}>
        <path className={styles.crossStroke} d="M14 15Q52 38 87 86" />
        <path className={styles.crossPass} d="M18 17Q53 42 85 88" />
        <path className={styles.crossStroke} d="M86 13Q48 42 14 85" />
        <path className={styles.crossPass} d="M83 16Q47 46 12 87" />
      </g>
    </svg>
  );
}

interface SketchProps {
  name: string;
  /** The sketch's description, shown as its name. */
  title?: string;
  size?: string;
  isAvailable: boolean;
  fallbackAlt: string;
  onOpenSketch: (sketch: OverlaySketch) => void;
  onSwipe: (direction: SwipeDirection) => void;
}

function Sketch({ name, title, size, isAvailable, fallbackAlt, onOpenSketch, onSwipe }: SketchProps) {
  const { data, isLoading } = useImage(name);
  const buttonRef = useMemo(() => createPressableRef(onSwipe), [onSwipe]);
  const alt = title || fallbackAlt;
  const details = (
    <>
      {title && <span className={styles.sketchName}>{title}</span>}
      <span className={styles.sketchMeta}>
        {size && <>{size} • </>}
        <span className={isAvailable ? undefined : styles.unavailable}>{isAvailable ? 'Available' : 'Not Available'}</span>
      </span>
    </>
  );

  if (!data) {
    return (
      <div className={styles.sketch}>
        <span className={styles.sketchImage}>{isLoading && <Spinner variant="inline" />}</span>
        {details}
      </div>
    );
  }

  return (
    <button
      ref={buttonRef}
      type="button"
      className={styles.sketch}
      aria-label={`Open ${alt} full screen${isAvailable ? '' : ' (not available)'}`}
      onClick={() => onOpenSketch({ src: data, alt, name: title, size, isAvailable })}
    >
      <span className={styles.sketchImage}>
        <OpenInFullIcon className={styles.expandIcon} />
        <img src={data} alt="" />
        {!isAvailable && <CrossOut />}
      </span>
      {details}
    </button>
  );
}

interface BookPageProps {
  page: Page;
  index: number;
  onOpenSketch: (sketch: OverlaySketch) => void;
  onSwipe: (direction: SwipeDirection) => void;
  ref?: Ref<HTMLDivElement>;
}

function BookPage({ page, index, onOpenSketch, onSwipe, ref }: BookPageProps) {
  const linkRef = useMemo(() => createPressableRef(onSwipe), [onSwipe]);

  return (
    <div className={styles.page} ref={ref}>
      <div className={styles.pageContent}>
        <div className={styles.pageTop}>
          <span className={styles.pageNumber}>p. {formatPageNumber(index)}</span>
          {page.name && <span className={styles.pageName}>{page.name}</span>}
        </div>
        <div className={styles.sketches}>
          {getPageSketches(page).map((name) => (
            <Sketch
              key={name}
              name={name}
              title={page.imageDescriptions[name]}
              size={page.imageSizes[name]}
              isAvailable={!page.unavailableImageNames.includes(name)}
              fallbackAlt={page.name || 'Tattoo sketch'}
              onOpenSketch={onOpenSketch}
              onSwipe={onSwipe}
            />
          ))}
        </div>
        <div className={styles.pageBottom}>
          <span className={styles.pageDescription}>{page.description}</span>
          <a ref={linkRef} className={styles.inquire} href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer">
            Inquire
          </a>
        </div>
      </div>
    </div>
  );
}

interface View {
  page: number;
  visiblePageCount: number;
}

/**
 * Loads the images of the visible pages first, then the remaining pages one by one in page order.
 * Flipping restarts the queue from the new visible pages; already loaded images are skipped.
 */
function usePageImageQueue(pages: Page[] | null, view: View) {
  const { loadImages } = useImageLoader();

  useEffect(() => {
    if (!pages?.length) return;

    let isCancelled = false;
    const visiblePages = pages.slice(view.page, view.page + view.visiblePageCount);
    const remainingPages = pages.filter((page) => !visiblePages.includes(page));

    (async () => {
      await loadImages(visiblePages.flatMap(getPageSketches));
      for (const page of remainingPages) {
        if (isCancelled) return;
        await loadImages(getPageSketches(page));
      }
    })();

    return () => {
      isCancelled = true;
    };
  }, [pages, view, loadImages]);
}

const BOOK_STYLE = {};

/**
 * page-flip switches to a single page when the book is narrower than 2 × minWidth (480px).
 * Guessed from the window width (minus the wrapper's margins and padding on small screens)
 * so the right look is used before page-flip reports the real orientation.
 */
/**
 * page-flip folds the page corner on mousemove. Touch browsers fire a simulated mousemove after every tap,
 * which starts the fold and turns the page instead of letting the tap open an image, so the fold is only
 * enabled for devices that can actually hover.
 */
const canHover = () => window.matchMedia('(hover: hover) and (pointer: fine)').matches;

const guessVisiblePageCount = () => (window.innerWidth - 32 < 480 ? 1 : 2);

const PrevIcon = () => (
  <svg height="16" width="16" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
    <path d="m17.2 23.7 1.4-1.4L8.3 12 18.6 1.7 17.2.3 5.5 12z" />
  </svg>
);

const NextIcon = () => (
  <svg height="16" width="16" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
    <path d="m6.8 23.7-1.4-1.4L15.7 12 5.4 1.7 6.8.3 18.5 12z" />
  </svg>
);

export default function Book() {
  const bookRef = useRef<FlipBookHandle>(null);
  const { data: pages, isLoading } = usePages();
  const [openSketch, setOpenSketch] = useState<OverlaySketch | null>(null);
  const [navigation, setNavigation] = useState({ canGoPrev: false, canGoNext: false });
  const [view, setView] = useState<View>(() => ({ page: 0, visiblePageCount: guessVisiblePageCount() }));
  const [showPageCorners] = useState(canHover);

  usePageImageQueue(pages, view);

  const updateNavigation = useCallback(() => {
    const pageFlip = bookRef.current?.pageFlip();
    if (!pageFlip) return;

    const currentPage = pageFlip.getCurrentPageIndex();
    const visiblePageCount = pageFlip.getOrientation() === 'portrait' ? 1 : 2;

    setView((previous) => (
      previous.page === currentPage && previous.visiblePageCount === visiblePageCount
        ? previous
        : { page: currentPage, visiblePageCount }
    ));

    setNavigation({
      canGoPrev: currentPage > 0,
      canGoNext: currentPage + visiblePageCount < pageFlip.getPageCount(),
    });
  }, []);

  const closeSketch = useCallback(() => setOpenSketch(null), []);

  // Stable children keep react-pageflip from rebuilding the book; images update inside each page instead.
  const flip = useCallback((direction: SwipeDirection) => {
    const pageFlip = bookRef.current?.pageFlip();
    if (direction === 'next') pageFlip?.flipNext();
    else pageFlip?.flipPrev();
  }, []);

  const bookPages = useMemo(
    () => pages?.map((page, index) => (
      <BookPage key={page.id} page={page} index={index} onOpenSketch={setOpenSketch} onSwipe={flip} />
    )),
    [pages, flip],
  );

  if (isLoading) return <Spinner />;

  const pageCount = pages?.length ?? 0;
  const lastVisiblePage = Math.min(view.page + view.visiblePageCount, pageCount) - 1;
  const pageIndicator = lastVisiblePage > view.page
    ? `Pages ${formatPageNumber(view.page)} / ${formatPageNumber(lastVisiblePage)}`
    : `Page ${formatPageNumber(view.page)}`;

  return (
    <>
      <div className={styles.pageHeader}>
        <div className={styles.titleGroup}>
          <h1 className={styles.title}>Sketchbook</h1>
          <p className={styles.subtitle}>
            Original fine-line designs. Each sketch is tattooed once — DM @anastasi.tattoo with the sketch name to claim.
          </p>
        </div>
        {pageCount > 0 && <span className={styles.pageIndicator}>{pageIndicator}</span>}
      </div>
      <div className={styles.bookWrapper} data-orientation={view.visiblePageCount === 1 ? 'portrait' : 'landscape'}>
        {!!pages?.length && (
          <HTMLFlipBook
            ref={bookRef}
            className={styles.book}
            style={BOOK_STYLE}
            width={450}
            height={600}
            size="stretch"
            minWidth={240}
            maxWidth={900}
            minHeight={320}
            maxHeight={600}
            usePortrait
            showCover={false}
            flippingTime={500}
            drawShadow={false}
            startPage={0}
            startZIndex={0}
            autoSize
            maxShadowOpacity={1}
            mobileScrollSupport
            clickEventForward
            useMouseEvents
            swipeDistance={SWIPE_DISTANCE}
            showPageCorners={showPageCorners}
            disableFlipByClick={false}
            onInit={updateNavigation}
            onFlip={updateNavigation}
            onChangeOrientation={updateNavigation}
          >
            {bookPages}
          </HTMLFlipBook>
        )}
        <div className={styles.controls}>
          <button
            type="button"
            aria-label="Previous page"
            disabled={!navigation.canGoPrev}
            onClick={() => bookRef.current?.pageFlip()?.flipPrev()}
          >
            <PrevIcon />
          </button>
          <button
            type="button"
            aria-label="Next page"
            disabled={!navigation.canGoNext}
            onClick={() => bookRef.current?.pageFlip()?.flipNext()}
          >
            <NextIcon />
          </button>
        </div>
        {openSketch && <ImageOverlay sketch={openSketch} onClose={closeSketch} />}
      </div>
    </>
  );
}
