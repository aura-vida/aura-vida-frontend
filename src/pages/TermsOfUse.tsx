import { useEffect } from "react";
import { Link } from "react-router-dom";
import Nav from "@/components/aura/Nav";
import Footer from "@/components/aura/Footer";
import { Badge } from "@/components/ui/badge";
import { Calendar, ChevronRight, FileText, Mail, RefreshCw } from "lucide-react";

const AT_A_GLANCE_ROWS = [
  {
    booking: "One-to-one session",
    timing: "24 hours or more before",
    refund: "Full refund of the session fee, or free reschedule",
  },
  {
    booking: "One-to-one session",
    timing: "Less than 24 hours before, or no-show",
    refund: "No refund",
  },
  {
    booking: "Event or workshop",
    timing: "7 days or more before",
    refund: "Full refund of the ticket price",
  },
  {
    booking: "Event or workshop",
    timing: "3 to 6 days before",
    refund: "50% refund, or full credit for a future Kuśala event",
  },
  {
    booking: "Event or workshop",
    timing: "Less than 72 hours before, or no-show",
    refund: "No refund; you can transfer your ticket to someone else",
  },
  {
    booking: "Digital programmes, audio, e-books",
    timing: "Once accessed",
    refund: "No refund, except for technical problems",
  },
  {
    booking: "Anything cancelled by Kuśala, a Guide or a Space",
    timing: "Any time",
    refund: "Full refund, including the booking fee",
  },
];

export default function TermsOfUse() {
  useEffect(() => {
    document.title = "Terms of Use & Refund Policy | Kuśala";
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) {
      metaDesc.setAttribute(
        "content",
        "Read Kuśala's Terms of Use and Cancellation & Refund Policy for sessions, events, partner spaces, and digital products."
      );
    }
  }, []);

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col justify-between">
      <Nav />

      <main className="max-w-[960px] mx-auto px-6 py-16 lg:py-24 w-full">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-2 text-xs text-muted-foreground mb-8">
          <Link to="/" className="hover:text-foreground transition-colors">
            Home
          </Link>
          <ChevronRight className="size-3.5" />
          <span className="text-foreground font-medium">Terms of Use &amp; Refund Policy</span>
        </nav>

        {/* Header */}
        <header className="space-y-4 border-b border-border pb-10 mb-12">
          <Badge variant="outline" className="px-3 py-1 rounded-full text-accent border-accent/30 bg-accent/5 gap-1.5">
            <FileText className="size-3.5" />
            Legal &amp; Policies
          </Badge>
          <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl text-foreground text-balance">
            Terms of Use &amp; Cancellation Policy
          </h1>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Calendar className="size-4 text-accent" />
              <span>Last updated: 23rd December 2026</span>
            </div>
            <div className="flex flex-wrap gap-2 text-xs">
              <a
                href="#terms-of-use"
                className="rounded-full border border-border bg-card px-3.5 py-1.5 font-medium text-foreground hover:bg-secondary transition-colors"
              >
                Part A: Terms of Use
              </a>
              <a
                href="#refund-policy"
                className="rounded-full border border-border bg-card px-3.5 py-1.5 font-medium text-foreground hover:bg-secondary transition-colors"
              >
                Part B: Cancellation &amp; Refund Policy
              </a>
            </div>
          </div>
        </header>

        {/* Part A: Terms of Use */}
        <div id="terms-of-use" className="space-y-10 text-sm sm:text-base leading-relaxed text-muted-foreground">
          <div className="space-y-2">
            <span className="text-[11px] uppercase tracking-[0.2em] text-accent font-semibold">Part A</span>
            <h2 className="font-display text-3xl sm:text-4xl text-foreground">Terms of Use</h2>
            <p className="text-xs text-muted-foreground">Last updated: 23rd December 2026</p>
          </div>

          <section className="space-y-3">
            <h3 className="font-display text-2xl text-foreground">1. About Kuśala</h3>
            <p>
              Kuśala (
              <a
                href="https://kusala.in/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-accent underline underline-offset-4 hover:text-accent/80"
              >
                kusala.in
              </a>{" "}
              and the Kuśala app) is operated by <strong className="text-foreground">Kusala Wellness LLP</strong>,
              Mumbai, Maharashtra, India (“Kuśala”, “we”, “us”). By using our website or app, creating an account, or
              booking a session, event or digital product, you agree to these Terms. If you do not agree, please do
              not use Kuśala.
            </p>
            <p>You must be 18 or older to create an account or make a booking.</p>
          </section>

          <section className="space-y-3">
            <h3 className="font-display text-2xl text-foreground">2. What Kuśala does</h3>
            <p>
              Kuśala is a platform that helps you discover and book independent wellness practitioners (“Guides”),
              partner venues (“Spaces”) and events.
            </p>
            <p>
              Guides are independent professionals, not employees or agents of Kuśala. Each Guide is responsible for the
              sessions they deliver.
            </p>
            <p>We review every Guide before they join, but we cannot guarantee any particular result from a session.</p>
            <p>Spaces are independent venues that set their own fees, which are shown at booking.</p>
          </section>

          <section className="space-y-3">
            <h3 className="font-display text-2xl text-foreground">3. Not medical or mental health care</h3>
            <p>
              The services on Kuśala are complementary wellness practices. They are not medical, psychiatric or
              psychological treatment, and are not a substitute for diagnosis or care by a qualified doctor or licensed
              mental health professional.
            </p>
            <p>
              Please consult your doctor before booking if you have a medical condition, are pregnant, have a recent
              injury or are taking medication.
            </p>
            <p>Tell your Guide about any health conditions before your session.</p>
            <p>If you are in crisis or need urgent help, contact emergency services or a medical professional immediately.</p>
          </section>

          <section className="space-y-3">
            <h3 className="font-display text-2xl text-foreground">4. Your account</h3>
            <p>
              Keep your login details private and let us know by{" "}
              <Link to="/contact" className="text-accent underline underline-offset-4 hover:text-accent/80">
                raising a query
              </Link>{" "}
              if you think your account has been misused. Please give accurate details when you sign up and book. We may
              suspend accounts that break these Terms.
            </p>
          </section>

          <section className="space-y-3">
            <h3 className="font-display text-2xl text-foreground">5. Bookings and payments</h3>
            <p>All prices are in Indian Rupees (₹).</p>
            <p>
              A booking fee of ₹99 per booking is shown at checkout and is charged in addition to the session or event
              price.
            </p>
            <p>Payments are processed securely by our payment partner, Razorpay. We do not store your card details.</p>
            <p>A booking is confirmed once payment succeeds and you receive a confirmation by email or in the app.</p>
            <p>
              Cancellations and refunds are covered by our{" "}
              <a href="#refund-policy" className="text-accent underline underline-offset-4 hover:text-accent/80">
                Cancellation &amp; Refund Policy (Part B)
              </a>
              .
            </p>
          </section>

          <section className="space-y-3">
            <h3 className="font-display text-2xl text-foreground">6. Sessions and events</h3>
            <p>Please arrive on time. Late arrival may shorten your session, and the full fee still applies.</p>
            <p>Follow the reasonable instructions of your Guide and the Space, including any safety guidance.</p>
            <p>
              We may take photos or videos at events for Kuśala’s social media and website. If you would prefer not to
              appear, tell us at the event or{" "}
              <Link to="/contact" className="text-accent underline underline-offset-4 hover:text-accent/80">
                raise a query
              </Link>
              .
            </p>
            <p>Tickets bought through third-party platforms (such as District) are also subject to that platform’s terms.</p>
          </section>

          <section className="space-y-3">
            <h3 className="font-display text-2xl text-foreground">7. Respectful conduct</h3>
            <p>
              You agree not to harass, threaten or behave inappropriately towards Guides, Spaces, other guests or our
              team. You also agree not to misuse the platform, for example by making fake bookings, posting false
              reviews, or attempting to access other users’ data. We may cancel bookings or close accounts for misconduct,
              without a refund where the misconduct justifies it.
            </p>
          </section>

          <section className="space-y-3">
            <h3 className="font-display text-2xl text-foreground">8. Reviews</h3>
            <p>
              Reviews must reflect your genuine experience. We may remove reviews that are false, abusive, or unrelated
              to the session.
            </p>
          </section>

          <section className="space-y-3">
            <h3 className="font-display text-2xl text-foreground">9. Our content</h3>
            <p>
              The Kuśala name, logo, website, app and Journal content, and any digital programmes, audio or e-books,
              belong to Kuśala or its Guides. You may use them for your own personal, non-commercial use only. Please
              do not copy, share or resell them.
            </p>
          </section>

          <section className="space-y-3">
            <h3 className="font-display text-2xl text-foreground">10. Limitation of liability</h3>
            <p>
              To the extent permitted by law, Kuśala is not liable for any indirect or consequential loss arising from
              your use of the platform, or from a session delivered by a Guide or at a Space. Our total liability for any
              booking is limited to the amount you paid Kuśala for that booking. Nothing in these Terms limits any
              rights you have under Indian consumer protection law.
            </p>
          </section>

          <section className="space-y-3">
            <h3 className="font-display text-2xl text-foreground">11. Privacy</h3>
            <p>
              Our{" "}
              <Link to="/privacy-policy" className="text-accent underline underline-offset-4 hover:text-accent/80">
                Privacy Policy
              </Link>{" "}
              explains how we collect and use your personal data.
            </p>
          </section>

          <section className="space-y-3">
            <h3 className="font-display text-2xl text-foreground">12. Changes to these Terms</h3>
            <p>
              We may update these Terms from time to time. The date at the top shows the latest version. Continuing to
              use Kuśala after a change means you accept the updated Terms.
            </p>
          </section>

          <section className="space-y-3">
            <h3 className="font-display text-2xl text-foreground">13. Governing law</h3>
            <p>
              These Terms are governed by the laws of India. Any dispute will be subject to the exclusive jurisdiction
              of the courts in Mumbai, Maharashtra.
            </p>
          </section>

          <section className="space-y-3 rounded-2xl bg-secondary/50 border border-border p-6 sm:p-8">
            <h3 className="font-display text-2xl text-foreground">14. Contact and grievances</h3>
            <p>For any question or complaint, contact our Grievance Officer:</p>
            <div className="space-y-1.5 text-foreground">
              <div>
                <strong>Name:</strong> Sahil Dhanani
              </div>
              <div>
                <strong>Email:</strong>{" "}
                <a
                  href="mailto:sahil.dhanani@kusala.in"
                  className="text-accent underline underline-offset-4 hover:text-accent/80"
                >
                  sahil.dhanani@kusala.in
                </a>
              </div>
            </div>
            <p className="text-xs sm:text-sm text-muted-foreground pt-1">
              We will acknowledge your complaint within 48 hours and aim to resolve it within one month.
            </p>
          </section>
        </div>

        {/* Divider */}
        <hr className="my-16 border-border" />

        {/* Part B: Cancellation & Refund Policy */}
        <div id="refund-policy" className="space-y-10 text-sm sm:text-base leading-relaxed text-muted-foreground">
          <div className="space-y-3">
            <span className="text-[11px] uppercase tracking-[0.2em] text-accent font-semibold inline-flex items-center gap-1.5">
              <RefreshCw className="size-3.5" /> Part B
            </span>
            <h2 className="font-display text-3xl sm:text-4xl text-foreground">Cancellation &amp; Refund Policy</h2>
            <p className="text-xs text-muted-foreground">Last updated: 23rd December 2026</p>
            <p className="pt-1">
              We know plans change. This policy explains when you can cancel, reschedule or get a refund for bookings
              made on Kuśala.
            </p>
          </div>

          <section className="space-y-4">
            <h3 className="font-display text-2xl text-foreground">At a glance</h3>
            <div className="rounded-2xl border border-border overflow-hidden bg-card shadow-soft">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm border-collapse">
                  <thead className="bg-secondary/60 text-foreground border-b border-border">
                    <tr>
                      <th className="py-3.5 px-4 font-semibold">Booking</th>
                      <th className="py-3.5 px-4 font-semibold">Cancel or reschedule</th>
                      <th className="py-3.5 px-4 font-semibold">Refund</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {AT_A_GLANCE_ROWS.map((row, idx) => (
                      <tr key={idx} className="hover:bg-secondary/20 transition-colors">
                        <td className="py-3.5 px-4 font-medium text-foreground">{row.booking}</td>
                        <td className="py-3.5 px-4">{row.timing}</td>
                        <td className="py-3.5 px-4">{row.refund}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            <p className="text-xs sm:text-sm font-medium text-foreground bg-secondary/40 px-4 py-3 rounded-xl border border-border/70">
              The ₹99 booking fee is non-refundable, except when Kuśala, a Guide or a Space cancels.
            </p>
          </section>

          <section className="space-y-3">
            <h3 className="font-display text-2xl text-foreground">One-to-one sessions</h3>
            <p>
              Cancel or reschedule at least 24 hours before your session start time for a full refund of the session fee,
              or move it to another time with the same Guide at no cost.
            </p>
            <p>
              Within 24 hours of the session, or if you do not attend, the session fee is not refundable, as your Guide
              has reserved that time for you. Your Guide may offer a reschedule at their discretion up to 2 hours before
              the session.
            </p>
            <p>Partner Space fees follow the same rules as the session they are booked with.</p>
          </section>

          <section className="space-y-3">
            <h3 className="font-display text-2xl text-foreground">Events and workshops</h3>
            <ul className="list-disc pl-5 space-y-2">
              <li>
                <strong className="text-foreground">7 days or more before the event:</strong> full refund of the ticket
                price.
              </li>
              <li>
                <strong className="text-foreground">3 to 6 days before:</strong> 50% refund, or full credit towards a
                future Kuśala event.
              </li>
              <li>
                <strong className="text-foreground">Less than 72 hours before, or no-show:</strong> no refund, because
                seats, food and venue are confirmed by then. You are welcome to transfer your ticket to a friend; just
                email us their name before the event.
              </li>
              <li>
                Tickets bought through third-party platforms (such as District) follow that platform’s cancellation
                policy.
              </li>
            </ul>
          </section>

          <section className="space-y-3">
            <h3 className="font-display text-2xl text-foreground">If we cancel or change your booking</h3>
            <p>
              If Kuśala, your Guide or a Space cancels, or we change an event’s date, time or venue in a way that
              doesn’t work for you, you will get a full refund, including the booking fee. You can also choose to move to
              a new date instead.
            </p>
          </section>

          <section className="space-y-3">
            <h3 className="font-display text-2xl text-foreground">Digital products</h3>
            <p>
              Digital programmes, guided audio and e-books are non-refundable once you have accessed them. If you cannot
              access a product because of a technical problem on our side and we cannot fix it, we will refund you in
              full.
            </p>
          </section>

          <section className="space-y-3">
            <h3 className="font-display text-2xl text-foreground">How to cancel or request a refund</h3>
            <p>
              Cancel from{" "}
              <Link to="/account" className="text-accent underline underline-offset-4 hover:text-accent/80">
                your account
              </Link>{" "}
              on{" "}
              <a
                href="https://kusala.in/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-accent underline underline-offset-4 hover:text-accent/80"
              >
                kusala.in
              </a>{" "}
              or in the app, or{" "}
              <Link to="/contact" className="text-accent underline underline-offset-4 hover:text-accent/80">
                raise a query
              </Link>{" "}
              with your booking ID.
            </p>
            <p>
              Approved refunds are processed within 5 to 7 working days to your original payment method. Your bank may
              take a few more days to show the amount.
            </p>
          </section>

          <section className="space-y-3 rounded-2xl bg-secondary/50 border border-border p-6 sm:p-8">
            <h3 className="font-display text-2xl text-foreground">Questions</h3>
            <p>
              If you have any question or concern about a refund, contact our Grievance Officer at{" "}
              <a
                href="mailto:sahil.dhanani@kusala.in"
                className="inline-flex items-center gap-1.5 text-accent underline underline-offset-4 hover:text-accent/80 font-medium"
              >
                <Mail className="size-3.5" />
                sahil.dhanani@kusala.in
              </a>
              . We will acknowledge your request within 48 hours.
            </p>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}
