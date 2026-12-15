import { Link } from "react-router-dom";
import Nav from "@/components/aura/Nav";
import Footer from "@/components/aura/Footer";
import { RaiseQueryForm } from "@/components/aura/RaiseQueryForm";
import { Mail, MessageSquare, Clock, ArrowRight } from "lucide-react";

const Contact = () => {
  return (
    <main className="min-h-screen bg-background flex flex-col">
      <Nav />

      <section className="flex-1 max-w-[1200px] w-full mx-auto px-6 lg:px-12 py-12 lg:py-20">
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          <div className="lg:col-span-5 space-y-6">
            <div>
              <span className="text-[11px] tracking-[0.2em] uppercase text-accent font-semibold">
                Contact &amp; Support
              </span>
              <h1 className="font-display text-4xl sm:text-5xl text-foreground mt-3 tracking-tight leading-[1.12]">
                Raise a Query
              </h1>
              <p className="text-muted-foreground text-sm sm:text-base mt-4 leading-relaxed">
                Need help with a session booking, payment, rescheduling, or anything else? Submit the form and our team will receive it immediately by email.
              </p>
            </div>

            <div className="space-y-3 pt-2">
              <div className="flex items-start gap-3 p-4 rounded-2xl border border-border bg-card">
                <Mail className="size-4 text-accent shrink-0 mt-0.5" />
                <div className="text-xs space-y-0.5">
                  <div className="font-medium text-foreground">Direct Email</div>
                  <a
                    href="mailto:sahil.dhanani@kusala.in"
                    className="text-muted-foreground hover:text-primary transition-colors"
                  >
                    sahil.dhanani@kusala.in
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3 p-4 rounded-2xl border border-border bg-card">
                <Clock className="size-4 text-accent shrink-0 mt-0.5" />
                <div className="text-xs space-y-0.5">
                  <div className="font-medium text-foreground">Support Hours</div>
                  <p className="text-muted-foreground">
                    We respond to session and booking queries within a few business hours.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-4 rounded-2xl border border-border bg-card">
                <MessageSquare className="size-4 text-accent shrink-0 mt-0.5" />
                <div className="text-xs space-y-1">
                  <div className="font-medium text-foreground">Booked as a Guest?</div>
                  <p className="text-muted-foreground">
                    Check your upcoming session details anytime without a password.
                  </p>
                  <Link
                    to="/guest-login"
                    className="inline-flex items-center gap-1 text-primary font-medium hover:underline pt-0.5"
                  >
                    Open Guest Login <ArrowRight className="size-3" />
                  </Link>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 rounded-[2rem] border border-border bg-card p-6 sm:p-8 md:p-10 shadow-soft">
            <h2 className="font-display text-2xl text-foreground mb-1">Send us a message</h2>
            <p className="text-xs text-muted-foreground mb-6">
              Your query is emailed directly to Kuśala support, and we’ll send a confirmation copy to your email.
            </p>
            <RaiseQueryForm />
          </div>
        </div>
      </section>

      <Footer />
    </main>
  );
};

export default Contact;
