'use client';

import { useEffect, useState, type ChangeEvent } from 'react';
import { useRouter } from 'next/navigation';
import Spinner from '@/components/Spinner/Spinner';
import { checkIsAdmin } from '@/lib/admin';
import { ROUTES } from '@/lib/constants';
import { removePage, saveCards, savePage } from '@/lib/db';
import fileToDataURL from '@/lib/fileToDataURL';
import getRandomId from '@/lib/getRandomId';
import type { Page, PageImage } from '@/lib/types';
import { useCards, useImage, useImageLoader, usePages } from '@/store/DataStore';
import styles from './page.module.scss';

const isNumber = (value: string) => value !== '' && !isNaN(Number(value));

/** Key of the save action currently running, or `null`. While set, all save buttons are disabled. */
type PendingAction = string | null;

interface ActionButtonProps {
  actionKey: string;
  pendingAction: PendingAction;
  className?: string;
  onClick: () => void;
  children: React.ReactNode;
}

function ActionButton({ actionKey, pendingAction, className = '', onClick, children }: ActionButtonProps) {
  const isLoading = pendingAction === actionKey;

  return (
    <button
      type="button"
      className={`${className} ${styles.actionButton}`}
      disabled={pendingAction !== null}
      aria-busy={isLoading}
      onClick={onClick}
    >
      <span className={isLoading ? styles.hiddenLabel : undefined}>{children}</span>
      {isLoading && (
        <span className={styles.buttonSpinner}>
          <Spinner variant="inline" />
        </span>
      )}
    </button>
  );
}

interface CardRowProps {
  code: string;
  price: string;
  pendingAction: PendingAction;
  onUpdate: (oldCode: string, code: string, price: string) => void;
  onRemove: (code: string) => void;
}

function CardRow({ code: savedCode, price: savedPrice, pendingAction, onUpdate, onRemove }: CardRowProps) {
  const [code, setCode] = useState(savedCode);
  const [price, setPrice] = useState(savedPrice);

  const copyLink = () => {
    if (!savedCode) return;
    navigator.clipboard.writeText(`${window.location.origin}${ROUTES.CARD}?code=${savedCode}`);
  };

  return (
    <div className={styles.row}>
      <input name={`card-code-${savedCode}`} className={styles.cell} value={code} type="number" onChange={(e) => setCode(e.target.value)} />
      <input name={`card-price-${savedCode}`} className={styles.cell} value={price} type="number" onChange={(e) => setPrice(e.target.value)} />
      <ActionButton actionKey={`card-update-${savedCode}`} pendingAction={pendingAction} onClick={() => onUpdate(savedCode, code, price)}>
        Update
      </ActionButton>
      <ActionButton
        actionKey={`card-remove-${savedCode}`}
        pendingAction={pendingAction}
        className={styles.removeButton}
        onClick={() => onRemove(savedCode)}
      >
        Remove
      </ActionButton>
      <button type="button" onClick={copyLink}>Copy Link</button>
    </div>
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
    <div className={styles.row}>
      <input name="card-code-new" className={styles.cell} value={code} type="number" onChange={(e) => setCode(e.target.value)} />
      <input name="card-price-new" className={styles.cell} value={price} type="number" onChange={(e) => setPrice(e.target.value)} />
      <ActionButton actionKey="card-add" pendingAction={pendingAction} className={styles.addButton} onClick={add}>
        Add
      </ActionButton>
    </div>
  );
}

interface EditedPage extends Page {
  previousImageNames: string[];
  /** Data of images added in the editor that aren't uploaded yet, by image name. */
  newImages: Record<string, string>;
}

interface DialogImageProps {
  name: string;
  newImageData?: string;
  isSaving: boolean;
  onRemove: (name: string) => void;
}

function DialogImage({ name, newImageData, isSaving, onRemove }: DialogImageProps) {
  const savedImage = useImage(name);
  const data = newImageData ?? savedImage.data;

  return (
    <div className={styles.dialogImageWrapper}>
      {data ? (
        <img src={data} alt={name} />
      ) : (
        <div className={styles.dialogImageSlot}>{savedImage.isLoading && <Spinner variant="inline" />}</div>
      )}
      <button type="button" className={styles.removeButton} disabled={isSaving} onClick={() => onRemove(name)}>x</button>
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
    if (!page || !imageFile) return;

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
    onChange({ ...page, imageNames: page.imageNames.filter((name) => name !== imageName), newImages });
  };

  return (
    <div className={styles.dialogWrapper}>
      <dialog className={styles.dialog} open={!!page}>
        <input
          name="page-name"
          type="text"
          value={page?.name ?? ''}
          disabled={isSaving}
          onChange={(e) => page && onChange({ ...page, name: e.target.value })}
        />
        <input
          name="page-description"
          type="text"
          value={page?.description ?? ''}
          disabled={isSaving}
          onChange={(e) => page && onChange({ ...page, description: e.target.value })}
        />
        <div className={styles.dialogImages}>
          {page?.imageNames.map((name) => (
            <DialogImage
              key={name}
              name={name}
              newImageData={page.newImages[name]}
              isSaving={isSaving}
              onRemove={removeImage}
            />
          ))}
        </div>
        <input name="page-image-input" type="file" accept="image/*" disabled={isSaving} onChange={addImage} />
        <ActionButton actionKey="page-save" pendingAction={pendingAction} onClick={onSave}>
          Save Page
        </ActionButton>
        <button type="button" disabled={isSaving} onClick={onClose}>Cancel</button>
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

  const runAction = async (actionKey: string, action: () => Promise<void>) => {
    if (pendingAction !== null) return;

    setPendingAction(actionKey);
    try {
      await action();
    } finally {
      setPendingAction(null);
    }
  };

  const updateCard = (oldCode: string, code: string, price: string) => {
    if (!code || !isNumber(price)) return;

    return runAction(`card-update-${oldCode}`, async () => {
      const newCards = { ...cards };
      if (oldCode !== code) delete newCards[oldCode];
      newCards[code] = { price };

      await saveCards(newCards);
      await refreshCards();
    });
  };

  const removeCard = (code: string) => runAction(`card-remove-${code}`, async () => {
    const newCards = { ...cards };
    delete newCards[code];

    await saveCards(newCards);
    await refreshCards();
  });

  const addCard = async (code: string, price: string) => {
    if (!isNumber(code) || !isNumber(price)) return false;

    let isAdded = false;
    await runAction('card-add', async () => {
      await saveCards({ ...cards, [code]: { price } });
      await refreshCards();
      isAdded = true;
    });
    return isAdded;
  };

  const openPageDialog = (page?: Page) => {
    const nextId = String(Math.max(0, ...(pages ?? []).map(({ id }) => Number(id) || 0)) + 1);

    setEditedPage({
      id: page?.id ?? nextId,
      name: page?.name ?? '',
      description: page?.description ?? '',
      imageNames: page?.imageNames ?? [],
      previousImageNames: page?.imageNames ?? [],
      newImages: {},
    });
    if (page) loadImages(page.imageNames);
  };

  const saveEditedPage = () => {
    if (!editedPage) return;

    return runAction('page-save', async () => {
      const { previousImageNames, newImages, ...page } = editedPage;
      const imagesToUpload: PageImage[] = page.imageNames
        .filter((name) => newImages[name])
        .map((name) => ({ name, imageData: newImages[name] }));

      await savePage(page, imagesToUpload, previousImageNames);
      addImages(imagesToUpload);
      await refreshPages();
      setEditedPage(null);
    });
  };

  const deletePage = (page: Page) => runAction(`page-remove-${page.id}`, async () => {
    await removePage(page);
    await refreshPages();
  });

  if (!isAdmin || isLoadingCards || isLoadingPages) return <Spinner />;

  return (
    <div className={styles.adminPage}>
      <h1>Admin Panel</h1>
      <h2>Cards</h2>
      <div className={styles.table}>
        <div className={`${styles.row} ${styles.headerRow}`}>
          <div className={styles.cell}>Code</div>
          <div className={styles.cell}>Price</div>
        </div>
        {Object.entries(cards ?? {}).map(([code, { price }]) => (
          <CardRow
            key={`${code}-${price}`}
            code={code}
            price={price}
            pendingAction={pendingAction}
            onUpdate={updateCard}
            onRemove={removeCard}
          />
        ))}
        <NewCardRow pendingAction={pendingAction} onAdd={addCard} />
      </div>
      <h2>Pages</h2>
      <div className={styles.table}>
        <div className={`${styles.row} ${styles.headerRow}`}>
          <div className={styles.numberCell}>Nr.</div>
          <div className={styles.cell}>Name</div>
        </div>
        {(pages ?? []).map((page) => (
          <div key={page.id} className={styles.row}>
            <p className={styles.pageNumber}>{page.id}</p>
            <i className={styles.pageName}>{page.name}</i>
            <button type="button" disabled={pendingAction !== null} onClick={() => openPageDialog(page)}>Update</button>
            <ActionButton
              actionKey={`page-remove-${page.id}`}
              pendingAction={pendingAction}
              className={styles.removeButton}
              onClick={() => deletePage(page)}
            >
              Remove
            </ActionButton>
          </div>
        ))}
        <div className={styles.row}>
          <button type="button" className={styles.addButton} disabled={pendingAction !== null} onClick={() => openPageDialog()}>
            Add
          </button>
        </div>
      </div>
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
