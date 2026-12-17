import { useEffect, useState, useRef } from "react";
import useSound from "use-sound";
import DownloadPreview from "./DownloadPreview";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronRight, ChevronDown, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Toaster } from "@/components/ui/sonner";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Toggle } from "@/components/ui/toggle";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
import { supabase } from "../lib/supabase";
import {
  Drawer,
  DrawerContent,
  DrawerFooter,
  DrawerTrigger,
} from "@/components/ui/drawer";
import {
  Command,
  CommandGroup,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import useMediaQuery from "./hooks/useMediaQuery";
import ToggleSwitch from "./ToggleSwitch";
import successSFX from "../../public/assets/success.mp3";
import errorSFX from "../../public/assets/err.mp3";
import Kofi from "../../public/assets/kofi.svg";
import { SocialIcon } from "react-social-icons";

const detectPlatform = (url) => {
  if (!url) return null;
  const lower = url.toLowerCase();
  if (lower.includes("soundcloud.com") || lower.includes("on.soundcloud.com")) {
    return { name: "SoundCloud", url: "https://soundcloud.com" };
  }
  if (lower.includes("bandcamp.com")) {
    return { name: "BandCamp", url: "https://bandcamp.com" };
  }
  if (lower.includes("twitter.com") || lower.includes("x.com") || lower.includes("t.co")) {
    return { name: "Twitter / X", url: "https://twitter.com" };
  }
  if (lower.includes("tiktok.com")) {
    return { name: "TikTok", url: "https://tiktok.com" };
  }
  return null;
};


const getUnsupportedHint = (url) => {
  if (!url) return null;
  const lower = url.toLowerCase();
  if (
    lower.includes("youtube.com") ||
    lower.includes("youtu.be/") ||
    lower.includes("music.youtube.com")
  ) {
    return "YouTube downloads are no longer supported.";
  }
  if (lower.includes("bandcamp.com/album/")) {
    return "BandCamp album links are not supported. Please submit an individual track URL instead.";
  }
  if (lower.includes("soundcloud.com/") && lower.includes("/sets/")) {
    return "SoundCloud playlists/sets are not supported. Please submit an individual track URL instead.";
  }
  if (lower.includes("tiktok.com/") && lower.includes("/photo/")) {
    return "TikTok photo slideshows are not supported. Only videos can be downloaded.";
  }
  return null;
};

const stripExtension = (filename) => {
  if (!filename) return "";
  const idx = filename.lastIndexOf(".");
  return idx > 0 ? filename.slice(0, idx) : filename;
};

const qualities = [
  {
    value: "256",
    label: "256kbps",
  },
  {
    value: "192",
    label: "192kbps",
  },
  {
    value: "128",
    label: "128kbps",
  },
  {
    value: "64",
    label: "64kbps",
  },
  {
    value: "32",
    label: "32kbps",
  },
];

function LinkInput(props) {
  const fetchMachineURLS = [
    import.meta.env.VITE_m1,
    import.meta.env.VITE_m2,
    import.meta.env.VITE_m3,
    import.meta.env.VITE_m4,
    import.meta.env.VITE_m5,
    import.meta.env.VITE_m6,
    import.meta.env.VITE_m7,
    import.meta.env.VITE_m8,
  ].filter(Boolean);
  const fetchMachineID = Math.floor(Math.random() * fetchMachineURLS.length);
  const fetchURL = fetchMachineURLS[fetchMachineID];
  const [link, setLink] = useState("");
  const detectedPlatform = detectPlatform(link);
  const unsupportedHint = getUnsupportedHint(link);
  const [metadata, setMetadata] = useState(() => {
    const saved = localStorage.getItem("metadata");
    if (saved == "false") return false;
    else return true;
  });
  const [thumbnailURL, setThumbnailURL] = useState("#");
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [duration, setDuration] = useState(null);
  const [editTitle, setEditTitle] = useState("");
  const [editAuthor, setEditAuthor] = useState("");
  const [editFilename, setEditFilename] = useState("");
  const [jobMeta, setJobMeta] = useState(null);
  const [download, setDownload] = useState(false);
  const [trim, setTrim] = useState(false);
  const [trimStart, setTrimStart] = useState(0);
  const [trimEnd, setTrimEnd] = useState(0);
  const [successSound] = useSound(successSFX);
  const [errorSound] = useSound(errorSFX);
  const [sound, setSound] = useState(() => {
    const saved = localStorage.getItem("sound");
    if (saved == "true") return true;
    else return false;
  });
  const [notif, setNotif] = useState(() => {
    const saved = localStorage.getItem("notif");
    if (saved == "true") return true;
    else return false;
  });
  const [mp3, setMP3] = useState(() => {
    const saved = localStorage.getItem("format");
    if (saved == "mp3") return true;
    else if (saved != "flac" && saved != "m4a") return true;
    else return false;
  });
  const [flac, setFLAC] = useState(() => {
    const saved = localStorage.getItem("format");
    if (saved == "flac") return true;
    else return false;
  });
  const [m4a, setM4A] = useState(() => {
    const saved = localStorage.getItem("format");
    if (saved == "m4a") return true;
    else return false;
  });
  const [infoProcessed, setInfoProcessed] = useState(false);
  const [dlProgress, setDLProgress] = useState(0);
  const [dlState, setDLState] = useState("");
  const [open, setOpen] = useState(false);
  const [openQuality, setOpenQuality] = useState(false);
  const isDesktop = useMediaQuery("(min-width: 640px)");
  const [selectedQuality, setSelectedQuality] = useState(() => {
    const saved = localStorage.getItem("selectedQuality");
    if (qualities.some((q) => q.value === saved)) return saved;
    if (saved && parseInt(saved, 10) > 256) return "256";
    return "128";
  });
  const [downloadCount, setDownloadCount] = useState(() => {
    const saved = localStorage.getItem("downloadCount");
    if (saved) return parseInt(saved);
    else return 0;
  });
  const [openDonate, setOpenDonate] = useState(false);
  const rawBaseFetchURL = import.meta.env.PROD
    ? fetchURL
    : import.meta.env.VITE_dev_url;
  const baseFetchURL = rawBaseFetchURL ? rawBaseFetchURL.replace(/\/+$/, "") : "";
  // const baseFetchURL = fetchURL;
  const inputContainer = useRef();
  const settingsButton = useRef();
  const settingsDialog = useRef();

  useEffect(() => {
    const applyOverlayMask = (e) => {
      const bodyStyle = document.body.style;
      if (inputContainer.current) {
        const x = e.pageX - inputContainer.current.offsetLeft;
        const y = e.pageY - inputContainer.current.offsetTop;
        bodyStyle.setProperty("--x", `${x}px`);
        bodyStyle.setProperty("--y", `${y}px`);
      }
      if (settingsButton.current) {
        const buttonX = e.pageX - settingsButton.current.offsetLeft;
        const buttonY = e.pageY - settingsButton.current.offsetTop;
        bodyStyle.setProperty("--buttonX", `${buttonX}px`);
        bodyStyle.setProperty("--buttonY", `${buttonY}px`);
      }
      if (settingsDialog.current) {
        const settingsX = e.pageX - settingsDialog.current.offsetLeft + 160;
        const settingsY = e.pageY - settingsDialog.current.offsetTop + 260;
        bodyStyle.setProperty("--settingsX", `${settingsX}px`);
        bodyStyle.setProperty("--settingsY", `${settingsY}px`);
      }
      bodyStyle.setProperty("--opacity", "1");
    };

    document.body.addEventListener("pointermove", applyOverlayMask);
    return () => {
      document.body.removeEventListener("pointermove", applyOverlayMask);
    };
  }, []);

  useEffect(() => {
    if (downloadCount == 50) {
      setOpenDonate(true);
    }
    localStorage.setItem("downloadCount", downloadCount);
  }, [downloadCount]);

  useEffect(() => {
    localStorage.setItem("selectedQuality", selectedQuality);
  }, [selectedQuality]);

  useEffect(() => {
    localStorage.setItem("metadata", `${metadata}`);
  }, [metadata]);

  useEffect(() => {
    localStorage.setItem("sound", `${sound}`);
  }, [sound]);

  useEffect(() => {
    localStorage.setItem("notif", `${notif}`);
  }, [notif]);

  useEffect(() => {
    if (mp3) localStorage.setItem("format", `${"mp3"}`);
    if (m4a) localStorage.setItem("format", `${"m4a"}`);
    if (flac) localStorage.setItem("format", `${"flac"}`);
    if (!mp3 && !m4a && !flac) localStorage.setItem("format", `${"mp3"}`);
  }, [flac, m4a, mp3]);

  const handleSetOpen = () => {
    setOpen(!open);
  };

  const handleMetadataSwitch = () => {
    setMetadata(!metadata);
  };

  const handleSoundSwitch = () => {
    setSound(!sound);
  };

  const handleSetMP3 = () => {
    if (!mp3) setMP3(true);
    setFLAC(false);
    setM4A(false);
  };

  const handleSetM4A = () => {
    if (!m4a) setM4A(true);
    setMP3(false);
    setFLAC(false);
  };

  const handleSetFLAC = () => {
    if (!flac) setFLAC(true);
    setMP3(false);
    setM4A(false);
  };

  const handleTrimSwitch = () => {
    if (trim) {
      setTrimStart(0);
      setTrimEnd(0);
      setTrim(false);
      return;
    }
    if (typeof duration === "number" && duration >= 2) {
      setTrimStart(0);
      setTrimEnd(Math.min(Math.floor(duration), 300));
    }
    setTrim(true);
  };

  const handleTrimChange = (nextStart, nextEnd) => {
    setTrimStart(nextStart);
    setTrimEnd(nextEnd);
  };

  const handleNotifSwitch = () => {
    if (!notif) {
      if (!("Notification" in window)) {
        alert("Browser does not support notifications");
        setNotif(false);
      } else if (Notification.permission === "granted") {
        setNotif(true);
      } else if (Notification.permission === "denied") {
        alert(
          "Allow notifications for YTiz in your browser permissions to enable browser-wide notifications",
        );
      } else {
        Notification.requestPermission().then((permission) => {
          if (permission === "granted") {
            setNotif(true);
          } else setNotif(false);
        });
      }
    } else setNotif(false);
  };

  const getCurrentFormat = () => {
    if (m4a) return "m4a";
    if (flac) return "flac";
    return "mp3";
  };

  const resetPreview = () => {
    setInfoProcessed(false);
    setJobMeta(null);
    setThumbnailURL("#");
    setTitle("");
    setAuthor("");
    setDuration(null);
    setEditTitle("");
    setEditAuthor("");
    setEditFilename("");
    setTrim(false);
    setTrimStart(0);
    setTrimEnd(0);
    setDownload(false);
    setDLState("");
    setDLProgress(0);
    props.downloadCallback(false);
  };

  const handleCancelPreview = () => {
    if (jobMeta && jobMeta.baseURL && jobMeta.randID) {
      fetch(`${jobMeta.baseURL}/api/clear`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ randID: jobMeta.randID }),
      }).catch(() => {});
    }
    resetPreview();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (import.meta.env.PROD && !baseFetchURL) {
      toast.error("Error: Backend URL is not configured.");
      return;
    }
    setDownload(true);
    setDLState("Searching for Audio...");
    props.downloadCallback(true);
    const format = getCurrentFormat();
    const parts = link.split("list=");
    const url = parts[0] || link;
    const activeBaseURL = baseFetchURL;
    const coldStartTimer = setTimeout(() => {
      setDLState("Waking up server...");
    }, 2000);
    try {
      const infoResponse = await fetch(`${activeBaseURL}/api/info`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          url: url,
          startTime: 0,
          endTime: 0,
          format: format,
        }),
      });
      const previewInfo = await infoResponse.json();
      if (!infoResponse.ok || previewInfo["error"]) {
        const errMsg = previewInfo["error"] || "Error: Could not fetch audio info.";
        toast.error(errMsg);
        if (notif) new Notification(errMsg);
        if (sound) errorSound();
        props.downloadCallback(false);
        setDownload(false);
        setDLState("");
        return;
      }
      const nextTitle = previewInfo["title"] ?? "";
      const nextAuthor = previewInfo["author"] ?? "";
      const nextFilename = previewInfo["filename"] ?? "";
      const nextDuration =
        typeof previewInfo["duration"] === "number"
          ? previewInfo["duration"]
          : null;
      setThumbnailURL(previewInfo["thumbnail"] || "#");
      setTitle(nextTitle);
      setAuthor(nextAuthor);
      setDuration(nextDuration);
      setEditTitle(nextTitle);
      setEditAuthor(nextAuthor);
      setEditFilename(stripExtension(nextFilename));
      setTrim(false);
      setTrimStart(0);
      setTrimEnd(
        nextDuration !== null && nextDuration >= 2
          ? Math.min(Math.floor(nextDuration), 300)
          : 0,
      );
      setJobMeta({
        baseURL: activeBaseURL,
        url: url,
        randID: previewInfo["randID"],
        endTime: previewInfo["endTime"] ?? 0,
      });
      setInfoProcessed(true);
      setDownload(false);
      setDLState("");
    } catch (error) {
      console.log(error);
      toast.error("Error: Failed to reach the server. Please try again.");
      if (sound) errorSound();
      props.downloadCallback(false);
      setDownload(false);
      setDLState("");
    } finally {
      clearTimeout(coldStartTimer);
    }
  };

  const handleConfirmDownload = async () => {
    if (!jobMeta) return;
    setDownload(true);
    setDLState(
      trim ? "Trimming Data... (May take a while)" : "Converting Data...",
    );
    const format = getCurrentFormat();
    const startTime = trim ? trimStart : 0;
    const endTime = trim ? trimEnd : jobMeta.endTime || 0;
    try {
      const response = await fetch(`${jobMeta.baseURL}/api/download`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          url: jobMeta.url,
          quality: selectedQuality,
          metadata: metadata,
          randID: jobMeta.randID,
          trim: trim,
          startTime: startTime,
          endTime: endTime,
          format: format,
          customTitle: metadata ? editTitle : undefined,
          customArtist: metadata ? editAuthor : undefined,
          customFilename: editFilename,
        }),
      });
      const data = await response.json();

      if (!response.ok || !data["filename"] || !data["randID"]) {
        const errMsg = data["error"] || "Error: Download failed.";
        toast.error(errMsg);
        if (notif) new Notification(errMsg);
        if (sound) errorSound();
        resetPreview();
        return;
      }

      const dlFilename = data["filename"];
      const dlRandID = data["randID"];
      setDLState("Downloading File:");
      const fileResponse = await fetch(`${jobMeta.baseURL}/api/file_send`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          randID: dlRandID,
        }),
      });
      if (!fileResponse.ok) {
        let errMsg = "Error: Failed to download audio file.";
        try {
          const errBody = await fileResponse.json();
          if (errBody && errBody.error) errMsg = errBody.error;
        } catch {
          // ignore non-JSON error body
        }
        toast.error(errMsg);
        if (notif) new Notification(errMsg);
        if (sound) errorSound();
        resetPreview();
        return;
      }

      const contentLength = fileResponse.headers.get("Content-Length");
      const parsedLength =
        typeof contentLength === "string" ? parseInt(contentLength, 10) : NaN;
      const totalLength =
        Number.isFinite(parsedLength) && parsedLength > 0 ? parsedLength : 0;
      const reader = fileResponse.body.getReader();
      const chunks = [];

      let receivedLength = 0;
      let reading = true;
      while (reading) {
        const { done, value } = await reader.read();
        if (done) {
          console.log("Finished");
          reading = false;
          break;
        }
        receivedLength = receivedLength + value.length;
        chunks.push(value);
        if (totalLength > 0) {
          const step = (receivedLength / totalLength) * 100;
          setDLProgress(step);
        }
      }
      const blob = new Blob(chunks);
      const downloadUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = downloadUrl;
      a.download = dlFilename;
      a.click();
      setTimeout(() => {
        URL.revokeObjectURL(downloadUrl);
      }, 1000);

      if (sound) successSound();
      toast.success(`${dlFilename} has been successfully downloaded!`);
      if (supabase) {
        const { error } = await supabase.rpc("increment_downloads");
        if (error) console.log(error);
      }
      if (notif)
        new Notification(`${dlFilename} has been successfully downloaded!`);
      setDownloadCount((downloadCount) => downloadCount + 1);
      resetPreview();
      setLink("");
    } catch (error) {
      console.log(error);
      toast.error("Error: Download failed due to a network error.");
      if (sound) errorSound();
      resetPreview();
    }
  };
  return (
    <>
      <div className="w-[90%] max-w-2xl sm:w-[75%] md:w-[64%] lg:w-[48%]">
        <AnimatePresence>
          {infoProcessed && (
            <motion.div
              style={{ overflow: "hidden" }}
              key="download-preview"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              transition={{ ease: "easeInOut", duration: 0.4 }}
              exit={{ opacity: 0, height: 0 }}
            >
              <DownloadPreview
                colorTheme={props.colorTheme}
                thumbnail={thumbnailURL}
                title={title}
                author={author}
                duration={duration}
                metadata={metadata}
                format={getCurrentFormat()}
                editTitle={editTitle}
                editAuthor={editAuthor}
                editFilename={editFilename}
                onTitleChange={setEditTitle}
                onAuthorChange={setEditAuthor}
                onFilenameChange={setEditFilename}
                trim={trim}
                onTrimToggle={handleTrimSwitch}
                startSeconds={trimStart}
                endSeconds={trimEnd}
                onTrimChange={handleTrimChange}
                downloading={download}
                onDownload={handleConfirmDownload}
                onCancel={handleCancelPreview}
              />
            </motion.div>
          )}
        </AnimatePresence>
        <form
          name="inputForm"
          className="relative flex w-full flex-row items-center justify-center"
          onSubmit={handleSubmit}
          autoComplete="off"
          ref={inputContainer}
        >
          <Input
            className="mb-2 rounded-3xl border-none bg-slate-600 bg-opacity-25 py-9 pl-10 pr-20 text-xl font-bold text-text outline-none backdrop-blur-sm placeholder:font-bold focus:bg-slate-500 focus:bg-opacity-30 focus:outline-none focus:placeholder:text-slate-400 sm:pr-44"
            type="url"
            id="url"
            name="url"
            aria-label="Media URL"
            placeholder="Enter URL Here..."
            value={link}
            disabled={download || infoProcessed}
            onChange={(e) => setLink(e.target.value)}
          />
          <Input
            aria-hidden="true"
            tabIndex={-1}
            style={{
              opacity: "var(--opacity, 0)",
              mask: `
              radial-gradient(
                18rem 18rem at var(--x) var(--y),
                #000 1%,
                transparent 50%
              )`,
              WebkitMask: `
              radial-gradient(
                18rem 18rem at var(--x) var(--y),
                #000 1%,
                transparent 50%
              )`,
            }}
            id="fakeInput"
            className={`pointer-events-none absolute mb-2 select-none rounded-3xl border-2 ${props.colorTheme === "violet" ? "border-violet-400" : props.colorTheme === "blue" ? "border-blue-400" : props.colorTheme === "green" ? "border-green-400" : props.colorTheme === "rose" ? "border-rose-400" : "border-orange-400"} bg-transparent py-9 pl-10 pr-20 text-xl font-bold text-transparent outline-none sm:pr-44`}
            disabled={download || infoProcessed}
          />
          <AnimatePresence>
            {detectedPlatform && (
              <motion.div
                key="platform-badge"
                initial={{ opacity: 0, scale: 0.8, x: 10 }}
                animate={{ opacity: 1, scale: 1, x: 0 }}
                exit={{ opacity: 0, scale: 0.8, x: 10 }}
                transition={{ duration: 0.2, ease: "easeOut" }}
                className="pointer-events-none absolute right-20 mb-2 flex items-center gap-1.5 rounded-full border border-white/10 bg-slate-800/80 px-3 py-1.5 shadow-sm backdrop-blur-md"
              >
                <SocialIcon
                  url={detectedPlatform.url}
                  style={{ height: 22, width: 22 }}
                  bgColor="transparent"
                  fgColor="#ffffff"
                />
                <span className="hidden text-xs font-extrabold tracking-wide text-text/90 sm:inline">
                  {detectedPlatform.name}
                </span>
              </motion.div>
            )}
          </AnimatePresence>
          <Button
            className="absolute right-4 mb-2 aspect-auto h-[50px] w-[50px] rounded-2xl border-[3px] border-text bg-transparent transition-all delay-0 duration-200 ease-out hover:drop-shadow-heavy_glow"
            variant="default"
            size="icon"
            aria-label="Fetch audio info"
            disabled={!link || download || infoProcessed}
            type="submit"
          >
            {download ? (
              <Loader2 className="h-8 w-8 animate-spin" />
            ) : (
              <ChevronRight className="h-8 w-8" />
            )}
          </Button>
        </form>
        <AnimatePresence>
          {unsupportedHint && !infoProcessed && (
            <motion.p
              key="unsupported-hint"
              role="status"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="mt-1 px-4 text-center text-xs font-semibold text-amber-300/90"
            >
              {unsupportedHint}
            </motion.p>
          )}
        </AnimatePresence>
        <AnimatePresence>
          {dlState != "" && (
            <motion.div
              style={{ overflow: "hidden" }}
              key="animation-on-state"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 25 }}
              transition={{ ease: "easeInOut", duration: 0.4 }}
              exit={{ opacity: 0, height: 0 }}
              className="flex justify-center"
            >
              {dlState && (
                <p className="text-center text-base font-semibold text-text">
                  {dlState}
                </p>
              )}
              {dlProgress != 0 && (
                <span className="ml-2 text-center text-base font-semibold text-text">
                  {`${parseInt(dlProgress)}%`}
                </span>
              )}
            </motion.div>
          )}
        </AnimatePresence>
        <div className="flex items-center justify-center">
          <Dialog open={openDonate} onOpenChange={setOpenDonate}>
            <DialogContent className="absolute max-w-md rounded-3xl border-0 bg-slate-800 bg-opacity-50 outline-none backdrop-blur-md">
              <DialogHeader>
                <DialogTitle className="mb-4 text-center text-3xl font-extrabold text-text">
                  You&apos;ve used YTiz {downloadCount} times!
                </DialogTitle>
                <DialogDescription className="text-center font-semibold text-text opacity-60">
                  If you&apos;ve found the site to be useful, I would really
                  appreciate a donation to help me keep it running. Thanks!
                </DialogDescription>
              </DialogHeader>
              <a
                className="group mx-auto mt-6 flex w-3/4 justify-center rounded-3xl bg-violet-900 px-5 py-3 text-base font-semibold text-gray-100 transition-all duration-100 hover:scale-105 hover:bg-violet-700 hover:drop-shadow-small_glow"
                href="https://ko-fi.com/tizerk"
                target="_blank"
                rel="noopener noreferrer"
              >
                Support Me on Ko-fi!
                <img
                  src={Kofi}
                  className="pl-3 transition-all duration-150 group-hover:rotate-12"
                  alt="Ko-fi Icon"
                />
              </a>
              <DialogFooter>
                <DialogClose asChild>
                  <Button
                    type="button"
                    className="mx-auto mt-5 rounded-full border-0 bg-transparent text-gray-500 outline-0 ring-0 hover:bg-transparent hover:text-gray-300"
                  >
                    Close
                  </Button>
                </DialogClose>
              </DialogFooter>
            </DialogContent>
          </Dialog>
          <div>
            {isDesktop ? (
              <Dialog open={open} onOpenChange={setOpen}>
                <DialogTrigger asChild>
                  <motion.div
                    whileHover={{ scale: 1.05 }}
                    className="relative mt-8"
                    ref={settingsButton}
                  >
                    <Button className="w-full select-none rounded-full border-none bg-slate-600 bg-opacity-25 font-bold outline-none backdrop-blur-sm">
                      Settings
                    </Button>
                    <Button
                      style={{
                        opacity: "var(--opacity, 0)",
                        mask: `
                        radial-gradient(
                          5rem 5rem at var(--buttonX) var(--buttonY),
                          #000 1%,
                          transparent 50%
                          )`,
                        WebkitMask: `
                          radial-gradient(
                            5rem 5rem at var(--buttonX) var(--buttonY),
                        #000 1%,
                        transparent 50%
                        )`,
                      }}
                      className={`pointer-events-none absolute inset-0 w-full select-none rounded-full border-2 ${props.colorTheme === "violet" ? "border-violet-400" : props.colorTheme === "blue" ? "border-blue-400" : props.colorTheme === "green" ? "border-green-400" : props.colorTheme === "rose" ? "border-rose-400" : "border-orange-400"} bg-slate-800 font-bold outline-none`}
                    >
                      Settings
                    </Button>
                  </motion.div>
                </DialogTrigger>
                <DialogContent
                  ref={settingsDialog}
                  className="absolute max-w-80 rounded-xl border-none bg-slate-800 bg-opacity-50 backdrop-blur-[4px]"
                >
                  <div
                    style={{
                      opacity: "var(--opacity, 0)",
                      mask: `
                        radial-gradient(
                          24rem 24rem at var(--settingsX) var(--settingsY),
                          #000 1%,
                          transparent 50%
                          )`,
                      WebkitMask: `
                          radial-gradient(
                            24rem 24rem at var(--settingsX) var(--settingsY),
                        #000 1%,
                        transparent 50%
                        )`,
                    }}
                    className={`pointer-events-none absolute inset-0 z-0 select-none rounded-xl border-2 ${props.colorTheme === "violet" ? "border-violet-400" : props.colorTheme === "blue" ? "border-blue-400" : props.colorTheme === "green" ? "border-green-400" : props.colorTheme === "rose" ? "border-rose-400" : "border-orange-400"} ${props.colorTheme === "violet" ? "bg-[#222143]" : props.colorTheme === "blue" ? "bg-[#1d304cdd]" : props.colorTheme === "green" ? "bg-[#18413765]" : props.colorTheme === "rose" ? "bg-[#42181889]" : "bg-[#3d2c176f]"} bg-opacity-90 outline-none`}
                  />
                  <div className="relative z-10 font-nunito">
                    <Label className="bg-text bg-clip-text text-center text-base font-extrabold text-transparent">
                      Format
                    </Label>
                    <div className="mb-4 mt-2 flex w-full flex-row items-center justify-center">
                      <Toggle
                        type="button"
                        variant="outline"
                        className={`w-1/3 rounded-l-lg border-2 border-r-[1px] font-bold text-text ${props.colorTheme === "violet" ? "hover:bg-violet-900" : props.colorTheme === "blue" ? "hover:bg-blue-900" : props.colorTheme === "green" ? "hover:bg-green-900" : props.colorTheme === "rose" ? "hover:bg-rose-900" : "hover:bg-orange-900"} hover:text-white ${props.colorTheme === "violet" ? "data-[state=on]:bg-violet-600" : props.colorTheme === "blue" ? "data-[state=on]:bg-blue-600" : props.colorTheme === "green" ? "data-[state=on]:bg-green-600" : props.colorTheme === "rose" ? "data-[state=on]:bg-rose-600" : "data-[state=on]:bg-orange-600"} data-[state=on]:text-text`}
                        onClick={handleSetM4A}
                        pressed={m4a}
                      >
                        M4A
                      </Toggle>
                      <Toggle
                        type="button"
                        variant="outline"
                        className={`w-1/3 rounded-none border-2 font-bold text-text ${props.colorTheme === "violet" ? "hover:bg-violet-900" : props.colorTheme === "blue" ? "hover:bg-blue-900" : props.colorTheme === "green" ? "hover:bg-green-900" : props.colorTheme === "rose" ? "hover:bg-rose-900" : "hover:bg-orange-900"} hover:text-white ${props.colorTheme === "violet" ? "data-[state=on]:bg-violet-600" : props.colorTheme === "blue" ? "data-[state=on]:bg-blue-600" : props.colorTheme === "green" ? "data-[state=on]:bg-green-600" : props.colorTheme === "rose" ? "data-[state=on]:bg-rose-600" : "data-[state=on]:bg-orange-600"} data-[state=on]:text-text`}
                        onClick={handleSetMP3}
                        pressed={mp3}
                      >
                        MP3
                      </Toggle>
                      <Toggle
                        type="button"
                        variant="outline"
                        className={`w-1/3 rounded-r-lg border-2 border-l-[1px] font-bold text-text ${props.colorTheme === "violet" ? "hover:bg-violet-900" : props.colorTheme === "blue" ? "hover:bg-blue-900" : props.colorTheme === "green" ? "hover:bg-green-900" : props.colorTheme === "rose" ? "hover:bg-rose-900" : "hover:bg-orange-900"} hover:text-white ${props.colorTheme === "violet" ? "data-[state=on]:bg-violet-600" : props.colorTheme === "blue" ? "data-[state=on]:bg-blue-600" : props.colorTheme === "green" ? "data-[state=on]:bg-green-600" : props.colorTheme === "rose" ? "data-[state=on]:bg-rose-600" : "data-[state=on]:bg-orange-600"} data-[state=on]:text-text`}
                        onClick={handleSetFLAC}
                        pressed={flac}
                      >
                        FLAC
                      </Toggle>
                    </div>
                    <div className="mb-4 flex flex-row items-center justify-between">
                      <Popover open={openQuality && !flac} onOpenChange={setOpenQuality}>
                        <div className="text-left">
                          <Label
                            htmlFor="qualityPopover"
                            className="bg-text bg-clip-text text-base font-extrabold text-transparent"
                          >
                            Quality
                          </Label>
                          <p className="text-xs font-medium text-slate-400">
                            {"Target output bitrate"}
                          </p>
                        </div>
                        <PopoverTrigger
                          className="border-[3px] bg-input_bot text-text hover:bg-input_top hover:text-text disabled:cursor-not-allowed disabled:opacity-50"
                          asChild
                        >
                          <Button
                            id="qualityPopover"
                            type="button"
                            variant="outline"
                            role="combobox"
                            disabled={flac}
                            aria-expanded={openQuality && !flac}
                          >
                            {flac ? "---" : selectedQuality + "kbps"}
                            <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-full border-2 bg-input_bot text-right backdrop-blur-md">
                          <Command value={selectedQuality}>
                            <CommandList>
                              <CommandGroup>
                                {qualities.map((quality) => (
                                  <CommandItem
                                    className={`cursor-pointer ${props.colorTheme === "violet" ? "aria-selected:bg-violet-600" : props.colorTheme === "blue" ? "aria-selected:bg-blue-600 " : props.colorTheme === "green" ? "aria-selected:bg-green-600 " : props.colorTheme === "rose" ? "aria-selected:bg-rose-600 " : "aria-selected:bg-orange-600 "} text-text ${props.colorTheme === "violet" ? "hover:bg-violet-900" : props.colorTheme === "blue" ? "hover:bg-blue-900" : props.colorTheme === "green" ? "hover:bg-green-900" : props.colorTheme === "rose" ? "hover:bg-rose-900" : "hover:bg-orange-900"}`}
                                    key={quality.value}
                                    value={quality.value}
                                    onSelect={() => {
                                      setSelectedQuality(quality.value);
                                      setOpenQuality(false);
                                    }}
                                  >
                                    {quality.label}
                                  </CommandItem>
                                ))}
                              </CommandGroup>
                            </CommandList>
                          </Command>
                        </PopoverContent>
                      </Popover>
                    </div>
                    <div className="flex w-full flex-col items-center gap-5">
                      <div className="mb-1 h-[.1px] w-full bg-text opacity-30"></div>
                      <div className="flex w-full flex-row items-center justify-between">
                        <TooltipProvider>
                          <Tooltip delayDuration={500}>
                            <TooltipTrigger className="text-left text-text">
                              <Label
                                className="cursor-pointer bg-text bg-clip-text text-base font-extrabold text-transparent"
                                htmlFor="metadata-toggle"
                              >
                                Embed Metadata
                              </Label>
                              <p className="text-xs font-medium text-slate-400">
                                Title, artist, and cover artwork
                              </p>
                            </TooltipTrigger>
                            <ToggleSwitch
                              colorTheme={props.colorTheme}
                              label=""
                              id="metadata-toggle"
                              checked={metadata}
                              onCheckedChange={handleMetadataSwitch}
                            />
                            <TooltipContent
                              className="m-auto w-2/3"
                              side="bottom"
                            >
                              <p className="bg-gradient-to-b from-text to-text_fade bg-clip-text">
                                <strong>Enabled</strong> - Embeds title, artist,
                                year, and thumbnail to the file
                                <br />
                                <br />
                                <strong>Disabled</strong> - No metadata embedded
                              </p>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      </div>
                      <div className="flex w-full flex-row items-center justify-between">
                        <TooltipProvider>
                          <Tooltip delayDuration={500}>
                            <TooltipTrigger className="text-left text-text">
                              <Label
                                className="cursor-pointer bg-text bg-clip-text text-base font-extrabold text-transparent"
                                htmlFor="sound-toggle"
                              >
                                Sound Alerts
                              </Label>
                              <p className="text-xs font-medium text-slate-400">
                                Play chime on finish or error
                              </p>
                            </TooltipTrigger>
                            <ToggleSwitch
                              colorTheme={props.colorTheme}
                              label=""
                              id="sound-toggle"
                              checked={sound}
                              onCheckedChange={handleSoundSwitch}
                            />
                            <TooltipContent
                              className="m-auto w-full"
                              side="bottom"
                            >
                              <p className="bg-gradient-to-b from-text to-text_fade bg-clip-text">
                                <strong>Enabled</strong> - Plays audible alerts
                                on download/error
                                <br />
                                <br />
                                <strong>Disabled</strong> - YTiz plays no sound
                              </p>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      </div>
                      <div className="flex w-full flex-row items-center justify-between">
                        <TooltipProvider>
                          <Tooltip delayDuration={500}>
                            <TooltipTrigger className="text-left text-text">
                              <Label
                                className="cursor-pointer bg-text bg-clip-text text-base font-extrabold text-transparent"
                                htmlFor="notif-toggle"
                              >
                                Browser Notifications
                              </Label>
                              <p className="text-xs font-medium text-slate-400">
                                System alert when finished
                              </p>
                            </TooltipTrigger>
                            <ToggleSwitch
                              colorTheme={props.colorTheme}
                              label=""
                              id="notif-toggle"
                              checked={notif}
                              onCheckedChange={handleNotifSwitch}
                            />
                            <TooltipContent
                              className="m-auto w-1/2"
                              side="bottom"
                            >
                              <p className="bg-gradient-to-b from-text to-text_fade bg-clip-text">
                                <strong>Enabled</strong> - Sends browser-wide
                                notifications when downloads finish or encounter
                                errors
                                <br />
                                <br />
                                <strong>Disabled</strong> - Only alerts on the
                                page itself
                              </p>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      </div>
                    </div>
                    <DialogFooter className="mt-6">
                      <Button
                        className="rounded-full bg-gray-800 hover:hover:bg-gray-600 hover:bg-opacity-35"
                        type="button"
                        onClick={handleSetOpen}
                      >
                        Close
                      </Button>
                    </DialogFooter>
                  </div>
                </DialogContent>
              </Dialog>
            ) : (
              <Drawer open={open} onOpenChange={setOpen}>
                <DrawerTrigger asChild>
                  <motion.div
                    whileHover={{ scale: 1.05 }}
                    className="relative mt-8"
                    ref={settingsButton}
                  >
                    <Button className="w-full rounded-full border-none bg-slate-900 font-bold outline-none backdrop-blur-sm">
                      Settings
                    </Button>
                    <Button
                      style={{
                        opacity: "var(--opacity, 0)",
                        mask: `
                        radial-gradient(
                          5rem 5rem at var(--buttonX) var(--buttonY),
                          #000 1%,
                          transparent 50%
                          )`,
                        WebkitMask: `
                          radial-gradient(
                            5rem 5rem at var(--buttonX) var(--buttonY),
                        #000 1%,
                        transparent 50%
                        )`,
                      }}
                      className={`pointer-events-none absolute inset-0 w-full select-none rounded-full border-2 ${props.colorTheme === "violet" ? "border-violet-400" : props.colorTheme === "blue" ? "border-blue-400" : props.colorTheme === "green" ? "border-green-400" : props.colorTheme === "rose" ? "border-rose-400" : "border-orange-400"} bg-slate-900 font-bold outline-none`}
                    >
                      Settings
                    </Button>
                  </motion.div>
                </DrawerTrigger>
                <DrawerContent
                  ref={settingsDialog}
                  className="rounded-t-3xl border-none bg-input_bot px-14 backdrop-blur-[6px]"
                >
                  <div className="relative z-10 font-nunito ">
                    <div className="mb-4"></div>
                    <Label className="bg-text bg-clip-text text-center text-base font-extrabold text-transparent">
                      Format
                    </Label>
                    <div className="mb-8 mt-2 flex w-full flex-row items-center justify-center">
                      <Toggle
                        type="button"
                        variant="outline"
                        className={`w-1/3 rounded-l-lg border-2 border-r-[1px] font-bold text-text ${props.colorTheme === "violet" ? "hover:bg-violet-900" : props.colorTheme === "blue" ? "hover:bg-blue-900" : props.colorTheme === "green" ? "hover:bg-green-900" : props.colorTheme === "rose" ? "hover:bg-rose-900" : "hover:bg-orange-900"} hover:text-white ${props.colorTheme === "violet" ? "data-[state=on]:bg-violet-600" : props.colorTheme === "blue" ? "data-[state=on]:bg-blue-600" : props.colorTheme === "green" ? "data-[state=on]:bg-green-600" : props.colorTheme === "rose" ? "data-[state=on]:bg-rose-600" : "data-[state=on]:bg-orange-600"} data-[state=on]:text-text`}
                        onClick={handleSetM4A}
                        pressed={m4a}
                      >
                        M4A
                      </Toggle>
                      <Toggle
                        type="button"
                        variant="outline"
                        className={`w-1/3 rounded-none border-2 font-bold text-text ${props.colorTheme === "violet" ? "hover:bg-violet-900" : props.colorTheme === "blue" ? "hover:bg-blue-900" : props.colorTheme === "green" ? "hover:bg-green-900" : props.colorTheme === "rose" ? "hover:bg-rose-900" : "hover:bg-orange-900"} hover:text-white ${props.colorTheme === "violet" ? "data-[state=on]:bg-violet-600" : props.colorTheme === "blue" ? "data-[state=on]:bg-blue-600" : props.colorTheme === "green" ? "data-[state=on]:bg-green-600" : props.colorTheme === "rose" ? "data-[state=on]:bg-rose-600" : "data-[state=on]:bg-orange-600"} data-[state=on]:text-text`}
                        onClick={handleSetMP3}
                        pressed={mp3}
                      >
                        MP3
                      </Toggle>
                      <Toggle
                        type="button"
                        variant="outline"
                        className={`w-1/3 rounded-r-lg border-2 border-l-[1px] font-bold text-text ${props.colorTheme === "violet" ? "hover:bg-violet-900" : props.colorTheme === "blue" ? "hover:bg-blue-900" : props.colorTheme === "green" ? "hover:bg-green-900" : props.colorTheme === "rose" ? "hover:bg-rose-900" : "hover:bg-orange-900"} hover:text-white ${props.colorTheme === "violet" ? "data-[state=on]:bg-violet-600" : props.colorTheme === "blue" ? "data-[state=on]:bg-blue-600" : props.colorTheme === "green" ? "data-[state=on]:bg-green-600" : props.colorTheme === "rose" ? "data-[state=on]:bg-rose-600" : "data-[state=on]:bg-orange-600"} data-[state=on]:text-text`}
                        onClick={handleSetFLAC}
                        pressed={flac}
                      >
                        FLAC
                      </Toggle>
                    </div>
                    <div className="mb-6 flex flex-row items-center justify-between">
                      <Popover open={openQuality && !flac} onOpenChange={setOpenQuality}>
                        <div className="text-left">
                          <Label
                            htmlFor="qualityPopover"
                            className="bg-text bg-clip-text text-base font-extrabold text-transparent"
                          >
                            Quality
                          </Label>
                          <p className="text-xs font-medium text-slate-400">
                            {flac ? "Lossless source output" : "Target bitrate"}
                          </p>
                        </div>
                        <PopoverTrigger
                          className="border-[3px] bg-input_bot text-text hover:bg-gray-400 hover:bg-opacity-35 hover:text-text disabled:cursor-not-allowed disabled:opacity-50"
                          asChild
                        >
                          <Button
                            id="qualityPopover"
                            type="button"
                            variant="outline"
                            role="combobox"
                            disabled={flac}
                            aria-expanded={openQuality && !flac}
                          >
                            {flac ? "Lossless" : selectedQuality + "kbps"}
                            <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-full border-2 bg-slate-500 bg-opacity-10 text-right backdrop-blur-md">
                          <Command value={selectedQuality}>
                            <CommandList>
                              <CommandGroup>
                                {qualities.map((quality) => (
                                  <CommandItem
                                    className={`text-text ${props.colorTheme === "violet" ? "aria-selected:bg-violet-600" : props.colorTheme === "blue" ? "aria-selected:bg-blue-600 " : props.colorTheme === "green" ? "aria-selected:bg-green-600 " : props.colorTheme === "rose" ? "aria-selected:bg-rose-600 " : "aria-selected:bg-orange-600 "} text-text ${props.colorTheme === "violet" ? "hover:bg-violet-900" : props.colorTheme === "blue" ? "hover:bg-blue-900" : props.colorTheme === "green" ? "hover:bg-green-900" : props.colorTheme === "rose" ? "hover:bg-rose-900" : "hover:bg-orange-900"}`}
                                    key={quality.value}
                                    value={quality.value}
                                    onSelect={() => {
                                      setSelectedQuality(quality.value);
                                      setOpenQuality(false);
                                    }}
                                  >
                                    {quality.label}
                                  </CommandItem>
                                ))}
                              </CommandGroup>
                            </CommandList>
                          </Command>
                        </PopoverContent>
                      </Popover>
                    </div>
                    <div className="mb-6 h-[.1px] w-full bg-text opacity-30"></div>
                    <div className="mb-6 flex flex-row items-center justify-between">
                      <TooltipProvider>
                        <Tooltip delayDuration={500}>
                          <TooltipTrigger className="text-left text-text">
                            <Label
                              className="cursor-pointer bg-text bg-clip-text text-base font-extrabold text-transparent"
                              htmlFor="metadata-toggle"
                            >
                              Embed Metadata
                            </Label>
                            <p className="text-xs font-medium text-slate-400">
                              Title, artist, and cover artwork
                            </p>
                          </TooltipTrigger>
                          <ToggleSwitch
                            colorTheme={props.colorTheme}
                            label=""
                            id="metadata-toggle"
                            checked={metadata}
                            onCheckedChange={handleMetadataSwitch}
                          />
                        </Tooltip>
                      </TooltipProvider>
                    </div>
                    <div className="mb-6 flex w-full flex-row items-center justify-between">
                      <TooltipProvider>
                        <Tooltip delayDuration={500}>
                          <TooltipTrigger className="text-left text-text">
                            <Label
                              className="cursor-pointer bg-text bg-clip-text text-base font-extrabold text-transparent"
                              htmlFor="sound-toggle"
                            >
                              Sound Alerts
                            </Label>
                            <p className="text-xs font-medium text-slate-400">
                              Play chime on finish or error
                            </p>
                          </TooltipTrigger>
                          <ToggleSwitch
                            colorTheme={props.colorTheme}
                            label=""
                            id="sound-toggle"
                            checked={sound}
                            onCheckedChange={handleSoundSwitch}
                          />
                        </Tooltip>
                      </TooltipProvider>
                    </div>
                    <div className="mb-4 flex w-full flex-row items-center justify-between">
                      <TooltipProvider>
                        <Tooltip delayDuration={500}>
                          <TooltipTrigger className="text-left text-text">
                            <Label
                              className="cursor-pointer bg-text bg-clip-text text-base font-extrabold text-transparent"
                              htmlFor="notif-toggle"
                            >
                              Browser Notifications
                            </Label>
                            <p className="text-xs font-medium text-slate-400">
                              System alert when finished
                            </p>
                          </TooltipTrigger>
                          <ToggleSwitch
                            colorTheme={props.colorTheme}
                            label=""
                            id="notif-toggle"
                            checked={notif}
                            onCheckedChange={handleNotifSwitch}
                          />
                        </Tooltip>
                      </TooltipProvider>
                    </div>
                    <DrawerFooter>
                      <Button
                        className="w-2/3 rounded-full bg-gray-800 hover:bg-gray-600 hover:bg-opacity-35"
                        type="button"
                        onClick={handleSetOpen}
                      >
                        Close
                      </Button>
                    </DrawerFooter>
                  </div>
                </DrawerContent>
              </Drawer>
            )}
          </div>
        </div>
        <Toaster offset={"45px"} position="bottom-right" />
      </div>
    </>
  );
}
export default LinkInput;
