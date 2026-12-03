import React, {useEffect, useLayoutEffect, useMemo, useRef, useState} from 'react';
import clsx from 'clsx';
import Link from '@docusaurus/Link';
import Layout from '@theme/Layout';
import Heading from '@theme/Heading';
import useBaseUrl from '@docusaurus/useBaseUrl';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import {usePluginData} from '@docusaurus/useGlobalData';
import Reveal from '@site/src/components/Reveal';
import CountUp from '@site/src/components/CountUp';
import ElementStone from '@site/src/components/ElementStone';
import {generatePuzzle, getMalaysiaDateKey, msUntilMalaysiaMidnight} from '@site/src/lib/sudoku';
import projects from '@site/src/data/projects';
import styles from './index.module.css';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function formatDate(iso) {
  if (!iso) return '';
  const [y, m, d] = iso.split('-').map(Number);
  return `${MONTHS[m - 1]} ${d}, ${y}`;
}

// Derived numbers for the stats band and the gallery tiles.
function useSiteStats() {
  const {writeups = [], posts = []} = usePluginData('site-index') || {};
  return useMemo(() => {
    const years = [...new Set(writeups.map((w) => w.date?.slice(0, 4)).filter(Boolean))].sort();
    const tagCounts = new Map();
    for (const w of writeups) {
      for (const t of w.tags) {
        const cur = tagCounts.get(t.label) || {...t, count: 0};
        cur.count++;
        tagCounts.set(t.label, cur);
      }
    }
    const topics = [...tagCounts.values()].sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
    const feed = [
      ...writeups.map((w) => ({...w, kind: 'writeup'})),
      ...posts.map((p) => ({...p, kind: 'post'})),
    ].sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    return {
      writeups,
      posts,
      years,
      events: new Set(writeups.map((w) => w.event)).size,
      topics,
      feed,
    };
  }, [writeups, posts]);
}

// Today's easy puzzle, computed after mount (the date is the visitor's, not the build's).
function useTodaysPuzzle() {
  const {siteConfig} = useDocusaurusContext();
  const [puzzle, setPuzzle] = useState(null);
  useEffect(() => {
    const salt = String(siteConfig.customFields?.sudokuSalt || '');
    setPuzzle(generatePuzzle(getMalaysiaDateKey(), 'easy', salt).puzzle);
  }, [siteConfig]);
  return puzzle;
}

function useCountdown() {
  const [ms, setMs] = useState(null);
  useEffect(() => {
    const tick = () => setMs(msUntilMalaysiaMidnight());
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);
  if (ms === null) return '--:--:--';
  const s = Math.floor(ms / 1000);
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(Math.floor(s / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`;
}

function MiniBoard({puzzle, className}) {
  const cells = puzzle || new Array(81).fill(0);
  return (
    <div className={clsx(styles.mini, className)} aria-hidden="true">
      {cells.map((v, i) => (
        <span key={i} className={clsx(styles.miniCell, v && styles.miniGiven)}>
          {v || ''}
        </span>
      ))}
    </div>
  );
}

function Tags({tags, max = 3}) {
  return (
    <span className={styles.tags}>
      {tags.slice(0, max).map((t) => (
        <span key={t.label} className={styles.tag}>
          {t.label}
        </span>
      ))}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Intro: the wordmark draws itself, then the screen wipes away.       */
/* The whole timeline is CSS, so it can never get stuck; JS only lets  */
/* you skip it and remembers that it played (see headTags in config).  */
/* ------------------------------------------------------------------ */

const INTRO_KEY = 'pk-intro';
const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

const introSeen = () => {
  try {
    return !!sessionStorage.getItem(INTRO_KEY);
  } catch (e) {
    return false;
  }
};

// Marks the intro as done: hides the overlay and drops the hero's start delay.
const markIntroSeen = () => document.documentElement.setAttribute('data-intro-seen', '');

function Intro() {
  const [skipped, setSkipped] = useState(false);

  // Coming back to the homepage within the app: skip it before the first paint.
  useIsoLayoutEffect(() => {
    if (introSeen()) markIntroSeen();
  }, []);

  useEffect(() => {
    if (introSeen()) return undefined;
    const remember = () => {
      try {
        sessionStorage.setItem(INTRO_KEY, '1');
      } catch (e) {
        // storage unavailable: it simply plays again next time
      }
    };
    // Natural end: only remember it. Flipping the attribute now would shift
    // the hero's running animations.
    const timer = setTimeout(remember, 1900);
    let skipTimer;
    const skip = () => {
      clearTimeout(timer);
      remember();
      setSkipped(true);
      skipTimer = setTimeout(markIntroSeen, 380); // after the quick wipe
    };
    window.addEventListener('keydown', skip, {once: true});
    window.addEventListener('wheel', skip, {once: true, passive: true});
    window.addEventListener('pointerdown', skip, {once: true});
    return () => {
      clearTimeout(timer);
      clearTimeout(skipTimer);
      window.removeEventListener('keydown', skip);
      window.removeEventListener('wheel', skip);
      window.removeEventListener('pointerdown', skip);
    };
  }, []);

  return (
    <div className={clsx(styles.intro, skipped && styles.introSkipped)} aria-hidden="true">
      <svg className={styles.introMark} viewBox="0 0 520 110">
        <text x="50%" y="78" textAnchor="middle">
          pikaroot
        </text>
      </svg>
      <span className={styles.introBar} />
      <span className={styles.introHint}>~/ loading notes</span>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Hero                                                               */
/* ------------------------------------------------------------------ */

// "irasshaii~" split under the kana it belongs to (the last い is the drawn-out greeting)
const GREETING = [
  ['い', 'i'],
  ['ら', 'ra'],
  ['っ', 's'],
  ['し', 'sh'],
  ['ゃ', 'a'],
  ['い', 'ii~'],
];

// recon → root, drawn left to right like a route up a wall
const ROUTE = 'M40 95 C 140 95, 200 40, 300 40 S 460 88, 560 88 S 740 30, 840 30 S 1060 72, 1160 72';
const NODES = [
  {x: 40, y: 95, label: 'recon', below: true},
  {x: 300, y: 40, label: 'foothold'},
  {x: 560, y: 88, label: 'lateral', below: true},
  {x: 840, y: 30, label: 'privesc'},
  {x: 1160, y: 72, label: 'root #', root: true, below: true},
];

function AttackPath() {
  return (
    <svg className={styles.route} viewBox="0 0 1200 130" aria-hidden="true">
      <path className={styles.routeGhost} d={ROUTE} />
      <path className={styles.routeLine} d={ROUTE} pathLength="1" />
      {NODES.map((n, i) => (
        <g
          key={n.label}
          className={clsx(styles.node, n.root && styles.nodeRoot)}
          style={{'--n': i}}
          transform={`translate(${n.x} ${n.y})`}>
          {n.root && <circle className={styles.nodePulse} r="9" />}
          <circle className={styles.nodeDot} r="7" />
          <text y={n.below ? 30 : -18} textAnchor="middle">
            {n.label}
          </text>
        </g>
      ))}
    </svg>
  );
}

const ICON_FLAG = (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M6 21V3 M6 4h12l-3 4.5L18 13H6" />
  </svg>
);
const ICON_POST = (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M7 3h8l4 4v14H7z M15 3v4h4 M10 12h6 M10 16h6" />
  </svg>
);

// The "what's new" panel: three glass tiles that float, lean toward the pointer and
// glow along their edges. Each tile is a link to the latest writeup, today's sudoku
// and the latest post.
function Showcase({writeup, post, puzzle}) {
  const countdown = useCountdown();
  const ref = useRef(null);

  const onMove = (e) => {
    const el = ref.current;
    if (!el || e.pointerType !== 'mouse') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    el.style.setProperty('--ry', `${(x * 9).toFixed(2)}deg`);
    el.style.setProperty('--rx', `${(-y * 7).toFixed(2)}deg`);
    el.style.setProperty('--mx', `${((x + 0.5) * 100).toFixed(1)}%`);
    el.style.setProperty('--my', `${((y + 0.5) * 100).toFixed(1)}%`);
  };
  const onLeave = () => {
    const el = ref.current;
    if (!el) return;
    ['--rx', '--ry', '--mx', '--my'].forEach((k) => el.style.removeProperty(k));
  };

  return (
    <div className={styles.showcase} ref={ref} onPointerMove={onMove} onPointerLeave={onLeave}>
      <p className={styles.showHead}>
        <span className={styles.live} aria-hidden="true" />
        tail -f ~/latest
      </p>
      <div className={styles.peeks}>
        {writeup && (
          <Link to={writeup.permalink} className={clsx(styles.peek, styles.peek1)} style={{'--k': 0}}>
            <span className={styles.peekCard}>
              <span className={styles.peekIcon}>{ICON_FLAG}</span>
              <span className={styles.peekBody}>
                <span className={styles.peekTop}>
                  <span className={styles.chip}>latest writeup</span>
                  <span className={styles.peekEvent}>{writeup.event}</span>
                </span>
                <span className={styles.peekTitle}>{writeup.title}</span>
                <span className={styles.peekFoot}>
                  <time dateTime={writeup.date}>{formatDate(writeup.date)}</time>
                  <Tags tags={writeup.tags} max={2} />
                </span>
              </span>
            </span>
          </Link>
        )}
        <Link to="/sudoku" className={clsx(styles.peek, styles.peek2)} style={{'--k': 1}}>
          <span className={styles.peekCard}>
            <MiniBoard puzzle={puzzle} className={styles.peekBoard} />
            <span className={styles.peekBody}>
              <span className={styles.peekTop}>
                <span className={styles.chip}>daily sudoku</span>
              </span>
              <span className={styles.peekTitle}>Today&apos;s puzzle is up</span>
              <span className={styles.peekFoot}>
                <span>
                  next in <strong className={styles.peekClock}>{countdown}</strong>
                </span>
              </span>
            </span>
          </span>
        </Link>
        {post && (
          <Link to={post.permalink} className={clsx(styles.peek, styles.peek3)} style={{'--k': 2}}>
            <span className={styles.peekCard}>
              <span className={styles.peekIcon}>{ICON_POST}</span>
              <span className={styles.peekBody}>
                <span className={styles.peekTop}>
                  <span className={styles.chip}>latest post</span>
                </span>
                <span className={styles.peekTitle}>{post.title}</span>
                <span className={styles.peekFoot}>
                  <time dateTime={post.date}>{formatDate(post.date)}</time>
                  <span>{post.readingTime} min read</span>
                </span>
              </span>
            </span>
          </Link>
        )}
      </div>
    </div>
  );
}

function Hero({stats, puzzle}) {
  return (
    <header className={styles.hero}>
      <div className={styles.heroGlow} aria-hidden="true" />
      <div className={styles.heroInner}>
        <div>
          <div className={styles.titleRow}>
            <Heading as="h1" className={styles.title} aria-label="いらっしゃい (irasshaii)">
              <span className={styles.line} aria-hidden="true">
                <span className={styles.underlined}>
                  <span className={styles.wordMask}>
                    {GREETING.map(([kana, roma], i) => (
                      <span key={i} className={styles.word} style={{'--i': i * 0.5}}>
                        <span className={styles.glitch} data-text={kana} lang="ja">
                          {kana}
                        </span>
                        <span className={styles.roma}>{roma}</span>
                      </span>
                    ))}
                  </span>
                  <svg className={styles.scribble} viewBox="0 0 340 14" preserveAspectRatio="none" aria-hidden="true">
                    <path d="M3 9 C 60 2, 110 12, 170 6 S 280 10, 337 4" pathLength="1" />
                  </svg>
                </span>
              </span>
            </Heading>
            <ElementStone className={styles.titleStone} />
          </div>

          {/* The description, as a little terminal session. Real text, typed in by CSS. */}
          <div className={styles.term} role="group" aria-label="About pikaroot">
            <div className={styles.termBar} aria-hidden="true">
              <i />
              <i />
              <i />
              <span>pikaroot@home: ~</span>
            </div>
            <div className={styles.termBody}>
              <p className={styles.tl} style={{'--n': 6, '--d': 'calc(var(--intro) + 0.9s)'}}>
                <span className={styles.ps}>$</span>
                <span className={styles.cmd}>whoami</span>
              </p>
              <p className={styles.out} style={{'--d': 'calc(var(--intro) + 1.4s)'}}>
                penetration tester · CTF player · Malaysia
              </p>
              <p className={styles.tl} style={{'--n': 9, '--d': 'calc(var(--intro) + 1.9s)'}}>
                <span className={styles.ps}>$</span>
                <span className={styles.cmd}>ls notes/</span>
              </p>
              <p className={clsx(styles.out, styles.links)} style={{'--d': 'calc(var(--intro) + 2.5s)'}}>
                <Link to="/ctfs">writeups/</Link> <Link to="/blog">blog/</Link>{' '}
                <Link to="/sudoku">sudoku/</Link> <Link to="/about">about.md</Link>
              </p>
              <p className={styles.tl} style={{'--d': 'calc(var(--intro) + 3s)'}}>
                <span className={styles.ps}>$</span>
                <span className={styles.caret} aria-hidden="true" />
              </p>
            </div>
          </div>

          <div className={styles.ctas}>
            <Link className={styles.ctaPrimary} to="/ctfs">
              Browse writeups →
            </Link>
            <Link className={styles.ctaGhost} to="/blog">
              Read the blog
            </Link>
            <Link className={styles.ctaGhost} to="/about">
              About me
            </Link>
          </div>
        </div>

        <Showcase writeup={stats.writeups[0]} post={stats.posts[0]} puzzle={puzzle} />
      </div>

      <div className={styles.routeWrap}>
        <AttackPath />
      </div>

      <a className={styles.scrollCue} href="#numbers" aria-label="Scroll down">
        <span className={styles.chevron} aria-hidden="true" />
        scroll
      </a>
    </header>
  );
}

/* ------------------------------------------------------------------ */
/* Full-bleed bands                                                   */
/* ------------------------------------------------------------------ */

function Numbers({stats}) {
  const items = [
    [stats.writeups.length, 'Writeups'],
    [stats.events, 'CTF events'],
    [stats.posts.length, 'Blog posts'],
    [stats.years.length, 'Years of notes'],
  ];
  return (
    <section id="numbers" className={clsx(styles.band, styles.numbers)}>
      <div className={styles.bandInner}>
        {items.map(([value, label], i) => (
          <Reveal key={label} className={styles.number} delay={i * 130}>
            <span className={styles.numberValue}>
              <CountUp value={value} duration={1600} />
            </span>
            <span className={styles.numberLabel}>{label}</span>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

// A waveform that keeps settling toward silence, next to the quote.
const WAVE = Array.from({length: 48}, (_, i) => {
  const fade = 1 - i / 60; // louder on the left, quieter to the right
  return {
    amp: (0.25 + 0.75 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.45))) * fade,
    delay: -((i * 137) % 1100) / 1000,
  };
});

function Quote() {
  return (
    <section className={clsx(styles.band, styles.quoteBand)}>
      <div className={styles.quoteSticky}>
        <Reveal as="figure" variant="left" className={styles.quote}>
          <blockquote>The quieter you become, the more you are able to hear.</blockquote>
          <figcaption>— the Kali Linux motto</figcaption>
        </Reveal>
        <Reveal variant="right" delay={200} className={styles.wave} aria-hidden="true">
          {WAVE.map((b, i) => (
            <span key={i} style={{'--amp': b.amp.toFixed(3), animationDelay: `${b.delay}s`}} />
          ))}
        </Reveal>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Sections                                                           */
/* ------------------------------------------------------------------ */

function SectionHead({kicker, title, children}) {
  return (
    <Reveal className={styles.sectionHead}>
      <p className={styles.sectionKicker}>{kicker}</p>
      <Heading as="h2" className={styles.sectionTitle}>
        {title}
      </Heading>
      {children && <p className={styles.sectionSub}>{children}</p>}
    </Reveal>
  );
}

function Explore({stats, puzzle}) {
  const avatar = useBaseUrl('/img/pikaroot.jpg');
  const countdown = useCountdown();
  return (
    <section className={styles.section}>
      <SectionHead kicker="01 · explore" title="What's on this site">
        Four corners of the notebook. Pick one.
      </SectionHead>
      <div className={styles.bento}>
        <Reveal variant="left" className={styles.areaCtf}>
          <Link to="/ctfs" className={clsx(styles.tile, styles.tileCtf)}>
            <span className={styles.tileIcon} aria-hidden="true">
              ~/ctfs
            </span>
            <h3 className={styles.tileTitle}>CTF Writeups</h3>
            <p className={styles.tileText}>
              {stats.writeups.length} step-by-step solutions from {stats.events} competitions — crypto,
              forensics, web, hardware and more, sorted by year.
            </p>
            <div className={styles.yearRow}>
              {[...stats.years].reverse().map((y) => (
                <span key={y} className={styles.year}>
                  {y}
                  <small>{stats.writeups.filter((w) => w.date?.startsWith(y)).length}</small>
                </span>
              ))}
            </div>
            <ul className={styles.miniList}>
              {stats.writeups.slice(0, 5).map((w) => (
                <li key={w.permalink}>
                  <span className={styles.miniEvent}>{w.event}</span>
                  {w.title}
                </li>
              ))}
            </ul>
            <span className={styles.tileGo}>Open the archive →</span>
          </Link>
        </Reveal>

        <Reveal variant="right" className={styles.areaBlog} delay={120}>
          <Link to="/blog" className={styles.tile}>
            <span className={styles.tileIcon} aria-hidden="true">
              ~/blog
            </span>
            <h3 className={styles.tileTitle}>Blog</h3>
            <p className={styles.tileText}>
              {stats.posts.length} longer posts: event recaps, workshops, install guides and
              cheat sheets.
            </p>
            <span className={styles.tileGo}>Read the posts →</span>
          </Link>
        </Reveal>

        <Reveal variant="right" className={styles.areaSudoku} delay={240}>
          <Link to="/sudoku" className={clsx(styles.tile, styles.tileSudoku)}>
            <span className={styles.tileIcon} aria-hidden="true">
              ~/sudoku
            </span>
            <h3 className={styles.tileTitle}>Daily Sudoku</h3>
            <p className={styles.tileText}>
              Fresh classic and killer puzzles every day at 12:00am Malaysia Time, graded by the
              techniques they need.
            </p>
            <MiniBoard puzzle={puzzle} className={styles.tileBoard} />
            <span className={styles.countdown}>
              next puzzle in <strong>{countdown}</strong>
            </span>
            <span className={styles.tileGo}>Play today&apos;s →</span>
          </Link>
        </Reveal>

        <Reveal className={styles.areaAbout} delay={360}>
          <Link to="/about" className={clsx(styles.tile, styles.tileAbout)}>
            <img className={styles.tileAvatar} src={avatar} alt="" />
            <div>
              <h3 className={styles.tileTitle}>About me</h3>
              <p className={styles.tileText}>
                Penetration tester, CTF player and challenge author. OSCP+, CRTO, CRTL and friends.
              </p>
              <span className={styles.tileGo}>Read more →</span>
            </div>
          </Link>
        </Reveal>
      </div>
    </section>
  );
}

function Projects() {
  if (!projects.length) return null;
  return (
    <section className={styles.section}>
      <SectionHead kicker="02 · ~/projects" title="Things I've built">
        Open-source tools from my offensive security work.
      </SectionHead>
      <div className={styles.projectGrid}>
        {projects.map((p, i) => (
          <Reveal
            as="article"
            key={p.repo}
            variant="up"
            delay={i * 100}
            className={clsx(styles.project, p.featured && styles.projectFeatured)}>
            <div className={styles.projectBar} aria-hidden="true">
              <span className={styles.projectDots}>
                <i />
                <i />
                <i />
              </span>
              <span className={styles.projectRepo}>{p.repo}</span>
            </div>
            <div className={styles.projectBody}>
              <Link to={p.url} className={styles.projectName}>
                {p.name}
                <span className={styles.projectExt} aria-hidden="true">
                  ↗
                </span>
              </Link>
              <p className={styles.projectDesc}>{p.description}</p>
              {p.topics?.length > 0 && (
                <div className={styles.projectTopics}>
                  {p.topics.map((t) => (
                    <span key={t} className={styles.projectTopic}>
                      #{t}
                    </span>
                  ))}
                </div>
              )}
              <div className={styles.projectMeta}>
                {p.language && (
                  <span className={styles.projectStat}>
                    <span
                      className={styles.langDot}
                      style={{background: p.languageColor || 'var(--ctp-overlay1)'}}
                    />
                    {p.language}
                  </span>
                )}
                {typeof p.stars === 'number' && (
                  <span className={styles.projectStat}>★ {p.stars}</span>
                )}
                {typeof p.forks === 'number' && (
                  <span className={styles.projectStat}>⑂ {p.forks}</span>
                )}
                {p.license && <span className={styles.projectStat}>{p.license}</span>}
                {p.since && <span className={styles.projectStat}>since {p.since}</span>}
              </div>
              {p.live && (
                <Link to={p.live} className={styles.projectGo}>
                  Open live app →
                </Link>
              )}
              <Link to={p.url} className={styles.projectGo}>
                View on GitHub →
              </Link>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

function Feed({stats}) {
  return (
    <section className={styles.section}>
      <SectionHead kicker="03 · changelog" title="Recently published" />
      <ol className={styles.feed}>
        {stats.feed.slice(0, 6).map((item, i) => (
          <Reveal as="li" key={item.permalink} variant="left" delay={i * 80}>
            <Link to={item.permalink} className={styles.feedItem}>
              <time className={styles.feedDate} dateTime={item.date}>
                {formatDate(item.date)}
              </time>
              <span className={clsx(styles.badge, item.kind === 'post' && styles.badgePost)}>
                {item.kind === 'post' ? 'post' : 'writeup'}
              </span>
              <span className={styles.feedTitle}>
                {item.kind === 'writeup' && <span className={styles.feedEvent}>{item.event} /</span>}{' '}
                {item.title}
              </span>
              <Tags tags={item.tags} max={2} />
              <span className={styles.feedArrow} aria-hidden="true">
                →
              </span>
            </Link>
          </Reveal>
        ))}
      </ol>
    </section>
  );
}

function Topics({stats}) {
  const max = stats.topics[0]?.count || 1;
  return (
    <section className={styles.section}>
      <SectionHead kicker="04 · grep -c" title="Topics I keep coming back to">
        Every CTF tag, sized by how many writeups use it.
      </SectionHead>
      <div className={styles.cloud}>
        {stats.topics.map((t, i) => (
          <Reveal as="span" key={t.label} variant="zoom" delay={i * 60}>
            <Link
              to={t.permalink}
              className={styles.topic}
              style={{'--weight': 0.85 + (t.count / max) * 0.75}}>
              #{t.label}
              <span className={styles.topicCount}>{t.count}</span>
            </Link>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

function Coffee() {
  return (
    <section className={clsx(styles.section, styles.coffeeSection)}>
      <Reveal>
        <a className={styles.coffee} href="https://buymeacoffee.com/pikaroot" target="_blank" rel="noopener noreferrer">
          <span className={styles.coffeeIcon} aria-hidden="true">☕</span>
          <span className={styles.coffeeText}>
            <strong>Buy me a coffee</strong>
            <small>Enjoying the notes? Support pikaroot.</small>
          </span>
          <span className={styles.coffeeGo} aria-hidden="true">↗</span>
        </a>
      </Reveal>
    </section>
  );
}

export default function Home() {
  const stats = useSiteStats();
  const puzzle = useTodaysPuzzle();
  return (
    <Layout
      title="Lobby"
      description="CTF writeups, security notes and a daily sudoku by pikaroot.">
      <Intro />
      <main className={styles.page}>
        <Hero stats={stats} puzzle={puzzle} />
        <Numbers stats={stats} />
        <Explore stats={stats} puzzle={puzzle} />
        <Projects />
        <Quote />
        <Feed stats={stats} />
        <Topics stats={stats} />
        <Coffee />
      </main>
    </Layout>
  );
}
