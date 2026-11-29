// src/components/layout/Navbar.tsx
// Auth-aware navigation bar — dynamically renders links and controls based on session & role

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import { homePathForRole, isCustomer } from "@/lib/roles";

export default function Navbar() {
  const { data: session, status } = useSession();
  const isLoading = status === "loading";
  const isAdmin = session?.user?.role === "ADMIN";
  const isStaff = session?.user?.role === "STAFF";
  const customer = isCustomer(session?.user?.role);
  // Customers open their profile; admin/staff accounts open their work area (also the only way in on phones)
  const accountHref = customer ? "/profile" : homePathForRole(session?.user?.role);

  // Below lg the link pill doesn't fit: the links (and Sign In / Sign Out on phones) move into a menu
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname();
  const [menuPath, setMenuPath] = useState(pathname);
  if (menuPath !== pathname) {
    // Navigated (back button, link inside a page): close the menu
    setMenuPath(pathname);
    setMenuOpen(false);
  }
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  const menuLinks = [
    { href: "/movies", label: "Movies", show: true },
    { href: "/experiences", label: "Experiences", show: true },
    { href: "/tickets", label: "My Tickets", show: !!session && customer },
    { href: "/admin", label: "Admin", show: isAdmin, staffArea: true },
    { href: "/admin/scanner", label: "Scanner", show: isStaff, staffArea: true },
  ].filter((l) => l.show);

  const displayName =
    session?.user?.name ||
    (session?.user?.email ? session.user.email.split("@")[0] : "Account");

  return (
    <header className="sticky top-0 z-50 w-full border-b border-[#2500f0]/35 bg-[#040412]/85 backdrop-blur-2xl shadow-xl shadow-[#2500f0]/10">
      {/* Three columns on desktop (1fr | auto | 1fr) keep the link pill centred whatever the right side holds */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between gap-2 sm:gap-3 lg:grid lg:grid-cols-[1fr_auto_1fr]">
        {/* Brand Identity */}
        <Link href="/" className="flex shrink-0 items-center gap-2.5 sm:gap-3 group justify-self-start">
          <div className="shrink-0 w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-br from-[#2500f0] to-[#12008a] p-[1px] shadow-lg shadow-[#2500f0]/60 group-hover:shadow-[#2500f0] transition-all duration-300">
            <div className="w-full h-full bg-[#070822] rounded-[11px] flex items-center justify-center border-t border-white/30">
              <span className="text-xl">🎬</span>
            </div>
          </div>
          <div className="flex flex-col">
            <span className="text-xl font-black tracking-tight text-white flex items-center gap-1.5">
              Cine<span className="text-[#5938ff] font-extrabold cobalt-text-glow">Go</span>
              <span className="hidden sm:inline text-[10px] uppercase font-bold tracking-widest px-2 py-0.5 rounded-full bg-[#2500f0]/30 text-[#c7d2fe] border border-[#2500f0]/60 shadow-[0_0_12px_rgba(37,0,240,0.5)]">
                Cinema
              </span>
            </span>
            <span className="text-[10px] text-[#c7d2fe]/70 font-medium tracking-wider -mt-0.5 hidden sm:inline">
              RESERVED SEATING &amp; EXPERIENCES
            </span>
          </div>
        </Link>

        {/* Desktop Navigation Links */}
        <nav className="hidden lg:flex items-center gap-1.5 bg-[#090b2c]/85 border border-[#2500f0]/35 rounded-full px-4 py-1.5 backdrop-blur-md shadow-inner">
          <Link
            href="/movies"
            prefetch={false}
            className="text-xs font-semibold text-[#e2e8f0] hover:text-white px-3.5 py-1.5 rounded-full hover:bg-white/[0.08] transition-colors"
          >
            Movies
          </Link>
          <Link
            href="/experiences"
            prefetch={false}
            className="text-xs font-semibold text-[#e2e8f0] hover:text-white px-3.5 py-1.5 rounded-full hover:bg-white/[0.08] transition-colors"
          >
            Experiences
          </Link>
          {session && customer && (
            <Link
              href="/tickets"
              className="text-xs font-semibold text-[#e2e8f0] hover:text-white px-3.5 py-1.5 rounded-full hover:bg-white/[0.08] transition-colors"
            >
              My Tickets
            </Link>
          )}
          {isAdmin && (
            <Link
              href="/admin"
              className="text-xs font-bold text-amber-400 hover:text-amber-300 px-3.5 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/30 hover:bg-amber-500/20 transition-all flex items-center gap-1.5"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
              Admin
            </Link>
          )}
          {isStaff && (
            <Link
              href="/admin/scanner"
              className="text-xs font-bold text-amber-400 hover:text-amber-300 px-3.5 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/30 hover:bg-amber-500/20 transition-all"
            >
              Scanner
            </Link>
          )}
        </nav>

        {/* User Auth & Actions */}
        <div className="flex shrink-0 items-center gap-2 sm:gap-3 justify-self-end">
          {isLoading ? (
            <div className="h-9 w-24 rounded-xl bg-white/[0.06] animate-pulse" />
          ) : session ? (
            <>
              <Link
                href={accountHref}
                className="flex items-center gap-2 px-3 py-1.5 rounded-xl glass-chip text-xs font-semibold text-white hover:border-[#5938ff] transition-all"
                title={customer ? "View Profile" : isAdmin ? "Open Admin" : "Open Scanner"}
              >
                <span className="w-6 h-6 rounded-lg bg-[#2500f0]/60 border border-white/20 flex items-center justify-center text-[10px] font-black text-white uppercase">
                  {displayName.charAt(0)}
                </span>
                <span className="hidden sm:inline max-w-[120px] truncate text-[#c7d2fe]">
                  {displayName}
                </span>
                {!customer && (
                  <span className="rounded-full border border-amber-500/40 bg-amber-500/10 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-amber-300">
                    {isAdmin ? "Admin" : "Staff"}
                  </span>
                )}
              </Link>
              <button
                type="button"
                onClick={() => signOut({ callbackUrl: "/" })}
                className="hidden sm:block whitespace-nowrap text-xs font-semibold text-zinc-300 hover:text-white px-3.5 py-2 rounded-xl border border-white/10 hover:border-white/25 hover:bg-white/[0.06] transition-all"
              >
                Sign Out
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="hidden sm:block whitespace-nowrap text-xs font-semibold text-[#e2e8f0] hover:text-white px-3.5 py-2 rounded-xl hover:bg-white/[0.08] transition-all"
              >
                Sign In
              </Link>
              <Link
                href="/register"
                className="btn-cobalt whitespace-nowrap text-xs font-bold px-3 sm:px-5 py-2.5 rounded-xl flex items-center gap-2 tracking-wide"
              >
                <span>Get Started</span>
                <svg className="hidden min-[360px]:block w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden>
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                </svg>
              </Link>
            </>
          )}

          {/* Menu button (below lg) */}
          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            className="lg:hidden flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/10 text-zinc-200 hover:border-white/25 hover:bg-white/[0.06] transition-all"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden>
              {menuOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 6l12 12M18 6L6 18" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 7h16M4 12h16M4 17h16" />
              )}
            </svg>
          </button>
        </div>
      </div>

      {/* Phone / tablet menu */}
      {menuOpen && (
        <nav id="mobile-menu" aria-label="Main" className="lg:hidden border-t border-[#2500f0]/25 bg-[#040412]/95">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-col gap-1">
            {menuLinks.map((l) => {
              const active = pathname === l.href;
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  prefetch={l.staffArea || l.href === "/tickets" ? undefined : false}
                  onClick={() => setMenuOpen(false)}
                  aria-current={active ? "page" : undefined}
                  className={`rounded-xl px-4 py-3 text-sm font-semibold transition-colors ${
                    l.staffArea
                      ? "text-amber-300 hover:bg-amber-500/10"
                      : active
                        ? "bg-white/[0.08] text-white"
                        : "text-[#e2e8f0] hover:bg-white/[0.06]"
                  }`}
                >
                  {l.label}
                </Link>
              );
            })}
            {!isLoading && (
              <div className="sm:hidden mt-1 border-t border-white/10 pt-2">
                {session ? (
                  <button
                    type="button"
                    onClick={() => signOut({ callbackUrl: "/" })}
                    className="w-full rounded-xl px-4 py-3 text-left text-sm font-semibold text-zinc-300 hover:bg-white/[0.06]"
                  >
                    Sign Out
                  </button>
                ) : (
                  <Link
                    href="/login"
                    onClick={() => setMenuOpen(false)}
                    className="block rounded-xl px-4 py-3 text-sm font-semibold text-[#e2e8f0] hover:bg-white/[0.06]"
                  >
                    Sign In
                  </Link>
                )}
              </div>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}
