import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { gsap } from 'gsap';
import type { Shirt } from '../auth/api';
import { reducedMotion, smallOrTouch, store } from '../shell/env';
import { haze, measure, type Geo, type View } from './vault-layout';
import { shirtName } from './shirt-name';

/* Two ways to look at the collection (after Gucci Vault's room-to-grid switch, chosen by Rodion):
   - the room: the shirts hang in the air at different depths over a lit grid floor; the room turns a little after
     the cursor and the shirts drift; the nearest one comes forward under the pointer or keyboard focus;
   - the grid: the same shirts fly into a tidy row with their names under them.
   The switch at the bottom flies every shirt from one place to the other (one GSAP timeline; transform and opacity
   only). Both layouts are computed in pixels (vault-layout.ts), so a resize simply puts everything where it belongs. Reduced
   motion: no drift, no turning, the switch is instant. The shirts are buttons in the same order in both views. */

const VIEW_KEY = 'rt_shirts_view';

export function Vault({ items, onOpen }: { items: Shirt[]; onOpen: (i: number) => void }) {
  const { t, i18n } = useTranslation();
  const stage = useRef<HTMLDivElement>(null);
  const cam = useRef<HTMLDivElement>(null);
  const floor = useRef<HTMLDivElement>(null);
  const geo = useRef<Geo | null>(null);
  const [view, setView] = useState<View>(() => (store.get(VIEW_KEY) === 'grid' ? 'grid' : 'room'));
  const shown = useRef<View>(view); // the layout the shirts are in now (or flying to)
  const entered = useRef(false);
  const n = items.length;

  const cards = () => [...(stage.current?.querySelectorAll<HTMLElement>('.vcard') ?? [])];

  /** Put everything where `v` wants it, at once. */
  const place = useCallback((v: View) => {
    const s = stage.current;
    const g = geo.current;
    if (!s || !g) return;
    s.style.height = `${v === 'room' ? g.roomH : g.gridH}px`;
    s.style.setProperty('--cw', `${g.cw}px`);
    s.style.setProperty('--ch', `${g.ch}px`);
    s.style.setProperty('--rh', `${g.roomH}px`);
    s.style.perspectiveOrigin = `50% ${g.roomH * 0.42}px`;
    cards().forEach((c, i) => {
      const p = (v === 'room' ? g.room : g.grid)[i];
      if (!p) return;
      gsap.set(c, p);
      gsap.set(c.querySelector('.vhaze'), { opacity: v === 'room' ? haze(p.z) : 0 });
      gsap.set(c.querySelector('.vcap'), { opacity: v === 'room' ? 0 : 1, y: 0 });
    });
    gsap.set(floor.current, { opacity: v === 'room' ? 1 : 0 });
    if (v === 'grid') gsap.set(cam.current, { rotationY: 0, rotationX: 0 });
  }, []);

  // layout: now and on every resize
  useLayoutEffect(() => {
    const s = stage.current;
    if (!s) return;
    const fit = () => {
      geo.current = measure(s.clientWidth, n);
      place(shown.current);
    };
    fit();
    const ro = new ResizeObserver(() => {
      if (geo.current && Math.abs(geo.current.w - s.clientWidth) < 1) return;
      fit();
    });
    ro.observe(s);
    window.addEventListener('resize', fit);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', fit);
    };
  }, [n, place]);

  // the first look: the shirts come out of the depth of the room, one after another
  useEffect(() => {
    const g = geo.current;
    if (entered.current || !g || !n || reducedMotion()) return;
    entered.current = true;
    const list = cards();
    const poses = shown.current === 'room' ? g.room : g.grid;
    const tl = gsap.timeline({ delay: 0.25 });
    list.forEach((c, i) => {
      const p = poses[i];
      if (!p) return;
      tl.from(
        c,
        { z: p.z - 2200, y: p.y - 60, rotationY: p.rotationY * 3, opacity: 0, duration: 1.6, ease: 'expo.out' },
        i * 0.11,
      );
    });
    tl.from(floor.current, { opacity: 0, duration: 1.4, ease: 'power2.out' }, 0);
    return () => {
      tl.progress(1).kill();
    };
  }, [n]);

  // the room turns a little after the cursor (desktops, room view)
  useEffect(() => {
    const s = stage.current;
    const c = cam.current;
    if (!s || !c || view !== 'room' || smallOrTouch() || reducedMotion()) return;
    const ry = gsap.quickTo(c, 'rotationY', { duration: 1.4, ease: 'power3.out' });
    const rx = gsap.quickTo(c, 'rotationX', { duration: 1.4, ease: 'power3.out' });
    const move = (e: globalThis.PointerEvent) => {
      const r = s.getBoundingClientRect();
      ry(((e.clientX - r.left) / r.width - 0.5) * 9);
      rx(-((e.clientY - r.top) / r.height - 0.5) * 4);
    };
    const leave = () => {
      ry(0);
      rx(0);
    };
    s.addEventListener('pointermove', move);
    s.addEventListener('pointerleave', leave);
    return () => {
      s.removeEventListener('pointermove', move);
      s.removeEventListener('pointerleave', leave);
    };
  }, [view]);

  /** Room ⇄ grid: every shirt flies from one layout to the other. */
  const switchTo = (v: View) => {
    if (v === view) return;
    setView(v);
    store.set(VIEW_KEY, v);
    const s = stage.current;
    const g = geo.current;
    shown.current = v;
    if (!s || !g || reducedMotion()) {
      place(v);
      return;
    }
    gsap.killTweensOf([...cards(), floor.current, cam.current]);
    const list = cards();
    const toGrid = v === 'grid';
    const to = toGrid ? g.grid : g.room;
    const height = toGrid ? g.gridH : g.roomH;
    const tl = gsap.timeline({ defaults: { ease: 'expo.inOut' } });
    // a taller stage first, a shorter one after the flight, so nothing jumps under the flying shirts
    if (height > s.offsetHeight) s.style.height = `${height}px`;
    tl.to(cam.current, { rotationY: 0, rotationX: 0, duration: 0.9, ease: 'power3.inOut' }, 0);
    tl.to(
      floor.current,
      { opacity: toGrid ? 0 : 1, duration: toGrid ? 0.6 : 1.1, ease: 'power2.inOut' },
      toGrid ? 0 : 0.3,
    );
    list.forEach((c, i) => {
      const p = to[i];
      if (!p) return;
      const k = toGrid ? i : n - 1 - i;
      const at = 0.05 + k * 0.06;
      tl.to(c.querySelector('.vcap'), { opacity: 0, duration: 0.25, ease: 'power1.out' }, 0);
      tl.to(c, { ...p, duration: 1.25 }, at);
      // half way the shirt turns its back a little, like a card being dealt
      tl.to(c.querySelector('.vimg'), { rotationX: toGrid ? -14 : 14, duration: 0.62, ease: 'sine.in' }, at);
      tl.to(c.querySelector('.vimg'), { rotationX: 0, duration: 0.62, ease: 'sine.out' }, at + 0.62);
      tl.to(c.querySelector('.vhaze'), { opacity: toGrid ? 0 : haze(p.z), duration: 1.1 }, at);
      if (toGrid)
        tl.fromTo(
          c.querySelector('.vcap'),
          { opacity: 0, y: 14 },
          { opacity: 1, y: 0, duration: 0.6, ease: 'power3.out' },
          at + 1.05,
        );
    });
    tl.add(() => {
      s.style.height = `${height}px`;
    });
  };

  const lang = i18n.language;
  const name = (s: Shirt, i: number) => shirtName(s, i, n, lang, t);

  return (
    <div className={`vault is-${view}`}>
      <div className="vstage" ref={stage}>
        <div className="vcam" ref={cam}>
          <div className="vfloor" ref={floor} aria-hidden="true" />
          <ul className="vlist" aria-label={t('shirts.listLabel')}>
            {items.map((s, i) => (
              <li key={s.src} className="vcard" style={{ zIndex: n - i }}>
                <button
                  type="button"
                  className="vbtn"
                  onClick={() => onOpen(i)}
                  aria-label={t('shirts.open', { name: name(s, i) })}
                >
                  <span className="vbob" style={{ animationDelay: `${-i * 1.7}s` }}>
                    <span className="vlift">
                      <span className="vimg">
                        <img
                          src={s.src}
                          alt=""
                          width={s.w ?? undefined}
                          height={s.h ?? undefined}
                          loading={i < 6 ? 'eager' : 'lazy'}
                          decoding="async"
                          draggable={false}
                        />
                        <span className="vhaze" />
                      </span>
                      <span className="vcap" aria-hidden="true">
                        <b>{String(i + 1).padStart(2, '0')}</b>
                        <span>{s.title?.[lang] ?? s.title?.en ?? ''}</span>
                      </span>
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
      {n > 0 && (
        <div className="vswitch" role="group" aria-label={t('shirts.view.label')}>
          <button type="button" aria-pressed={view === 'room'} onClick={() => switchTo('room')}>
            {t('shirts.view.room')}
          </button>
          <span className="vdot" aria-hidden="true" />
          <button type="button" aria-pressed={view === 'grid'} onClick={() => switchTo('grid')}>
            {t('shirts.view.grid')}
          </button>
        </div>
      )}
    </div>
  );
}
