// Gr4vy: overlay styles, injected into the extension's shadow root so Meet's CSS can't leak in.
(function () {
  const G = (globalThis.Gravy = globalThis.Gravy || {});
  G.CSS = `
:host { all: initial; }
* { box-sizing: border-box; }
button { font: inherit; cursor: pointer; }
button:disabled { cursor: default; opacity: 0.5; }
button:focus-visible, select:focus-visible, input:focus-visible, textarea:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.g-root { font-family: Inter, system-ui, sans-serif; -webkit-font-smoothing: antialiased; }

/* Floating G button */
.g-fab {
  position: fixed; z-index: 2147483000; width: 48px; height: 48px; border-radius: 24px;
  border: 2px solid var(--accent); background: var(--stageBg); color: var(--accent);
  font-family: 'Space Grotesk', Inter, sans-serif; font-weight: 700; font-size: 18px;
  display: flex; align-items: center; justify-content: center; box-shadow: 0 6px 20px rgba(0,0,0,.45);
  touch-action: none; user-select: none; transition: transform .15s ease;
}
.g-fab:hover { transform: scale(1.06); }
.g-fab[hidden] { display: none; }

/* Overlay */
.g-overlay { position: fixed; inset: 0; z-index: 2147483001; display: flex; align-items: center; justify-content: center; }
.g-overlay[hidden] { display: none; }
.g-scrim { position: absolute; inset: 0; background: rgba(0,0,0,.55); animation: g-fade .2s ease; }
.g-wrap { position: relative; width: 980px; height: 640px; flex: none; transform-origin: center center; animation: g-pop .28s cubic-bezier(.2,.9,.3,1.2); }
@keyframes g-fade { from { opacity: 0; } }
@keyframes g-pop { from { opacity: 0; transform: scale(var(--scale)) translateY(16px); } to { transform: scale(var(--scale)); } }
.g-panel {
  position: relative; width: 980px; height: 640px; border-radius: 24px; overflow: hidden;
  background: var(--panelBg); color: var(--text); display: grid; grid-template-columns: 560px minmax(0, 1fr);
  box-shadow: 0 30px 80px rgba(0,0,0,.6); border: 1px solid var(--border);
}
.g-fx { position: absolute; left: 0; top: 0; width: 980px; height: 640px; pointer-events: none; z-index: 5; }

/* Stage (left) */
.g-stage { padding: 26px 28px; display: flex; flex-direction: column; gap: 14px; background: var(--stageBg); color: var(--stageText); min-height: 0; }
.g-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; }
.g-eyebrow { margin: 0 0 6px; font-size: 12px; letter-spacing: .14em; text-transform: uppercase; color: var(--eyebrow); font-weight: 600; }
.g-h1 { margin: 0; font-family: var(--font); font-size: var(--h1Size); line-height: 1.15; font-weight: 400; color: var(--stageText); }
.g-chip { flex: none; font-size: 12px; padding: 6px 10px; border-radius: 14px; border: 1px solid var(--stageBorder); color: var(--stageText); white-space: nowrap; }
.g-scene-host { height: 330px; border-radius: 16px; overflow: hidden; flex: none; position: relative; background: var(--stageBg); }
.g-scene { display: block; }
.g-empty { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px; text-align: center; padding: 24px; background: rgba(0,0,0,.35); color: #fff; font-size: 14px; line-height: 1.5; }
.g-empty[hidden] { display: none; }
.g-empty strong { font-size: 18px; }
.g-result { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 10px 16px; border-radius: 12px; background: var(--resultBg); color: var(--resultText); min-height: 62px; }
.g-result-label { display: block; font-size: 11px; letter-spacing: .1em; text-transform: uppercase; color: var(--resultMuted); }
.g-result-title { display: block; font-size: 22px; line-height: 1.2; font-weight: 700; font-family: 'Space Grotesk', Inter, sans-serif; overflow-wrap: anywhere; }
.g-result-title.is-long { font-size: 18px; }
.g-result > div { min-width: 0; flex: 1; }
.g-callnote:empty { display: none; }
.g-result.is-win .g-result-title { animation: g-win .6s cubic-bezier(.2,.9,.3,1.4); }
@keyframes g-win { from { transform: scale(.6); opacity: 0; } }
.g-actions { display: flex; gap: 10px; }
.g-main { flex: 1; height: 46px; border-radius: 23px; border: 0; background: var(--accent); color: var(--onAccent); font-size: 15px; font-weight: 700; }
.g-ghost { height: 46px; padding: 0 18px; border-radius: 23px; border: 1px solid var(--stageBorder); background: transparent; color: var(--stageText); font-size: 14px; }
.g-icon { width: 46px; height: 46px; border-radius: 23px; border: 1px solid var(--stageBorder); background: transparent; color: var(--stageText); display: flex; align-items: center; justify-content: center; padding: 0; }

/* Side panel (right) */
.g-aside { padding: 22px 22px 18px; display: flex; flex-direction: column; gap: 16px; min-width: 0; min-height: 0; overflow-y: auto; position: relative; scrollbar-width: thin; }
.g-topbar { position: absolute; top: 14px; right: 14px; display: flex; gap: 6px; align-items: center; z-index: 2; }
.g-show { height: 26px; border-radius: 13px; border: 1px solid var(--border); background: var(--panelBg); color: var(--muted); font: inherit; font-size: 11px; padding: 0 8px; }
.g-close { width: 26px; height: 26px; border-radius: 13px; border: 1px solid var(--border); background: transparent; color: var(--muted); display: flex; align-items: center; justify-content: center; padding: 0; }
.g-h2 { margin: 0 0 8px; font-size: 11px; letter-spacing: .12em; text-transform: uppercase; font-weight: 600; color: var(--muted); display: flex; align-items: center; gap: 8px; }
.g-h2 .g-links { margin-left: auto; display: flex; gap: 10px; letter-spacing: 0; text-transform: none; font-weight: 500; }
.g-link { border: 0; background: none; color: var(--text); text-decoration: underline; font-size: 11px; padding: 0; }
.g-tracks { display: flex; flex-direction: column; gap: 6px; }
.g-find { margin-top: 8px; color: var(--muted); }
.g-callnote { margin: 6px 0 0; font-size: 11px; line-height: 1.4; }
.g-track { display: flex; align-items: center; gap: 12px; width: 100%; height: 46px; padding: 0 12px; border-radius: 10px; border: 1px solid var(--border); background: transparent; color: var(--text); text-align: left; }
.g-track[aria-pressed="true"] { border: 2px solid var(--accent); background: var(--card); padding: 0 11px; }
.g-play { width: 26px; height: 26px; border-radius: 13px; flex: none; display: flex; align-items: center; justify-content: center; background: transparent; color: var(--text); border: 1px solid var(--accent); }
.g-track[aria-pressed="true"] .g-play { background: var(--accent); color: var(--onAccent); }
.g-track-text { flex: 1; min-width: 0; }
.g-track-name { display: block; font-size: 13px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.g-track-desc { display: block; font-size: 11px; color: var(--muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.g-track-dur { font-size: 11px; color: var(--muted); }
.g-eq { display: inline-flex; gap: 2px; align-items: flex-end; height: 10px; }
.g-eq i { width: 2px; background: currentColor; animation: g-eq .8s ease-in-out infinite; }
.g-eq i:nth-child(2) { animation-delay: -.3s; } .g-eq i:nth-child(3) { animation-delay: -.55s; }
@keyframes g-eq { 0%,100% { height: 3px; } 50% { height: 10px; } }
.g-extras { display: flex; flex-wrap: wrap; gap: 6px; }
.g-extra { display: flex; align-items: center; gap: 6px; height: 30px; padding: 0 12px; border-radius: 15px; font-size: 12px; border: 1px solid var(--border); background: transparent; color: var(--muted); }
.g-extra[aria-pressed="true"] { border-color: var(--accent); background: var(--card); color: var(--text); }
.g-dot { width: 8px; height: 8px; border-radius: 4px; flex: none; }
.g-extra .g-dot { background: transparent; border: 1px solid var(--muted); }
.g-extra[aria-pressed="true"] .g-dot { background: var(--accent); border-color: var(--accent); }
.g-lineup { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px; }
.g-person { display: flex; align-items: center; gap: 8px; height: 34px; padding: 0 6px 0 10px; border-radius: 8px; font-size: 13px; background: var(--card); color: var(--text); min-width: 0; }
.g-person .g-name { flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.g-person.is-up { background: var(--accent); color: var(--onAccent); font-weight: 700; }
.g-person.is-went { background: transparent; color: var(--muted); }
.g-person.is-went .g-name { text-decoration: line-through; }
.g-person.is-skipped { background: transparent; color: var(--muted); border: 1px dashed var(--border); }
.g-tag { font-size: 11px; white-space: nowrap; padding-right: 4px; }
.g-skip { font-size: 11px; height: 24px; padding: 0 10px; border-radius: 12px; border: 1px solid var(--border); background: transparent; color: var(--text); flex: none; }
.g-person.is-up .g-undo { color: inherit; }
.g-undo { font-size: 11px; height: 24px; padding: 0 8px; border-radius: 12px; border: 0; background: transparent; color: var(--text); text-decoration: underline; flex: none; }
.g-note { margin: 0; font-size: 12px; line-height: 1.45; color: var(--muted); }
.g-source { font-size: 11px; color: var(--muted); margin: 6px 0 0; }
.g-addrow { display: flex; gap: 6px; margin-top: 6px; }
.g-input, .g-textarea { font: inherit; font-size: 13px; color: var(--text); background: var(--card); border: 1px solid var(--border); border-radius: 8px; padding: 6px 10px; min-width: 0; }
.g-input { flex: 1; height: 32px; }
.g-textarea { width: 100%; height: 150px; resize: vertical; line-height: 1.5; }
.g-small { height: 32px; padding: 0 12px; border-radius: 16px; border: 1px solid var(--border); background: transparent; color: var(--text); font-size: 12px; }
.g-small.is-primary { background: var(--accent); border-color: var(--accent); color: var(--onAccent); font-weight: 600; }
.g-editrow { display: flex; gap: 6px; flex-wrap: wrap; margin-top: 6px; }
.g-toast { position: absolute; left: 50%; bottom: 18px; transform: translateX(-50%); z-index: 6; background: #202124; color: #f1f3f4; font-size: 13px; padding: 10px 16px; border-radius: 10px; box-shadow: 0 8px 24px rgba(0,0,0,.4); max-width: 80%; text-align: center; animation: g-fade .2s ease; }
.g-toast[hidden] { display: none; }
.g-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
`;
})();
