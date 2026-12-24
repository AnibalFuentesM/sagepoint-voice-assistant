import React, { useEffect, useRef } from 'react';
import './office.css';

/** A taped sticky note that lands when it comes into view. */
export default function Sticky({ as: Tag = 'span', children }: { as?: 'li' | 'span'; children: React.ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !('IntersectionObserver' in window)) return;
    el.dataset.stuck = 'no';
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        el.dataset.stuck = 'yes';
        io.disconnect();
      },
      { rootMargin: '0px 0px -12% 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <Tag className="sticky" ref={ref as React.Ref<never>}>
      <span>{children}</span>
    </Tag>
  );
}
