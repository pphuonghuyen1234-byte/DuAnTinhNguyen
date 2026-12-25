// Pháo hoa: bắn từ dưới lên, nổ nhiều màu, tia sáng lơ lửng bay bay, sao nhỏ bay lên. Vẽ phía sau chữ nên không che bài.
const COLORS = ['#F2A51E', '#D9466F', '#2E8B6F', '#3E8ED0', '#E8642E', '#8A5CD0'];
const still = matchMedia('(prefers-reduced-motion: reduce)');
let raf = 0, box = null;

export function clearFireworks() { cancelAnimationFrame(raf); raf = 0; box?.remove(); box = null; }

const R = (a, b) => a + Math.random() * (b - a);
function star(c, x, y, r, turn) {
  c.beginPath();
  for (let i = 0; i < 10; i++) { const a = turn + i * Math.PI / 5, q = i % 2 ? r * .45 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
  c.closePath(); c.fill();
}
/** waves: số đợt. onBang gọi mỗi lần nổ để phát tiếng. */
export function fireworks(waves = 1, onBang = () => {}) {
  clearFireworks();
  if (still.matches) return;                                    // máy đặt "giảm chuyển động" thì không bắn
  const cv = box = document.createElement('canvas'), c = cv.getContext('2d');
  cv.className = 'fw'; cv.setAttribute('aria-hidden', 'true');
  const W = innerWidth, H = innerHeight, d = Math.min(devicePixelRatio || 1, 1.5);
  cv.width = W * d; cv.height = H * d; c.scale(d, d);
  document.body.append(cv);
  const size = Math.min(W, H), shells = [], bits = [], each = W < 700 ? 34 : 46;
  for (let w = 0; w < waves; w++) for (let i = 0; i < 4; i++) {
    const x = W * [.16, .84, .34, .68][i] + R(-20, 20);
    shells.push({ at: w * 750 + i * 170, x, y0: H + 10, y1: H * R(...(i < 2 ? [.16, .42] : [.62, .82])), color: COLORS[(w * 4 + i + Math.floor(R(0, 2))) % COLORS.length] });
  }
  // Sao và chấm màu nhỏ bay lơ lửng từ dưới lên.
  for (let i = 0; i < 10 + waves * 6; i++) bits.push({ x: R(0, W), y: H * R(.75, 1.05), vx: 0, vy: -size * R(.5, 1.1), up: true, life: R(1.8, 2.8), age: 0, sway: R(0, 6), r: R(3, 6), color: COLORS[i % COLORS.length], star: i % 2 === 0, turn: R(0, 6) });
  const t0 = performance.now();
  let last = t0;
  const frame = (now) => {
    const t = now - t0, dt = Math.min(now - last, 40) / 1000; last = now;
    c.clearRect(0, 0, W, H);
    for (const s of shells) {
      const k = (t - s.at) / 420;
      if (k < 0 || s.done) continue;
      if (k < 1) {                                              // tia bay lên
        const y = s.y0 + (s.y1 - s.y0) * (1 - (1 - k) ** 2);
        c.strokeStyle = s.color; c.lineWidth = 4; c.lineCap = 'round';
        c.beginPath(); c.moveTo(s.x, y); c.lineTo(s.x, y + 26 * (1 - k) + 6); c.stroke();
        continue;
      }
      s.done = true; onBang();
      for (let i = 0; i < each; i++) {
        const a = i / each * Math.PI * 2, v = size * (i % 2 ? R(.5, .62) : R(.26, .4));
        bits.push({ x: s.x, y: s.y1, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: R(1.3, 2.3), age: 0, sway: R(0, 6), r: R(3, 5.5), color: i % 5 ? s.color : '#F2A51E', star: i % 6 === 0, turn: R(0, 6) });
      }
    }
    for (let i = bits.length; i--;) {
      const b = bits[i];
      b.age += dt;
      if (b.age >= b.life) { bits.splice(i, 1); continue; }
      b.vx *= 1 - 2.4 * dt; b.vy = b.vy * (1 - 2.4 * dt) + size * (b.up ? -.16 : .2) * dt;
      b.x += b.vx * dt + Math.sin(b.sway + b.age * 5) * 34 * dt;       // đung đưa như bay trong gió
       b.y += b.vy * dt;
      c.globalAlpha = Math.min(1, (b.life - b.age) * 2.2); c.fillStyle = b.color;
      if (b.star) star(c, b.x, b.y, b.r * 2.4, b.turn + b.age * 3);
      else { c.beginPath(); c.arc(b.x, b.y, b.r, 0, 7); c.fill(); }
    }
    c.globalAlpha = 1;
    if (bits.length || shells.some((s) => !s.done)) raf = requestAnimationFrame(frame); else clearFireworks();
  };
  raf = requestAnimationFrame(frame);
}
