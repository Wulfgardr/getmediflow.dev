import { reducedMotion } from './salto';

type Point = [number, number];
type Stroke = {
  recorded: SVGPathElement;
  draft: SVGPathElement;
  length: number;
};

const radius = 12;
const penSpeed = 1050;
const drying = 420;
const gravity = 2200;
const contact = 80;
const drop = 200;
const slice = 4;
const reach = 3 * slice;
const steepest = 3;
const dotRoom = 2 * radius + 2;

type Move = { duration: number; draw: (progress: number) => void };

const run = (moves: Move[], stopped: () => boolean) =>
  new Promise<void>((done) => {
    const start = performance.now();
    let index = 0;
    let before = 0;
    const next = (now: number) => {
      if (stopped()) return done();
      const time = Math.max(0, now - start);
      while (index < moves.length && time >= before + moves[index].duration) {
        moves[index].draw(1);
        before += moves[index].duration;
        index++;
      }
      if (index === moves.length) return done();
      moves[index].draw((time - before) / moves[index].duration);
      requestAnimationFrame(next);
    };
    requestAnimationFrame(next);
  });

const fallTime = (height: number) => Math.sqrt((2 * height) / gravity) * 1000;

const penPosition = (time: number) => {
  const eased = time < 0.5 ? 2 * time * time : 1 - 2 * (1 - time) ** 2;
  return eased * 0.9 + time * 0.1;
};

export function prepareLine(
  svg: SVGSVGElement,
  stops: Point[],
  withinDrawing = false,
) {
  const recorded = Array.from(svg.querySelectorAll<SVGPathElement>('.nero'));
  const strokes: Stroke[] = Array.from(
    svg.querySelectorAll<SVGPathElement>('.bozza'),
    (draft, index) => ({
      draft,
      recorded: recorded[index],
      length: draft.getTotalLength(),
    }),
  );
  const dot = svg.querySelector<SVGCircleElement>('.punto');
  const total = strokes.reduce((sum, { length }) => sum + length, 0);
  const duration = Math.min(5200, Math.max(1700, (total / penSpeed) * 1000));
  const still = matchMedia(reducedMotion).matches;
  const heights = skyline();
  const ceiling = withinDrawing ? svg.viewBox.baseVal.y + dotRoom : -Infinity;
  const home = stops[stops.length - 1];
  let resting = stops[0];
  let wanted: Point | null = null;
  let busy = false;
  let stopped = false;

  function nearest([x, y]: Point, step: number) {
    let distance = Infinity;
    let before = 0;
    let found = 0;
    for (const { draft, length } of strokes) {
      for (let at = 0; at <= length; at += step) {
        const point = draft.getPointAtLength(at);
        const away = (point.x - x) ** 2 + (point.y - y) ** 2;
        if (away < distance - 1) {
          distance = away;
          found = before + at;
        }
      }
      before += length;
    }
    return found;
  }

  function skyline() {
    const heights = new Map<number, number>();
    for (const { draft, length } of strokes) {
      for (let at = 0; at <= length; at += 2) {
        const { x, y } = draft.getPointAtLength(at);
        const column = Math.round(x / slice) * slice;
        heights.set(column, Math.min(y, heights.get(column) ?? Infinity));
      }
    }
    return heights;
  }

  const walled = (column: number, height: number) =>
    [...heights].some(([other, top]) => {
      const away = Math.abs(other - column);
      const above = height - top;
      return away <= reach ? above > slice : above > steepest * away;
    });

  function landing([x, y]: Point): Point {
    let distance = (home[0] - x) ** 2 + (home[1] - y) ** 2;
    let found = home;
    for (const [column, height] of heights) {
      const left = heights.get(column - reach);
      const right = heights.get(column + reach);
      if (left === undefined || right === undefined) continue;
      const leaning = Math.abs(left - right) > slice;
      const away = (column - x) ** 2 + (height - y) ** 2;
      if (leaning || away >= distance || walled(column, height)) continue;
      distance = away;
      found = [column, height];
    }
    return found;
  }

  const apart = (one: Point, other: Point) =>
    Math.hypot(one[0] - other[0], one[1] - other[1]) >= 1;

  function route(from: Point, to: Point): Move[] {
    const crossed = [...heights].filter(
      ([x]) =>
        x > Math.min(from[0], to[0]) + reach &&
        x < Math.max(from[0], to[0]) - reach,
    );
    const highest = Math.min(from[1], to[1]) - ceiling;
    let height = Math.min(highest, clearance(from, to, 180));
    for (let tries = 0; tries < 40; tries++) {
      const path = arc(from, to, height);
      const free = crossed.every(
        ([x, y]) => path.at((x - from[0]) / (to[0] - from[0])) < y - radius / 2,
      );
      if (free) break;
      if (height === highest && apart(from, home) && apart(home, to))
        return [...route(from, home), squash(home, 0.18), ...route(home, to)];
      height = Math.min(highest, height + radius);
    }
    return [fly(from, to, height)];
  }

  function show(
    path: SVGPathElement,
    length: number,
    from: number,
    to: number,
  ) {
    path.style.visibility = to - from > 0.5 ? 'visible' : 'hidden';
    path.setAttribute(
      'stroke-dasharray',
      `0 ${from} ${Math.max(0, to - from)} ${length + 20}`,
    );
  }

  function write(progress: number, wet: number) {
    const tip = progress * total;
    let before = 0;
    for (const { recorded, draft, length } of strokes) {
      const end = Math.min(length, Math.max(0, tip - before));
      const dry = Math.min(end, Math.max(0, tip - before - wet));
      show(recorded, length, 0, dry);
      show(draft, length, dry, end);
      before += length;
    }
  }

  function place([x, y]: Point, width = 1, height = 1) {
    resting = [x, y];
    dot?.setAttribute(
      'transform',
      `translate(${x} ${y - 2}) scale(${width} ${height}) translate(0 ${-radius})`,
    );
  }

  function arc(from: Point, to: Point, clearance: number) {
    const top = Math.min(from[1], to[1]) - clearance;
    const rise = fallTime(from[1] - top);
    const duration = rise + fallTime(to[1] - top);
    return {
      duration,
      at: (progress: number) =>
        top + (gravity * ((progress * duration - rise) / 1000) ** 2) / 2,
    };
  }

  function fly(from: Point, to: Point, clearance: number): Move {
    const { duration, at } = arc(from, to, clearance);
    return {
      duration,
      draw(progress) {
        place([from[0] + (to[0] - from[0]) * progress, at(progress)]);
      },
    };
  }
  const squash = (at: Point, amount: number): Move => ({
    duration: contact,
    draw(progress) {
      const now = Math.sin(Math.PI * progress) * amount;
      place(at, 1 + now, 1 - now);
    },
  });
  const settle = (at: Point): Move[] => [
    squash(at, 0.24),
    fly(at, at, 20),
    squash(at, 0.1),
    fly(at, at, 4),
  ];
  const clearance = (from: Point, to: Point, most: number) =>
    Math.min(most, Math.max(34, Math.abs(to[0] - from[0]) * 0.24));

  function walk(dot: SVGCircleElement) {
    const [first] = stops;
    const arrivals = [fallTime(drop)];
    const moves: Move[] = [
      {
        duration: arrivals[0],
        draw(progress) {
          place([first[0], first[1] - drop * (1 - progress ** 2)]);
          dot.style.opacity = String(Math.min(1, progress * 4));
        },
      },
    ];
    for (let index = 1; index < stops.length; index++) {
      const from = stops[index - 1];
      const to = stops[index];
      const flight = fly(from, to, clearance(from, to, 80));
      moves.push(squash(from, 0.18), flight);
      arrivals.push(arrivals[index - 1] + contact + flight.duration);
    }
    moves.push(...settle(home));
    return { arrivals, moves };
  }

  async function start() {
    busy = true;
    svg.dataset.riga = 'scrive';
    const wet = (penSpeed * drying) / 1000;
    const { arrivals, moves } = dot ? walk(dot) : { arrivals: [], moves: [] };
    const tips = Array.from({ length: 101 }, (_, step) =>
      penPosition(step / 100),
    );
    const lead = Math.max(
      0,
      ...stops.map((stop, index) => {
        const at = nearest(stop, 6) / total;
        const passed = tips.findIndex((tip) => tip >= at) / 100;
        return passed * duration + 120 - arrivals[index];
      }),
    );
    const written = run(
      [
        {
          duration,
          draw(time) {
            if (time > 0.72) svg.dataset.riga = 'dettagli';
            write(penPosition(time), wet);
          },
        },
        { duration: drying, draw: (time) => write(1, wet * (1 - time)) },
      ],
      () => stopped,
    );
    const walked = run(
      [{ duration: lead, draw: () => undefined }, ...moves],
      () => stopped,
    );
    await Promise.all([written, walked]);
    if (stopped) return;
    svg.dataset.riga = 'scritta';
    free();
  }

  function visit(event: MouseEvent) {
    if (busy || svg.dataset.riga !== 'scritta') return;
    const inside = new DOMPoint(event.clientX, event.clientY).matrixTransform(
      svg.getScreenCTM()!.inverse(),
    );
    void leap(landing([inside.x, inside.y]));
  }

  function free() {
    busy = false;
    const next = wanted;
    wanted = null;
    if (next) void leap(next);
  }

  async function leap(point: Point) {
    if (busy) {
      wanted = point;
      return;
    }
    if (still) return place(point);
    const from = resting;
    busy = true;
    if (apart(from, point))
      await run([squash(from, 0.16), ...route(from, point)], () => stopped);
    if (!wanted) await run(settle(point), () => stopped);
    if (stopped) return;
    place(point);
    free();
  }

  if (still) {
    if (dot) place(home);
    svg.dataset.riga = 'scritta';
  } else {
    write(0, 0);
    if (dot) {
      place(stops[0]);
      dot.style.opacity = '0';
    }
    svg.dataset.riga = 'attesa';
  }
  if (dot) svg.addEventListener('click', visit);

  return {
    start: () => {
      if (!still) void start();
    },
    go(point?: Point) {
      if (dot) void leap(point ? landing(point) : home);
    },
    stop() {
      stopped = true;
      svg.removeEventListener('click', visit);
    },
  };
}
