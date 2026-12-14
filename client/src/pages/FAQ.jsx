import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Link } from "react-router-dom";
import { SocialIcon } from "react-social-icons";
import { motion } from "framer-motion";

function Faq(props) {
  return (
    <motion.div
      initial={{ opacity: "0%", scale: "97%" }}
      animate={{ opacity: "100%", scale: "100%" }}
      exit={{ opacity: "0%", scale: "98%" }}
      transition={{ duration: 0.15, ease: "easeInOut" }}
      className="flex h-full w-full flex-col items-center justify-center px-4"
    >
      <h1 className="mb-6 select-none text-center text-4xl font-semibold text-text">
        FAQ
      </h1>
      <div className="w-[95%] max-w-2xl rounded-2xl bg-slate-700/40 px-6 py-2 leading-loose text-text shadow-lg backdrop-blur-sm sm:px-8 sm:py-3">
        <Accordion className="w-full" type="single" collapsible>
          <AccordionItem value="1" className="border-white/10">
            <AccordionTrigger className="py-5 text-left text-lg font-semibold hover:no-underline md:text-xl">
              <p>
                What <em>is</em> YTiz?
              </p>
            </AccordionTrigger>
            <AccordionContent className="pb-5 font-medium leading-relaxed text-slate-200">
              YTiz is a MP3 Downloader web application that works to eliminate
              common frustrations associated with similar websites, like popup
              ads or low quality audio. YTiz offers numerous advantages over
              other sites, including:
              <br />
              <br />
              <ul className="list-none font-extrabold tracking-wide">
                <li className="mb-1">- No Ads/Trackers/Cookies</li>
                <li className="mb-1">- High Processing Speed</li>
                <li className="mb-1">- Embedded Artist/Thumbnail Metadata</li>
                <li className="mb-1">- Quality Selector (32kbps - 256kbps)</li>
                <li className="mb-1">- Trimming Downloads (Up to 5 Minutes)</li>
              </ul>
            </AccordionContent>
          </AccordionItem>
          <AccordionItem value="2" className="border-white/10">
            <AccordionTrigger className="py-5 text-left text-lg font-semibold hover:no-underline md:text-xl">
              Which websites are supported?
            </AccordionTrigger>
            <AccordionContent className="pb-5 font-medium leading-relaxed text-slate-200">
              Currently, YTiz supports audio downloading from:
              <ul className="mb-3 list-none font-extrabold tracking-wide">
                <li>- SoundCloud</li>
                <li>- BandCamp</li>
                <li>- Twitter</li>
                <li>- TikTok</li>
              </ul>
              <p className="mt-3">
                Don&apos;t see your favorite site here?{" "}
                <Link
                  className={`${props.colorTheme === "violet" ? "text-violet-300" : props.colorTheme === "blue" ? "text-blue-300" : props.colorTheme === "green" ? "text-green-300" : props.colorTheme === "rose" ? "text-rose-300" : "text-orange-300"} hover:drop-shadow-glow`}
                  to="https://twitter.com/ytizmp3"
                  target="_blank"
                >
                  Suggest it on Twitter
                </Link>
              </p>
            </AccordionContent>
          </AccordionItem>
          <AccordionItem value="flac" className="border-white/10">
            <AccordionTrigger className="py-5 text-left text-lg font-semibold hover:no-underline md:text-xl">
              Is .flac actually lossless?
            </AccordionTrigger>
            <AccordionContent className="pb-5 font-medium leading-relaxed text-slate-200">
              <span className="font-extrabold">No.</span> Streams from SoundCloud, TikTok, Twitter,
              and BandCamp are typically 128–160kbps, with some streams ranging up to 256kbps. Converting those streams to{" "}
              <span className="font-extrabold">FLAC</span> will not restore lost 
              details.
              <br />
              <br />
              It can still be useful to encode to FLAC if you are working with software that does not support lossy formats.
            </AccordionContent>
          </AccordionItem>
          <AccordionItem value="3" className="border-white/10">
            <AccordionTrigger className="py-5 text-left text-lg font-semibold hover:no-underline md:text-xl">
              Are you selling my data?
            </AccordionTrigger>
            <AccordionContent className="pb-5 font-medium leading-relaxed text-slate-200">
              None of your personal data is ever sold/stored by YTiz. <br />
              No targeted ads, trackers, cookies, fingerprinting, etc. <br />
              <br />
              The YTiz source code is available to view on{" "}
              <Link
                className={`font-extrabold tracking-wide ${props.colorTheme === "violet" ? "text-violet-300" : props.colorTheme === "blue" ? "text-blue-300" : props.colorTheme === "green" ? "text-green-300" : props.colorTheme === "rose" ? "text-rose-300" : "text-orange-300"} hover:drop-shadow-glow`}
                to="https://github.com/tizerk/ytiz"
                target="_blank"
              >
                GitHub
              </Link>
              . <br />
              <span className="text-xs font-normal italic text-slate-400">
                YTiz does not host any files and holds zero liability for what you download.
              </span>
            </AccordionContent>
          </AccordionItem>
          <AccordionItem value="4" className="border-b-0">
            <AccordionTrigger className="py-5 text-left text-lg font-semibold hover:no-underline md:text-xl">
              What&apos;s your DMCA Policy?
            </AccordionTrigger>
            <AccordionContent className="pb-5 text-sm font-normal leading-relaxed text-slate-200">
              If you believe your copyrighted work has been improperly used on
              this platform, please send a message to the Twitter contact below.
              Include a description of the copyrighted work, your contact
              details, and a statement of good faith belief that the use is
              unauthorized. Upon receipt of a notice alleging copyright
              infringement, YTiz will take whatever action it deems appropriate
              within its sole discretion, including termination of access to the
              allegedly infringing materials to prevent repeated infringement of
              such protected content.
              <br />
              <SocialIcon
                bgColor="transparent"
                className="mr-[0.5px] scale-[.8] md:mr-2 md:scale-[1.3]"
                url="https://twitter.com/ytizmp3"
                target="_blank"
              />
              <Link
                className="font-extrabold tracking-wide"
                to="https://twitter.com/ytizmp3"
                target="_blank"
              >
                @ytizmp3
              </Link>
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </div>
    </motion.div>
  );
}

export default Faq;
