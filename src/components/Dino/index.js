import React from 'react';
import styles from './styles.module.css';

// A tiny pet that lives in the bottom-right corner of every page. Pure SVG + CSS
// animation (no JS, no timers), click-through, and it takes its colour from the
// site's daily accent. Friendly cousin of the usual docs-site dinosaur, with a
// terminal prompt on its belly.
export default function Dino() {
  return (
    <div className={styles.dino} aria-hidden="true">
      <div className={styles.hop}>
        <svg viewBox="0 0 120 100" className={styles.svg} focusable="false">
          <ellipse className={styles.shadow} cx="64" cy="97" rx="34" ry="3.6" />

          {/* tail */}
          <g className={styles.tail}>
            <path className={styles.skin} d="M88 54 Q113 54 115 33 Q111 63 86 76 Z" />
            <path className={styles.plate} d="M104 46 L112 36 L113 48 Z" />
          </g>

          {/* back plates */}
          <g className={styles.plates}>
            <path className={`${styles.plate} ${styles.p1}`} d="M46 28 L52 13 L61 27 Z" />
            <path className={`${styles.plate} ${styles.p2}`} d="M60 32 L68 16 L76 33 Z" />
            <path className={`${styles.plate} ${styles.p3}`} d="M76 40 L87 26 L92 44 Z" />
          </g>

          {/* legs (behind the body so they tuck in) */}
          <rect className={`${styles.leg} ${styles.legL}`} x="44" y="80" width="15" height="15" rx="7.5" />
          <rect className={`${styles.leg} ${styles.legR}`} x="70" y="80" width="15" height="15" rx="7.5" />

          <g className={styles.bob}>
            <ellipse className={styles.skin} cx="64" cy="66" rx="32" ry="24" />
            <ellipse className={styles.skin} cx="38" cy="46" rx="26" ry="23" />
            <ellipse className={styles.belly} cx="62" cy="74" rx="20" ry="14" />

            {/* terminal prompt belly: ">" and a blinking cursor */}
            <path
              className={styles.prompt}
              d="M58 70 L63.5 74 L58 78"
              fill="none"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <rect className={styles.cursor} x="67" y="77" width="7" height="2.6" rx="1.3" />

            {/* face */}
            <g className={styles.eyes}>
              <circle cx="28" cy="43" r="7" fill="#fff" />
              <circle cx="29.5" cy="44" r="4.2" fill="#1b1d23" />
              <circle cx="31" cy="42.2" r="1.5" fill="#fff" />
              <circle cx="47" cy="41" r="5.6" fill="#fff" />
              <circle cx="48.3" cy="42" r="3.4" fill="#1b1d23" />
              <circle cx="49.5" cy="40.5" r="1.2" fill="#fff" />
            </g>
            <ellipse cx="21" cy="56" rx="5" ry="3.2" fill="#ff8fa3" opacity="0.55" />
            <path
              d="M26 55 Q31 61 37 55"
              fill="none"
              stroke="#1b1d23"
              strokeWidth="1.9"
              strokeLinecap="round"
            />

            <ellipse className={styles.arm} cx="47" cy="68" rx="6.5" ry="4" />
          </g>

          {/* sparkles */}
          <path className={`${styles.spark} ${styles.s1}`} d="M12 24 l1.6 4 4 1.6 -4 1.6 -1.6 4 -1.6 -4 -4 -1.6 4 -1.6 z" />
          <path className={`${styles.spark} ${styles.s2}`} d="M100 14 l1.2 3 3 1.2 -3 1.2 -1.2 3 -1.2 -3 -3 -1.2 3 -1.2 z" />
        </svg>
      </div>
    </div>
  );
}
