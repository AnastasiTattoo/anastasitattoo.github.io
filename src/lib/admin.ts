import { ADMIN_SAVE_NAME } from './constants';
import { getPassword } from './db';

/** When `persist` is true, a correct `pwd` is remembered for the browser session. */
export const checkIsAdmin = async (pwd?: string | null, { persist = false } = {}) => {
  const correctPassword = await getPassword();
  if (!correctPassword) return false;

  if (!!pwd && pwd === correctPassword) {
    if (persist) window.sessionStorage.setItem(ADMIN_SAVE_NAME, pwd);
    return true;
  }

  return window.sessionStorage.getItem(ADMIN_SAVE_NAME) === correctPassword;
};
