export const reducedMotion = '(prefers-reduced-motion: reduce)';

export function observeEntry(element: HTMLElement, entered: () => void) {
  const observer = new IntersectionObserver(
    ([entry]) => {
      if (entry.isIntersecting) {
        observer.disconnect();
        entered();
      }
    },
    { rootMargin: '0px 0px -12% 0px' },
  );
  observer.observe(element);
  return () => observer.disconnect();
}

type Position = { x: number; y: number };

const rising = 'cubic-bezier(0.33, 0.67, 0.67, 1)';
const falling = 'cubic-bezier(0.33, 0, 0.67, 0.33)';
const flight = 520;
const contact = 80;

const place = ({ x, y }: Position) => `translate(${x}px, ${y}px)`;
const lift = (height: number, x = 1, y = 1) =>
  `translateY(${-height}px) scale(${x}, ${y})`;

export function rest(dot: HTMLElement, at: Position) {
  dot.style.transform = place(at);
}

export function hop(
  dot: HTMLElement,
  from: Position,
  to: Position,
  height: number,
) {
  rest(dot, to);
  if (matchMedia(reducedMotion).matches) return;
  dot.animate([{ transform: place(from) }, { transform: place(to) }], {
    duration: flight,
  });
  const heights = [height, height * 0.2, height * 0.04];
  const flights = heights.map((peak) => flight * Math.sqrt(peak / height));
  const total = flights.reduce((sum, time) => sum + time + contact, 0);
  const frames: Keyframe[] = [];
  let time = 0;
  for (const [index, peak] of heights.entries()) {
    const push = 0.24 / 2 ** index;
    frames.push(
      { offset: time / total, transform: lift(0), easing: rising },
      {
        offset: (time + flights[index] / 2) / total,
        transform: lift(peak),
        easing: falling,
      },
      {
        offset: (time + flights[index]) / total,
        transform: lift(0),
        easing: 'ease-out',
      },
      {
        offset: (time + flights[index] + contact / 2) / total,
        transform: lift(0, 1 + push, 1 - push),
        easing: 'ease-in',
      },
    );
    time += flights[index] + contact;
  }
  dot.firstElementChild?.animate(
    [...frames, { offset: 1, transform: lift(0) }],
    { duration: total },
  );
}
