import type atlas from '../public/mappa/atlas.json';

type Text = { it: string; en: string };
type Step = Omit<
  (typeof atlas)['flows'][number]['nodes'][number],
  'stop' | 'action'
> & { stop?: Text; action?: Text };

export type AtlasData = Omit<typeof atlas, 'flows'> & {
  flows: { id: string; title: Text; note: Text; nodes: Step[] }[];
};
export type Flow = AtlasData['flows'][number];
export type Structure = AtlasData['structures'][number];
export type Source = Structure['sources'][number];
