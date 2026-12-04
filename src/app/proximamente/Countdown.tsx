'use client';

import { useEffect, useState } from 'react';
import s from './proximamente.module.css';

const TARGET = new Date('2026-12-20T00:00:00-03:00').getTime();

export default function Countdown() {
  const [t, setT] = useState({ d: 0, h: 0, m: 0, sec: 0 });

  useEffect(() => {
    const tick = () => {
      let diff = TARGET - Date.now();
      if (diff < 0) diff = 0;
      const sec = Math.floor(diff / 1000);
      setT({
        d: Math.floor(sec / 86400),
        h: Math.floor((sec % 86400) / 3600),
        m: Math.floor((sec % 3600) / 60),
        sec: sec % 60,
      });
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <div className={s.count}>
      <div className={s.cbox}>
        <b>{t.d}</b>
        <span>Días</span>
      </div>
      <div className={s.cbox}>
        <b>{t.h}</b>
        <span>Horas</span>
      </div>
      <div className={s.cbox}>
        <b>{t.m}</b>
        <span>Min</span>
      </div>
      <div className={s.cbox}>
        <b>{t.sec}</b>
        <span>Seg</span>
      </div>
    </div>
  );
}
