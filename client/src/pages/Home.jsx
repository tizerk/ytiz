import { useState, useEffect } from "react";
import LinkInput from "../components/LinkInput";
import { motion } from "framer-motion";
import { supabase } from "../lib/supabase";

function Home(props) {
  const [animate, setAnimate] = useState(false);
  const [formattedDLCount, setFormattedDLCount] = useState("");
  const [dlFetchError, setDLFetchError] = useState(false);
  const fetchCount = async () => {
    if (!supabase) {
      setDLFetchError(true);
      return;
    }
    const { data, error } = await supabase
      .from("Downloads")
      .select("count")
      .single();
    if (error || !data || typeof data.count !== "number") {
      if (error) console.log(error);
      setDLFetchError(true);
      return;
    }
    setDLFetchError(false);
    setFormattedDLCount(data.count.toLocaleString());
  };
  useEffect(() => {
    fetchCount();
  }, []);
  const handleCallback = (download) => {
    if (download) setAnimate(true);
    else {
      setAnimate(false);
      fetchCount();
    }
  };
  const variants = {
    show: {
      opacity: 1,
      y: 0,
      transition: {
        delay: 1,
        ease: "easeInOut",
        duration: 1,
      },
    },
    hide: {
      y: 30,
      opacity: 0,
      transition: {
        delay: 0.1,
        ease: "easeInOut",
        duration: 0.8,
      },
    },
  };
  return (
    <motion.div
      initial={{ opacity: "0%", scale: "97%" }}
      animate={{ opacity: "100%", scale: "100%" }}
      exit={{ opacity: "0%", scale: "98%" }}
      transition={{ duration: 0.15, ease: "easeInOut" }}
      className="flex h-full w-full flex-col items-center justify-center"
    >
      <motion.h1
        key="animation-on-state"
        variants={variants}
        animate={animate ? "hide" : "show"}
        className="z-0 mb-4 select-none bg-gradient-to-b from-text to-text_fade bg-clip-text text-center font-nunito text-5xl font-extrabold text-transparent"
      >
        YTIZ
        <p className="z-0 mt-1 select-none bg-gradient-to-b from-text to-text_fade bg-clip-text text-center font-nunito text-base font-semibold text-transparent opacity-60">
          MP3 Converter for SoundCloud | BandCamp | Twitter | TikTok
        </p>
      </motion.h1>
      <LinkInput
        colorTheme={props.colorTheme}
        className="z-10"
        downloadCallback={handleCallback}
        cumulativeDLCount={formattedDLCount}
      />
      {!dlFetchError && formattedDLCount && (
        <div className="absolute bottom-8 select-none text-lg font-semibold text-text opacity-50">
          <p className="text-center">{formattedDLCount} Files Downloaded!</p>
        </div>
      )}
    </motion.div>
  );
}

export default Home;
