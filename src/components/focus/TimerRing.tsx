// A circular progress ring drawn with SVG, with the clock text in the middle.

type TimerRingProps = {
  progress: number; // 0 = just started, 1 = finished
  isBreak: boolean;
  children: React.ReactNode; // whatever goes inside the ring (the clock)
};

const SIZE = 240;
const STROKE = 10;
const RADIUS = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export default function TimerRing({ progress, isBreak, children }: TimerRingProps) {
  // The trick: draw the circle as one long dash, then shift the dash so only
  // "progress" of it is visible. Offset 0 = full circle, CIRCUMFERENCE = empty.
  const dashOffset = CIRCUMFERENCE * (1 - progress);

  return (
    <div className="relative mx-auto" style={{ width: SIZE, height: SIZE }}>
      {/* rotate -90deg so the ring starts at 12 o'clock instead of 3 o'clock */}
      <svg width={SIZE} height={SIZE} className="-rotate-90" aria-hidden="true">
        <circle cx={SIZE / 2} cy={SIZE / 2} r={RADIUS} fill="none" strokeWidth={STROKE} className="stroke-border" />
        {/* Only draw the arc once there's progress: a rounded line end
            would otherwise show as a dot at 12 o'clock */}
        {progress > 0 && (
          <circle
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={RADIUS}
            fill="none"
            strokeWidth={STROKE}
            strokeLinecap="round"
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={dashOffset}
            className={`transition-[stroke-dashoffset] duration-300 ${isBreak ? "stroke-success" : "stroke-accent"}`}
          />
        )}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">{children}</div>
    </div>
  );
}
