import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Download, Loader2, X } from "lucide-react";
import ToggleSwitch from "./ToggleSwitch";
import TrimSlider from "./TrimSlider";

const THEME_BORDER_CLASSES = {
  violet: "border-violet-400",
  blue: "border-blue-400",
  green: "border-green-400",
  rose: "border-rose-400",
  orange: "border-orange-400",
};

const formatDuration = (seconds) => {
  if (typeof seconds !== "number" || !Number.isFinite(seconds) || seconds < 0) {
    return null;
  }
  const total = Math.round(seconds);
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  const pad = (n) => String(n).padStart(2, "0");
  return hrs > 0 ? `${hrs}:${pad(mins)}:${pad(secs)}` : `${mins}:${pad(secs)}`;
};

function DownloadPreview(props) {
  const cardRef = useRef(null);
  const safeTitle = props.title ?? "";
  const safeAuthor = props.author ?? "";
  const formattedDuration = formatDuration(props.duration);
  const borderClass =
    THEME_BORDER_CLASSES[props.colorTheme] || THEME_BORDER_CLASSES.violet;

  useEffect(() => {
    const applyOverlayMask = (e) => {
      if (!cardRef.current) return;
      const rect = cardRef.current.getBoundingClientRect();
      cardRef.current.style.setProperty(
        "--previewX",
        `${e.clientX - rect.left}px`,
      );
      cardRef.current.style.setProperty(
        "--previewY",
        `${e.clientY - rect.top}px`,
      );
      cardRef.current.style.setProperty("--previewOpacity", "1");
    };
    document.body.addEventListener("pointermove", applyOverlayMask);
    return () => {
      document.body.removeEventListener("pointermove", applyOverlayMask);
    };
  }, []);

  return (
    <div
      ref={cardRef}
      className="relative mb-5 flex flex-col items-center justify-center rounded-3xl border-none bg-slate-600 bg-opacity-25 p-4 backdrop-blur-sm"
    >
      <div
        aria-hidden="true"
        style={{
          opacity: "var(--previewOpacity, 0)",
          mask: `radial-gradient(24rem 24rem at var(--previewX) var(--previewY), #000 1%, transparent 50%)`,
          WebkitMask: `radial-gradient(24rem 24rem at var(--previewX) var(--previewY), #000 1%, transparent 50%)`,
        }}
        className={`pointer-events-none absolute inset-0 z-0 select-none rounded-3xl border-2 ${borderClass} outline-none`}
      />

      <div className="relative z-10 flex w-full flex-col items-center">
        <div className="relative mb-3 flex flex-col items-center">
          {props.thumbnail && props.thumbnail !== "#" && (
            <img
              className="h-28 select-none rounded-2xl object-cover shadow-md min-[460px]:h-32 sm:h-36"
              src={props.thumbnail}
              alt={
                safeTitle ? `Cover art for ${safeTitle}` : "Download Thumbnail"
              }
            />
          )}
          {formattedDuration && (
            <span
              aria-label={`Duration ${formattedDuration}`}
              className="mt-2 rounded-full border border-white/10 bg-slate-600/30 px-2.5 py-0.5 text-xs font-bold tracking-wide text-text/90 backdrop-blur-sm"
            >
              {formattedDuration}
            </span>
          )}
        </div>

        <div className="grid w-full gap-2 text-left">
          <div>
            <Label
              htmlFor="edit-title"
              className="ml-1 text-xs font-bold text-text/75"
            >
              Title tag
            </Label>
            <Input
              id="edit-title"
              type="text"
              value={props.editTitle}
              maxLength={250}
              disabled={!props.metadata || props.downloading}
              onChange={(e) => props.onTitleChange(e.target.value)}
              placeholder={safeTitle || "Track title"}
              className="mt-0.5 h-9 rounded-xl border border-white/10 bg-slate-600/25 text-sm font-semibold text-text backdrop-blur-sm placeholder:text-slate-400 focus:bg-slate-500/30"
            />
          </div>
          <div>
            <Label
              htmlFor="edit-artist"
              className="ml-1 text-xs font-bold text-text/75"
            >
              Artist tag
            </Label>
            <Input
              id="edit-artist"
              type="text"
              value={props.editAuthor}
              maxLength={250}
              disabled={!props.metadata || props.downloading}
              onChange={(e) => props.onAuthorChange(e.target.value)}
              placeholder={safeAuthor || "Artist"}
              className="mt-0.5 h-9 rounded-xl border border-white/10 bg-slate-600/25 text-sm font-semibold text-text backdrop-blur-sm placeholder:text-slate-400 focus:bg-slate-500/30"
            />
          </div>
          {!props.metadata && (
            <p className="ml-1 text-xs text-slate-400">
              Enable Embed Metadata in Settings to edit title and artist tags.
            </p>
          )}
          <div>
            <Label
              htmlFor="edit-filename"
              className="ml-1 text-xs font-bold text-text/75"
            >
              Filename
            </Label>
            <div className="mt-0.5 flex items-center gap-1.5">
              <Input
                id="edit-filename"
                type="text"
                value={props.editFilename}
                maxLength={150}
                disabled={props.downloading}
                onChange={(e) => props.onFilenameChange(e.target.value)}
                placeholder="audio"
                className="h-9 rounded-xl border border-white/10 bg-slate-600/25 text-sm font-semibold text-text backdrop-blur-sm placeholder:text-slate-400 focus:bg-slate-500/30"
              />
              <span className="shrink-0 rounded-lg border border-white/10 bg-slate-600/30 px-2.5 py-2 text-xs font-bold text-text/80 backdrop-blur-sm">
                .{props.format}
              </span>
            </div>
          </div>
          {typeof props.duration === "number" && props.duration >= 2 && (
            <div className="pt-1">
              <div className="flex items-center justify-between">
                <Label
                  htmlFor="preview-trim-toggle"
                  className="ml-1 cursor-pointer text-xs font-bold text-text/80"
                >
                  Trim Download
                </Label>
                <ToggleSwitch
                  colorTheme={props.colorTheme}
                  label=""
                  id="preview-trim-toggle"
                  checked={props.trim}
                  onCheckedChange={props.onTrimToggle}
                />
              </div>
              {props.trim && (
                <TrimSlider
                  duration={props.duration}
                  startSeconds={props.startSeconds}
                  endSeconds={props.endSeconds}
                  onChange={props.onTrimChange}
                  colorTheme={props.colorTheme}
                  disabled={props.downloading}
                />
              )}
            </div>
          )}
        </div>

        <div className="mt-4 flex w-full items-center justify-center gap-2">
          <Button
            type="button"
            variant="ghost"
            onClick={props.onDownload}
            disabled={props.downloading}
            className="flex-1 rounded-full border border-white/10 bg-slate-700/85 font-bold text-text ring-0 ring-slate-600/85 transition-all duration-200 ease-out hover:border-transparent hover:bg-slate-600/85 hover:text-text hover:ring-[3px] active:ring-0"
          >
            {props.downloading ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Download className="mr-2 h-4 w-4" />
            )}
            {props.downloading
              ? "Processing..."
              : `Download ${props.format.toUpperCase()}`}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Cancel download preview"
            disabled={props.downloading}
            onClick={props.onCancel}
            className="shrink-0 rounded-full border-2 border-white/25 bg-transparent text-text/80 transition-all duration-200 ease-out hover:border-text/70 hover:bg-slate-500/25 hover:text-text"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}

export default DownloadPreview;
