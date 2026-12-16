import { ScrollArea } from "@/components/ui/scroll-area";
import Change from "../components/Change";
import { motion } from "framer-motion";

function Changelog() {
  return (
    <motion.div
      initial={{ opacity: "0%", scale: "97%" }}
      animate={{ opacity: "100%", scale: "100%" }}
      exit={{ opacity: "0%", scale: "98%" }}
      transition={{ duration: 0.15, ease: "easeInOut" }}
      className="flex h-full w-full flex-col items-center justify-center px-4"
    >
      <h1 className="mb-6 select-none text-center text-4xl font-semibold text-text">
        Changelog
      </h1>
      <div className="relative flex w-[92%] max-w-2xl justify-center text-text">
        <ScrollArea className="h-[min(60svh,520px)] w-full rounded-xl bg-slate-700 bg-opacity-40 p-6 backdrop-blur-sm sm:p-8">
        <Change
            header="Release 4.0.0 - December 16th, 2026"
            features={[
              "Added a new download preview card with track duration display + editable title/artist metadata and filename",
              "Moved Trim Download into the preview card with a trim slider for ease of use",
              "Fixed an issue where SoundCloud HLS streams could not be trimmed",
              "The quality picker is now disabled when the selected format is FLAC",
              "Added a clarifying note about FLAC audio quality in the FAQ",
              "Added hints below the URL input bar for unsupported links",
              "UI overhaul:",
              " - Made minor visual tweaks to the Socials cards and FAQ accordion",
              " - Widened the Changelog container and updated the version headers",
              " - Updated the active tab indicator to slide around the navbar",
              " - Added short descriptions under each settings option",
              " - Adjusted rounding for URL input bar and submit button"
            ]}
          />
        <Change
            header="Release 3.7.0 - December 14th, 2026"
            features={[
              "Updated yt-dlp backend to 2026.12.12",
              "Fixed TikTok short links (tiktok.com/t/... and vm.tiktok.com/...), Twitter t.co links, and SoundCloud on.soundcloud.com short links",
              "Eliminated duplicate URL extraction during downloads and fixed backend filename handling bugs",
              "Fixed audio trimming edge cases, missing duration crashes, and postprocessor ordering",
              "Fixed CORS configuration, input validation, error handling, and temp directory collisions",
              "Finally fixed the Supabase download counter being publically editable",
              "Scaled down deployment to match shrinking user base",
              "Fixed a few client memory leaks",
            ]}
          />
        <Change
            header="Release 3.6.3 - August 2nd, 2026"
            features={[
              "Updated yt-dlp backend",
              "Added supported platform icons in URL input bar"
            ]}
          />
        <Change
            header="Release 3.6.2 - April 30th, 2026"
            features={[
              "Updated yt-dlp backend",
            ]}
          />
        <Change
            header="Release 3.6.1 - December 10th, 2025"
            features={[
              "Fixed Soundcloud downloading issues (moved servers out of the US)",
            ]}
          />
        <Change
            header="Release 3.6.0 - November 26th, 2025"
            features={[
              "Removed YouTube downloading support",
              "Adjusted maximum audio quality to 256kbps"
            ]}
          />
        <Change
            header="Release 3.5.1 - October 17th, 2025"
            features={[
              "Updated yt-dlp backend"
            ]}
          />
        <Change
            header="Release 3.5.0 - October 5th, 2025"
            features={[
              "Updated yt-dlp backend"
            ]}
          />
        <Change
            header="Release 3.4.9 - July 6th, 2025"
            features={[
              "Increased RAM allocation for backend machines"
            ]}
          />
        <Change
            header="Release 3.4.8 - July 2nd, 2025"
            features={[
              "Updated yt-dlp backend"
            ]}
          />
        <Change
            header="Release 3.4.7 - April 27th, 2025"
            features={[
              "Scaled down backend machines"
            ]}
          />
          <Change
            header="Release 3.4.6 - March 31st, 2025"
            features={[
              "Updated yt-dlp backend",
              "Increased RAM allocation for backend machines",
            ]}
          />
          <Change
            header="Release 3.4.5 - March 27th, 2025"
            features={["Updated yt-dlp backend"]}
          />
          <Change
            header="Release 3.4.4 - January 14th, 2025"
            features={["Updated yt-dlp backend"]}
          />
          <Change
            header="Release 3.4.3 - January 11th, 2025"
            features={[
              "Updated yt-dlp backend",
              'Implemented "fix" for new YouTube blocking issues',
            ]}
          />
          <Change
            header="Release 3.4.2 - November 10th, 2024"
            features={["Updated yt-dlp backend"]}
          />
          <Change
            header="Release 3.4.1 - September 6th, 2024"
            features={[
              "Fixed YouTube blocking issues again",
              "Tweaked the download preview so that users don't accidentally select the preview",
            ]}
          />
          <Change
            header="Release 3.4.0 - August 14th, 2024"
            features={[
              "Updated yt-dlp library in backend to fix some extractor issues",
              "Fixed meta tag for the website description",
            ]}
          />
          <Change
            header="Release 3.3.2 - August 1st, 2024"
            features={[
              "Updated yt-dlp library in backend; fixes issues with age-restricted content on YouTube",
            ]}
          />
          <Change
            header="Release 3.3.1 - July 29th, 2024"
            features={[
              "Updated yt-dlp library in backend; fixes YouTube extractor issues",
            ]}
          />
          <Change
            header="Release 3.3.0 - July 21st, 2024"
            features={["Removed Umami performance analytics to reduce bloat"]}
          />
          <Change
            header="Release 3.2.9 - July 19th, 2024"
            features={["Updated yt-dlp library in backend again"]}
          />
          <Change
            header="Release 3.2.8 - July 9th, 2024"
            features={[
              "Updated yt-dlp library in backend, which fixed issues with YouTube extractor",
            ]}
          />
          <Change
            header="Release 3.2.7 - July 2nd, 2024"
            features={[
              "Expanded backend to handle more requests and evade YouTube blocking",
            ]}
          />
          <Change
            header="Release 3.2.6 - June 19th, 2024"
            features={["Another fix attempt for YouTube blocking issue"]}
          />
          <Change
            header="Release 3.2.5 - June 15th, 2024"
            features={[
              "Attempted fix for YouTube blocking issue, may or may not work",
            ]}
          />
          <Change
            header="Release 3.2.4 - June 6th, 2024"
            features={[
              "Added a status message for trimmed downloads to note the possible slow speed of trimming",
            ]}
          />
          <Change
            header="Release 3.2.3 - May 21th, 2024"
            features={[
              "Removed unnecessary header for Settings modal",
              "Removed tooltip effect on settings for mobile since mobile devices don't have a hover state",
            ]}
          />
          <Change
            header="Release 3.2.2 - May 17th, 2024"
            features={[
              'Fixed bug where clicking on "Browser Notifications" would toggle the Sound setting',
            ]}
          />
          <Change
            header="Release 3.2.1 - May 14th, 2024"
            features={[
              "Download trimming now works consistently with all supported sites (NOTE: trimming is usually slow, since it needs to re-encode the audio)",
              "Updated the FAQ to note that SoundCloud and BandCamp only support 128kbps quality",
            ]}
          />
          <Change
            header="Release 3.2.0 - May 13th, 2024"
            features={["Fixed YouTube blocking issue"]}
          />
          <Change
            header="Release 3.1.2 - May 8th, 2024"
            features={[
              "Made a few minor visual tweaks for clarity and readability",
            ]}
          />
          <Change
            header="Release 3.1.1 - April 29th, 2024"
            features={[
              "Added a notice on the front page to make users aware of the violent war against YouTube",
            ]}
          />
          <Change
            header="Release 3.1.0 - April 19th, 2024"
            features={[
              "Made page-switch animations more subtle",
              "Turned the FAQ into a card for visual continuity with the Changelog",
            ]}
          />
          <Change
            header="Release 3.0.0 - April 18th, 2024"
            features={[
              "Added Support for BandCamp (Individual tracks only; album downloading not supported)",
              "Added a cumulative download counter",
              "Fixed an issue with the new hosting provider where download progress was not sent to the client",
              "Fixed a minor display issue with the FAQ",
              "Tweaked the spacing of the Changelog to make it easier to read",
            ]}
          />
          <Change
            header="Release 2.4.3 - April 15th, 2024"
            features={[
              "Changed backend hosting provider",
              "The downloading state now also shows a percentage for progress",
            ]}
          />
          <Change
            header="Release 2.4.2 - April 9th, 2024"
            features={["Updated backend to match new yt-dlp version"]}
          />
          <Change
            header="Release 2.4.1 - March 30th, 2024"
            features={[
              "Fixed an issue regarding TikTok videos with long titles",
            ]}
          />
          <Change
            header="Release 2.4.0 - March 27th, 2024"
            features={[
              "Made the donation button slightly less obtrusive on mobile",
            ]}
          />
          <Change
            header="Release 2.3.0 - March 25th, 2024"
            features={[
              "Added Support for TikTok",
              "Added Support for Twitter",
              "Removed Support for Reddit",
            ]}
          />
          <Change
            header="Release 2.2.0 - March 24th, 2024"
            features={[
              "Added random color theme selection on page load (Violet, Blue, Green, Red, Orange)",
            ]}
          />
          <Change
            header="Release 2.1.0 - March 23rd, 2024"
            features={[
              "Added the ability to select specific audio formats between MP3, M4A, and FLAC",
              "Made some visual tweaks for a simpler look",
              "Alleviated some site performance issues with the blurry splash in the background",
            ]}
          />
          <Change
            header="Release 2.0.4 - March 21st, 2024"
            features={[
              "Fixed an issue where the glow on the Settings modal wasn't aligned with the cursor",
            ]}
          />
          <Change
            header="Release 2.0.3 - March 21st, 2024"
            features={[
              "Fixed an issue with playlist-video links being immediately rejected",
            ]}
          />
          <Change
            header="Release 2.0.2 - March 15th, 2024"
            features={[
              "Fixed an issue that caused selection issues on throughout the site",
              "Fixed an issue where only the icons on the Socials buttons were clickable, not the whole button",
            ]}
          />
          <Change
            header="Release 2.0.1 - March 13th, 2024"
            features={["Updated yt-dlp backend for more stability"]}
          />
          <Change
            header="Release 2.0.0 - March 4th, 2024"
            features={[
              "Added the option to trim audio into clips (up to 5 minutes in duration)",
              "Added the option for sound effects on download complete/error",
              "Added the option for browser notifications on download complete/error",
            ]}
          />
          <Change
            header="Release 1.0.8 - March 1st, 2024"
            features={[
              `Added 3 progress state messages: "Searching," "Converting," and "Downloading"`,
              "Searching and Converting happen server-side, while Downloading speed depends on the user's internet speed",
            ]}
          />
          <Change
            header="Release 1.0.7 - February 26th, 2024"
            features={[
              "Fixed an recurring issue where unsupported site downloads would stall YTiz",
              "Fixed an issue where the toast alert would be difficult to read for light-mode users",
            ]}
          />
          <Change
            header="Release 1.0.6 - February 21st, 2024"
            features={[
              "Added a thumbnail/title/author preview of the requested download",
              "Tweaked the background to alleviate performance issues on low-end hardware",
              'Added a FAQ Section titled "What is YTiz?"',
            ]}
          />
          <Change
            header="Release 1.0.5 - February 19th, 2024"
            features={[
              "Added detailed error messages for geoblocked/private/copyright-striken videos",
              "Fixed an issue where the success/error toasts were cutoff on mobile browsers",
              "Added GitHub page to Socials",
              "Visual tweaks to URL input, navbar, and background",
            ]}
          />
          <Change
            header="Release 1.0.4 - February 15th, 2024"
            features={[
              "Added a download settings modal/drawer to remove clutter on the main page",
              "Removed the HQ toggle and added a selector dropdown for more specific quality selection",
              "Quality/Metadata settings are now saved in browser LocalStorage (this means your settings will be preserved when you reopen the website)",
              "Added the glowing outline to more stuff because it's cool",
            ]}
          />
          <Change
            header="Release 1.0.3 - February 14th, 2024"
            features={[
              "Fixed a bug where if two people were to request a download at the same time YTiz would break",
              "Fixed a bug where some videos would incorrectly be considered playlists and YTiz would break",
              "Fixed a bug where attempted downloads from unsupported websites would result in a memory leak",
            ]}
          />
          <Change
            header="Release 1.0.2 - February 9th, 2024"
            features={["Added a toggle to embed/strip metadata from downloads"]}
          />
          <Change
            header="Release 1.0.1 - February 9th, 2024"
            features={[
              "Disabled playlist downloading due to a few people trying to download 800+ track playlists and crashing YTiz",
              "Downloads are now properly limited to 1 hour (Long audio previously stalled the application)",
              "URL input is now cleared after downloads/errors",
            ]}
          />
          <Change
            header="Release 1.0.0 - February 8th, 2024"
            features={["YTiz is Out!"]}
          />
        </ScrollArea>
      </div>
    </motion.div>
  );
}

export default Changelog;
