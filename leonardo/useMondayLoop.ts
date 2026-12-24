import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * What happens on the spreadsheet while nobody scrolls: "you" type a formula that breaks, and
 * Carlos (the "someone else has it open" in the title bar) keeps editing the same file. If the
 * visitor clicks an error it gets fixed, and Carlos comes back to break it again.
 */
export type Box = { x: number; y: number; w: number; h: number };
export type Live = {
  /** What a cell shows instead of its messy text. */
  text: Record<number, string>;
  typing: number | null;
  fixed: Record<number, boolean>;
  /** Cells that just broke; the number changes so the shake restarts. */
  broke: Record<number, number>;
  sorted: boolean;
  you: Box | null;
  youRef: string;
  carlos: Box | null;
  oops: boolean;
  fx: string | null;
};

export const IDLE: Live = {
  text: {}, typing: null, fixed: {}, broke: {}, sorted: false, you: null, youRef: 'D4', carlos: null, oops: false, fx: null,
};

type Who = 'you' | 'carlos';
type Step =
  | { act: 'type'; who: Who; at: number; keys: string; then: string }
  | { act: 'erase'; who: Who; at: number }
  | { act: 'undo'; at: number }
  | { act: 'sort' };

// `at` is the index in CELLS (SheetHero). Steps whose cell is hidden on small screens are skipped.
const SCRIPT: Step[] = [
  { act: 'type', who: 'you', at: 5, keys: '=B3*1.12', then: '#REF!' },
  { act: 'type', who: 'carlos', at: 11, keys: '15,300.00', then: '########' },
  { act: 'type', who: 'you', at: 3, keys: '=SUM(B2:B9)', then: '#NAME?' },
  { act: 'erase', who: 'carlos', at: 14 },
  { act: 'undo', at: 14 },
  { act: 'sort' },
  { act: 'type', who: 'you', at: 13, keys: '=B13/B2', then: '#DIV/0!' },
  { act: 'type', who: 'carlos', at: 15, keys: '1O5', then: '#VALUE!' },
];

export function useMondayLoop(active: boolean, cells: React.RefObject<HTMLElement | null>, refName: (i: number, shift: number) => string) {
  const [live, setLive] = useState<Live>(IDLE);
  const urgent = useRef<Step[]>([]);
  const wake = useRef<() => void>(() => {});

  useEffect(() => {
    if (!active) return;
    let dead = false;
    let timer = 0;
    let bump = 0;
    const patch = (p: Partial<Live> | ((l: Live) => Partial<Live>)) =>
      !dead && setLive((l) => ({ ...l, ...(typeof p === 'function' ? p(l) : p) }));
    // Never resolves after unmount, so a cancelled run just stops where it is.
    const wait = (ms: number, canWake = false) =>
      new Promise<void>((done) => {
        timer = window.setTimeout(done, ms);
        wake.current = canWake ? () => { clearTimeout(timer); timer = window.setTimeout(done, 700); } : () => {};
      });
    const boxOf = (i: number): (Box & { shift: number }) | null => {
      const el = cells.current?.querySelector<HTMLElement>(`[data-i="${i}"]`);
      if (!el || !el.offsetWidth) return null;
      const style = getComputedStyle(el);
      const shift = (name: string) => parseFloat(style.getPropertyValue(name)) || 0;
      return {
        x: el.offsetLeft + shift('--dc') * el.offsetWidth,
        y: el.offsetTop + shift('--dr') * el.offsetHeight,
        w: el.offsetWidth,
        h: el.offsetHeight,
        shift: shift('--dr'),
      };
    };

    const play = async (step: Step) => {
      if (step.act === 'sort') {
        patch((l) => ({ sorted: !l.sorted, you: null }));
        return wait(1300, true);
      }
      const box = boxOf(step.at);
      if (!box) return;
      const who: Who = step.act === 'undo' ? 'you' : step.who;
      patch(who === 'you' ? { you: box, youRef: refName(step.at, box.shift) } : { carlos: box, oops: false });
      await wait(620);
      if (step.act === 'undo') {
        patch((l) => {
          const text = { ...l.text };
          delete text[step.at];
          return { text, fx: 'Ctrl + Z' };
        });
        return wait(1100, true);
      }
      if (step.act === 'erase') {
        patch((l) => ({ text: { ...l.text, [step.at]: '' }, oops: true }));
        return wait(1200, true);
      }
      for (let n = 1; n <= step.keys.length; n += 1) {
        const typed = step.keys.slice(0, n);
        patch((l) => ({
          text: { ...l.text, [step.at]: typed },
          fixed: { ...l.fixed, [step.at]: false },
          typing: step.at,
          ...(who === 'you' ? { fx: typed } : null),
        }));
        await wait(55 + ((n * 37) % 60));
      }
      await wait(260);
      bump += 1;
      patch((l) => ({
        text: { ...l.text, [step.at]: step.then },
        typing: null,
        broke: { ...l.broke, [step.at]: bump },
        ...(who === 'carlos' ? { oops: true } : null),
      }));
      return wait(1250, true);
    };

    (async () => {
      await wait(2600, true);
      for (let n = 0; !dead; ) {
        const next = urgent.current.shift();
        await play(next ?? SCRIPT[n % SCRIPT.length]);
        if (!next) n += 1;
        await wait(120); // also keeps the loop from spinning if every step were skipped
      }
    })();

    return () => {
      dead = true;
      clearTimeout(timer);
      wake.current = () => {};
      urgent.current = [];
      setLive(IDLE);
    };
  }, [active, cells, refName]);

  /** The visitor clicked an error: it is fixed... until Carlos notices. */
  const fix = useCallback((i: number, wasBad: string) => {
    setLive((l) => ({ ...l, fixed: { ...l.fixed, [i]: true }, typing: l.typing === i ? null : l.typing }));
    urgent.current = [...urgent.current.filter((s) => !('at' in s) || s.at !== i), { act: 'type', who: 'carlos', at: i, keys: '???', then: wasBad }];
    wake.current();
  }, []);

  return { live, fix };
}
