import React, {useEffect, useRef} from 'react';
import clsx from 'clsx';
import {STONES} from './stones';
import {buildStone} from './mesh';
import {draw, castLength, VIEW} from './scene';
import {createLayer, SHADERS} from './gl';
import {play, hush} from './sound';
import styles from './styles.module.css';

// A floating 3D element stone that follows the daily accent colour: nature (green),
// sun (orange), water (blue) and shadow (violet). It turns slowly in place; click (or press
// Enter on) it and it whirls round and releases its element, with a sound to match.

const BY_ACCENT = {orange: 'sun', blue: 'water', violet: 'shadow'};
const IDLE_SPEED = 0.5; // radians per second
const IMPULSE = 24; // extra speed a click adds, about two quick turns before it settles
const DRAG = 2.1;

export default function ElementStone({className}) {
  const canvasRef = useRef(null);
  const layerRef = useRef(null);
  const castRef = useRef(() => {});

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;
    const root = document.documentElement;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const built = new Map();
    let stone;
    let dark;
    let yaw = -0.45;
    let boost = 0;
    let castAt = null;
    let last = null;
    let frame = 0;
    let timer = 0;
    let visible = true;
    let layer; // WebGL: undefined until first needed, null if unavailable
    let layerShown = false;

    const readPage = () => {
      const key = BY_ACCENT[root.getAttribute('data-accent')] || 'nature';
      stone = STONES.find((s) => s.key === key);
      dark = root.getAttribute('data-theme') === 'dark';
      if (!built.has(key)) built.set(key, {solid: buildStone(key, stone.glyph), particle: new Path2D(stone.particle)});
    };

    const render = (now) => {
      const side = Math.round(canvas.clientWidth * Math.min(2, window.devicePixelRatio || 1));
      if (!side) return;
      if (canvas.width !== side) {
        canvas.width = side;
        canvas.height = side;
      }
      ctx.setTransform(side / VIEW, 0, 0, side / VIEW, side / 2, side / 2);
      const {solid, particle} = built.get(stone.key);
      const still = motion.matches;
      let cast = castAt === null ? null : (now - castAt) / 1000;
      const shader = cast !== null && !!layer && layer.ready(stone.key);
      if (cast !== null && cast >= castLength(stone.key, shader)) {
        castAt = null;
        cast = null;
      }
      const flow = draw(ctx, stone, solid, particle, {time: still ? 0 : now / 1000, yaw: still ? -0.45 : yaw, cast, dark, still, shader});
      if (flow) {
        layer.draw(stone.key, canvas, {view: VIEW, night: dark ? 1 : 0, ...flow});
        layerShown = true;
      } else if (layerShown) {
        layer.clear();
        layerShown = false;
      }
    };

    const tick = (now) => {
      frame = 0;
      const dt = last === null ? 0 : Math.min(0.05, (now - last) / 1000);
      last = now;
      yaw = (yaw + (IDLE_SPEED + boost) * dt) % (Math.PI * 2);
      boost *= Math.exp(-DRAG * dt);
      render(now);
      schedule();
    };
    // animate only while on screen; with reduced motion, draw single still frames
    function schedule() {
      if (!frame && visible && !motion.matches) frame = requestAnimationFrame(tick);
    }
    const refresh = () => {
      readPage();
      render(performance.now());
      schedule();
    };

    castRef.current = () => {
      castAt = performance.now();
      if (!motion.matches && SHADERS[stone.key] && layer === undefined) layer = createLayer(layerRef.current);
      play(stone.key, castLength(stone.key, !motion.matches && !!layer && layer.ready(stone.key)));
      if (motion.matches) {
        render(castAt);
        clearTimeout(timer);
        timer = setTimeout(refresh, castLength(stone.key) * 1000 + 50);
      } else {
        boost = Math.min(boost + IMPULSE, IMPULSE * 1.4);
        schedule();
      }
    };

    const page = new MutationObserver(refresh);
    page.observe(root, {attributes: true, attributeFilter: ['data-accent', 'data-theme']});
    const size = new ResizeObserver(refresh);
    size.observe(canvas);
    const sight = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) {
        last = null;
        refresh();
      } else if (frame) {
        cancelAnimationFrame(frame);
        frame = 0;
      }
    });
    sight.observe(canvas);
    motion.addEventListener?.('change', refresh);
    refresh();

    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      hush();
      page.disconnect();
      size.disconnect();
      sight.disconnect();
      motion.removeEventListener?.('change', refresh);
    };
  }, []);

  return (
    <button type="button" className={clsx(styles.wrap, className)} onClick={() => castRef.current()} aria-label="Release the element stone's power" title="Click me">
      <canvas ref={canvasRef} className={styles.stage} aria-hidden="true" />
      <canvas ref={layerRef} className={styles.stage} aria-hidden="true" />
    </button>
  );
}
