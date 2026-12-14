import { SocialIcon } from "react-social-icons";
import { motion } from "framer-motion";

function Socials() {
  return (
    <motion.div
      initial={{ opacity: "0%", scale: "97%" }}
      animate={{ opacity: "100%", scale: "100%" }}
      exit={{ opacity: "0%", scale: "98%" }}
      transition={{ duration: 0.15, ease: "easeInOut" }}
      className="flex h-full w-full flex-col items-center justify-center px-4"
    >
      <div className="flex flex-col items-center">
        <h1 className="mb-3 select-none text-center text-4xl font-semibold text-text">
          Socials
        </h1>
        <p className="mb-8 block select-none text-lg text-text">
          Stay up to date with future updates!
        </p>
        <div className="flex flex-row items-center justify-center gap-6 min-[425px]:gap-10">
          <a
            href="https://twitter.com/ytizmp3"
            target="_blank"
            rel="noopener noreferrer"
            className="flex h-40 w-40 flex-col items-center justify-center rounded-xl bg-slate-600 bg-opacity-25 from-input_top to-input_bot backdrop-blur-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-slate-600/40 min-[540px]:h-52 min-[540px]:w-56"
          >
            <SocialIcon
              as="div"
              bgColor="transparent"
              className="scale-[2.5]"
              url="https://twitter.com/ytizmp3"
            />
            <p className="mt-10 select-none text-lg text-text">Twitter</p>
          </a>
          <a
            href="https://github.com/tizerk/ytiz"
            target="_blank"
            rel="noopener noreferrer"
            className="flex h-40 w-40 flex-col items-center justify-center rounded-xl bg-slate-600 bg-opacity-25 from-input_top to-input_bot backdrop-blur-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-slate-600/40 min-[540px]:h-52 min-[540px]:w-56"
          >
            <SocialIcon
              as="div"
              bgColor="transparent"
              className="scale-[2.5]"
              url="https://github.com/tizerk/ytiz"
            />
            <p className="mt-10 select-none text-lg text-text">GitHub</p>
          </a>
        </div>
      </div>
    </motion.div>
  );
}

export default Socials;
