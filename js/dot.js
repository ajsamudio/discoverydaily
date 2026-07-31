// Dot — the mini-Earth navigator.
// Plain DOM/SVG (no three.js): crisper than a 3D sphere and far more expressive.
// Walks its orbit around the hero globe, then follows you down the page.
import { dotTargetPx } from './stage.js';

const layer  = document.getElementById('dot-layer');
const el     = document.getElementById('dot');
const bubble = document.getElementById('dot-bubble');
const bubbleText = bubble.querySelector('span');
const eyeGroup = document.getElementById('d-eyegroup');
const pupils = document.getElementById('d-pupils');
const mouth  = document.getElementById('d-mouth');
if (!el) throw new Error('Dot markup missing');

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

const MOUTH = {
  smile: 'M99 121 Q111 134 123 120',
  grin:  'M96 118 Q111 141 126 117',
  oh:    'M105 122 Q111 117 117 122 Q111 133 105 122',
  flat:  'M101 125 Q111 129 122 125',
};

/* ---------------- state ---------------- */
let x = innerWidth * 0.7, y = innerHeight * 0.55;   // current position
let vx = 0, vy = 0;                                  // spring velocity
let started = false;
let look = { x: 0, y: 0 };                           // pupil offset
let pointer = { x: innerWidth / 2, y: innerHeight / 2, seen: false };
let bubbleTimer = 0, spinTimer = 0;

/* ---------------- speech ---------------- */
function say(text, ms = 4200) {
  bubbleText.textContent = text;
  bubble.classList.add('show');
  clearTimeout(bubbleTimer);
  bubbleTimer = setTimeout(() => bubble.classList.remove('show'), ms);
}

/* ---------------- interactions (on Dot only) ---------------- */
const SPINS = ['Wheee!', 'Round we go.', "That's 360° of history.",
               'One rotation. One day.', 'Again? Go on then.'];

el.addEventListener('click', (e) => {
  e.stopPropagation();                    // never let a page click reach Dot
  if (reduced) { say(SPINS[0]); return; }
  el.classList.add('spinning');
  mouth.setAttribute('d', MOUTH.grin);
  clearTimeout(spinTimer);
  spinTimer = setTimeout(() => {
    el.classList.remove('spinning');
    mouth.setAttribute('d', MOUTH.smile);
  }, 880);
  say(SPINS[Math.floor(Math.random() * SPINS.length)], 2400);
});

el.addEventListener('pointerenter', () => {
  mouth.setAttribute('d', MOUTH.grin);
});
el.addEventListener('pointerleave', () => {
  mouth.setAttribute('d', MOUTH.smile);
});

addEventListener('pointermove', (e) => {
  pointer.x = e.clientX; pointer.y = e.clientY; pointer.seen = true;
}, { passive: true });

/* ---------------- section-aware lines ("peek in" / "caption point") ------- */
const LINES = {
  features: "Everything here is fact-checked. I watch closely.",
  shop:     "This one's my favourite — five pages, no login.",
  faq:      "Ask away. I've heard them all.",
  contact:  "Say hello — we actually reply.",
};
let pointing = false;
const io = new IntersectionObserver((entries) => {
  entries.forEach((en) => {
    if (!en.isIntersecting) {
      if (en.target.id === 'shop') { pointing = false; el.classList.remove('pointing'); }
      return;
    }
    const line = LINES[en.target.id];
    if (line) say(line, 5000);
    if (en.target.id === 'shop' && !reduced) { pointing = true; el.classList.add('pointing'); }
  });
}, { threshold: 0.42 });
['features', 'shop', 'faq', 'contact'].forEach((id) => {
  const s = document.getElementById(id);
  if (s) io.observe(s);
});

// greeting, once the page has settled
setTimeout(() => { if (scrollY < innerHeight * 0.4) say("Hi — I'm Dot. Scroll on, I'll come with you.", 5200); }, 1600);

/* ---------------- animation loop ---------------- */
let last = performance.now();
let blinkIn = 2.2;
let bubbleW = 0, bubbleH = 0;

function frame(now) {
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  const time = now / 1000;
  const W = innerWidth, H = innerHeight;

  // where Dot wants to be
  const aim = dotTargetPx({ scrollY, w: W, h: H, time });
  const bob = reduced ? 0 : Math.sin(time * 1.9) * 5;
  const tx = aim.x, ty = aim.y + bob;

  if (!started) { x = tx; y = ty; started = true; }

  // spring: tight on its orbit, loose and laggy while following you
  const k = 90 - 58 * aim.ease;
  vx += (tx - x) * k * dt;  vy += (ty - y) * k * dt;
  const damp = Math.pow(0.86, dt * 60);
  vx *= damp; vy *= damp;
  x += vx * dt; y += vy * dt;

  el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;

  // legs pump when Dot is hustling to catch up
  const speed = Math.hypot(vx, vy);
  el.classList.toggle('running', speed > 260 && !reduced);
  // lean into the run
  const lean = Math.max(-11, Math.min(11, vx * 0.02));
  el.style.rotate = `${lean.toFixed(2)}deg`;

  // eyes track the cursor, or look where Dot is going
  let lx, ly;
  if (pointer.seen) { lx = (pointer.x - x) / 260; ly = (pointer.y - y) / 260; }
  else              { lx = vx / 420; ly = vy / 420; }
  const m = Math.hypot(lx, ly) || 1;
  const cap = Math.min(1, 1 / m);
  look.x += ((lx * cap * 5.5) - look.x) * Math.min(1, dt * 9);
  look.y += ((ly * cap * 5.0) - look.y) * Math.min(1, dt * 9);
  pupils.style.transform = `translate(${look.x.toFixed(2)}px, ${look.y.toFixed(2)}px)`;

  // blink (scales the whole eye group, so pupil tracking is untouched)
  blinkIn -= dt;
  eyeGroup.style.transform = (blinkIn < 0.085 && !reduced) ? 'scaleY(.12)' : '';
  if (blinkIn <= 0) blinkIn = 1.9 + Math.random() * 3.2;

  // bubble rides just above-left of Dot
  if (bubble.classList.contains('show')) {
    if (!bubbleW || bubble.dataset.m !== bubbleText.textContent) {
      bubbleW = bubble.offsetWidth; bubbleH = bubble.offsetHeight;
      bubble.dataset.m = bubbleText.textContent;
    }
    const bx = Math.max(12, x - bubbleW + 26);
    const by = Math.max(70, y - bubbleH - 66);
    bubble.style.transform = `translate(${bx.toFixed(1)}px, ${by.toFixed(1)}px)`;
  }

  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// keep Dot out of the way while a text selection is happening
addEventListener('selectstart', () => layer.style.opacity = '.25');
addEventListener('mouseup',     () => layer.style.opacity = '');
