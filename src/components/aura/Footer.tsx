import { Link } from "react-router-dom";

const Footer = () => (
  <footer className="bg-background border-t border-border">
    <div className="max-w-[1500px] mx-auto px-6 lg:px-12 py-20">
      <div className="grid md:grid-cols-3 gap-12 mb-16">
        {[
          {
            h: "Discover", l: [
              { label: "All modalities", href: "/#modalities" },
              { label: "Practitioners", href: "/book" },
              { label: "The Spaces", href: "/spaces" },
              { label: "Refer a friend", href: "/account" },
            ]
          },
          {
            h: "For Healers", l: [
              { label: "Apply to join", href: "mailto:sahil.dhanani@kusala.in?subject=Practitioner%20Application%20%E2%80%94%20Ku%C5%9Bala" },
              { label: "List your space", href: "/list-your-space" },
              { label: "Tools & pricing", href: "/guides#healers" },
              { label: "Practitioner academy", href: "/guides#healers" },
              { label: "Stories", href: "/guides#healers" },
            ]
          },
          {
            h: "Company", l: [
              { label: "About", href: "/#about" },
              { label: "Trust & safety", href: "/values" },
              { label: "Privacy policy", href: "/privacy-policy" },
              { label: "Terms & refund policy", href: "/terms" },
              { label: "Journal", href: "/journal" },
              { label: "Raise a query", href: "/contact" },
            ]
          },
        ].map((c) => (
          <div key={c.h}>
            <div className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground font-medium mb-5">{c.h}</div>
            <ul className="flex flex-col gap-3">
              {c.l.map((li) => (
                <li key={li.label}>
                  {li.href.startsWith("/") && !li.href.startsWith("/#") ? (
                    <Link to={li.href} className="text-foreground hover:text-accent transition-colors">{li.label}</Link>
                  ) : (
                    <a href={li.href} className="text-foreground hover:text-accent transition-colors">{li.label}</a>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="pt-8 border-t border-border flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs text-muted-foreground">
        <div>© {new Date().getFullYear()} Kuśala. Wellness simplified.</div>
        <div className="flex gap-6">
          <Link to="/privacy-policy" className="hover:text-foreground transition-colors">Privacy</Link>
          <Link to="/terms" className="hover:text-foreground transition-colors">Terms</Link>
          <a href="#" className="hover:text-foreground transition-colors">Cookies</a>
        </div>
      </div>
    </div>
  </footer>
);

export default Footer;
