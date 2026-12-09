'use client';

import { useEffect, useState, type ChangeEvent, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { ChevronDownIcon, ChevronUpIcon, CloseIcon, PlusIcon } from '@/components/Icons/Icons';
import Spinner from '@/components/Spinner/Spinner';
import { checkIsAdmin } from '@/lib/admin';
import { MAX_SKETCHES_PER_PAGE, ROUTES } from '@/lib/constants';
import { getDaysLeft, isExpired, oneYearFromToday } from '@/lib/dates';
import { removePage, reorderPages, saveCards, savePage } from '@/lib/db';
import fileToDataURL from '@/lib/fileToDataURL';
import getRandomId from '@/lib/getRandomId';
import type { CardData, Page, PageImage } from '@/lib/types';
import { useCards, useImage, useImageLoader, usePages } from '@/store/DataStore';
import styles from './page.module.scss';

const isNumber = (value: string) => value.trim() !== '' && !isNaN(Number(value));

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;

/** Key of the save action currently running, or `null`. While set, all save buttons are disabled. */
type PendingAction = string | null;

interface Status {
  message: string;
  isError?: boolean;
}

type ButtonVariant = 'primary' | 'outline' | 'link' | 'danger';

interface ActionButtonProps {
  actionKey: string;
  pendingAction: PendingAction;
  variant: ButtonVariant;
  icon?: ReactNode;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}

function ActionButton({ actionKey, pendingAction, variant, icon, disabled = false, onClick, children }: ActionButtonProps) {
  const isLoading = pendingAction === actionKey;

  return (
    <button
      type="button"
      className={`${styles.button} ${styles[variant]}`}
      disabled={disabled || pendingAction !== null}
      aria-busy={isLoading}
      onClick={onClick}
    >
      <span className={`${styles.buttonContent} ${isLoading ? styles.hiddenLabel : ''}`}>
        {icon}
        {children}
      </span>
      {isLoading && (
        <span className={styles.buttonSpinner}>
          <Spinner variant="inline" />
        </span>
      )}
    </button>
  );
}

function ExpiryInfo({ expiresAt }: { expiresAt: string }) {
  if (!expiresAt) return <span className={`${styles.mono} ${styles.timeLeft} ${styles.muted}`}>No expiry</span>;

  const daysLeft = getDaysLeft(expiresAt);
  if (daysLeft <= 0) return <span className={`${styles.mono} ${styles.timeLeft} ${styles.expired}`}>Expired</span>;

  return (
    <span className={`${styles.mono} ${styles.timeLeft} ${daysLeft <= 30 ? styles.expiringSoon : styles.active}`}>
      {plural(daysLeft, 'day')} left
    </span>
  );
}

interface CardRowProps {
  code: string;
  card: CardData;
  pendingAction: PendingAction;
  onUpdate: (oldCode: string, card: { code: string; price: string; expiresAt: string }) => void;
  onRemove: (code: string) => void;
  onCopy: (code: string) => void;
}

function CardRow({ code: savedCode, card, pendingAction, onUpdate, onRemove, onCopy }: CardRowProps) {
  const [code, setCode] = useState(savedCode);
  const [price, setPrice] = useState(card.price);
  const [expiresAt, setExpiresAt] = useState(card.expiresAt ?? '');
  const isChanged = code.trim() !== savedCode || price !== String(card.price) || expiresAt !== (card.expiresAt ?? '');

  const undo = () => {
    setCode(savedCode);
    setPrice(card.price);
    setExpiresAt(card.expiresAt ?? '');
  };

  return (
    <tr>
      <td data-label="Code">
        <input
          className={`${styles.input} ${styles.mono}`}
          type="text"
          value={code}
          aria-label={`Gift code ${savedCode}`}
          onChange={(e) => setCode(e.target.value)}
        />
      </td>
      <td data-label="Price (€)">
        <input
          className={`${styles.input} ${styles.mono}`}
          type="number"
          value={price}
          aria-label={`Price for ${savedCode}`}
          onChange={(e) => setPrice(e.target.value)}
        />
      </td>
      <td data-label="Expiry & Time Left">
        <div className={styles.expiry}>
          <input
            className={`${styles.input} ${styles.mono}`}
            type="date"
            value={expiresAt}
            aria-label={`Expiry date for ${savedCode}`}
            onChange={(e) => setExpiresAt(e.target.value)}
          />
          <ExpiryInfo expiresAt={expiresAt} />
        </div>
      </td>
      <td data-label="Actions" className={styles.actionsCell}>
        <div className={styles.actions}>
          {isChanged && (
            <div className={styles.changeActions}>
              <button type="button" className={styles.textButton} disabled={pendingAction !== null} onClick={undo}>
                Undo
              </button>
              <ActionButton
                actionKey={`card-update-${savedCode}`}
                pendingAction={pendingAction}
                variant="outline"
                onClick={() => onUpdate(savedCode, { code, price, expiresAt })}
              >
                Save
              </ActionButton>
            </div>
          )}
          <button
            type="button"
            className={`${styles.button} ${styles.link}`}
            disabled={isExpired(card.expiresAt)}
            title={isExpired(card.expiresAt) ? 'This gift card has expired' : undefined}
            onClick={() => onCopy(savedCode)}
          >
            Copy Link
          </button>
          <ActionButton
            actionKey={`card-remove-${savedCode}`}
            pendingAction={pendingAction}
            variant="danger"
            onClick={() => onRemove(savedCode)}
          >
            Remove
          </ActionButton>
        </div>
      </td>
    </tr>
  );
}

interface NewCardRowProps {
  pendingAction: PendingAction;
  onAdd: (code: string, price: string) => Promise<boolean>;
}

function NewCardRow({ pendingAction, onAdd }: NewCardRowProps) {
  const [code, setCode] = useState('');
  const [price, setPrice] = useState('');

  const add = async () => {
    if (!(await onAdd(code, price))) return;
    setCode('');
    setPrice('');
  };

  return (
    <tr>
      <td data-label="Code">
        <input
          className={`${styles.input} ${styles.mono}`}
          type="text"
          value={code}
          placeholder="New code (e.g. 2640)"
          aria-label="New gift code"
          onChange={(e) => setCode(e.target.value)}
        />
      </td>
      <td data-label="Price (€)">
        <input
          className={`${styles.input} ${styles.mono}`}
          type="number"
          value={price}
          placeholder="60"
          aria-label="New gift card price"
          onChange={(e) => setPrice(e.target.value)}
        />
      </td>
      <td data-label="Expiry & Time Left">
        <span className={styles.hint}>Auto: 1 year (365 days left)</span>
      </td>
      <td data-label="Actions" className={styles.actionsCell}>
        <ActionButton actionKey="card-add" pendingAction={pendingAction} variant="primary" icon={<PlusIcon />} onClick={add}>
          Add Card
        </ActionButton>
      </td>
    </tr>
  );
}

function SketchThumbnail({ name, description }: { name: string; description?: string }) {
  const { data, isLoading } = useImage(name);

  return (
    <span
      className={styles.thumbnail}
      tabIndex={description ? 0 : undefined}
      aria-label={description}
      data-tooltip={description || undefined}
    >
      {data ? <img src={data} alt={description ?? ''} /> : isLoading && <Spinner variant="inline" />}
    </span>
  );
}

interface PageRowProps {
  page: Page;
  /** The page's number in the shown order (differs from `page.id` while a new order is unsaved). */
  number: string;
  canMoveUp: boolean;
  canMoveDown: boolean;
  /** Editing is locked while a new page order is unsaved. */
  isReordering: boolean;
  pendingAction: PendingAction;
  onMove: (direction: -1 | 1) => void;
  onEdit: (page: Page) => void;
  onRemove: (page: Page) => void;
}

function PageRow({ page, number, canMoveUp, canMoveDown, isReordering, pendingAction, onMove, onEdit, onRemove }: PageRowProps) {
  const isBusy = pendingAction !== null;

  return (
    <tr>
      <td data-label="Nr.">
        <div className={styles.pageOrder}>
          <span className={`${styles.mono} ${styles.pageNumber}`}>{number}</span>
          <div className={styles.moveButtons}>
            <button
              type="button"
              className={`${styles.moveButton} ${canMoveUp ? '' : styles.invisible}`}
              aria-label={`Move page ${number} up`}
              disabled={!canMoveUp || isBusy}
              onClick={() => onMove(-1)}
            >
              <ChevronUpIcon />
            </button>
            <button
              type="button"
              className={`${styles.moveButton} ${canMoveDown ? '' : styles.invisible}`}
              aria-label={`Move page ${number} down`}
              disabled={!canMoveDown || isBusy}
              onClick={() => onMove(1)}
            >
              <ChevronDownIcon />
            </button>
          </div>
        </div>
      </td>
      <td data-label="Page Name" className={styles.pageName}>{page.name}</td>
      <td data-label="Sketches">
        <div className={styles.thumbnails}>
          {page.imageNames.length
            ? page.imageNames.map((name) => (
              <SketchThumbnail key={name} name={name} description={page.imageDescriptions[name]} />
            ))
            : <span className={styles.hint}>No sketches</span>}
        </div>
      </td>
      <td data-label="Actions" className={styles.actionsCell}>
        <div className={styles.actions}>
          <button
            type="button"
            className={`${styles.button} ${styles.outline}`}
            disabled={isBusy || isReordering}
            title={isReordering ? 'Save or undo the new page order first' : undefined}
            onClick={() => onEdit(page)}
          >
            Edit
          </button>
          <ActionButton
            actionKey={`page-remove-${page.id}`}
            pendingAction={pendingAction}
            variant="danger"
            disabled={isReordering}
            onClick={() => onRemove(page)}
          >
            Remove
          </ActionButton>
        </div>
      </td>
    </tr>
  );
}

interface EditedPage extends Page {
  isNew: boolean;
  previousImageNames: string[];
  /** Data of images added in the editor that aren't uploaded yet, by image name. */
  newImages: Record<string, string>;
}

interface DialogImageProps {
  name: string;
  newImageData?: string;
  description: string;
  size: string;
  isAvailable: boolean;
  isSaving: boolean;
  onDescriptionChange: (name: string, description: string) => void;
  onSizeChange: (name: string, size: string) => void;
  onAvailabilityChange: (name: string, isAvailable: boolean) => void;
  onRemove: (name: string) => void;
}

function DialogImage({
  name, newImageData, description, size, isAvailable, isSaving, onDescriptionChange, onSizeChange, onAvailabilityChange, onRemove,
}: DialogImageProps) {
  const savedImage = useImage(name);
  const data = newImageData ?? savedImage.data;

  return (
    <div className={styles.dialogImage}>
      <div className={styles.dialogImagePreview}>
        {data ? <img src={data} alt={description || 'Sketch'} /> : savedImage.isLoading && <Spinner variant="inline" />}
        <button
          type="button"
          className={styles.removeImage}
          aria-label="Remove sketch"
          disabled={isSaving}
          onClick={() => onRemove(name)}
        >
          <CloseIcon />
        </button>
      </div>
      <input
        className={styles.input}
        type="text"
        value={description}
        placeholder="Sketch description"
        aria-label="Sketch description"
        disabled={isSaving}
        onChange={(e) => onDescriptionChange(name, e.target.value)}
      />
      <input
        className={styles.input}
        type="text"
        value={size}
        placeholder="Size, e.g. ~6 cm"
        aria-label="Sketch size"
        disabled={isSaving}
        onChange={(e) => onSizeChange(name, e.target.value)}
      />
      <select
        className={`${styles.input} ${isAvailable ? '' : styles.unavailable}`}
        value={isAvailable ? 'available' : 'unavailable'}
        aria-label="Sketch availability"
        disabled={isSaving}
        onChange={(e) => onAvailabilityChange(name, e.target.value === 'available')}
      >
        <option value="available">Available</option>
        <option value="unavailable">Not Available</option>
      </select>
    </div>
  );
}

interface PageDialogProps {
  page: EditedPage | null;
  pendingAction: PendingAction;
  onChange: (page: EditedPage) => void;
  onSave: () => void;
  onClose: () => void;
}

function PageDialog({ page, pendingAction, onChange, onSave, onClose }: PageDialogProps) {
  const isSaving = pendingAction !== null;

  const addImage = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const imageFile = input.files?.[0];
    if (!page || !imageFile || page.imageNames.length >= MAX_SKETCHES_PER_PAGE) return;

    const name = `${imageFile.name}_${getRandomId()}`;
    const imageData = await fileToDataURL(imageFile);
    onChange({
      ...page,
      imageNames: [...page.imageNames, name],
      newImages: { ...page.newImages, [name]: imageData },
    });
    input.value = '';
  };

  const removeImage = (imageName: string) => {
    if (!page) return;

    const newImages = { ...page.newImages };
    delete newImages[imageName];
    const imageDescriptions = { ...page.imageDescriptions };
    delete imageDescriptions[imageName];
    const imageSizes = { ...page.imageSizes };
    delete imageSizes[imageName];
    onChange({
      ...page,
      imageNames: page.imageNames.filter((name) => name !== imageName),
      newImages,
      imageDescriptions,
      imageSizes,
      unavailableImageNames: page.unavailableImageNames.filter((name) => name !== imageName),
    });
  };

  const changeDescription = (imageName: string, description: string) => {
    if (!page) return;
    onChange({ ...page, imageDescriptions: { ...page.imageDescriptions, [imageName]: description } });
  };

  const changeSize = (imageName: string, size: string) => {
    if (!page) return;
    onChange({ ...page, imageSizes: { ...page.imageSizes, [imageName]: size } });
  };

  const changeAvailability = (imageName: string, isAvailable: boolean) => {
    if (!page) return;
    const otherNames = page.unavailableImageNames.filter((name) => name !== imageName);
    onChange({ ...page, unavailableImageNames: isAvailable ? otherNames : [...otherNames, imageName] });
  };

  const canAddSketch = !!page && page.imageNames.length < MAX_SKETCHES_PER_PAGE;

  return (
    <div className={styles.dialogWrapper}>
      <dialog className={styles.dialog} open={!!page} aria-labelledby="page-dialog-title">
        <h3 id="page-dialog-title" className={styles.dialogTitle}>
          {page?.isNew ? 'New Page' : `Edit Page ${page?.id ?? ''}`}
        </h3>
        <label className={styles.field}>
          <span className={styles.fieldLabel}>Page name</span>
          <input
            className={styles.input}
            type="text"
            value={page?.name ?? ''}
            disabled={isSaving}
            onChange={(e) => page && onChange({ ...page, name: e.target.value })}
          />
        </label>
        <label className={styles.field}>
          <span className={styles.fieldLabel}>Page description</span>
          <input
            className={styles.input}
            type="text"
            value={page?.description ?? ''}
            disabled={isSaving}
            onChange={(e) => page && onChange({ ...page, description: e.target.value })}
          />
        </label>
        <div className={styles.field}>
          <span className={styles.fieldLabel}>Sketches (max {MAX_SKETCHES_PER_PAGE})</span>
          <div className={styles.dialogImages}>
            {page?.imageNames.map((name) => (
              <DialogImage
                key={name}
                name={name}
                newImageData={page.newImages[name]}
                description={page.imageDescriptions[name] ?? ''}
                size={page.imageSizes[name] ?? ''}
                isAvailable={!page.unavailableImageNames.includes(name)}
                isSaving={isSaving}
                onDescriptionChange={changeDescription}
                onSizeChange={changeSize}
                onAvailabilityChange={changeAvailability}
                onRemove={removeImage}
              />
            ))}
            {canAddSketch && (
              <label className={`${styles.addSketch} ${isSaving ? styles.disabled : ''}`}>
                <PlusIcon />
                <span>Add sketch</span>
                <input type="file" accept="image/*" disabled={isSaving} onChange={addImage} />
              </label>
            )}
          </div>
        </div>
        <div className={styles.dialogActions}>
          <button type="button" className={`${styles.button} ${styles.outline}`} disabled={isSaving} onClick={onClose}>
            Cancel
          </button>
          <ActionButton actionKey="page-save" pendingAction={pendingAction} variant="primary" onClick={onSave}>
            Save Page
          </ActionButton>
        </div>
      </dialog>
    </div>
  );
}

export default function AdminPage() {
  const router = useRouter();
  const [isAdmin, setIsAdmin] = useState(false);
  const { data: cards, isLoading: isLoadingCards, refresh: refreshCards } = useCards({ enabled: isAdmin });
  const { data: pages, isLoading: isLoadingPages, refresh: refreshPages } = usePages({ enabled: isAdmin });
  const [editedPage, setEditedPage] = useState<EditedPage | null>(null);
  const [pendingAction, setPendingAction] = useState<PendingAction>(null);
  const [status, setStatus] = useState<Status>({ message: 'Studio Data Synced' });
  // Pages in a new, not yet saved order; `null` when the order hasn't been touched.
  const [pageOrder, setPageOrder] = useState<Page[] | null>(null);
  const { loadImages, addImages } = useImageLoader();

  useEffect(() => {
    const pwd = new URLSearchParams(window.location.search).get('pwd');

    checkIsAdmin(pwd, { persist: true })
      .catch(() => false)
      .then((result) => {
        if (result) setIsAdmin(true);
        else router.replace(ROUTES.HOME);
      });
  }, [router]);

  // Thumbnails load in the background, page by page, after the table is shown.
  useEffect(() => {
    if (!pages?.length) return;

    let isCancelled = false;
    (async () => {
      for (const page of pages) {
        if (isCancelled) return;
        await loadImages(page.imageNames);
      }
    })();

    return () => {
      isCancelled = true;
    };
  }, [pages, loadImages]);

  const showError = (message: string) => setStatus({ message, isError: true });

  /** Runs a save action with a loader on its button; returns whether it succeeded. */
  const runAction = async (actionKey: string, action: () => Promise<void>, successMessage: string) => {
    if (pendingAction !== null) return false;

    setPendingAction(actionKey);
    try {
      await action();
      setStatus({ message: successMessage });
      return true;
    } catch {
      showError('Save failed, please try again');
      return false;
    } finally {
      setPendingAction(null);
    }
  };

  const toCardData = (price: string, expiresAt: string): CardData => (expiresAt ? { price, expiresAt } : { price });

  const updateCard = (oldCode: string, { code, price, expiresAt }: { code: string; price: string; expiresAt: string }) => {
    const newCode = code.trim();
    if (!newCode || !isNumber(price)) {
      showError('Enter a code and a numeric price');
      return;
    }

    return runAction(`card-update-${oldCode}`, async () => {
      const newCards = { ...cards };
      if (oldCode !== newCode) delete newCards[oldCode];
      newCards[newCode] = toCardData(price, expiresAt);

      await saveCards(newCards);
      await refreshCards();
    }, `Updated card #${newCode}`);
  };

  const removeExpiredCards = (expiredCodes: string[]) => runAction('cards-remove-expired', async () => {
    const newCards = { ...cards };
    expiredCodes.forEach((code) => delete newCards[code]);

    await saveCards(newCards);
    await refreshCards();
  }, `Removed ${plural(expiredCodes.length, 'expired card')}`);

  const removeCard = (code: string) => runAction(`card-remove-${code}`, async () => {
    const newCards = { ...cards };
    delete newCards[code];

    await saveCards(newCards);
    await refreshCards();
  }, `Removed card #${code}`);

  const copyCardLink = (code: string) => {
    navigator.clipboard.writeText(`${window.location.origin}${ROUTES.CARD}?code=${encodeURIComponent(code)}`)
      .then(() => setStatus({ message: `Copied link for #${code}` }))
      .catch(() => showError('Copy failed'));
  };

  const addCard = async (code: string, price: string) => {
    const newCode = code.trim();
    if (!newCode || !isNumber(price)) {
      showError('Enter a code and a numeric price');
      return false;
    }

    return runAction('card-add', async () => {
      await saveCards({ ...cards, [newCode]: toCardData(price, oneYearFromToday()) });
      await refreshCards();
    }, `Added card #${newCode}`);
  };

  const openPageDialog = (page?: Page) => {
    const nextId = String(Math.max(0, ...(pages ?? []).map(({ id }) => Number(id) || 0)) + 1);

    setEditedPage({
      isNew: !page,
      id: page?.id ?? nextId,
      name: page?.name ?? '',
      description: page?.description ?? '',
      imageNames: page?.imageNames ?? [],
      imageDescriptions: page?.imageDescriptions ?? {},
      imageSizes: page?.imageSizes ?? {},
      unavailableImageNames: page?.unavailableImageNames ?? [],
      previousImageNames: page?.imageNames ?? [],
      newImages: {},
    });
    if (page) loadImages(page.imageNames);
  };

  const saveEditedPage = () => {
    if (!editedPage) return;

    const { isNew, previousImageNames, newImages, ...page } = editedPage;
    return runAction('page-save', async () => {
      const imagesToUpload: PageImage[] = page.imageNames
        .filter((name) => newImages[name])
        .map((name) => ({ name, imageData: newImages[name] }));

      await savePage(page, imagesToUpload, previousImageNames);
      addImages(imagesToUpload);
      await refreshPages();
      setEditedPage(null);
    }, isNew ? `Added page "${page.name}"` : `Updated page ${page.id}`);
  };

  const savedPages = pages ?? [];
  const isOrderChanged = !!pageOrder && pageOrder.some((page, index) => page.id !== savedPages[index]?.id);
  const pageList = isOrderChanged ? pageOrder : savedPages;
  // Pages keep their set of numbers; a moved page takes the number of the position it moves to.
  const pageNumbers = savedPages.map(({ id }) => id);

  const movePage = (index: number, direction: -1 | 1) => {
    const newOrder = [...pageList];
    [newOrder[index], newOrder[index + direction]] = [newOrder[index + direction], newOrder[index]];
    setPageOrder(newOrder);
  };

  const savePageOrder = () => runAction('pages-save-order', async () => {
    await reorderPages(pageList);
    await refreshPages();
    setPageOrder(null);
  }, 'Saved page order');

  const deletePage = (page: Page) => runAction(`page-remove-${page.id}`, async () => {
    await removePage(page);
    await refreshPages();
  }, `Removed page ${page.id}`);

  if (!isAdmin || isLoadingCards || isLoadingPages) return <Spinner />;

  const cardEntries = Object.entries(cards ?? {});
  const expiredCodes = cardEntries.filter(([, card]) => isExpired(card.expiresAt)).map(([code]) => code);
  const activeCardCount = cardEntries.length - expiredCodes.length;

  return (
    <div className={styles.adminPage}>
      <div className={styles.pageHeader}>
        <div className={styles.titleGroup}>
          <h1 className={styles.title}>Admin Panel</h1>
          <p className={styles.subtitle}>Create, update, and remove gift card vouchers and sketchbook pages.</p>
        </div>
        <span className={`${styles.status} ${status.isError ? styles.statusError : ''}`} role="status" aria-live="polite">
          {status.message}
        </span>
      </div>

      <section className={styles.section} aria-labelledby="cards-heading">
        <div className={styles.sectionHeader}>
          <div className={styles.titleGroup}>
            <h2 id="cards-heading" className={styles.sectionTitle}>Gift Cards</h2>
            <p className={styles.subtitle}>Edit voucher codes, prices, or copy direct gift card links.</p>
          </div>
          <div className={styles.counts}>
            <span className={`${styles.mono} ${styles.count}`}>{plural(activeCardCount, 'active card')}</span>
            {expiredCodes.length > 0 && (
              <div className={styles.countsLine}>
                <span className={styles.countDivider} aria-hidden="true" />
                <span className={`${styles.mono} ${styles.count} ${styles.expired}`}>{expiredCodes.length} expired</span>
                <ActionButton
                  actionKey="cards-remove-expired"
                  pendingAction={pendingAction}
                  variant="danger"
                  onClick={() => removeExpiredCards(expiredCodes)}
                >
                  Remove expired
                </ActionButton>
              </div>
            )}
          </div>
        </div>
        <div className={styles.tableContainer}>
          <table className={`${styles.table} ${styles.cardsTable}`}>
            <thead>
              <tr>
                <th scope="col">Code</th>
                <th scope="col">Price (€)</th>
                <th scope="col">Expiry &amp; Time Left</th>
                <th scope="col" className={styles.actionsCell}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {cardEntries.map(([code, card]) => (
                <CardRow
                  key={`${code}-${card.price}-${card.expiresAt}`}
                  code={code}
                  card={card}
                  pendingAction={pendingAction}
                  onUpdate={updateCard}
                  onRemove={removeCard}
                  onCopy={copyCardLink}
                />
              ))}
            </tbody>
            <tfoot>
              <NewCardRow pendingAction={pendingAction} onAdd={addCard} />
            </tfoot>
          </table>
        </div>
      </section>

      <section className={styles.section} aria-labelledby="pages-heading">
        <div className={styles.sectionHeader}>
          <div className={styles.titleGroup}>
            <h2 id="pages-heading" className={styles.sectionTitle}>Sketchbook</h2>
            <p className={styles.subtitle}>Organize sketchbook pages and attached sketch illustrations.</p>
          </div>
          <div className={styles.counts}>
            <span className={`${styles.mono} ${styles.count}`}>{plural(pageList.length, 'page')}</span>
            {isOrderChanged && (
              <div className={`${styles.countsLine} ${styles.countsLineFirst}`}>
                <button
                  type="button"
                  className={styles.textButton}
                  disabled={pendingAction !== null}
                  onClick={() => setPageOrder(null)}
                >
                  Undo
                </button>
                <ActionButton actionKey="pages-save-order" pendingAction={pendingAction} variant="primary" onClick={savePageOrder}>
                  Save order
                </ActionButton>
                <span className={styles.countDivider} aria-hidden="true" />
              </div>
            )}
          </div>
        </div>
        <div className={styles.tableContainer}>
          <table className={`${styles.table} ${styles.pagesTable}`}>
            <thead>
              <tr>
                <th scope="col">Nr.</th>
                <th scope="col">Page Name</th>
                <th scope="col">Sketches</th>
                <th scope="col" className={styles.actionsCell}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {pageList.map((page, index) => (
                <PageRow
                  key={page.id}
                  page={page}
                  number={pageNumbers[index] ?? page.id}
                  canMoveUp={index > 0}
                  canMoveDown={index < pageList.length - 1}
                  isReordering={isOrderChanged}
                  pendingAction={pendingAction}
                  onMove={(direction) => movePage(index, direction)}
                  onEdit={openPageDialog}
                  onRemove={deletePage}
                />
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td className={`${styles.mono} ${styles.pageNumber} ${styles.hideStacked}`}>{pageList.length + 1}</td>
                <td colSpan={2} className={styles.hideStacked} />
                <td className={styles.actionsCell}>
                  <button
                    type="button"
                    className={`${styles.button} ${styles.primary}`}
                    disabled={pendingAction !== null || isOrderChanged}
                    title={isOrderChanged ? 'Save or undo the new page order first' : undefined}
                    onClick={() => openPageDialog()}
                  >
                    <span className={styles.buttonContent}>
                      <PlusIcon />
                      Add Page
                    </span>
                  </button>
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>

      <PageDialog
        page={editedPage}
        pendingAction={pendingAction}
        onChange={setEditedPage}
        onSave={saveEditedPage}
        onClose={() => setEditedPage(null)}
      />
    </div>
  );
}
