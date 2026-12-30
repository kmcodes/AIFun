// Breaks up normal running with random events. Knows nothing about forests or monkeys.
const Director = (() => {
  const EVENTS = {
    shower: { name: 'Banana shower!', seconds: 6, obstacles: false },
    rush: { name: 'Obstacle rush!', seconds: 7, obstacles: true },
  };
  const WARN = 1.5;                 // banner time before an event, with nothing new coming
  const RUSH_GAP = 0.9;             // seconds between obstacles in a rush; a full jump lasts 0.79

  function createDirector(random = Math.random) {
    let left = 10.5, recent = [];   // so the first event starts at about 12 s
    const d = {
      phase: 'calm', event: null,
      get banner() { return d.phase === 'warn' ? EVENTS[d.event].name : null; },
      get obstacles() { return d.phase === 'calm' || (d.phase === 'event' && EVENTS[d.event].obstacles); },
      update(dt) {
        left -= dt;
        if (left > 0) return;
        if (d.phase === 'calm') {
          let keys = Object.keys(EVENTS);
          if (recent.length === 2 && recent[0] === recent[1]) keys = keys.filter(k => k !== recent[0]);
          d.event = keys[Math.floor(random() * keys.length)];
          recent = [...recent, d.event].slice(-2);
          d.phase = 'warn'; left = WARN;
        } else if (d.phase === 'warn') {
          d.phase = 'event'; left = EVENTS[d.event].seconds;
        } else {
          d.phase = 'calm'; d.event = null; left = 18.5 + random() * 10;
        }
      },
    };
    return d;
  }

  return { createDirector, RUSH_GAP };
})();
if (typeof module !== 'undefined') module.exports = Director;
