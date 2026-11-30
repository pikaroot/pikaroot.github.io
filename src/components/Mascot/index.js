import React from 'react';
import styles from './styles.module.css';

// A little VTuber-style chibi that peeks up from the bottom-right corner of every page:
// idle "model" motion (breathing, head tilt, swaying twin tails, blinking, antenna hair)
// and a wave + "hi~" every few seconds. Pure SVG + CSS animation: no JS, no timers,
// click-through, and the hair takes the site's daily accent colour.
export default function Mascot() {
  return (
    <div className={styles.mascot} aria-hidden="true">
      <svg viewBox="0 0 120 125" className={styles.svg} focusable="false">
        <g className={styles.bob}>
          {/* twin tails (behind everything) */}
          <g className={`${styles.tail} ${styles.tailL}`}>
            <path className={styles.hair} d="M33 42 C9 48 4 82 15 106 C21 91 30 82 37 66 Z" />
            <path className={styles.hairHi} d="M26 56 C20 68 17 80 18 92" />
          </g>
          <g className={`${styles.tail} ${styles.tailR}`}>
            <path className={styles.hair} d="M87 42 C111 48 116 82 105 106 C99 91 90 82 83 66 Z" />
            <path className={styles.hairHi} d="M94 56 C100 68 103 80 102 92" />
          </g>

          {/* neck + hoodie */}
          <rect className={styles.skin} x="52" y="78" width="16" height="16" rx="5" />
          <path
            className={styles.hoodie}
            d="M12 125 C12 99 32 88 60 88 C88 88 108 99 108 125 Z"
          />
          <path className={styles.trim} d="M45 90 L60 106 L75 90" fill="none" />
          <path className={styles.chip} d="M52 113 L58 117 L52 121" fill="none" />
          <rect className={styles.chipBar} x="61" y="119.4" width="8" height="2.4" rx="1.2" />

          {/* head: tilts gently from the neck */}
          <g className={styles.head}>
            <ellipse className={styles.hair} cx="60" cy="52" rx="34" ry="32" />
            {/* ahoge antenna */}
            <path className={styles.ahoge} d="M60 26 C55 14 67 11 62 2" />
            <circle className={styles.ahogeTip} cx="62" cy="2.4" r="2.6" />

            <ellipse className={styles.skin} cx="60" cy="58" rx="27" ry="25" />

            {/* fringe + side locks */}
            <path
              className={styles.hair}
              d="M32 56 C29 30 47 22 60 22 C74 22 91 30 88 56 C85 45 80 38 72 36 C70 43 64 45 60 40 C56 45 48 43 46 36 C38 38 33 46 32 56 Z"
            />
            <path className={styles.hair} d="M32 56 C31 66 33 74 38 80 C38 70 38 62 41 54 Z" />
            <path className={styles.hair} d="M88 56 C89 66 87 74 82 80 C82 70 82 62 79 54 Z" />
            <path className={styles.hairHi} d="M42 33 Q50 27 58 29" />

            {/* headphones */}
            <path className={styles.band} d="M30 54 C30 18 90 18 90 54" fill="none" />
            <rect className={styles.cup} x="22" y="48" width="10" height="20" rx="5" />
            <rect className={styles.cup} x="88" y="48" width="10" height="20" rx="5" />
            <circle className={styles.cupGlow} cx="27" cy="58" r="2.2" />
            <circle className={styles.cupGlow} cx="93" cy="58" r="2.2" />

            {/* hair clip */}
            <path
              className={styles.clip}
              d="M40 35 l1.6 3.4 3.6 .5 -2.6 2.5 .6 3.6 -3.2 -1.7 -3.2 1.7 .6 -3.6 -2.6 -2.5 3.6 -.5 z"
            />

            {/* eyes */}
            <g className={styles.eyes}>
              {[48, 72].map((cx) => (
                <g key={cx}>
                  <ellipse cx={cx} cy="60" rx="6.6" ry="7.6" fill="#fff" />
                  <ellipse cx={cx} cy="61" rx="5.2" ry="6.5" className={styles.iris} />
                  <ellipse cx={cx} cy="61.5" rx="2.6" ry="3.4" fill="#1b1d23" />
                  <circle cx={cx + 2} cy="58" r="1.9" fill="#fff" />
                  <circle cx={cx - 2} cy="64" r="1" fill="#fff" />
                  <path
                    d={`M${cx - 7.4} 55.4 Q${cx} 50.6 ${cx + 7.4} 55.4`}
                    fill="none"
                    stroke="#2b2030"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                  />
                </g>
              ))}
            </g>
            <path
              d="M42 49 Q48 46.5 54 48.6 M66 48.6 Q72 46.5 78 49"
              fill="none"
              stroke="#6b4a55"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            <ellipse cx="40" cy="70" rx="4.6" ry="2.8" fill="#ff8fa3" opacity="0.5" />
            <ellipse cx="80" cy="70" rx="4.6" ry="2.8" fill="#ff8fa3" opacity="0.5" />
            <path className={styles.mouth} d="M55.5 70.6 Q60 77 64.5 70.6 Q60 72.4 55.5 70.6 Z" />
          </g>

          {/* waving arm: rises, waves, lowers */}
          <g className={styles.armRise}>
            <g className={styles.armWave}>
              <path className={styles.sleeve} d="M93 108 L106 80" fill="none" />
              <circle className={styles.skin} cx="107" cy="75" r="6" />
            </g>
          </g>
        </g>

        {/* greeting bubble */}
        <g className={styles.bubble}>
          <path className={styles.bubbleBox} d="M-8 4 h38 a9 9 0 0 1 9 9 a9 9 0 0 1 -9 9 h-14 l-7 7 l1 -7 h-17 a9 9 0 0 1 -9 -9 a9 9 0 0 1 9 -9 z" />
          <text x="11" y="17" textAnchor="middle" className={styles.bubbleText}>
            hi~
          </text>
        </g>

        <path className={`${styles.spark} ${styles.s1}`} d="M8 44 l1.6 4 4 1.6 -4 1.6 -1.6 4 -1.6 -4 -4 -1.6 4 -1.6 z" />
        <path className={`${styles.spark} ${styles.s2}`} d="M112 22 l1.2 3 3 1.2 -3 1.2 -1.2 3 -1.2 -3 -3 -1.2 3 -1.2 z" />
      </svg>
    </div>
  );
}
