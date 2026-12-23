import { css } from "lit";

// Design tokens, the same as the Camera Hub card's, so both cards look like one
// product. Dark by design: the card is meant for an always-on wall tablet.
export const tokens = css`
  :host {
    --ic-bg: #0b0d10;
    --ic-surface: #15181d;
    --ic-raised: #1e2228;
    --ic-press: #272c33;
    --ic-text: #e8eaed;
    --ic-text-2: rgba(232, 234, 237, 0.6);
    --ic-text-3: rgba(232, 234, 237, 0.4);
    --ic-hairline: rgba(255, 255, 255, 0.06);
    --ic-track: rgba(255, 255, 255, 0.08);
    --ic-grid: rgba(255, 255, 255, 0.06);
    --ic-accent: #4c8dff;
    --ic-red: #ff453a;
    --ic-amber: #ffb020;
    --ic-green: #32d74b;
    --ic-radius-main: 16px;
    --ic-radius-tile: 12px;
    --ic-gap: 12px;
    --ic-font: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
    display: block;
    color: var(--ic-text);
    font-family: var(--ic-font);
    -webkit-font-smoothing: antialiased;
    -webkit-tap-highlight-color: transparent;
  }
`;

export const shared = css`
  * {
    box-sizing: border-box;
  }
  .num {
    font-variant-numeric: tabular-nums;
  }
  button {
    font: inherit;
    color: inherit;
    -webkit-tap-highlight-color: transparent;
    touch-action: manipulation;
  }
  /* Small uppercase section labels, as "RECENT ALERTS" in Camera Hub. */
  .section {
    font-size: 12px;
    font-weight: 600;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--ic-text-2);
  }
  .pill {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    min-height: 48px;
    padding: 0 18px;
    border: 1px solid var(--ic-hairline);
    border-radius: 999px;
    background: var(--ic-raised);
    color: var(--ic-text);
    font-size: 15px;
    font-weight: 600;
    white-space: nowrap;
    cursor: pointer;
    --mdc-icon-size: 20px;
  }
  .pill:active {
    background: var(--ic-press);
  }
  .pill.primary {
    background: var(--ic-accent);
    border-color: var(--ic-accent);
    color: #fff;
  }
  .pill.danger {
    background: var(--ic-red);
    border-color: var(--ic-red);
    color: #fff;
  }
  .pill:disabled {
    opacity: 0.45;
    cursor: default;
  }
  .icon-btn {
    display: grid;
    place-items: center;
    flex: none;
    width: 48px;
    height: 48px;
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: var(--ic-raised);
    color: var(--ic-text);
    cursor: pointer;
    --mdc-icon-size: 22px;
  }
  .icon-btn:active {
    background: var(--ic-press);
  }
  .badge {
    display: inline-grid;
    place-items: center;
    flex: none;
    width: 26px;
    height: 26px;
    border-radius: 50%;
    background: var(--c);
    color: #0b0d10;
    font-size: 14px;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
  }
  .gauge {
    display: block;
    width: 100%;
    height: auto;
    overflow: visible;
  }
  .gauge .pulse {
    transform-origin: 100px 100px;
    animation: pulse 1.6s ease-out infinite;
  }
  @keyframes pulse {
    from {
      opacity: 0.5;
      transform: scale(1);
    }
    to {
      opacity: 0;
      transform: scale(1.14);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .gauge .pulse {
      animation: none;
      opacity: 0.2;
    }
  }
`;
