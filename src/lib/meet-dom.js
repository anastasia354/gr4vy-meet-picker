// Gr4vy: everything that touches Google Meet's own DOM lives here.
// Meet changes its markup often. When names stop showing up, update SELECTORS below;
// nothing else in the extension reads Meet's DOM. The lineup also has a manual
// Add / Edit names fallback for when detection fails.
//
// Where names come from, best first:
// 1. Meet's People panel. It lists people only (no screen shares, no buttons), so it is the
//    source we trust. Gr4vy opens it for a moment, reads it and closes it again.
// 2. The last list read from the People panel, kept while the panel is closed.
// 3. The video tiles, as a last resort. Only each tile's name label is read, never button
//    labels or tooltips, and screen-share tiles are skipped.
(function () {
  const G = (globalThis.Gravy = globalThis.Gravy || {});

  const SELECTORS = {
    // The People side panel. Its list carries an aria-label like "Participants" (localized),
    // and each row is a listitem whose aria-label is the person's name.
    panelList: '[role="list"][aria-label]',
    panelListLabel: /participant|people|in call|in the meeting|contributors|teilnehmer|participantes|personnes|partecipanti|uczestnicy|учасник|участник/i,
    panelItem: '[role="listitem"][aria-label]',
    // Video tiles in the call grid.
    tile: '[data-participant-id], [data-requested-participant-id]',
    tileSelfName: '[data-self-name]',
    tileName: '.notranslate',
    // The toolbar button that opens the People panel.
    peopleButton: [
      'button[data-panel-id="1"]',
      'button[aria-label^="People" i]',
      'button[aria-label*="Show everyone" i]',
      'button[aria-label*="participants" i]',
      '[role="button"][aria-label^="People" i]',
    ],
    // Material icon names Meet uses on the People button, for when its label is localized.
    peopleIcon: /^(people|group|people_outline|groups)$/i,
    // Meet's bottom toolbar, used to place the G button next to it when we can find it.
    toolbar: '[role="region"][aria-label*="call controls" i], [jscontroller][role="toolbar"]',
  };

  // Labels of Meet's own controls and tooltips. None of these is ever a person.
  const UI_TEXT = [
    /\b(pin|unpin)\b.*\b(main screen|to the screen|for everyone|for myself)\b/i,
    /\b(enter|exit) full ?screen\b/i,
    /^(reframe|framing|zoom|crop)$/i,
    /\b(remove from (the )?call|remove from meeting|mute (for everyone|microphone|mic)|turn (on|off)|ask to unmute)\b/i,
    /\b(more options|more actions|backgrounds?( and| &) effects|visual effects|apply visual effects|minimi[sz]e|maximi[sz]e|expand|collapse|pop out|picture-in-picture)\b/i,
    /\b(your main screen|main screen|full ?screen|in a tile|from the call|this tile)\b/i,
    /\b(present now|stop presenting|you are presenting|is presenting|presentation|screen ?share|sharing (a )?(tab|window|screen)|presenting)\b/i,
    /\b(raise hand|lower hand|leave call|meeting details|chat with everyone|activities|host controls|captions|reactions)\b/i,
    /^(you|me|host|co-host|meeting host|guest|external|presenter)$/i,
  ];
  // Screen-share tiles and rows: never an attendee.
  const PRESENTATION = /\b(presentation|is presenting|you are presenting|presenting|screen ?share)\b/i;
  const ICON_LIGATURE = /^[a-z]+(_[a-z]+)+$/; // e.g. keep_outline, frame_person, mic_off

  function isUiText(s) { return UI_TEXT.some((re) => re.test(s)); }

  function cleanName(raw) {
    if (!raw) return '';
    let n = String(raw).split('\n')[0];
    n = n.replace(/\((you|host|meeting host|co-host|guest|external)\)/gi, '')
      .replace(/\s+/g, ' ')
      .trim();
    if (!n || n.length > 60 || isUiText(n) || ICON_LIGATURE.test(n)) return '';
    if (!/\p{L}/u.test(n)) return ''; // needs at least one letter
    return n;
  }

  // ---------- People panel ----------
  let lastPanelNames = [];

  function panelLists() {
    return Array.from(document.querySelectorAll(SELECTORS.panelList))
      .filter((el) => SELECTORS.panelListLabel.test(el.getAttribute('aria-label') || ''));
  }

  function fromPanel() {
    const names = [];
    for (const list of panelLists()) {
      for (const item of list.querySelectorAll(SELECTORS.panelItem)) {
        const raw = item.getAttribute('aria-label') || '';
        if (PRESENTATION.test(raw)) continue; // a screen share listed under its presenter
        const n = cleanName(raw);
        if (n) names.push(n);
      }
    }
    return names;
  }

  // ---------- Video tiles (last resort) ----------
  function isPresentationTile(tile) {
    const id = (tile.getAttribute('data-participant-id') || tile.getAttribute('data-requested-participant-id') || '');
    if (/presentation|screenshare|screen_share/i.test(id)) return true;
    const label = tile.getAttribute('aria-label') || '';
    if (PRESENTATION.test(label)) return true;
    const nameEl = tile.querySelector(SELECTORS.tileName);
    if (nameEl && PRESENTATION.test(nameEl.textContent || '')) return true;
    // Meet marks a shared screen with a "Presentation" / "is presenting" caption inside the tile.
    for (const el of tile.querySelectorAll('div, span')) {
      if (el.children.length) continue;
      if (el.closest('button,[role="button"],[role="tooltip"],[role="menu"]')) continue;
      if (/^(.+ \()?presentation\)?$|is presenting$|^you are presenting$/i.test((el.textContent || '').trim())) return true;
    }
    return false;
  }

  function fromTiles() {
    const names = [];
    for (const tile of document.querySelectorAll(SELECTORS.tile)) {
      if (isPresentationTile(tile)) continue;
      let n = '';
      const self = tile.querySelector(SELECTORS.tileSelfName);
      if (self) n = cleanName(self.getAttribute('data-self-name') || self.textContent);
      if (!n) {
        // Only the tile's name label: skip anything inside buttons, menus and tooltips.
        for (const label of tile.querySelectorAll(SELECTORS.tileName)) {
          if (label.closest('button,[role="button"],[role="tooltip"],[role="menu"],[aria-hidden="true"]')) continue;
          n = cleanName(label.textContent);
          if (n) break;
        }
      }
      if (n) names.push(n);
    }
    return names;
  }

  function unique(names) {
    const seen = new Set();
    return names.filter((n) => { const k = n.toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; });
  }

  // Returns { names, source } where source is 'panel', 'tiles' or 'none'.
  function readParticipants() {
    const panel = unique(fromPanel());
    if (panel.length) { lastPanelNames = panel; return { names: panel, source: 'panel' }; }
    if (lastPanelNames.length) return { names: lastPanelNames.slice(), source: 'panel' };
    const tiles = unique(fromTiles());
    if (tiles.length) return { names: tiles, source: 'tiles' };
    return { names: [], source: 'none' };
  }

  // quick: selectors only. The localized fallback below looks inside every button on the page,
  // which is too heavy to run on a timer.
  function findPeopleButton(quick) {
    for (const sel of SELECTORS.peopleButton) {
      const el = document.querySelector(sel);
      if (el) return el;
    }
    if (quick) return null;
    // Localized label: look for the People icon inside a toolbar button.
    for (const btn of document.querySelectorAll('button, [role="button"]')) {
      const icon = btn.querySelector('i, .google-material-icons, .material-icons-extended, [aria-hidden="true"]');
      if (icon && SELECTORS.peopleIcon.test((icon.textContent || '').trim())) return btn;
    }
    return null;
  }

  // Opens the People panel just long enough to read the full list, then closes it again if it
  // was closed before. Returns true when names were read from the panel.
  async function openPeoplePanel() {
    const fresh = unique(fromPanel());
    if (fresh.length) { lastPanelNames = fresh; return true; }
    const btn = findPeopleButton();
    if (!btn) return false;
    btn.click();
    let ok = false;
    for (let i = 0; i < 20; i++) {
      await new Promise((r) => setTimeout(r, 150));
      const names = unique(fromPanel());
      if (names.length) { lastPanelNames = names; ok = true; break; }
    }
    // Put the panel back the way it was.
    if (ok && panelLists().length) { await new Promise((r) => setTimeout(r, 100)); btn.click(); }
    return ok;
  }

  // Runs every couple of seconds, so it stays cheap: video tiles, or a People button found by selector.
  function isInCall() {
    return !!document.querySelector(SELECTORS.tile) || !!findPeopleButton(true);
  }

  G.meet = { SELECTORS, readParticipants, openPeoplePanel, isInCall, cleanName, isUiText };
})();
