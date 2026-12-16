# Gr4vy: Meet Presenter Picker

A Chrome extension (Manifest V3) that picks who shares their screen in your Google Meet standup, with a different show and soundtrack every weekday.

| Day | Show | What happens | Music |
|---|---|---|---|
| Mon | Rocket launch | 3-2-1 countdown, the chosen name boards the rocket and blasts off while the others keep orbiting | Space synth |
| Tue | Horse race | Numbered lanes, random speed boosts, checkered finish | Banjo / country |
| Wed | Claw machine | The claw grabs a plush name, and can fake-drop someone once for suspense | 8-bit arcade |
| Thu | Slot machine | Three reels land on the same name, then a coin shower | Casino jazz |
| Fri | Disco wheel | A name wheel beside a mirror ball, with lights and confetti | Disco funk |

Weekends use Friday's show. You can change any day's show in the options page, or switch today's show from the picker itself.

## Install

1. Unzip `gr4vy-meet-picker.zip`. You get a folder called `gr4vy-meet-picker`.
2. In Chrome, go to `chrome://extensions`.
3. Turn on **Developer mode** (top right).
4. Click **Load unpacked** and choose the `gr4vy-meet-picker` folder (the one that contains `manifest.json`).
5. Optional: pin Gr4vy from the puzzle-piece menu so the G icon sits in your toolbar.
6. Join a Google Meet call. A round **G** button appears at the bottom right, above Meet's toolbar. Click it to open the picker. You can drag the button anywhere; it remembers where you put it.

To update later, replace the folder's files and press the reload arrow on Gr4vy's card in `chrome://extensions`. Meet tabs that are already open switch to the new version on their own; you don't need to refresh them.

## Using it

- **Lineup.** Names come from Meet's People panel. If only video tiles are visible, Gr4vy opens the People panel to read the full list. **Refresh** reads it again, **Add** adds a name by hand, and **Edit** lets you type the whole list (one name per line). "Use names from the call" switches back to automatic.
- **Skip** takes someone out for today only. **Undo skip** puts them back. Skips clear at midnight.
- **Rules.** Anyone who already presented this week is crossed out with their day ("Went Mon") and left out of the draw. The history resets every Monday. When everyone on the call has gone, the pool refills.
- **Pick again** cancels the last pick and runs the show again with someone else (unless they're the only one left). **Done** closes the picker.
- **Soundtrack.** There are three tracks per day. Click a row to choose it, and click its play button to preview it. The picker remembers your choice per day. Music starts with the show (you can turn that off in options), and the speaker button mutes everything.
- **Extras.** These are four toggleable effects per show, such as the countdown voice, photo finish, near-miss wobble, coin shower, airhorn and dance-floor tiles. Switching on an extra that makes a sound plays a short preview of it.

**Everyone on the call hears the show.** Gr4vy mixes the picker's music and sound effects into your microphone, so the call hears them whatever you share (a tab, a window or your whole screen), even while you're muted in Meet. Turn this off with "Send to the call" in the options page. Notes:
- After installing or updating, refresh the Meet tab (or rejoin) once, because the mixing has to be in place before Meet joins the call. The picker shows a 🔊 line when it's on. If it asks you to click the page, click anywhere on Meet once (Chrome only lets a page start audio after a click).
- The sound is added after Meet's own noise cancellation, so Meet doesn't filter the music out.
- The spoken countdown and commentator come from your computer's speech and can't be mixed in. Only you hear them.
- Wear headphones so your mic doesn't pick the music up a second time. If the music sounds choppy to others, turn off Meet's noise cancellation (Meet settings › Audio), which treats music as noise.

## Find music

In the options page, **Find music** searches openly licensed music on [Openverse](https://openverse.org) (Jamendo, Freesound and Wikimedia Commons). Type something like "christmas" or tap a suggestion, preview a track with its play button, choose a day and press **Add**. The picker's **+ Find more music** link opens the same search.

- The license filter defaults to tracks that are OK for work use. "Public domain only" needs no credit; "Any open license" also shows non-commercial tracks.
- The first time you add from a music site (for example `cdn.freesound.org`), Chrome asks you to allow Gr4vy to download from it.
- Added tracks are saved like uploads, so they play inside Meet without a connection. Each one keeps its creator and license, shown in the options page and in the picker. If you share a track's audio with others, credit it as its license asks (hover a track in the options page to see the full credit).

## Options page

Right-click the G toolbar icon and choose **Options**, or click the icon when you're not on a Meet tab. From there you can:

- Choose the show for each weekday.
- Show or hide each built-in track, pick the default track, and preview tracks.
- **Upload your own audio** (MP3, M4A, OGG or WAV, up to 15 MB each) for any day. Uploads stay in the extension's local storage.
- Set the volume, mute, and whether music starts automatically.
- Reset this week's history, clear today's skips, or forget a hand-edited lineup.

## Music and licensing

- All built-in music (15 loops) and sound effects are original and **synthesized live with the Web Audio API** (`src/lib/music.js`, `src/lib/audio.js`). There are no third-party audio files. The countdown and commentator voices use Chrome's text-to-speech with your computer's installed voices. If you hear no voice, check that your computer has a speech voice installed (macOS: System Settings › Accessibility › Spoken Content).
- The fonts are bundled from Google Fonts under the SIL Open Font License. The license texts are in `assets/fonts/`.
- Animations are SVG and Canvas with no frameworks or build step.

## When Meet changes its page

Google changes Meet's markup from time to time. Everything that reads Meet's DOM lives in **one file, `src/lib/meet-dom.js`**, and the selectors are at the top of it. If names stop appearing, use Add or Edit in the lineup meanwhile, and update those selectors.

## Files

```
manifest.json
src/background.js        toolbar icon opens the picker or the options page
src/lib/util.js          dates, storage, helpers, font loading
src/lib/themes.js        the five shows: colors, fonts, copy, tracks, extras
src/lib/state.js         settings, weekly history, skips and the picker rules
src/lib/meet-dom.js      reads participant names from Meet (selectors live here)
src/lib/audio.js         Web Audio engine: instruments, drums, sound effects, playback
src/lib/music.js         the 15 original loops
src/scenes/*.js          the five animated scenes plus shared particles
src/content/*.js         overlay UI, styles and the content-script entry point
options/                 options page
assets/fonts/            bundled fonts and their OFL licenses
icons/                   extension icons
```
