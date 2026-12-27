import React, { useEffect, useState } from 'react';
import { Coffee, Pause, Play, RotateCcw, SkipForward, SlidersHorizontal, Timer, X } from 'lucide-react';

interface PomoCfg {
  focusMin: number;
  shortBreakMin: number;
  longBreakMin: number;
  cyclesBeforeLong: number;
}

const CFG_KEY = 'tc_pomodoro_cfg_v1';

export function PomodoroWidget({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [cfg, setCfg] = useState<PomoCfg>(() => {
    try {
      const s = localStorage.getItem(CFG_KEY);
      if (s) return JSON.parse(s);
    } catch {}
    return { focusMin: 25, shortBreakMin: 5, longBreakMin: 15, cyclesBeforeLong: 4 };
  });
  const [mode, setMode] = useState<'focus' | 'short' | 'long'>('focus');
  const [running, setRunning] = useState(false);
  const [secLeft, setSecLeft] = useState(cfg.focusMin * 60);
  const [cyclesDone, setCyclesDone] = useState(0);
  const [showCfg, setShowCfg] = useState(false);
  const [breakAlert, setBreakAlert] = useState<string>('');

  useEffect(() => {
    try { localStorage.setItem(CFG_KEY, JSON.stringify(cfg)); } catch {}
  }, [cfg]);

  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => {
      setSecLeft(s => {
        if (s > 1) return s - 1;
        // Phase complete
        setRunning(false);
        if (mode === 'focus') {
          const nextCycles = cyclesDone + 1;
          setCyclesDone(nextCycles);
          const isLong = nextCycles % cfg.cyclesBeforeLong === 0;
          const nextMode = isLong ? 'long' : 'short';
          const nextMin = isLong ? cfg.longBreakMin : cfg.shortBreakMin;
          setMode(nextMode);
          setBreakAlert(isLong ? `Great focus! Time for a ${nextMin}m long break (skippable).` : `Focus block done! Take a ${nextMin}m short break (skippable).`);
          if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
            new Notification('Toppercompass Pomodoro', { body: `Time for a ${nextMin}m break!` });
          }
          return nextMin * 60;
        } else {
          setMode('focus');
          setBreakAlert('Break finished — ready for your next focus sprint!');
          return cfg.focusMin * 60;
        }
      });
    }, 1000);
    return () => clearInterval(t);
  }, [running, mode, cyclesDone, cfg]);

  const switchMode = (m: 'focus' | 'short' | 'long') => {
    setRunning(false);
    setBreakAlert('');
    setMode(m);
    setSecLeft((m === 'focus' ? cfg.focusMin : m === 'short' ? cfg.shortBreakMin : cfg.longBreakMin) * 60);
  };

  const skipBreak = () => {
    setBreakAlert('');
    switchMode('focus');
    setRunning(true);
  };

  const mm = String(Math.floor(secLeft / 60)).padStart(2, '0');
  const ss = String(secLeft % 60).padStart(2, '0');

  if (!open && !breakAlert) return null;

  return (
    <>
      {/* Skippable Break / Focus Pop-up Alert */}
      {breakAlert && (
        <div className="tc-no-print fixed top-20 right-4 z-[65] w-[320px] max-w-[calc(100vw-2rem)] tc-surface border-2 border-[#c96a08] rounded-2xl shadow-2xl p-4 space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#c96a08]">
              <Coffee className="w-4 h-4" /> Pomodoro Reminder
            </div>
            <button type="button" onClick={() => setBreakAlert('')} className="p-0.5 tc-muted hover:tc-ink">
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="text-xs tc-ink leading-relaxed">{breakAlert}</p>
          <div className="flex gap-2">
            {mode !== 'focus' && (
              <>
                <button type="button" onClick={() => { setBreakAlert(''); setRunning(true); }} className="flex-1 py-1.5 rounded-lg bg-[#0b2545] text-white text-xs font-bold">
                  Start Break
                </button>
                <button type="button" onClick={skipBreak} className="px-3 py-1.5 rounded-lg border tc-border text-xs font-bold tc-ink inline-flex items-center gap-1">
                  <SkipForward className="w-3.5 h-3.5" /> Skip
                </button>
              </>
            )}
            {mode === 'focus' && (
              <button type="button" onClick={() => { setBreakAlert(''); setRunning(true); }} className="flex-1 py-1.5 rounded-lg bg-[#c96a08] text-white text-xs font-bold">
                Start Focus
              </button>
            )}
          </div>
        </div>
      )}

      {/* Custom Pomodoro Timer Panel */}
      {open && (
        <div className="tc-no-print fixed bottom-20 right-4 z-[54] w-[300px] max-w-[calc(100vw-2rem)] tc-surface border tc-border rounded-2xl shadow-2xl overflow-hidden">
          <div className="px-4 py-2.5 bg-[#0b2545] text-white flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold">
              <Timer className="w-4 h-4 text-amber-300" /> Focus Pomodoro
            </span>
            <div className="flex items-center gap-1">
              <button type="button" onClick={() => setShowCfg(s => !s)} title="Customize durations" className="p-1 rounded hover:bg-white/15">
                <SlidersHorizontal className="w-3.5 h-3.5" />
              </button>
              <button type="button" onClick={onClose} className="p-1 rounded hover:bg-white/15">
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="p-4 space-y-3">
            <div className="grid grid-cols-3 gap-1 p-1 rounded-lg tc-surface-alt border tc-border text-[11px] font-bold">
              {([['focus', 'Focus'], ['short', 'Short'], ['long', 'Long']] as const).map(([k, lbl]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => switchMode(k)}
                  className={`py-1 rounded-md transition ${mode === k ? 'bg-[#0b2545] text-white' : 'tc-muted'}`}
                >
                  {lbl}
                </button>
              ))}
            </div>

            <div className="text-center py-2">
              <div className="font-mono text-4xl font-extrabold tc-ink tracking-wider tabular-nums">
                {mm}:{ss}
              </div>
              <div className="text-[11px] tc-muted mt-1">
                {mode === 'focus' ? 'Deep Study Session' : mode === 'short' ? 'Short Break (skippable)' : 'Long Break (skippable)'} · Cycle {cyclesDone}
              </div>
            </div>

            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => setRunning(r => !r)}
                className="flex-1 py-2 rounded-xl bg-[#c96a08] hover:bg-[#9a4a0a] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
              >
                {running ? <><Pause className="w-3.5 h-3.5" /> Pause</> : <><Play className="w-3.5 h-3.5 fill-current" /> Start</>}
              </button>
              {mode !== 'focus' && (
                <button type="button" onClick={skipBreak} title="Skip break" className="px-3 py-2 rounded-xl border tc-border text-xs font-bold tc-ink inline-flex items-center gap-1">
                  <SkipForward className="w-3.5 h-3.5" /> Skip
                </button>
              )}
              <button type="button" onClick={() => switchMode(mode)} title="Reset" className="p-2 rounded-xl border tc-border tc-muted hover:tc-ink">
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>

            {showCfg && (
              <div className="pt-3 border-t tc-border grid grid-cols-3 gap-2 text-[10px]">
                <label className="block">
                  <span className="tc-muted font-bold">Focus (m)</span>
                  <input
                    type="number"
                    min={5}
                    max={120}
                    value={cfg.focusMin}
                    onChange={e => {
                      const v = Math.max(5, Math.min(120, Number(e.target.value) || 25));
                      setCfg(c => ({ ...c, focusMin: v }));
                      if (mode === 'focus' && !running) setSecLeft(v * 60);
                    }}
                    className="mt-0.5 w-full px-2 py-1 rounded border tc-border tc-surface-alt tc-ink"
                  />
                </label>
                <label className="block">
                  <span className="tc-muted font-bold">Short (m)</span>
                  <input
                    type="number"
                    min={1}
                    max={30}
                    value={cfg.shortBreakMin}
                    onChange={e => setCfg(c => ({ ...c, shortBreakMin: Math.max(1, Math.min(30, Number(e.target.value) || 5)) }))}
                    className="mt-0.5 w-full px-2 py-1 rounded border tc-border tc-surface-alt tc-ink"
                  />
                </label>
                <label className="block">
                  <span className="tc-muted font-bold">Long (m)</span>
                  <input
                    type="number"
                    min={5}
                    max={60}
                    value={cfg.longBreakMin}
                    onChange={e => setCfg(c => ({ ...c, longBreakMin: Math.max(5, Math.min(60, Number(e.target.value) || 15)) }))}
                    className="mt-0.5 w-full px-2 py-1 rounded border tc-border tc-surface-alt tc-ink"
                  />
                </label>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
