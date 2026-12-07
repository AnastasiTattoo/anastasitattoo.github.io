'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { checkIsAdmin } from './admin';

/** Re-checked on every navigation, since visiting `/admin?pwd=…` can grant admin access. */
export default function useIsAdmin() {
  const pathname = usePathname();
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    const pwd = new URLSearchParams(window.location.search).get('pwd');
    checkIsAdmin(pwd).then(setIsAdmin).catch(() => setIsAdmin(false));
  }, [pathname]);

  return isAdmin;
}
