'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef } from 'react';
import { getCards, getImageData, getPages } from '@/lib/db';
import type { Cards, Page, PageImage } from '@/lib/types';

type Status = 'idle' | 'loading' | 'success' | 'error';

interface Resource<T> {
  data: T | null;
  status: Status;
}

interface ImageEntry {
  data: string | null;
  status: Exclude<Status, 'idle'>;
}

interface ResourcesState {
  cards: Resource<Cards>;
  pages: Resource<Page[]>;
}

interface State extends ResourcesState {
  /** Image data by image name. Names are unique and images never change, so entries are cached for the whole visit. */
  images: Record<string, ImageEntry>;
}

type ResourceKey = keyof ResourcesState;

type Action =
  | { type: 'start'; key: ResourceKey }
  | { type: 'success'; key: ResourceKey; data: State[ResourceKey]['data'] }
  | { type: 'error'; key: ResourceKey }
  | { type: 'imageStart'; name: string }
  | { type: 'imageSuccess'; images: PageImage[] }
  | { type: 'imageError'; name: string };

const initialState: State = {
  cards: { data: null, status: 'idle' },
  pages: { data: null, status: 'idle' },
  images: {},
};

const fetchers: { [K in ResourceKey]: () => Promise<NonNullable<ResourcesState[K]['data']>> } = {
  cards: getCards,
  pages: getPages,
};

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'imageStart':
      return { ...state, images: { ...state.images, [action.name]: { data: null, status: 'loading' } } };
    case 'imageSuccess': {
      const images = { ...state.images };
      action.images.forEach(({ name, imageData }) => {
        images[name] = { data: imageData, status: 'success' };
      });
      return { ...state, images };
    }
    case 'imageError':
      return { ...state, images: { ...state.images, [action.name]: { data: null, status: 'error' } } };
  }

  const resource = state[action.key];

  switch (action.type) {
    case 'start':
      return { ...state, [action.key]: { ...resource, status: 'loading' } };
    case 'success': {
      // Keeping the old reference when nothing changed avoids re-rendering (e.g. resetting the book) on background refreshes.
      const isUnchanged = JSON.stringify(resource.data) === JSON.stringify(action.data);
      return { ...state, [action.key]: { data: isUnchanged ? resource.data : action.data, status: 'success' } };
    }
    case 'error':
      return { ...state, [action.key]: { ...resource, status: 'error' } };
  }
}

interface DataStoreValue {
  state: State;
  refresh: (key: ResourceKey) => Promise<void>;
  /** Loads the given images (skipping ones already loaded or loading); never rejects. */
  loadImages: (names: string[]) => Promise<void>;
  /** Puts already known images (e.g. just uploaded in Admin) into the cache. */
  addImages: (images: PageImage[]) => void;
}

const DataStoreContext = createContext<DataStoreValue | null>(null);

export function DataStoreProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState);
  const latestRequestIds = useRef<Record<ResourceKey, number>>({ cards: 0, pages: 0 });

  const refresh = useCallback(async (key: ResourceKey) => {
    const requestId = ++latestRequestIds.current[key];
    dispatch({ type: 'start', key });

    try {
      const data = await fetchers[key]();
      // Only the newest request may update the store, so a slow older response can't overwrite fresher data.
      if (requestId === latestRequestIds.current[key]) dispatch({ type: 'success', key, data });
    } catch {
      if (requestId === latestRequestIds.current[key]) dispatch({ type: 'error', key });
    }
  }, []);

  const imageRequests = useRef(new Map<string, Promise<void>>());

  const loadImage = useCallback((name: string) => {
    const existingRequest = imageRequests.current.get(name);
    if (existingRequest) return existingRequest;

    dispatch({ type: 'imageStart', name });
    const request = getImageData(name)
      .then((imageData) => dispatch({ type: 'imageSuccess', images: [{ name, imageData }] }))
      .catch(() => {
        dispatch({ type: 'imageError', name });
        // Forget failed requests so the image is retried the next time it's needed.
        imageRequests.current.delete(name);
      });

    imageRequests.current.set(name, request);
    return request;
  }, []);

  const loadImages = useCallback(async (names: string[]) => {
    await Promise.all(names.map(loadImage));
  }, [loadImage]);

  const addImages = useCallback((images: PageImage[]) => {
    if (!images.length) return;

    images.forEach(({ name }) => imageRequests.current.set(name, Promise.resolve()));
    dispatch({ type: 'imageSuccess', images });
  }, []);

  const value = useMemo(() => ({ state, refresh, loadImages, addImages }), [state, refresh, loadImages, addImages]);

  return <DataStoreContext.Provider value={value}>{children}</DataStoreContext.Provider>;
}

const useDataStore = () => {
  const store = useContext(DataStoreContext);
  if (!store) throw new Error('useDataStore must be used within DataStoreProvider');
  return store;
};

/**
 * Returns cached data immediately (if any) and refreshes it in the background on mount.
 * `isLoading` is only true while there is no data yet; failed loads resolve to `data: null`.
 */
function useResource<K extends ResourceKey>(key: K, { enabled = true } = {}) {
  const { state, refresh } = useDataStore();
  const { data, status } = state[key];

  useEffect(() => {
    if (enabled) refresh(key);
  }, [enabled, key, refresh]);

  return {
    data: data as ResourcesState[K]['data'],
    isLoading: data === null && status !== 'error',
    refresh: useCallback(() => refresh(key), [key, refresh]),
  };
}

export const useCards = (options?: { enabled?: boolean }) => useResource('cards', options);
export const usePages = (options?: { enabled?: boolean }) => useResource('pages', options);

/** Returns the cached state of one image; `isLoading` is true until it has loaded or failed. */
export const useImage = (name: string) => {
  const entry = useDataStore().state.images[name];
  return { data: entry?.data ?? null, isLoading: entry?.status !== 'error' && !entry?.data };
};

export const useImageLoader = () => {
  const { loadImages, addImages } = useDataStore();
  return { loadImages, addImages };
};
