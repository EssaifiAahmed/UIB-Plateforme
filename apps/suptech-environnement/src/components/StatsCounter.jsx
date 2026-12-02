import { useEffect, useRef, useState } from 'react';
import { useInView } from 'framer-motion';

function Counter({ target, suffix = '' }) {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true });
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!isInView) return;
    let start = 0;
    const dur = 2000;
    const step = dur / target;
    const timer = setInterval(() => {
      start += 1;
      setCount(start);
      if (start >= target) clearInterval(timer);
    }, step);
    return () => clearInterval(timer);
  }, [isInView, target]);

  return <span ref={ref}>{count}{suffix}</span>;
}

export default function StatsCounter({ stats }) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-8">
      {stats.map((stat) => (
        <div key={stat.label} className="text-center">
          <p className="text-4xl lg:text-5xl font-bold text-primary-600 mb-2"><Counter target={stat.value} suffix={stat.suffix} /></p>
          <p className="text-sm font-medium text-surface-500">{stat.label}</p>
        </div>
      ))}
    </div>
  );
}
