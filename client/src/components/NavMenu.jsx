import {
  NavigationMenu,
  NavigationMenuItem,
  NavigationMenuList,
} from "@/components/ui/navigation-menu";
import { Link } from "react-router-dom";
import { useRef, useEffect } from "react";
import { motion } from "framer-motion";

const NAV_ITEMS = [
  { to: "/", label: "Home" },
  { to: "/changelog", label: "Changelog" },
  { to: "/faq", label: "FAQ" },
  { to: "/socials", label: "Socials" },
];

function NavMenu(props) {
  const NavBar = useRef();
  useEffect(() => {
    const applyOverlayMask = (e) => {
      if (!NavBar.current) return;
      const x = e.pageX - NavBar.current.offsetLeft;
      const y = e.pageY - NavBar.current.offsetTop;
      NavBar.current.style.setProperty("--NavBarX", `${x}px`);
      NavBar.current.style.setProperty("--NavBarY", `${y}px`);
    };
    document.body.addEventListener("pointermove", applyOverlayMask);
    return () => {
      document.body.removeEventListener("pointermove", applyOverlayMask);
    };
  }, []);
  return (
    <NavigationMenu
      id={"navmenu"}
      ref={NavBar}
      className="absolute top-16 scale-[80%] rounded-3xl border-none bg-slate-600 bg-opacity-25 from-input_top to-input_bot px-2 py-1 font-medium backdrop-blur-sm min-[425px]:scale-[90%] min-[540px]:scale-100"
    >
      <div
        style={{
          opacity: "var(--opacity, 0)",
          mask: `
                        radial-gradient(
                          12rem 12rem at var(--NavBarX) var(--NavBarY),
                          #000 1%,
                          transparent 50%
                          )`,
          WebkitMask: `
                          radial-gradient(
                            12rem 12rem at var(--NavBarX) var(--NavBarY),
                        #000 1%,
                        transparent 50%
                        )`,
        }}
        className={`pointer-events-none absolute inset-0 select-none rounded-3xl border-2 ${props.colorTheme === "violet" ? "border-violet-400" : props.colorTheme === "blue" ? "border-blue-400" : props.colorTheme === "green" ? "border-green-400" : props.colorTheme === "rose" ? "border-rose-400" : "border-orange-400"} outline-none`}
      />
      <NavigationMenuList className="gap-2 text-lg">
        {NAV_ITEMS.map((item) => {
          const isActive = props.location == item.to;
          return (
            <NavigationMenuItem
              key={item.to}
              className={`relative px-5 py-2 transition delay-0 duration-500 hover:text-text ${
                isActive ? "text-text" : "text-slate-300 hover:drop-shadow-glow"
              }`}
            >
              {isActive && (
                <motion.span
                  layoutId="active-nav-pill"
                  transition={{ type: "spring", stiffness: 380, damping: 32 }}
                  className="pointer-events-none absolute inset-0 -z-10 rounded-3xl bg-gradient-radial from-gray-500"
                />
              )}
              <Link className="relative z-10" to={item.to}>
                {item.label}
              </Link>
            </NavigationMenuItem>
          );
        })}
      </NavigationMenuList>
    </NavigationMenu>
  );
}

export default NavMenu;
