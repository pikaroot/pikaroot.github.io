import React, {useEffect, useState} from 'react';
import {useColorMode, useThemeConfig} from '@docusaurus/theme-common';
import useIsBrowser from '@docusaurus/useIsBrowser';

const ACCENTS = [
  {id: 'green', hex: '#4cc38a', label: 'Green'},
  {id: 'orange', hex: '#e89b54', label: 'Orange'},
  {id: 'blue', hex: '#5fa8f0', label: 'Blue'},
  {id: 'violet', hex: '#a68bf0', label: 'Violet'},
];

function dailyAccent() {
  const d = new Date();
  const idx =
    Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5) %
    ACCENTS.length;
  return ACCENTS[idx].id;
}

function applyAccent(next) {
  const root = document.documentElement;
  if (next === 'green') root.removeAttribute('data-accent');
  else root.setAttribute('data-accent', next);

  const links = document.querySelectorAll('link[data-pk-icon]');
  for (let i = 0; i < links.length; i++) {
    const href = links[i].getAttribute('href');
    if (href) {
      links[i].setAttribute(
        'href',
        href.replace(
          /(favicon|logo|apple-touch-icon)(?:-(?:orange|blue|violet))?\./,
          `$1${next === 'green' ? '' : `-${next}`}.`,
        ),
      );
    }
  }
}

export default function NavbarColorModeToggle({className}) {
  const isBrowser = useIsBrowser();
  const {disableSwitch} = useThemeConfig().colorMode;
  const {colorMode, setColorMode} = useColorMode();
  const [accent, setAccent] = useState('green');

  useEffect(() => {
    if (!isBrowser) return undefined;
    const root = document.documentElement;
    const read = () => setAccent(root.getAttribute('data-accent') || 'green');
    read();
    const observer = new MutationObserver(read);
    observer.observe(root, {attributes: true, attributeFilter: ['data-accent']});
    return () => observer.disconnect();
  }, [isBrowser]);

  const onPickAccent = (id) => {
    if (!isBrowser) return;
    let next = id;
    try {
      const cur = sessionStorage.getItem('pk-accent');
      if (cur === id) {
        sessionStorage.removeItem('pk-accent');
        next = dailyAccent();
      } else {
        sessionStorage.setItem('pk-accent', id);
      }
    } catch (e) {
      // storage unavailable
    }
    applyAccent(next);
    setAccent(next);
  };

  const isDark = isBrowser ? colorMode === 'dark' : true;
  const nextMode = isDark ? 'light' : 'dark';

  return (
    <div className={`pk-nav-controls ${className || ''}`.trim()}>
      <div className="pk-accent-picker" role="group" aria-label="Accent color">
        {ACCENTS.map((c) => {
          const active = isBrowser && accent === c.id;
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => onPickAccent(c.id)}
              aria-label={`Switch accent to ${c.label}`}
              aria-pressed={active}
              title={`Accent: ${c.label} (click active to reset to daily)`}
              className={`pk-accent-dot${active ? ' active' : ''}`}
              style={{backgroundColor: c.hex, color: c.hex}}
            />
          );
        })}
      </div>

      {!disableSwitch && (
        <button
          type="button"
          className="pk-theme-toggle"
          onClick={() => setColorMode(nextMode)}
          aria-label={`Switch to ${nextMode} mode`}
          aria-pressed={!isDark}
          title={`Switch to ${nextMode} mode`}
        >
          {isBrowser ? (
            isDark ? (
              <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                <circle cx="10" cy="10" r="3.5" stroke="currentColor" strokeWidth="1.6" />
                <path
                  d="M10 2.5v2M10 15.5v2M2.5 10h2M15.5 10h2M4.7 4.7l1.4 1.4M13.9 13.9l1.4 1.4M15.3 4.7l-1.4 1.4M6.1 13.9l-1.4 1.4"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
              </svg>
            ) : (
              <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                <path
                  d="M15.8 12.2A6.2 6.2 0 0 1 7.8 4.2a6.4 6.4 0 1 0 8 8Z"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                />
              </svg>
            )
          ) : (
            <span style={{width: 15, height: 15}} />
          )}
        </button>
      )}
    </div>
  );
}
