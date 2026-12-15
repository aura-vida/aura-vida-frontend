import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Link, useLocation } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import NotificationBell from "@/components/aura/NotificationBell";

const Nav = () => {
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const { user, profile } = useAuth();
  const isPractitioner = (profile?.role || "").toLowerCase() === "practitioner";
  const isAdmin = (profile?.role || "").toLowerCase() === "admin";
  const close = () => setOpen(false);

  const searchParams = new URLSearchParams(location.search);
  const currentRedirect =
    searchParams.get("redirect") ||
    (location.pathname.startsWith("/book") ? `${location.pathname}${location.search}` : null);
  const signInTarget = currentRedirect
    ? `/auth?view=signin&redirect=${encodeURIComponent(currentRedirect)}`
    : `/auth?view=signin`;

  return (
    <nav className="w-full px-6 lg:px-12 py-6 flex items-center justify-between max-w-[1500px] mx-auto relative">
      <Link to="/" className="font-display text-2xl md:text-3xl font-medium tracking-tight text-foreground" aria-label="Kuśala home">
        Kuśala
      </Link>
      <div className="hidden md:flex flex-wrap lg:flex-nowrap gap-5 xl:gap-7 text-[12px] tracking-widest uppercase text-muted-foreground font-medium items-center">
        <a href="/#about" className="hover:text-foreground transition-colors">About</a>
        <Link to="/values" className="hover:text-foreground transition-colors">Values</Link>
        <a href="/#modalities" className="hover:text-foreground transition-colors">Services</a>
        <a href="/#digital" className="hover:text-foreground transition-colors">Library</a>
        <Link to="/guides" className="hover:text-foreground transition-colors">Guides</Link>
        <Link to="/spaces" className="hover:text-foreground transition-colors">The Spaces</Link>
        <Link to="/events" className="hover:text-foreground transition-colors">Events</Link>
        <Link to="/journal" className="hover:text-foreground transition-colors">Journal</Link>
        <Link to="/contact" className="hover:text-foreground transition-colors">Contact</Link>
        {!isPractitioner && !isAdmin && (
          <a href="/guides#healers" className="hover:text-foreground transition-colors">For Healers</a>
        )}
      </div>
      <div className="flex items-center gap-2">
        {user && <NotificationBell />}
        {isPractitioner ? (
          <>
            <Link to="/practitioner" className="md:hidden">
              <Button size="sm" className="rounded-full bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-4 text-xs tracking-widest uppercase">
                Portal
              </Button>
            </Link>
            <Link to="/practitioner" className="hidden md:inline-flex">
              <Button
                size="lg"
                className="rounded-full bg-primary text-primary-foreground hover:bg-primary/90 px-7 h-12 tracking-widest uppercase text-xs"
              >
                Practitioner Portal
              </Button>
            </Link>
          </>
        ) : isAdmin ? (
          <>
            <Link to="/admin" className="md:hidden">
              <Button size="sm" className="rounded-full bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-4 text-xs tracking-widest uppercase">
                Admin
              </Button>
            </Link>
            <Link to="/admin" className="hidden md:inline-flex">
              <Button
                size="lg"
                className="rounded-full bg-primary text-primary-foreground hover:bg-primary/90 px-7 h-12 tracking-widest uppercase text-xs"
              >
                Admin Panel
              </Button>
            </Link>
          </>
        ) : (
          <>
            <Link to="/guides" className="md:hidden">
              <Button size="sm" className="rounded-full bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-4 text-xs tracking-widest uppercase">
                Book
              </Button>
            </Link>
            <Link to="/book" className="hidden md:inline-flex">
              <Button
                size="lg"
                className="rounded-full bg-primary text-primary-foreground hover:bg-primary/90 px-7 h-12 tracking-widest uppercase text-xs"
              >
                Book a session
              </Button>
            </Link>
          </>
        )}
        <Link to={user ? "/account" : signInTarget} className="hidden md:inline-flex">
          <Button
            variant="outline"
            size="lg"
            className="rounded-full border-foreground/25 text-foreground bg-card/60 hover:bg-secondary hover:text-foreground hover:border-foreground/40 px-6 h-12 transition-all duration-200"
          >
            {user ? "My sessions" : "Sign in"}
          </Button>
        </Link>
        <button
          aria-label="Toggle menu"
          onClick={() => setOpen((v) => !v)}
          className="md:hidden inline-flex items-center justify-center size-10 rounded-full border border-border text-foreground"
        >
          {open ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
      </div>

      {open && (
        <div className="absolute top-full left-0 right-0 mx-6 mt-2 rounded-2xl border border-border bg-card shadow-elegant p-4 flex flex-col gap-1 md:hidden z-50">
          <a onClick={close} href="/#about" className="px-3 py-3 rounded-lg text-sm uppercase tracking-widest text-foreground hover:bg-secondary">About</a>
          <Link onClick={close} to="/values" className="px-3 py-3 rounded-lg text-sm uppercase tracking-widest text-foreground hover:bg-secondary">Values</Link>
          <a onClick={close} href="/#modalities" className="px-3 py-3 rounded-lg text-sm uppercase tracking-widest text-foreground hover:bg-secondary">Services</a>
          <a onClick={close} href="/#digital" className="px-3 py-3 rounded-lg text-sm uppercase tracking-widest text-foreground hover:bg-secondary">Library</a>
          <Link onClick={close} to="/guides" className="px-3 py-3 rounded-lg text-sm uppercase tracking-widest text-foreground hover:bg-secondary">
            {isPractitioner ? "Guides · My Profile" : "Guides · Book"}
          </Link>
          <Link onClick={close} to="/spaces" className="px-3 py-3 rounded-lg text-sm uppercase tracking-widest text-foreground hover:bg-secondary">
            The Spaces
          </Link>
          <Link onClick={close} to="/events" className="px-3 py-3 rounded-lg text-sm uppercase tracking-widest text-foreground hover:bg-secondary">
            Events &amp; Workshops
          </Link>
          <Link onClick={close} to="/journal" className="px-3 py-3 rounded-lg text-sm uppercase tracking-widest text-foreground hover:bg-secondary">Journal</Link>
          <Link onClick={close} to="/contact" className="px-3 py-3 rounded-lg text-sm uppercase tracking-widest text-foreground hover:bg-secondary">Contact</Link>
          {!isPractitioner && !isAdmin && (
            <a onClick={close} href="/guides#healers" className="px-3 py-3 rounded-lg text-sm uppercase tracking-widest text-foreground hover:bg-secondary">For Healers</a>
          )}
          {user && (
            <Link onClick={close} to={isPractitioner ? "/practitioner" : isAdmin ? "/admin" : "/account"}>
              <Button className="w-full mt-2 rounded-full bg-primary text-primary-foreground hover:bg-primary/90 h-11 tracking-widest uppercase text-xs">
                {isPractitioner ? "Practitioner Portal" : isAdmin ? "Admin Panel" : "Book a session"}
              </Button>
            </Link>
          )}
          <Link onClick={close} to={user ? "/account" : signInTarget}>
            <Button variant={user ? "outline" : "default"} className="w-full mt-2 rounded-full h-11">
              {user ? "My sessions" : "Sign in"}
            </Button>
          </Link>
          {!user && (
            <Link onClick={close} to="/guest-login">
              <Button variant="outline" className="w-full mt-1 rounded-full h-10 text-xs">
                Guest Login · View Bookings
              </Button>
            </Link>
          )}
        </div>
      )}
    </nav>
  );
};

export default Nav;
