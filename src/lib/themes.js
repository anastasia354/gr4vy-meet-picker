// Gr4vy: the five shows. Colors, fonts and copy follow the design frames.
(function () {
  const G = (globalThis.Gravy = globalThis.Gravy || {});

  const THEMES = {
    rocket: {
      id: 'rocket', name: 'Rocket launch', headline: "Who's launching the week?",
      font: "Orbitron, 'Space Grotesk', sans-serif", h1Size: 26, h1Upper: false,
      soundtrackLabel: 'space synth', extrasLabel: 'Launch extras',
      action: 'Launch', resultLabel: 'Liftoff', resultNote: 'Rocket clears the screen, then the name lands',
      colors: {
        stageBg: '#0b1026', panelBg: '#10173a', border: '#33447a', text: '#eef3ff', muted: '#9fb3d9',
        accent: '#7cf3ff', onAccent: '#0b1026', card: '#1a2452', eyebrow: '#7cf3ff',
        stageText: '#eef3ff', stageBorder: '#33447a', resultBg: '#1a2452', resultText: '#eef3ff', resultMuted: '#9fb3d9',
      },
      tracks: [
        { id: 'orbit88', name: 'Orbit 88', desc: 'Bright arpeggio synthwave' },
        { id: 'ignition', name: 'Ignition Sequence', desc: 'Slow build, big drop at liftoff' },
        { id: 'zerog', name: 'Zero-G Drift', desc: 'Floaty ambient pads' },
      ],
      extras: [
        { id: 'voice', label: 'Countdown voice', on: true },
        { id: 'smoke', label: 'Smoke on liftoff', on: true },
        { id: 'stars', label: 'Star field', on: false },
        { id: 'patch', label: 'Mission patch', on: false },
      ],
    },
    race: {
      id: 'race', name: 'Horse race', headline: "And they're off!",
      font: "Rye, Georgia, serif", h1Size: 30, h1Upper: false,
      soundtrackLabel: 'banjo', extrasLabel: 'Race-day extras',
      action: 'Start the race', resultLabel: 'Winner by a nose', resultNote: 'Photo finish replays in slow motion',
      colors: {
        stageBg: '#1f5f2e', panelBg: '#f6ecd2', border: '#cdbb98', text: '#2b1a10', muted: '#6e5a45',
        accent: '#c8382c', onAccent: '#fff7ea', card: '#ecdfbf', eyebrow: '#ffd166',
        stageText: '#f6ecd2', stageBorder: '#8fbf98', resultBg: '#ecdfbf', resultText: '#2b1a10', resultMuted: '#6e5a45',
      },
      tracks: [
        { id: 'banjo', name: 'Banjo Breakdown', desc: 'Fast bluegrass picking' },
        { id: 'fiddle', name: 'Fiddle Gallop', desc: 'Fiddle and banjo, hoofbeat rhythm' },
        { id: 'porch', name: 'Porch Stomp', desc: 'Slow start, big finish' },
      ],
      extras: [
        { id: 'bell', label: 'Starting bell', on: true },
        { id: 'commentator', label: 'Commentator calls', on: true },
        { id: 'photo', label: 'Photo finish', on: false },
        { id: 'hooves', label: 'Hoofbeat rumble', on: false },
      ],
    },
    claw: {
      id: 'claw', name: 'Claw machine', headline: 'INSERT COIN',
      font: "'Press Start 2P', monospace", h1Size: 20, h1Upper: true,
      soundtrackLabel: '8-bit arcade', extrasLabel: 'Arcade extras',
      action: 'Drop the claw', resultLabel: 'Prize won', resultNote: 'Claw wobbles once before the drop',
      colors: {
        stageBg: '#2a1446', panelBg: '#1d0d33', border: '#5a3a86', text: '#f8eaff', muted: '#c3a9e0',
        accent: '#ffd23f', onAccent: '#1a0b2e', card: '#33184f', eyebrow: '#ffd23f',
        stageText: '#f8eaff', stageBorder: '#5a3a86', resultBg: '#33184f', resultText: '#f8eaff', resultMuted: '#c3a9e0',
      },
      tracks: [
        { id: 'coinop', name: 'Coin-Op Hero', desc: 'Chiptune with a bouncy bass' },
        { id: 'pixel', name: 'Pixel Prize', desc: 'Fast 8-bit melody' },
        { id: 'credit', name: 'Insert Credit', desc: 'Lo-fi arcade loop' },
      ],
      extras: [
        { id: 'wobble', label: 'Near-miss wobble', on: true },
        { id: 'chime', label: 'Prize chime', on: true },
        { id: 'tickets', label: 'Ticket counter', on: false },
        { id: 'joystick', label: 'Joystick sounds', on: false },
      ],
    },
    slots: {
      id: 'slots', name: 'Slot machine', headline: 'Feeling lucky?',
      font: "Limelight, Georgia, serif", h1Size: 32, h1Upper: false,
      soundtrackLabel: 'casino jazz', extrasLabel: 'Casino extras',
      action: 'Pull the lever', resultLabel: 'Jackpot', resultNote: 'Coins pour out when all three reels match',
      colors: {
        stageBg: '#3b0d14', panelBg: '#1a0508', border: '#6b3a2a', text: '#fbf3e2', muted: '#c9b28a',
        accent: '#e6b450', onAccent: '#2a0a0f', card: '#2e0d12', eyebrow: '#e6b450',
        stageText: '#fbf3e2', stageBorder: '#6b3a2a', resultBg: '#2e0d12', resultText: '#fbf3e2', resultMuted: '#c9b28a',
      },
      tracks: [
        { id: 'lucky7', name: 'Lucky Seven Swing', desc: 'Big-band swing with coin clinks' },
        { id: 'bossa', name: 'High Roller Bossa', desc: 'Smooth bossa nova' },
        { id: 'velvet', name: 'Velvet Lounge', desc: 'Late-night piano trio' },
      ],
      extras: [
        { id: 'coins', label: 'Coin shower', on: true },
        { id: 'lever', label: 'Lever pull', on: true },
        { id: 'lights', label: 'Jackpot lights', on: false },
        { id: 'clicks', label: 'Reel clicks', on: false },
      ],
    },
    disco: {
      id: 'disco', name: 'Disco wheel', headline: 'FRIDAY NIGHT FEVER',
      font: "Monoton, 'Space Grotesk', sans-serif", h1Size: 26, h1Upper: true,
      soundtrackLabel: 'disco', extrasLabel: 'Party extras',
      action: 'Spin the wheel', resultLabel: 'The wheel says', resultNote: 'Confetti bursts as the wheel stops',
      colors: {
        stageBg: '#12001f', panelBg: '#1c0630', border: '#4d2266', text: '#fff4fb', muted: '#d0a9d9',
        accent: '#ff3cac', onAccent: '#12001f', card: '#2a0c44', eyebrow: '#ff3cac',
        stageText: '#fff4fb', stageBorder: '#4d2266', resultBg: '#2a0c44', resultText: '#fff4fb', resultMuted: '#d0a9d9',
      },
      tracks: [
        { id: 'mirrorball', name: 'Mirrorball Fever', desc: 'Four-on-the-floor, strings' },
        { id: 'strut', name: 'Saturday Strut', desc: 'Funky bass and horns' },
        { id: 'rink', name: 'Roller Rink Funk', desc: 'Slick guitar groove' },
      ],
      extras: [
        { id: 'confetti', label: 'Confetti burst', on: true },
        { id: 'spotlight', label: 'Spotlight sweep', on: true },
        { id: 'tiles', label: 'Dance-floor tiles', on: false },
        { id: 'airhorn', label: 'Airhorn', on: false },
      ],
    },
  };

  const THEME_ORDER = ['rocket', 'race', 'claw', 'slots', 'disco'];
  // Default show for each day. Weekends reuse Friday's party.
  const DEFAULT_DAY_THEME = { mon: 'rocket', tue: 'race', wed: 'claw', thu: 'slots', fri: 'disco', sat: 'disco', sun: 'disco' };

  Object.assign(G, { THEMES, THEME_ORDER, DEFAULT_DAY_THEME });
})();
