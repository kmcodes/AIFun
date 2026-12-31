// Breaks up normal running with random events. Knows nothing about forests or monkeys.
const Director = (() => {
  const EVENTS = {
    shower: { name: 'Banana shower!', seconds: 6, obstacles: false },
    rush: { name: 'Obstacle rush!', seconds: 7, obstacles: true },
    vines: { name: 'Vine gorge!', hint: 'Hold to grab, let go to fly', seconds: 9, obstacles: false },
  };
  const WARN = 1.5;                 // banner time before an event, with nothing new coming
  const RUSH_GAP = 0.9;             // seconds between obstacles in a rush; a full jump lasts 0.79

  // only: always that event, almost at once (for trying one out)
  // seen: events the player has met; until there are two, new ones come quickly. Kept by the caller.
  function createDirector(random = Math.random, only, seen = new Set()) {
    const early = () => seen.size < 2;
    // the first event starts at about 10 s for a new player, 12 s afterwards
    let left = EVENTS[only] ? 0.5 : early() ? 8.5 : 10.5, recent = [];
    const d = {
      phase: 'calm', event: null,
      get hint() { return d.phase === 'warn' && EVENTS[d.event].hint || null; },
      get banner() { return d.phase === 'warn' ? EVENTS[d.event].name : null; },
      get obstacles() { return d.phase === 'calm' || (d.phase === 'event' && EVENTS[d.event].obstacles); },
      update(dt) {
        left -= dt;
        if (left > 0) return;
        if (d.phase === 'calm') {
          let keys = Object.keys(EVENTS);
          if (early()) keys = keys.filter(k => !seen.has(k));
          else if (recent.length === 2 && recent[0] === recent[1]) keys = keys.filter(k => k !== recent[0]);
          d.event = EVENTS[only] ? only : keys[Math.floor(random() * keys.length)];
          recent = [...recent, d.event].slice(-2);
          d.phase = 'warn'; left = WARN;
        } else if (d.phase === 'warn') {
          d.phase = 'event'; left = EVENTS[d.event].seconds;
          seen.add(d.event);
        } else {
          d.phase = 'calm'; d.event = null;
          left = EVENTS[only] ? 3 : early() ? 1.5 : 18.5 + random() * 10;
        }
      },
    };
    return d;
  }

  return { createDirector, RUSH_GAP };
})();
if (typeof module !== 'undefined') module.exports = Director;
