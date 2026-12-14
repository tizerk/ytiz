import { useEffect, useRef, useState } from "react";

const MAX_TRIM_SECONDS = 300;

const THEME_FILL_CLASSES = {
  violet: "bg-violet-400",
  blue: "bg-blue-400",
  green: "bg-green-400",
  rose: "bg-rose-400",
  orange: "bg-orange-400",
};

const formatTime = (seconds) => {
  const total = Math.max(0, Math.round(seconds));
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  const pad = (n) => String(n).padStart(2, "0");
  return hrs > 0 ? `${hrs}:${pad(mins)}:${pad(secs)}` : `${mins}:${pad(secs)}`;
};

const parseTimeInput = (raw) => {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.includes(":")) {
    const parts = trimmed.split(":");
    if (parts.length < 2 || parts.length > 3) return null;
    const nums = parts.map((p) => (/^\d+$/.test(p) ? parseInt(p, 10) : NaN));
    if (nums.some((n) => Number.isNaN(n))) return null;
    if (nums.length === 2) {
      return nums[0] * 60 + nums[1];
    }
    return nums[0] * 3600 + nums[1] * 60 + nums[2];
  }
  if (/^\d+$/.test(trimmed)) return parseInt(trimmed, 10);
  return null;
};

function EditableTime({ seconds, label, disabled, onCommit }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const inputRef = useRef(null);

  useEffect(() => {
    if (editing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [editing]);

  const startEditing = () => {
    if (disabled) return;
    setDraft(formatTime(seconds));
    setEditing(true);
  };

  const commit = () => {
    setEditing(false);
    const parsed = parseTimeInput(draft);
    if (parsed !== null) {
      onCommit(parsed);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      commit();
    } else if (e.key === "Escape") {
      e.preventDefault();
      setEditing(false);
    }
  };

  if (editing) {
    return (
      <input
        ref={inputRef}
        type="text"
        value={draft}
        aria-label={label}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={handleKeyDown}
        className="w-14 rounded-md border border-white/30 bg-slate-800/80 px-1.5 py-0.5 text-center text-[11px] font-bold text-text outline-none focus:border-white/60"
      />
    );
  }

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={startEditing}
      aria-label={`Edit ${label}`}
      title="Click to type a time (e.g. 1:25)"
      className="rounded-md px-1.5 py-0.5 text-[11px] font-semibold text-text/80 underline decoration-white/25 decoration-dotted underline-offset-2 transition-colors hover:bg-white/10 hover:text-text disabled:cursor-not-allowed disabled:opacity-50"
    >
      {formatTime(seconds)}
    </button>
  );
}

function TrimSlider({
  duration,
  startSeconds,
  endSeconds,
  onChange,
  colorTheme,
  disabled,
}) {
  const maxDuration = Math.max(1, Math.floor(duration));
  const safeStart = Math.max(0, Math.min(startSeconds, maxDuration - 1));
  const safeEnd = Math.max(safeStart + 1, Math.min(endSeconds, maxDuration));

  const startPct = (safeStart / maxDuration) * 100;
  const endPct = (safeEnd / maxDuration) * 100;
  const clipLength = safeEnd - safeStart;
  const fillClass = THEME_FILL_CLASSES[colorTheme] || THEME_FILL_CLASSES.violet;

  const commitStart = (rawStart) => {
    let nextStart = Math.max(0, Math.min(rawStart, maxDuration - 1));
    let nextEnd = safeEnd;
    if (nextStart >= nextEnd) {
      nextEnd = Math.min(maxDuration, nextStart + 1);
    }
    if (nextEnd - nextStart > MAX_TRIM_SECONDS) {
      nextEnd = Math.min(maxDuration, nextStart + MAX_TRIM_SECONDS);
    }
    onChange(nextStart, nextEnd);
  };

  const commitEnd = (rawEnd) => {
    let nextEnd = Math.max(1, Math.min(rawEnd, maxDuration));
    let nextStart = safeStart;
    if (nextEnd <= nextStart) {
      nextStart = Math.max(0, nextEnd - 1);
    }
    if (nextEnd - nextStart > MAX_TRIM_SECONDS) {
      nextStart = Math.max(0, nextEnd - MAX_TRIM_SECONDS);
    }
    onChange(nextStart, nextEnd);
  };

  return (
    <div className="w-full pt-1">
      <div className="relative flex h-6 items-center">
        <div className="h-1.5 w-full rounded-full bg-white/15" />
        <div
          className={`absolute h-1.5 rounded-full ${fillClass} ${disabled ? "opacity-50" : ""}`}
          style={{
            left: `${startPct}%`,
            width: `${Math.max(0, endPct - startPct)}%`,
          }}
        />
        <input
          type="range"
          min={0}
          max={maxDuration}
          step={1}
          value={safeStart}
          disabled={disabled}
          onChange={(e) => commitStart(Number(e.target.value))}
          aria-label="Trim start time"
          className="trim-range absolute inset-0 w-full appearance-none bg-transparent"
          style={{ zIndex: safeStart > maxDuration - 10 ? 5 : 3 }}
        />
        <input
          type="range"
          min={0}
          max={maxDuration}
          step={1}
          value={safeEnd}
          disabled={disabled}
          onChange={(e) => commitEnd(Number(e.target.value))}
          aria-label="Trim end time"
          className="trim-range absolute inset-0 w-full appearance-none bg-transparent"
          style={{ zIndex: 4 }}
        />
      </div>
      <div className="mt-1 flex items-center justify-between">
        <EditableTime
          seconds={safeStart}
          label="trim start time"
          disabled={disabled}
          onCommit={commitStart}
        />
        <span className="text-[11px] font-semibold text-text/60">
          Clip {formatTime(clipLength)}
          {maxDuration > MAX_TRIM_SECONDS ? " (5:00 max)" : ""}
        </span>
        <EditableTime
          seconds={safeEnd}
          label="trim end time"
          disabled={disabled}
          onCommit={commitEnd}
        />
      </div>
    </div>
  );
}

export default TrimSlider;
