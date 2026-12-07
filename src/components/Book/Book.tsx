'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type Ref } from 'react';
import HTMLFlipBook from 'react-pageflip';
import ImageOverlay from '@/components/ImageOverlay/ImageOverlay';
import Spinner from '@/components/Spinner/Spinner';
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

interface OpenImage {
  src: string;
  alt: string;
  caption?: string;
}

type SwipeDirection = 'next' | 'prev';

// Same limits page-flip uses for its own swipe detection (swipeTimeout is page-flip's internal default).
const SWIPE_DISTANCE = 30;
const SWIPE_TIMEOUT = 250;

/**
 * Keeps page-flip from turning the page when an image is clicked or tapped: its native mousedown/touchstart
 * listeners on the book treat a press on the right/left half as "flip". Click isn't stopped, so React's onClick
 * still opens the image. Since page-flip no longer sees touches that start on an image, swipes starting there
 * are detected here instead.
 */
const createImageButtonRef = (onSwipe: (direction: SwipeDirection) => void) => (element: HTMLButtonElement | null) => {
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

interface BookImageProps {
  name: string;
  alt: string;
  description?: string;
  onOpenImage: (image: OpenImage) => void;
  onSwipe: (direction: SwipeDirection) => void;
}

function BookImage({ name, alt, description, onOpenImage, onSwipe }: BookImageProps) {
  const { data, isLoading } = useImage(name);
  const buttonRef = useMemo(() => createImageButtonRef(onSwipe), [onSwipe]);

  if (!data) {
    return (
      <div className={styles.imageSlot}>
        {isLoading && <Spinner variant="inline" />}
      </div>
    );
  }

  return (
    <button
      ref={buttonRef}
      type="button"
      className={styles.imageButton}
      onClick={() => onOpenImage({ src: data, alt: description || alt, caption: description })}
    >
      <img src={data} alt={description || alt} />
      {description && <span className={styles.imageCaption}>{description}</span>}
    </button>
  );
}

interface BookPageProps {
  page: Page;
  onOpenImage: (image: OpenImage) => void;
  onSwipe: (direction: SwipeDirection) => void;
  ref?: Ref<HTMLDivElement>;
}

function BookPage({ page, onOpenImage, onSwipe, ref }: BookPageProps) {
  return (
    <div className={styles.page} ref={ref}>
      <h2>{page.name}</h2>
      <p>{page.description}</p>
      <div className={styles.pageImages}>
        {page.imageNames.map((name) => (
          <BookImage
            key={name}
            name={name}
            alt={page.name}
            description={page.imageDescriptions[name]}
            onOpenImage={onOpenImage}
            onSwipe={onSwipe}
          />
        ))}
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
      await loadImages(visiblePages.flatMap(({ imageNames }) => imageNames));
      for (const page of remainingPages) {
        if (isCancelled) return;
        await loadImages(page.imageNames);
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
  const [openImage, setOpenImage] = useState<OpenImage | null>(null);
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

  const closeImage = useCallback(() => setOpenImage(null), []);

  // Stable children keep react-pageflip from rebuilding the book; images update inside each page instead.
  const flip = useCallback((direction: SwipeDirection) => {
    const pageFlip = bookRef.current?.pageFlip();
    if (direction === 'next') pageFlip?.flipNext();
    else pageFlip?.flipPrev();
  }, []);

  const bookPages = useMemo(
    () => pages?.map((page) => <BookPage key={page.id} page={page} onOpenImage={setOpenImage} onSwipe={flip} />),
    [pages, flip],
  );

  if (isLoading) return <Spinner />;

  return (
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
      {openImage && <ImageOverlay src={openImage.src} alt={openImage.alt} caption={openImage.caption} onClose={closeImage} />}
    </div>
  );
}
