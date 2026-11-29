// Big picture icons for the chapter menu on the title page: one per chapter, all in the same style
// (gold line drawings with a little colour, on a dark round badge). Plain inline SVG, no files.
const GOLD = '#ffd77a', DEEP = '#141a36';
const badge = (inner) => `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <circle cx="32" cy="32" r="30" fill="${DEEP}" stroke="${GOLD}" stroke-width="2"/>
  <g fill="none" stroke="${GOLD}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${inner}</g></svg>`;

export const CHAPTER_ICONS = {
  // Campfire: crossed logs and a flame, with a spark
  1: badge(`<path d="M17 47 L47 39 M17 39 L47 47" stroke="#c48a52" stroke-width="4"/>
    <path d="M32 41 C22 37 24 27 30 21 C30 27 34 28 34 24 C40 29 43 37 32 41 Z" fill="#ff8a3a" stroke="#ffb347"/>
    <path d="M32 40 C28 37 29 32 32 29 C35 33 36 37 32 40 Z" fill="#ffe27a" stroke="none"/>
    <circle cx="41" cy="18" r="1.3" fill="#ffb347" stroke="none"/>`),
  // Stonehenge: a trilithon with the midsummer Sun rising between the stones
  2: badge(`<circle cx="32" cy="38" r="7" fill="#ffb347" stroke="none" opacity="0.9"/>
    <path d="M12 46 L52 46" stroke="#7a8a5a"/>
    <rect x="16" y="22" width="9" height="24" rx="1.5" fill="#8f8a7e"/><rect x="39" y="22" width="9" height="24" rx="1.5" fill="#8f8a7e"/>
    <rect x="14" y="16" width="36" height="7" rx="1.5" fill="#a59f90"/>`),
  // The Nile: a pyramid by the river, with Sirius bright above it
  3: badge(`<path d="M14 44 L32 20 L50 44 Z" fill="#d9b26a"/><path d="M32 20 L36 44" opacity="0.6"/>
    <path d="M10 49 C18 46 24 52 32 49 C40 46 46 52 54 49" stroke="#5aa7e0"/>
    <path d="M47 10 L47 20 M42 15 L52 15 M43.5 11.5 L50.5 18.5 M50.5 11.5 L43.5 18.5" stroke="#dff0ff" stroke-width="1.6"/>
    <circle cx="47" cy="15" r="2.2" fill="#ffffff" stroke="none"/>`),
  // Babylon: the ziggurat under a red eclipsed Moon
  4: badge(`<circle cx="44" cy="17" r="7" fill="#a8341e" stroke="#e0643a"/><path d="M39 13 A7 7 0 0 1 50 21" stroke="#ffb38a" stroke-width="1.4" opacity="0.8"/>
    <path d="M12 48 L52 48 L48 41 L16 41 Z M18 41 L22 34 L42 34 L46 41 M24 34 L27 27 L37 27 L40 34" fill="#c89a5a"/>
    <path d="M30 27 L30 22 L34 22 L34 27"/>`),
  // Greece: a temple front, and the round Earth's shadow on the Moon
  5: badge(`<path d="M13 25 L32 14 L51 25 Z" fill="#e8e2d0"/><path d="M14 27 L50 27"/>
    <path d="M19 29 L19 44 M26 29 L26 44 M33 29 L33 44 M40 29 L40 44 M46 29 L46 44" stroke="#e8e2d0" stroke-width="3"/>
    <path d="M12 47 L52 47"/>`),
  // Antikythera: a bronze gear wheel with its little pointer
  6: badge(`<path d="M32 13 l3 5 5-1 1 5 5 1-1 5 5 3-5 3 1 5-5 1-1 5-5-1-3 5-3-5-5 1-1-5-5-1 1-5-5-3 5-3-1-5 5-1 1-5 5 1 z" fill="#4f8f73" stroke="#9ad0a0"/>
    <circle cx="32" cy="32" r="6" fill="${DEEP}" stroke="#9ad0a0"/><path d="M32 32 L41 25" stroke="${GOLD}" stroke-width="2.6"/>
    <circle cx="32" cy="32" r="1.8" fill="${GOLD}" stroke="none"/>`),
  // Ptolemy: Earth in the middle of nested spheres, Mars riding its small circle
  7: badge(`<circle cx="32" cy="32" r="21" opacity="0.55"/><circle cx="32" cy="32" r="14" opacity="0.8"/>
    <circle cx="32" cy="32" r="5" fill="#3f7fd0" stroke="#9cc8ff"/>
    <circle cx="46" cy="21" r="5" stroke="#e0643a" stroke-width="1.6"/><circle cx="50" cy="19" r="2.2" fill="#e0643a" stroke="none"/>
    <circle cx="18" cy="42" r="2.6" fill="#ffd77a" stroke="none"/>`),
  // Copernicus: the Sun in the middle, the planets' circles round it
  8: badge(`<circle cx="32" cy="32" r="22" opacity="0.5"/><circle cx="32" cy="32" r="15" opacity="0.7"/><circle cx="32" cy="32" r="9" opacity="0.9"/>
    <circle cx="32" cy="32" r="4.5" fill="${GOLD}" stroke="none"/>
    <circle cx="47" cy="32" r="2.6" fill="#3f7fd0" stroke="none"/><circle cx="20" cy="17" r="2.2" fill="#e0643a" stroke="none"/>`),
  // Kepler: an ellipse with the Sun at one focus
  10: badge(`<ellipse cx="32" cy="32" rx="21" ry="14" opacity="0.85"/><circle cx="40" cy="32" r="4.5" fill="${GOLD}" stroke="none"/>
    <circle cx="24" cy="32" r="1.6" fill="#cfd8ff" stroke="none"/><circle cx="18" cy="22" r="3" fill="#e0643a" stroke="none"/>`),
  // Galileo: a telescope tube, Jupiter and its four moons in a row
  11: badge(`<path d="M12 46 L34 30" stroke-width="5"/><path d="M10 48 L13 45" stroke-width="7"/>
    <circle cx="44" cy="20" r="4.5" fill="${GOLD}" stroke="none"/><circle cx="33" cy="20" r="1.6" fill="#cfd8ff" stroke="none"/>
    <circle cx="38" cy="20" r="1.6" fill="#cfd8ff" stroke="none"/><circle cx="51" cy="20" r="1.6" fill="#cfd8ff" stroke="none"/><circle cx="56" cy="20" r="1.6" fill="#cfd8ff" stroke="none"/>`),
  // Newton: an apple, and a cannonball's orbit round a little Earth with a mountain
  12: badge(`<circle cx="32" cy="34" r="20" opacity="0.6" stroke-dasharray="3 3"/><circle cx="32" cy="34" r="12" fill="#3f7fd0" stroke="#9cc8ff"/>
    <path d="M29 23 L32 16 L35 23" fill="#8a7a60" stroke="#c8b898" stroke-width="1.6"/><circle cx="50" cy="26" r="2.4" fill="${GOLD}" stroke="none"/>
    <circle cx="16" cy="15" r="5" fill="#c8281c" stroke="#ff7a5a" stroke-width="1.4"/><path d="M16 10 L17 6" stroke="#6aa040" stroke-width="1.6"/>`),
  // Sputnik: the shiny ball with its four antennas, and the rocket's trail curving up
  14: badge(`<path d="M12 52 C20 50 26 44 30 36" stroke="#ff9a40" stroke-width="2.6" opacity="0.9"/>
    <circle cx="38" cy="26" r="8" fill="#e8ecf2" stroke="#ffffff"/><circle cx="35.5" cy="23.5" r="2.4" fill="#ffffff" stroke="none"/>
    <path d="M33 31 L16 44 M35 33 L22 50 M31 29 L12 38 M37 34 L28 52" stroke="#c8d0dc" stroke-width="1.4"/>
    <path d="M48 12 l1 3 3 1 -3 1 -1 3 -1 -3 -3 -1 3 -1z" fill="${GOLD}" stroke="none"/>`),
  // The rocket dreamers: a rocket climbing on its flame
  13: badge(`<path d="M32 10 C38 16 40 24 40 34 L40 42 L24 42 L24 34 C24 24 26 16 32 10 Z" fill="#e8e2d0" stroke="none"/>
    <circle cx="32" cy="26" r="3.2" fill="${DEEP}" stroke="none"/><path d="M24 36 L18 46 L24 44 Z M40 36 L46 46 L40 44 Z" fill="#c0503a" stroke="none"/>
    <path d="M27 44 Q32 58 37 44 Z" fill="${GOLD}" stroke="none"/>`),
  // Tycho: the W of Cassiopeia with the bright new star above it
  9: badge(`<path d="M14 40 L22 32 L30 42 L38 33 L48 40" stroke-width="2" opacity="0.8"/>
    <path d="M32 12 l3 8 8 1-6 5 2 8-7-4-7 4 2-8-6-5 8-1z" fill="${GOLD}" stroke="none"/>`),
  // ---------- Era 3: The Space Race ----------
  // First travellers: Laika's head at her porthole
  15: badge(`<circle cx="32" cy="33" r="17" fill="#27305a" stroke="#c8d0dc" stroke-width="3"/>
    <path d="M22 24 L25 33 L39 33 L42 24 L36 28 L28 28 Z" fill="#e8dcc4" stroke="none"/><ellipse cx="32" cy="36" rx="8" ry="7.5" fill="#e8dcc4" stroke="none"/>
    <circle cx="28.5" cy="34" r="1.5" fill="${DEEP}" stroke="none"/><circle cx="35.5" cy="34" r="1.5" fill="${DEEP}" stroke="none"/><ellipse cx="32" cy="39" rx="2.2" ry="1.6" fill="#3a2a20" stroke="none"/>`),
  // Gagarin: the white helmet with its red letters
  16: badge(`<path d="M15 36 A17 17 0 0 1 49 36 L49 44 Q32 52 15 44 Z" fill="#f0f0ec" stroke="none"/>
    <path d="M21 36 A11 9 0 0 1 43 36 L43 41 Q32 46 21 41 Z" fill="#27305a" stroke="#c8d0dc" stroke-width="1.6"/>
    <path d="M24 26 L40 26" stroke="#c8302a" stroke-width="5"/><path d="M19 46 Q32 54 45 46" stroke="#e8742a" stroke-width="4"/>`),
  // The Mercury Seven: the little black capsule with its red escape tower
  17: badge(`<path d="M24 46 L26 30 L29 24 L35 24 L38 30 L40 46 Z" fill="#3a3e48" stroke="#c8d0dc" stroke-width="1.6"/>
    <path d="M22 46 Q32 51 42 46" stroke="#c48a52" stroke-width="3"/><rect x="29.5" y="19" width="5" height="5" fill="#3a3e48" stroke="#c8d0dc" stroke-width="1.2"/>
    <path d="M30 19 L32 9 L34 19 M31 14 L33 14" stroke="#e0503a" stroke-width="1.8"/><rect x="29.5" y="33" width="5" height="5" rx="1" fill="#8ab0d0" stroke="none"/>`),
  // Seagull and the spacewalk: a cosmonaut floating on his cord
  18: badge(`<path d="M10 50 Q32 40 54 50" stroke="#5aa7e0" stroke-width="2.6"/>
    <path d="M14 20 C22 30 20 36 30 30" stroke="#e8dcc4" stroke-width="1.6"/><rect x="8" y="14" width="9" height="8" rx="2" fill="#8f8a7e" stroke="none"/>
    <circle cx="38" cy="21" r="5.5" fill="#f0f0ec" stroke="none"/><rect x="35" y="19" width="6.5" height="4" rx="2" fill="#27305a" stroke="none"/>
    <path d="M38 27 L37 37 M38 29 L30 30 M38 29 L46 25 M37 37 L32 44 M37 37 L43 43" stroke="#f0f0ec" stroke-width="3.4"/>`),
  // Meeting in orbit: two Gemini capsules nose to nose
  19: badge(`<path d="M9 38 L16 26 L27 29 L30 33 L27 37 L16 44 Z" fill="#3a3e48" stroke="#c8d0dc" stroke-width="1.6"/>
    <path d="M55 26 L48 38 L37 35 L34 31 L37 27 L48 20 Z" fill="#f0f0ec" stroke="#c8d0dc" stroke-width="1.6"/>
    <path d="M32 26 L32 22 M30 40 L29 44 M35 23 L37 20" stroke-width="1.4"/><path d="M12 52 Q32 44 52 52" stroke="#5aa7e0" stroke-width="2.4"/>`),
  // Losses and the giant: the Saturn V by its red tower
  20: badge(`<path d="M41 50 L41 14 M47 50 L47 14 M41 14 L47 14 M41 22 L47 30 M47 22 L41 30 M41 34 L47 42 M47 34 L41 42" stroke="#e0503a" stroke-width="1.5"/>
    <path d="M24 50 L24 28 L26.5 24 L26.5 16 L29 10 L31.5 16 L31.5 24 L34 28 L34 50 Z" fill="#f0f0ec" stroke="none"/>
    <path d="M24 34 L34 34 M26.5 20 L31.5 20" stroke="${DEEP}" stroke-width="2.4"/><path d="M22 50 L24 44 M36 50 L34 44" stroke="#3a3e48" stroke-width="2.4"/><path d="M29 10 L29 6" stroke-width="1.4"/>`),
  // Earthrise: the blue Earth coming up over the grey Moon
  21: badge(`<circle cx="36" cy="27" r="10" fill="#2a6ac0" stroke="#8ac8ff" stroke-width="1.4"/><path d="M30 24 Q34 20 38 24 Q36 29 31 28 Z" fill="#5aa85a" stroke="none"/><path d="M36 31 Q41 29 44 31" stroke="#ffffff" stroke-width="2"/>
    <clipPath id="ico21"><circle cx="32" cy="32" r="29"/></clipPath><path clip-path="url(#ico21)" d="M3 52 Q20 34 44 40 Q54 42 61 50 L61 62 L3 62 Z" fill="#8f8a84" stroke="none"/><ellipse cx="22" cy="46" rx="5" ry="1.8" stroke="#5a5650" stroke-width="1.4"/><ellipse cx="40" cy="48" rx="3.4" ry="1.2" stroke="#5a5650" stroke-width="1.2"/>`),
  // Apollo 11 · Launch morning: the Sun coming up behind the rocket on its pad
  22: badge(`<circle cx="32" cy="42" r="13" fill="#ffb347" stroke="none" opacity="0.9"/><path d="M10 46 L54 46" stroke="#7a8a5a"/>
    <path d="M29 46 L29 26 L32 16 L35 26 L35 46 Z" fill="#f0f0ec" stroke="none"/><path d="M29 32 L35 32" stroke="${DEEP}" stroke-width="2"/><path d="M40 46 L40 20 M40 26 L35 26 M40 34 L35 34" stroke="#e0503a" stroke-width="1.6"/>`),
  // Apollo 11 · Liftoff: the Saturn V climbing on its fire
  23: badge(`<path d="M27 40 L27 22 L32 9 L37 22 L37 40 Z" fill="#f0f0ec" stroke="none"/><path d="M27 28 L37 28" stroke="${DEEP}" stroke-width="2.4"/>
    <path d="M27 36 L22 42 L27 41 Z M37 36 L42 42 L37 41 Z" fill="#3a3e48" stroke="none"/><path d="M26 41 Q32 62 38 41 Z" fill="#ff8a3a" stroke="#ffb347"/><path d="M29.5 41 Q32 52 34.5 41 Z" fill="#ffe27a" stroke="none"/>`),
  // Apollo 11 · To the Moon: a dotted path from the Earth to the Moon
  24: badge(`<circle cx="17" cy="45" r="8" fill="#2a6ac0" stroke="#8ac8ff" stroke-width="1.4"/><path d="M12 43 Q16 39 20 43 Q18 47 13 46 Z" fill="#5aa85a" stroke="none"/>
    <circle cx="47" cy="18" r="6" fill="#c8c4bc" stroke="none"/><path d="M24 39 Q34 36 41 24" stroke-dasharray="1 5" stroke-width="2.6"/><path d="M36 26 l5 -3 -1 6z" fill="${GOLD}" stroke="none"/>`),
  // Apollo 11 · Lunar orbit: the ship going round the Moon
  25: badge(`<circle cx="32" cy="34" r="12" fill="#c8c4bc" stroke="none"/><circle cx="28" cy="31" r="2.6" fill="#9a968e" stroke="none"/><circle cx="36" cy="38" r="2" fill="#9a968e" stroke="none"/>
    <path d="M12 40 A22 9 -20 0 1 52 26" opacity="0.85"/><path d="M52 26 A22 9 -20 0 1 46 38" opacity="0.4"/><path d="M48 21 l6 2 -4 5z" fill="#f0f0ec" stroke="none"/>`),
  // Apollo 11 · The landing: the Eagle coming down
  26: badge(`<path d="M24 22 L40 22 L43 30 L21 30 Z" fill="#c8ccd0" stroke="none"/><rect x="22" y="30" width="20" height="7" fill="#c8a040" stroke="none"/>
    <path d="M23 36 L15 48 M41 36 L49 48 M12 48 L18 48 M46 48 L52 48" stroke="#c8a040" stroke-width="2"/><path d="M29 37 L32 43 L35 37 Z" fill="#3a3e48" stroke="none"/>
    <path d="M30 45 L28 51 M34 45 L36 51 M32 45 L32 53" stroke="#ffb347" stroke-width="1.6"/><path d="M8 56 L56 56" stroke="#8f8a84" stroke-width="3"/><rect x="29" y="24" width="6" height="4" fill="${DEEP}" stroke="none"/>`),
  // Apollo 11 · The moonwalk: one small bootprint
  27: badge(`<rect x="23" y="11" width="18" height="42" rx="9" fill="#8f8a84" stroke="#5a5650" stroke-width="1.6"/>
    <path d="M26 18 L38 18 M26 23 L38 23 M26 28 L38 28 M26 33 L38 33 M26 38 L38 38 M26 43 L38 43 M27 48 L37 48" stroke="#3a3832" stroke-width="2.6"/>`),
  // Apollo 11 · Leaving the Moon: the top half lifting off, the flag left behind
  28: badge(`<path d="M8 54 L56 54" stroke="#8f8a84" stroke-width="3"/><rect x="18" y="44" width="16" height="6" fill="#c8a040" stroke="none"/><path d="M19 50 L14 54 M33 50 L38 54" stroke="#c8a040" stroke-width="2"/>
    <path d="M20 22 L32 22 L35 30 L17 30 Z" fill="#c8ccd0" stroke="none"/><path d="M23 32 L22 39 M26 32 L26 41 M29 32 L30 39" stroke="#ffb347" stroke-width="1.6"/>
    <path d="M46 54 L46 36" stroke-width="1.6"/><path d="M46 36 L55 36 L55 43 L46 43 Z" fill="#f0f0f0" stroke="none"/><path d="M46 39.5 L55 39.5" stroke="#c8302a" stroke-width="1.6"/>`),
  // Apollo 11 · Homecoming: the capsule under its three parachutes
  29: badge(`<path d="M10 22 A7 7 0 0 1 24 22 Z" fill="#e8742a" stroke="#f0f0ec" stroke-width="1.2"/><path d="M25 18 A7 7 0 0 1 39 18 Z" fill="#f0f0ec" stroke="#e8742a" stroke-width="1.2"/><path d="M40 22 A7 7 0 0 1 54 22 Z" fill="#e8742a" stroke="#f0f0ec" stroke-width="1.2"/>
    <path d="M11 22 L30 40 M23 22 L31 40 M26 18 L31 40 M38 18 L33 40 M41 22 L33 40 M53 22 L34 40" stroke-width="0.9" opacity="0.8"/>
    <path d="M27 46 L30 39 L34 39 L37 46 Z" fill="#c8ccd0" stroke="none"/><path d="M10 51 C18 48 24 54 32 51 C40 48 46 54 54 51" stroke="#5aa7e0"/>`),
  // Apollo 13 · A routine flight: the mission's number among the stars
  30: badge(`<text x="32" y="42" text-anchor="middle" font-family="Georgia, serif" font-size="27" font-weight="bold" fill="${GOLD}" stroke="none">13</text>
    <path d="M14 16 l1 3 3 1 -3 1 -1 3 -1 -3 -3 -1 3 -1z M50 44 l1 3 3 1 -3 1 -1 3 -1 -3 -3 -1 3 -1z" fill="#dff0ff" stroke="none"/><path d="M14 50 Q32 44 50 14" stroke-dasharray="1 5" opacity="0.7"/>`),
  // Apollo 13 · "We've had a problem": the burst oxygen tank
  31: badge(`<rect x="13" y="24" width="30" height="17" rx="3" fill="#c8ccd0" stroke="none"/><path d="M43 26 L52 32.5 L43 39 Z" fill="#f0f0ec" stroke="none"/><path d="M13 28 L7 32.5 L13 37 Z" fill="#3a3e48" stroke="none"/>
    <path d="M24 24 L21 17 L27 20 L28 12 L32 20 L37 15 L34 24 Z" fill="#ff8a3a" stroke="#ffe27a" stroke-width="1.2"/><path d="M22 24 L35 24" stroke="${DEEP}" stroke-width="3"/>
    <circle cx="18" cy="13" r="1.4" fill="#dff0ff" stroke="none"/><circle cx="40" cy="10" r="1.2" fill="#dff0ff" stroke="none"/><circle cx="30" cy="7" r="1" fill="#dff0ff" stroke="none"/>`),
  // Apollo 13 · The lifeboat: the Lunar Module carrying them round the Moon
  32: badge(`<circle cx="46" cy="18" r="9" fill="#c8c4bc" stroke="none"/><circle cx="43" cy="16" r="2" fill="#9a968e" stroke="none"/>
    <path d="M18 30 L32 30 L35 38 L15 38 Z" fill="#c8ccd0" stroke="none"/><rect x="16" y="38" width="18" height="6" fill="#c8a040" stroke="none"/><path d="M17 44 L11 52 M33 44 L39 52" stroke="#c8a040" stroke-width="2"/>
    <path d="M50 44 Q58 20 46 6" stroke-dasharray="1 5" opacity="0.7"/><rect x="22" y="32" width="6" height="4" fill="${DEEP}" stroke="none"/>`),
  // Apollo 13 · Square peg, round hole: the air filter they built from what was on board
  33: badge(`<rect x="12" y="22" width="24" height="24" rx="2" fill="#c8ccd0" stroke="#8f8a7e"/><path d="M16 26 L32 26 M16 30 L32 30 M16 34 L32 34 M16 38 L32 38 M16 42 L32 42" stroke="#8f8a7e" stroke-width="1.2"/>
    <path d="M36 34 C42 34 42 20 50 20" stroke="#e8dcc4" stroke-width="5"/><circle cx="50" cy="20" r="5" fill="${DEEP}" stroke="#e8dcc4" stroke-width="2.4"/><path d="M12 30 L36 30" stroke="#8a8e90" stroke-width="3.4" opacity="0.9"/>`),
  // Apollo 13 · Coming home: the capsule blazing back into the air
  34: badge(`<path d="M12 12 L34 34 M20 10 L38 30 M10 20 L30 38" stroke="#ff8a3a" stroke-width="2.4" opacity="0.85"/>
    <path d="M30 42 L44 28 L50 34 L50 44 L40 50 Z" fill="#c8ccd0" stroke="none"/><path d="M30 42 Q33 51 40 50" stroke="#ffe27a" stroke-width="3.4"/><path d="M27 43 Q32 56 43 53" stroke="#ff8a3a" stroke-width="2"/>`),
  // The handshake: Apollo and Soyuz joined above the Earth
  35: badge(`<rect x="9" y="24" width="15" height="11" rx="2" fill="#c8ccd0" stroke="none"/><path d="M24 25 L30 29.5 L24 34 Z" fill="#f0f0ec" stroke="none"/><rect x="30" y="27.5" width="5" height="4" fill="#3a3e48" stroke="none"/>
    <circle cx="39" cy="29.5" r="4.6" fill="#5a7a5a" stroke="none"/><rect x="43" y="25" width="9" height="9" rx="1.5" fill="#6a8a6a" stroke="none"/><path d="M47.5 25 L47.5 16 M47.5 34 L47.5 43" stroke-width="1.2"/><rect x="43.5" y="12" width="8" height="5" fill="#2a4a8a" stroke="none"/><rect x="43.5" y="42" width="8" height="5" fill="#2a4a8a" stroke="none"/>
    <path d="M10 53 Q32 45 54 53" stroke="#5aa7e0" stroke-width="2.6"/>`),
};
