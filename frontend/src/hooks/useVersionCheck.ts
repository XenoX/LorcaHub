import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';

const CLIENT_BUILD_ID = __APP_BUILD_ID__;
const CHECK_INTERVAL_MS = 5 * 60 * 1000;
const CHECK_COOLDOWN_MS = 60 * 1000;
// En dessous de cette durée en arrière-plan (ex: copier un texte dans une autre app),
// on ne recharge pas automatiquement pour ne pas perdre une saisie en cours
const MIN_HIDDEN_FOR_RELOAD_MS = 10 * 60 * 1000;
const RELOAD_GUARD_KEY = '__lorcahub_version_reload';

let mismatchDetected = false;
let lastCheckAt = 0;

/**
 * Compare le build embarqué dans le bundle avec /version.json (généré à chaque build).
 * Le service worker n'aide pas ici : sans précache, sw-v2.js est identique d'un déploiement
 * à l'autre, donc il ne signale jamais de mise à jour.
 */
async function fetchVersionMismatch(force = false): Promise<boolean> {
  if (CLIENT_BUILD_ID === 'dev' || mismatchDetected) return mismatchDetected;
  if (!force && Date.now() - lastCheckAt < CHECK_COOLDOWN_MS) return false;
  lastCheckAt = Date.now();

  try {
    const res = await fetch(`/version.json?t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) return false;
    const data: { buildId?: string } = await res.json();
    if (data.buildId && data.buildId !== CLIENT_BUILD_ID) {
      console.warn(`[version] New build detected: client=${CLIENT_BUILD_ID} server=${data.buildId}`);
      mismatchDetected = true;
    }
  } catch {
    // hors ligne ou erreur réseau : on réessaiera plus tard
  }
  return mismatchDetected;
}

function reloadOnce(): void {
  // Évite une boucle de rechargement si un cache intermédiaire sert encore l'ancien index.html
  if (sessionStorage.getItem(RELOAD_GUARD_KEY) === CLIENT_BUILD_ID) return;
  sessionStorage.setItem(RELOAD_GUARD_KEY, CLIENT_BUILD_ID);
  window.location.reload();
}

/**
 * Détecte un nouveau déploiement et recharge l'app aux moments sûrs :
 * - au retour sur l'app après un long passage en arrière-plan (PWA, onglet, restauration bfcache iOS)
 * - à la prochaine navigation interne (la page courante est quittée de toute façon)
 * Retourne true quand une nouvelle version est disponible, pour afficher le bandeau.
 */
export function useVersionCheck(): boolean {
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const location = useLocation();
  const isFirstLocation = useRef(true);

  useEffect(() => {
    if (CLIENT_BUILD_ID === 'dev') return;

    const check = (reloadIfStale: boolean, force = false) => {
      fetchVersionMismatch(force).then((stale) => {
        if (!stale) return;
        if (reloadIfStale) reloadOnce();
        setUpdateAvailable(true);
      });
    };

    let hiddenAt: number | null = null;
    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        hiddenAt = Date.now();
        return;
      }
      const longAbsence = hiddenAt !== null && Date.now() - hiddenAt >= MIN_HIDDEN_FOR_RELOAD_MS;
      hiddenAt = null;
      check(longAbsence);
    };
    const onPageShow = (e: PageTransitionEvent) => {
      if (e.persisted) check(true, true);
    };
    const onOnline = () => check(false);

    check(false, true);
    const interval = setInterval(() => check(false), CHECK_INTERVAL_MS);
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('pageshow', onPageShow);
    window.addEventListener('online', onOnline);

    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('pageshow', onPageShow);
      window.removeEventListener('online', onOnline);
    };
  }, []);

  useEffect(() => {
    if (isFirstLocation.current) {
      isFirstLocation.current = false;
      return;
    }
    if (mismatchDetected) reloadOnce();
  }, [location.pathname]);

  return updateAvailable;
}
