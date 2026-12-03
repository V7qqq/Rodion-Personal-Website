/* "Replay intro" lives in the shared footer, the intro lives on Home: a tiny event channel between them. */
const bus = typeof EventTarget === 'function' ? new EventTarget() : null;

export const requestIntroReplay = () => bus?.dispatchEvent(new Event('replay'));

export function onIntroReplay(cb: () => void): () => void {
  bus?.addEventListener('replay', cb);
  return () => bus?.removeEventListener('replay', cb);
}
