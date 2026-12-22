import { css } from "lit";

// The card keeps its own dark surface whatever the Home Assistant theme is.
export const tokens = css`
  :host {
    --ic-bg: #0b0c0f;
    --ic-surface: #15171c;
    --ic-raised: #20232a;
    --ic-press: #2b2f38;
    --ic-fg: #f4f5f7;
    --ic-muted: rgba(244, 245, 247, 0.66);
    --ic-faint: rgba(244, 245, 247, 0.42);
    --ic-line: rgba(244, 245, 247, 0.1);
    --ic-track: #2a2d35;
    --ic-grid: rgba(244, 245, 247, 0.07);
    --ic-red: #ff4b4b;
    --ic-amber: #ffb020;
    --ic-green: #3ddc84;
    --ic-radius: 18px;
    --ic-font: var(--ha-font-family-body, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif);
    display: block;
    color: var(--ic-fg);
    font-family: var(--ic-font);
    -webkit-font-smoothing: antialiased;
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
  .btn {
    min-height: 56px;
    padding: 0 22px;
    border-radius: 14px;
    border: 1px solid var(--ic-line);
    background: var(--ic-raised);
    font-size: 17px;
    font-weight: 600;
    cursor: pointer;
    white-space: nowrap;
  }
  .btn:active {
    background: var(--ic-press);
  }
  .btn.solid {
    background: var(--c, var(--ic-fg));
    border-color: transparent;
    color: #0b0c0f;
  }
  .btn.danger {
    background: var(--ic-red);
    border-color: transparent;
    color: #fff;
  }
  .btn:disabled {
    opacity: 0.45;
    cursor: default;
  }
  .icon-btn {
    width: 56px;
    height: 56px;
    flex: none;
    border-radius: 50%;
    border: 1px solid var(--ic-line);
    background: var(--ic-raised);
    display: grid;
    place-items: center;
    cursor: pointer;
  }
  .icon-btn svg {
    width: 26px;
    height: 26px;
  }
  .badge {
    display: inline-grid;
    place-items: center;
    flex: none;
    width: 32px;
    height: 32px;
    border-radius: 50%;
    background: var(--c);
    color: #0b0c0f;
    font-weight: 800;
    font-size: 17px;
  }
  .gauge {
    display: block;
    width: 100%;
    height: auto;
    overflow: visible;
  }
  .gauge .g-main {
    fill: var(--ic-fg);
    font-size: 50px;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    letter-spacing: -1px;
  }
  .gauge .g-sub {
    fill: var(--ic-muted);
    font-size: 17px;
    font-weight: 500;
    font-variant-numeric: tabular-nums;
  }
  .gauge .pulse {
    transform-origin: 100px 100px;
    animation: pulse 1.6s ease-out infinite;
  }
  @keyframes pulse {
    from {
      opacity: 0.55;
      transform: scale(1);
    }
    to {
      opacity: 0;
      transform: scale(1.16);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .gauge .pulse {
      animation: none;
      opacity: 0.25;
    }
  }
`;
