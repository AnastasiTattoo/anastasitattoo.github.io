import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  setDoc,
  deleteDoc,
  query,
  where,
  writeBatch,
} from 'firebase/firestore';
import type { Cards, Page, PageImage } from './types';

const PASSWORD_STORAGE = 'PASSWORD_STORAGE';
const CARDS_COLLECTION = 'CARDS_STORAGE';
const PAGES_COLLECTION = 'PAGES_STORAGE';
const IMAGES_COLLECTION = 'IMAGES_STORAGE';

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

const getDb = () => getFirestore(getApps().length ? getApp() : initializeApp(firebaseConfig));

let passwordPromise: Promise<string | null> | null = null;

export const getPassword = () => {
  passwordPromise ??= getDoc(doc(getDb(), PASSWORD_STORAGE, PASSWORD_STORAGE))
    .then((snapshot) => (snapshot.exists() ? (snapshot.data().password as string) : null));

  return passwordPromise;
};

export const getCards = async (): Promise<Cards> => {
  const snapshot = await getDoc(doc(getDb(), CARDS_COLLECTION, CARDS_COLLECTION));
  return snapshot.exists() ? (snapshot.data() as Cards) : {};
};

export const saveCards = (cards: Cards) => setDoc(doc(getDb(), CARDS_COLLECTION, CARDS_COLLECTION), cards);

const findImageDocs = async (name: string) => (
  await getDocs(query(collection(getDb(), IMAGES_COLLECTION), where('name', '==', name)))
).docs;

/** Loads the data URL of a single image; throws if the image doesn't exist. */
export const getImageData = async (name: string): Promise<string> => {
  const [imageDoc] = await findImageDocs(name);
  const imageData = imageDoc?.data().imageData;
  if (!imageData) throw new Error(`Image "${name}" not found`);
  return imageData;
};

const addImage = (image: PageImage) => addDoc(collection(getDb(), IMAGES_COLLECTION), image);

const removeImage = async (name: string) => {
  const imageDocs = await findImageDocs(name);
  await Promise.all(imageDocs.map((imageDoc) => deleteDoc(imageDoc.ref)));
};

/** Loads the page list only (names, descriptions and image names), without image data. */
export const getPages = async (): Promise<Page[]> => {
  const snapshot = await getDocs(collection(getDb(), PAGES_COLLECTION));

  const pages = snapshot.docs.map((pageDoc) => {
    const {
      id, name = '', description = '', imageNames = [], imageDescriptions = {}, imageSizes = {}, unavailableImageNames = [],
    } = pageDoc.data() as Partial<Page>;
    return { id: id ?? pageDoc.id, name, description, imageNames, imageDescriptions, imageSizes, unavailableImageNames };
  });

  return pages.sort((a, b) => Number(a.id) - Number(b.id));
};

/**
 * `newImages` are images added in the editor that need uploading; `previousImageNames` are the
 * image names the page had before editing, so images removed in the editor can be deleted.
 */
export const savePage = async (page: Page, newImages: PageImage[], previousImageNames: string[] = []) => {
  const removedImageNames = previousImageNames.filter((name) => !page.imageNames.includes(name));

  await Promise.all([
    ...newImages.map(addImage),
    ...removedImageNames.map(removeImage),
  ]);

  // Only keep non-empty descriptions and sizes, and availability, of sketches that are still on the page.
  const keepFilled = (values: Record<string, string>) => Object.fromEntries(
    page.imageNames
      .map((name) => [name, values[name]?.trim() ?? ''])
      .filter(([, value]) => value),
  );
  const imageDescriptions = keepFilled(page.imageDescriptions);
  const imageSizes = keepFilled(page.imageSizes);
  const unavailableImageNames = page.unavailableImageNames.filter((name) => page.imageNames.includes(name));

  await setDoc(doc(getDb(), PAGES_COLLECTION, page.id), { ...page, imageDescriptions, imageSizes, unavailableImageNames });
};

/**
 * Saves a new page order. Pages keep the same set of numbers (ids), reassigned in the given order,
 * so every page whose number changes is rewritten under its new document id in one atomic batch.
 */
export const reorderPages = async (orderedPages: Page[]) => {
  const ids = orderedPages.map(({ id }) => id).sort((a, b) => Number(a) - Number(b));
  const batch = writeBatch(getDb());

  orderedPages.forEach((page, index) => {
    const id = ids[index];
    if (page.id !== id) batch.set(doc(getDb(), PAGES_COLLECTION, id), { ...page, id });
  });

  await batch.commit();
};

export const removePage = async (page: Page) => {
  await Promise.all(page.imageNames.map(removeImage));
  await deleteDoc(doc(getDb(), PAGES_COLLECTION, page.id));
};
