"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { LayoutDashboard, LogIn, LogOut, MapPin, Menu, Search, SlidersHorizontal } from "lucide-react";
import { Sheet, SheetTrigger, SheetContent, SheetClose, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Logo } from "@/components/brand/logo";
import useAuth from "@/hooks/useAuth";
import { cn } from "@/lib/utils";
import { markInAppNavigation } from "@/lib/navigation-history";

const NAV_LINKS = [
  { href: "/", tab: "text", label: "גילוי", icon: Search },
  { href: "/?tab=location", tab: "location", label: "קרוב אליי", icon: MapPin },
  { href: "/?tab=filter", tab: "filter", label: "סינון מתקדם", icon: SlidersHorizontal },
] as const;

export default function Navbar() {
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [hidden, setHidden] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const lastY = useRef(0);
  const firstRoute = useRef(true);

  useEffect(() => {
    if (firstRoute.current) {
      firstRoute.current = false;
      return;
    }
    markInAppNavigation();
  }, [pathname]);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 4);
      // Hide on scroll down (after the fold), reveal on scroll up.
      setHidden(y > 240 && y > lastY.current + 4);
      if (Math.abs(y - lastY.current) > 4) lastY.current = y;
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const activeTab = pathname === "/" ? (searchParams.get("tab") ?? "text") : null;

  return (
    <header
      className={cn(
        "sticky top-0 z-50 h-[var(--header-h)] w-full bg-paper/95 supports-[backdrop-filter]:bg-paper/85 supports-[backdrop-filter]:backdrop-blur-md transition-[transform,box-shadow] duration-300 ease-out-soft",
        hidden ? "-translate-y-full" : "translate-y-0",
        scrolled ? "shadow-[0_1px_0_hsl(var(--line))]" : ""
      )}
    >
      <div className="container relative flex h-full items-center justify-between gap-4">
        <span className="pointer-events-none absolute right-1.5 top-1 select-none text-[10px] leading-none text-ink-3 sm:right-2">
          בס&quot;ד
        </span>

        <div className="flex items-center gap-8">
          <Link href="/" aria-label="isKosher — דף הבית" className="rounded-md">
            <Logo />
          </Link>

          <nav aria-label="ניווט ראשי" className="hidden md:block">
            <ul className="flex items-center gap-1">
              {NAV_LINKS.map((link) => {
                const isActive = activeTab === link.tab;
                return (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      aria-current={isActive ? "page" : undefined}
                      className={cn(
                        "relative inline-flex h-10 items-center rounded-md px-3 text-sm font-medium text-ink-2 transition-colors hover:bg-sunken hover:text-ink",
                        isActive &&
                          "text-ink after:absolute after:inset-x-3 after:-bottom-[11px] after:h-0.5 after:rounded-full after:bg-primary"
                      )}
                    >
                      {link.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>

        <div className="flex items-center gap-2">
          {/* Desktop account */}
          <div className="hidden md:block">
            {user ? (
              <DropdownMenu dir="rtl">
                <DropdownMenuTrigger asChild>
                  <button
                    className="flex h-10 items-center gap-2 rounded-full border border-line bg-surface ps-1 pe-3 text-sm font-medium text-ink transition-colors hover:border-line-strong"
                    aria-label={`חשבון: ${user.name}`}
                  >
                    <Avatar src={user.photoURL} name={user.name} />
                    <span className="max-w-[10rem] truncate">{user.name}</span>
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel className="font-normal">
                    <div className="truncate text-sm font-semibold text-ink">{user.name}</div>
                    <div className="truncate text-xs text-ink-3">{user.email}</div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link href="/dashboard" className="gap-2">
                      <LayoutDashboard className="h-4 w-4" /> לוח הבקרה
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => logout()} className="gap-2">
                    <LogOut className="h-4 w-4" /> התנתקות
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Button asChild variant="ghost" size="sm">
                <Link href="/login">
                  <LogIn />
                  כניסה לבעלי עסקים
                </Link>
              </Button>
            )}
          </div>

          {/* Mobile menu */}
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="md:hidden" aria-label="פתיחת תפריט">
                <Menu className="!size-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="flex w-[86%] max-w-sm flex-col gap-0 p-0" dir="rtl">
              <div className="border-b border-line px-5 pb-5 pt-6">
                <SheetTitle asChild>
                  <div>
                    <Logo />
                  </div>
                </SheetTitle>
                <SheetDescription className="mt-2 text-ink-3">מדריך המסעדות הכשרות של ישראל</SheetDescription>
              </div>

              <nav aria-label="ניווט ראשי" className="flex-1 px-3 py-4">
                <ul className="space-y-1">
                  {NAV_LINKS.map((link) => {
                    const Icon = link.icon;
                    const isActive = activeTab === link.tab;
                    return (
                      <li key={link.href}>
                        <SheetClose asChild>
                          <Link
                            href={link.href}
                            aria-current={isActive ? "page" : undefined}
                            className={cn(
                              "flex h-12 items-center gap-3 rounded-lg px-3 text-base font-medium text-ink transition-colors hover:bg-sunken",
                              isActive && "bg-primary-tint text-primary"
                            )}
                          >
                            <Icon className="h-5 w-5 text-ink-3" aria-hidden />
                            {link.label}
                          </Link>
                        </SheetClose>
                      </li>
                    );
                  })}
                </ul>
              </nav>

              <div className="border-t border-line p-5">
                {user ? (
                  <div className="space-y-3">
                    <div className="flex items-center gap-3">
                      <Avatar src={user.photoURL} name={user.name} size="lg" />
                      <div className="min-w-0">
                        <div className="truncate font-semibold text-ink">{user.name}</div>
                        <div className="truncate text-sm text-ink-3">{user.email}</div>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <SheetClose asChild>
                        <Button asChild>
                          <Link href="/dashboard">
                            <LayoutDashboard /> לוח הבקרה
                          </Link>
                        </Button>
                      </SheetClose>
                      <SheetClose asChild>
                        <Button variant="outline" onClick={() => logout()}>
                          <LogOut /> התנתקות
                        </Button>
                      </SheetClose>
                    </div>
                  </div>
                ) : (
                  <SheetClose asChild>
                    <Button asChild variant="outline" className="w-full">
                      <Link href="/login">
                        <LogIn /> כניסה לבעלי עסקים
                      </Link>
                    </Button>
                  </SheetClose>
                )}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}

function Avatar({ src, name, size = "sm" }: { src?: string; name: string; size?: "sm" | "lg" }) {
  const dim = size === "lg" ? "h-11 w-11 text-base" : "h-8 w-8 text-sm";
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary-tint font-semibold text-primary",
        dim
      )}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" className="h-full w-full object-cover" referrerPolicy="no-referrer" />
      ) : (
        name.charAt(0)
      )}
    </span>
  );
}
