'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { CARD_CODE_SAVE_NAME } from './constants';
import { isExpired } from './dates';
import { useCards } from '@/store/DataStore';

// Fired in this tab whenever the saved code changes; the `storage` event covers other tabs.
const CHANGE_EVENT = 'saved-gift-card-change';

export const getSavedCardCode = () => window.localStorage.getItem(CARD_CODE_SAVE_NAME);

export const saveCardCode = (code: string) => {
  if (getSavedCardCode() === code) return;
  window.localStorage.setItem(CARD_CODE_SAVE_NAME, code);
  window.dispatchEvent(new Event(CHANGE_EVENT));
};

export const clearSavedCardCode = () => {
  window.localStorage.removeItem(CARD_CODE_SAVE_NAME);
  window.dispatchEvent(new Event(CHANGE_EVENT));
};

const subscribe = (onChange: () => void) => {
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener('storage', onChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener('storage', onChange);
  };
};

/** The saved code; `undefined` before localStorage can be read (prerendering and hydration). */
export const useSavedCardCode = () => useSyncExternalStore<string | null | undefined>(subscribe, getSavedCardCode, () => undefined);

/**
 * The gift card this browser has opened, if it still exists and hasn't expired.
 * A saved code whose card has expired is removed from localStorage.
 */
export function useSavedGiftCard() {
  const code = useSavedCardCode();
  const { data: cards, isLoading } = useCards({ enabled: !!code });
  const card = code ? cards?.[code] : undefined;
  const isCardExpired = !!card && isExpired(card.expiresAt);

  useEffect(() => {
    if (isCardExpired) clearSavedCardCode();
  }, [isCardExpired]);

  return {
    code: code ?? null,
    card: card && !isCardExpired ? card : null,
    isLoading: code === undefined || (!!code && isLoading),
  };
}
