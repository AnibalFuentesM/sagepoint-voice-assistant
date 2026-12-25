/** Rolls the digits of a repaired value before they settle, like a departures board. */
export function rollDigits(el: HTMLElement, delay: number) {
  const node = el.firstChild;
  const final = node?.nodeValue ?? '';
  if (!node || !/\d/.test(final)) return () => {};
  let raf = 0;
  let last = 0;
  const from = performance.now() + delay;
  const tick = (now: number) => {
    const x = (now - from) / 700;
    if (x >= 1) {
      node.nodeValue = final;
      return;
    }
    if (now - last > 45) {
      last = now;
      const settled = Math.floor(Math.max(0, x) * final.length);
      node.nodeValue = final.replace(/\d/g, (d, at: number) => (at < settled ? d : String(Math.floor(Math.random() * 10))));
    }
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
  return () => {
    cancelAnimationFrame(raf);
    node.nodeValue = final;
  };
}
