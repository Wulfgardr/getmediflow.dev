'use client';

import { useCallback, type ReactNode } from 'react';
import { prepareLine } from './motore';

export type SceneData = {
  viewBox: string;
  linea: string[];
  dettagli?: string[];
  punto: number[][];
};

export function Scena({
  scene,
  label,
  threshold = 0.2,
  tappe,
  className = '',
  children,
}: {
  scene: SceneData;
  label: string;
  threshold?: number;
  tappe?: Record<string, [number, number]>;
  className?: string;
  children?: ReactNode;
}) {
  const attach = useCallback(
    (svg: SVGSVGElement | null) => {
      if (!svg) return;
      let stopped = false;
      const line = prepareLine(
        svg,
        scene.punto as [number, number][],
        Boolean(tappe),
      );
      const observer = new IntersectionObserver(
        ([entry], watcher) => {
          if (!entry.isIntersecting) return;
          watcher.disconnect();
          line.start();
        },
        { rootMargin: '0px 0px -14% 0px', threshold },
      );
      void document.fonts.ready.then(() => {
        if (!stopped) observer.observe(svg);
      });
      const plane = tappe && svg.closest('section');
      const followed: { entry?: string } = {};
      const follow = () => {
        const chosen =
          plane?.querySelector<HTMLElement>('[data-tappa]:focus-visible') ??
          plane?.querySelector<HTMLElement>('[data-tappa]:hover');
        const entry = chosen?.dataset.tappa;
        if (entry === followed.entry) return;
        followed.entry = entry;
        line.go(tappe?.[entry ?? '']);
      };
      const signals = ['pointerover', 'pointerout', 'focusin', 'focusout'];
      const later = () => requestAnimationFrame(follow);
      for (const signal of signals) plane?.addEventListener(signal, later);
      return () => {
        stopped = true;
        observer.disconnect();
        line.stop();
        for (const signal of signals) plane?.removeEventListener(signal, later);
      };
    },
    [scene.punto, tappe, threshold],
  );
  const end = scene.punto.at(-1);

  return (
    <svg
      className={'scena ' + className}
      viewBox={scene.viewBox}
      aria-label={label}
      ref={attach}
    >
      {children}
      {(['matita', 'nero', 'bozza'] as const).map((ink) => (
        <g key={ink}>
          {scene.linea.map((d) => (
            <path key={d} className={ink} d={d} />
          ))}
        </g>
      ))}
      <g className="dettagli">
        {scene.dettagli?.map((d) => (
          <path key={d} d={d} />
        ))}
      </g>
      {end && (
        <circle
          className="punto"
          r="12"
          transform={`translate(${end[0]} ${end[1] - 2}) translate(0 -12)`}
        />
      )}
    </svg>
  );
}
