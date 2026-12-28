import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Nav from "@/components/aura/Nav";
import Footer from "@/components/aura/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { useToast } from "@/hooks/use-toast";
import { SessionJoinButton } from "@/components/aura/SessionJoinButton";
import { getWhatsappLink } from "@/lib/whatsapp";
import { cn } from "@/lib/utils";
import {
  clearGuestSession,
  getGuestBookings,
  loadStoredGuestSession,
  persistGuestSession,
  sendGuestCode,
  submitGuestReview,
  verifyGuestAccess,
  type GuestBooking,
} from "@/lib/authApi";
import type { Review } from "@/lib/reviewsApi";
import { listEvents, type EventBooking, type StaticEvent } from "@/lib/eventsApi";
import {
  Calendar,
  HelpCircle,
  Home,
  Loader2,
  Mail,
  MapPin,
  MessageCircle,
  Star,
  Ticket,
  UserPlus,
  Users,
  Video,
} from "lucide-react";
import { RaiseQueryDialog } from "@/components/aura/RaiseQueryForm";

type GuestStep = "magic" | "email" | "otp" | "bookings";

const formatPrice = (val: number | null | undefined) => {
  if (val == null) return "₹0";
  const inr = Math.round(val / 100);
  return `₹${inr.toLocaleString("en-IN")}`;
};

const modeIcon = (mode?: string | null) => {
  if (mode === "online") return Video;
  if (mode === "host") return Home;
  return MapPin;
};

const modeLabel = (mode?: string | null, meetingLocation?: GuestBooking["meeting_location"]) => {
  if (mode === "online") return "Online session";
  if (mode === "host") {
    return meetingLocation?.address ? `At your home (${meetingLocation.address})` : "At your home";
  }
  if (mode === "studio") {
    return meetingLocation?.address ? `${meetingLocation.address} (Practitioner studio)` : "Practitioner studio";
  }
  return meetingLocation?.address ? `${meetingLocation.address} (Partner centre)` : "Partner centre";
};

const GuestLogin = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const emailParam = (searchParams.get("email") || "").trim().toLowerCase();
  const tokenParam = (searchParams.get("token") || "").trim();
  const reviewBookingParam = (searchParams.get("reviewBooking") || "").trim();

  const [step, setStep] = useState<GuestStep>(tokenParam && emailParam ? "magic" : "email");
  const [email, setEmail] = useState(emailParam);
  const [otp, setOtp] = useState("");
  const [busy, setBusy] = useState(false);
  const [loadingBookings, setLoadingBookings] = useState(false);
  const [resendIn, setResendIn] = useState(0);
  const [verifiedEmail, setVerifiedEmail] = useState("");
  const [isGuestAccount, setIsGuestAccount] = useState(true);
  const [bookings, setBookings] = useState<GuestBooking[]>([]);
  const [eventBookings, setEventBookings] = useState<EventBooking[]>([]);
  const [reviewsByBooking, setReviewsByBooking] = useState<Record<string, Review>>({});
  const [reviewTarget, setReviewTarget] = useState<GuestBooking | null>(null);
  const [reviewRating, setReviewRating] = useState(0);
  const [reviewHoverRating, setReviewHoverRating] = useState(0);
  const [reviewComment, setReviewComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);
  const [eventsById, setEventsById] = useState<Record<string, StaticEvent["schedule"]>>({});
  const [magicFailed, setMagicFailed] = useState(false);
  const [queryOpen, setQueryOpen] = useState(false);

  const { toast } = useToast();

  useEffect(() => {
    listEvents()
      .then((res) => {
        if (res.events && res.events.length > 0) {
          setEventsById((prev) => {
            const next = { ...prev };
            res.events.forEach((evt) => {
              next[evt.id] = evt.schedule;
            });
            return next;
          });
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (resendIn <= 0) return;
    const t = setInterval(() => setResendIn((prev) => (prev <= 1 ? 0 : prev - 1)), 1000);
    return () => clearInterval(t);
  }, [resendIn]);

  const fetchBookingsWithToken = useCallback(async (token: string, expectedEmail?: string) => {
    setLoadingBookings(true);
    try {
      const res = await getGuestBookings(token);
      setVerifiedEmail(res.email || expectedEmail || "");
      setIsGuestAccount(res.isGuestAccount);
      setBookings(res.bookings || []);
      setEventBookings(res.eventBookings || []);
      setReviewsByBooking(res.reviewsByBooking || {});
      setStep("bookings");
      return true;
    } catch {
      clearGuestSession();
      return false;
    } finally {
      setLoadingBookings(false);
    }
  }, []);

  // Resume an active verified guest session if one is stored (unless verifying a magic link)
  useEffect(() => {
    if (tokenParam && emailParam) {
      setStep("magic");
      setEmail(emailParam);
      return;
    }
    const stored = loadStoredGuestSession();
    if (stored && (!emailParam || stored.email.toLowerCase() === emailParam)) {
      setEmail(stored.email);
      fetchBookingsWithToken(stored.guestToken, stored.email);
    }
  }, [tokenParam, emailParam, fetchBookingsWithToken]);

  useEffect(() => {
    if (step !== "bookings" || !reviewBookingParam || bookings.length === 0) return;
    const target = bookings.find((b) => b.id === reviewBookingParam);
    if (target && target.status === "completed" && !reviewsByBooking[target.id]) {
      setReviewTarget(target);
      setReviewRating(0);
      setReviewHoverRating(0);
      setReviewComment("");
    }
    const next = new URLSearchParams(searchParams);
    next.delete("reviewBooking");
    setSearchParams(next, { replace: true });
  }, [step, reviewBookingParam, bookings, reviewsByBooking, searchParams, setSearchParams]);

  const handleSubmitGuestReview = async () => {
    if (!reviewTarget || reviewRating === 0) {
      toast({
        title: "Rating required",
        description: "Please select a star rating (1–5 stars).",
        variant: "destructive",
      });
      return;
    }
    setSubmittingReview(true);
    try {
      const res = await submitGuestReview({
        booking_id: reviewTarget.id,
        rating: reviewRating,
        comment: reviewComment.trim() || undefined,
      });
      setReviewsByBooking((prev) => ({ ...prev, [reviewTarget.id]: res.data }));
      window.dispatchEvent(new CustomEvent("aura:review-submitted", { detail: { review: res.data } }));
      toast({
        title: "Thank you for your feedback!",
        description: "Your review has been saved.",
      });
      setReviewTarget(null);
    } catch (err: any) {
      toast({
        title: "Could not submit feedback",
        description: err?.message || "Please try again.",
        variant: "destructive",
      });
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleSendCode = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const targetEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(targetEmail)) {
      toast({
        title: "Valid email required",
        description: "Please enter the email address you used when booking.",
        variant: "destructive",
      });
      return;
    }
    setBusy(true);
    try {
      const res = await sendGuestCode(targetEmail);
      setEmail(res.email || targetEmail);
      setOtp("");
      setStep("otp");
      setResendIn(30);
      toast({
        title: "Verification code sent",
        description: `We sent a 6-digit code and one-click link to ${res.email || targetEmail}.`,
      });
    } catch (err: any) {
      if (err?.retryAfterSeconds) {
        setResendIn(Number(err.retryAfterSeconds));
      }
      toast({
        title: "Could not send code",
        description: err?.message || "Please try again.",
        variant: "destructive",
      });
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (otp.length !== 6) {
      toast({ title: "Enter the 6-digit code from your email", variant: "destructive" });
      return;
    }
    setBusy(true);
    try {
      const res = await verifyGuestAccess({ email: email.trim().toLowerCase(), otp });
      persistGuestSession({ guestToken: res.guestToken, email: res.email });
      setVerifiedEmail(res.email);
      setIsGuestAccount(res.isGuestAccount);
      await fetchBookingsWithToken(res.guestToken, res.email);
      toast({ title: "Verified", description: "Showing your booked sessions." });
    } catch (err: any) {
      toast({
        title: "Invalid or expired code",
        description: err?.message || "Please check your code or request a new one.",
        variant: "destructive",
      });
    } finally {
      setBusy(false);
    }
  };

  // Explicit click handler so email security scanners cannot burn the one-time token on mount
  const handleVerifyMagicLink = async () => {
    if (!emailParam || !tokenParam) return;
    setBusy(true);
    setMagicFailed(false);
    try {
      const res = await verifyGuestAccess({ email: emailParam, token: tokenParam });
      persistGuestSession({ guestToken: res.guestToken, email: res.email });
      setVerifiedEmail(res.email);
      setIsGuestAccount(res.isGuestAccount);
      setSearchParams({ email: res.email }, { replace: true });
      await fetchBookingsWithToken(res.guestToken, res.email);
      toast({ title: "Email verified", description: "Here are your booked sessions." });
    } catch (err: any) {
      setMagicFailed(true);
      toast({
        title: "Verification link invalid or expired",
        description: err?.message || "Please request a fresh verification code below.",
        variant: "destructive",
      });
    } finally {
      setBusy(false);
    }
  };

  const handleSwitchEmail = () => {
    clearGuestSession();
    setBookings([]);
    setVerifiedEmail("");
    setOtp("");
    setStep("email");
    if (tokenParam) setSearchParams({}, { replace: true });
  };

  return (
    <main className="min-h-screen bg-background flex flex-col">
      <Nav />

      <div className="flex-1">
        {step === "bookings" ? (
          <section className="max-w-3xl mx-auto px-6 py-12 lg:py-16 space-y-8">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-[11px] tracking-widest uppercase font-semibold text-accent">
                  Guest Access
                </p>
                <h1 className="font-display text-3xl sm:text-4xl text-foreground mt-1">
                  Your booked sessions
                </h1>
                <p className="text-sm text-muted-foreground mt-1">
                  Verified as <span className="font-medium text-foreground">{verifiedEmail}</span>
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setQueryOpen(true)}
                  className="rounded-full"
                >
                  <HelpCircle className="size-3.5 mr-1.5 text-accent" /> Raise a Query
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleSwitchEmail}
                  className="rounded-full"
                >
                  Use another email
                </Button>
              </div>
            </div>

            {isGuestAccount && (
              <div className="rounded-[2rem] border border-primary/25 bg-primary/5 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                    <UserPlus className="size-4 text-primary" />
                    Save your booking history with a permanent account
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Set a password anytime using <span className="font-medium text-foreground">{verifiedEmail}</span> and all your guest bookings will link automatically.
                  </p>
                </div>
                <Link to={`/auth?view=signup&email=${encodeURIComponent(verifiedEmail)}`} className="shrink-0">
                  <Button className="rounded-full bg-primary text-primary-foreground hover:bg-primary/90">
                    Create Account
                  </Button>
                </Link>
              </div>
            )}

            {loadingBookings ? (
              <div className="py-16 text-center text-muted-foreground flex items-center justify-center gap-2 text-sm">
                <Loader2 className="size-4 animate-spin" /> Loading your bookings…
              </div>
            ) : bookings.length === 0 && eventBookings.length === 0 ? (
              <div className="rounded-[2rem] border border-border bg-card p-10 text-center space-y-4 shadow-soft">
                <p className="font-display text-2xl text-foreground">No bookings found yet</p>
                <p className="text-sm text-muted-foreground max-w-md mx-auto">
                  We didn’t find any confirmed sessions or events under <span className="font-medium text-foreground">{verifiedEmail}</span> yet.
                </p>
                <Link to="/book">
                  <Button className="rounded-full bg-primary text-primary-foreground mt-2">
                    Explore Guides &amp; Book
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="space-y-8">
                {eventBookings.length > 0 && (
                  <div className="space-y-4">
                    <h2 className="font-display text-2xl text-foreground flex items-center gap-2">
                      <Ticket className="size-5 text-accent" /> Your Booked Events &amp; Workshops
                    </h2>
                    <div className="space-y-4">
                      {eventBookings.map((eb) => {
                        const evtSchedule = eventsById[eb.event_id] || eb.event_schedule;
                        return (
                          <article key={eb.id} className="rounded-[2rem] border border-border bg-card p-7 shadow-soft space-y-4">
                            <div className="flex flex-wrap items-start justify-between gap-4">
                              <div className="space-y-1.5">
                                <div className="flex flex-wrap items-center gap-2.5">
                                  <h3 className="font-display text-2xl text-foreground">{eb.event_name}</h3>
                                  <Badge
                                    variant="outline"
                                    className="border-emerald-500/30 bg-emerald-500/10 text-emerald-700 text-[10px] uppercase tracking-wider font-semibold px-2.5 py-0.5 rounded-full"
                                  >
                                    {eb.booking_status}
                                  </Badge>
                                  <Badge
                                    variant="secondary"
                                    className="bg-accent/10 text-accent border border-accent/20 text-[10px] font-semibold px-2.5 py-0.5 rounded-full"
                                  >
                                    {eb.ticket_quantity || 1} Ticket{(eb.ticket_quantity || 1) > 1 ? "s" : ""}
                                  </Badge>
                                </div>

                                {evtSchedule && (
                                  <>
                                    <div className="flex items-center gap-2 text-sm font-medium text-foreground pt-1">
                                      <Calendar className="size-4 text-accent" />
                                      <span>{evtSchedule.date} · {eb.session_slot || evtSchedule.time}</span>
                                    </div>
                                    <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                                      <MapPin className="size-4 text-accent" />
                                      <span>{evtSchedule.venue}</span>
                                    </div>
                                  </>
                                )}
                              </div>

                              <div className="text-right">
                                <div className="font-display text-2xl text-foreground">
                                  ₹{Number(eb.total_amount || 0).toLocaleString("en-IN")}
                                </div>
                                <span className="text-[11px] text-muted-foreground block">
                                  ₹{Number(eb.ticket_price || Math.round(Number(eb.base_amount) / (eb.ticket_quantity || 1))).toLocaleString("en-IN")} / ticket
                                </span>
                                {Number(eb.booking_fee_inr) > 0 && (
                                  <span className="text-[10px] uppercase tracking-wider text-muted-foreground block">
                                    Includes ₹{Number(eb.booking_fee_inr).toLocaleString("en-IN")} booking fee (non-refundable)
                                  </span>
                                )}
                              </div>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  </div>
                )}

                {bookings.length > 0 && (
              <div className="space-y-5">
                {bookings.map((b) => {
                  const Icon = modeIcon(b.mode);
                  const scheduledDate = b.scheduled_at
                    ? new Date(b.scheduled_at).toLocaleDateString("en-IN", {
                        timeZone: "Asia/Kolkata",
                        weekday: "short",
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })
                    : null;
                  const scheduledTime = b.scheduled_at
                    ? new Date(b.scheduled_at).toLocaleTimeString("en-IN", {
                        timeZone: "Asia/Kolkata",
                        hour: "2-digit",
                        minute: "2-digit",
                      })
                    : null;
                  const waLink = b.practitioner_whatsapp_number
                    ? getWhatsappLink(b.practitioner_whatsapp_number)
                    : null;

                  return (
                    <article key={b.id} className="rounded-[2rem] border border-border bg-card p-7 shadow-soft space-y-4">
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2.5">
                            <h2 className="font-display text-2xl text-foreground">
                              {b.practitioner_name || "Kusala Session"}
                            </h2>
                            <Badge variant="outline" className="text-[10px] uppercase tracking-wider font-semibold px-2.5 py-0.5 rounded-full">
                              {b.status || "confirmed"}
                            </Badge>
                          </div>

                          {scheduledDate && (
                            <div className="flex items-center gap-2 text-sm font-medium text-foreground pt-1">
                              <Calendar className="size-4 text-accent" />
                              <span>{scheduledDate} · {scheduledTime} IST</span>
                            </div>
                          )}

                          <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                            <Icon className="size-4" />
                            <span>{modeLabel(b.mode, b.meeting_location)}</span>
                            {b.pin ? <span>· PIN {b.pin}</span> : null}
                          </div>

                          {(b.group_size ?? 1) > 1 && (
                            <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                              <Users className="size-4" /> Group circle of {b.group_size}
                            </div>
                          )}

                          {waLink && (
                            <a
                              href={waLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-emerald-600/30 bg-emerald-600/5 px-3 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-600/10 transition-colors"
                            >
                              <MessageCircle className="size-3.5" />
                              Talk on WhatsApp &middot; {b.practitioner_whatsapp_number}
                            </a>
                          )}

                          {b.mode === "online" && b.scheduled_at && (
                            <div className="pt-2">
                              <SessionJoinButton
                                scheduledAt={b.scheduled_at}
                                meetLink={b.meeting_location?.meet_link}
                                status={b.status || "confirmed"}
                              />
                            </div>
                          )}
                        </div>

                        <div className="text-right">
                          <div className="font-display text-2xl text-foreground">{formatPrice(b.amount)}</div>
                          <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
                            Session Fee
                          </span>
                        </div>
                      </div>

                      {b.status === "completed" && (
                        <div className="pt-4 border-t border-border">
                          {reviewsByBooking[b.id] ? (
                            <div className="space-y-2">
                              <div className="flex items-center gap-2">
                                <div className="flex items-center gap-0.5">
                                  {[1, 2, 3, 4, 5].map((n) => (
                                    <Star
                                      key={n}
                                      className={cn(
                                        "size-4",
                                        n <= reviewsByBooking[b.id].rating ? "fill-accent text-accent" : "text-muted-foreground/30"
                                      )}
                                    />
                                  ))}
                                </div>
                                <span className="text-xs font-semibold text-foreground">
                                  You rated this session · {reviewsByBooking[b.id].rating}.0
                                </span>
                              </div>
                              {reviewsByBooking[b.id].comment && (
                                <div className="p-3 rounded-2xl bg-secondary/40 border border-border/70 text-xs text-foreground/90 italic">
                                  "{reviewsByBooking[b.id].comment}"
                                </div>
                              )}
                            </div>
                          ) : (
                            <div className="flex items-center justify-between gap-3 flex-wrap">
                              <span className="text-xs text-muted-foreground">
                                How was your session with {b.practitioner_name || "your guide"}?
                              </span>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  setReviewTarget(b);
                                  setReviewRating(0);
                                  setReviewHoverRating(0);
                                  setReviewComment("");
                                }}
                                className="rounded-full h-9 px-4 text-xs font-medium border-accent/40 hover:bg-accent/10"
                              >
                                <Star className="size-3.5 mr-1.5 fill-accent text-accent" />
                                Share your feedback
                              </Button>
                            </div>
                          )}
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
                )}
              </div>
            )}
          </section>
        ) : (
          <section className="max-w-md mx-auto px-6 py-14 lg:py-20">
            {step === "magic" && (
              <div className="text-center space-y-5">
                <h1 className="font-display text-3xl text-foreground">View your guest bookings</h1>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {magicFailed
                    ? "This verification link is invalid or has expired."
                    : `Click below to verify ${emailParam} and view your sessions — no password needed.`}
                </p>

                {!magicFailed ? (
                  <Button
                    type="button"
                    disabled={busy}
                    onClick={handleVerifyMagicLink}
                    className="w-full rounded-full h-12 bg-primary text-primary-foreground hover:bg-primary/90"
                  >
                    {busy ? <Loader2 className="size-4 mr-2 animate-spin" /> : null}
                    {busy ? "Verifying…" : "Verify & View My Bookings"}
                  </Button>
                ) : (
                  <Button
                    type="button"
                    onClick={() => {
                      setSearchParams({ email: emailParam }, { replace: true });
                      setEmail(emailParam);
                      setStep("email");
                    }}
                    className="w-full rounded-full h-12 bg-primary text-primary-foreground hover:bg-primary/90"
                  >
                    Request a fresh code
                  </Button>
                )}
              </div>
            )}

            {step === "email" && (
              <>
                <div className="text-center">
                  <h1 className="font-display text-3xl sm:text-4xl text-foreground">Guest login</h1>
                  <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
                    Enter the email you used to book. We’ll send a 6-digit code and one-click link to view your sessions — no password required.
                  </p>
                </div>

                <form onSubmit={handleSendCode} className="space-y-4 mt-8">
                  <div className="space-y-1.5">
                    <Label htmlFor="guest-email">Booking Email</Label>
                    <Input
                      id="guest-email"
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@email.com"
                      required
                      className="rounded-full h-12"
                    />
                  </div>
                  <Button
                    type="submit"
                    disabled={busy || loadingBookings}
                    className="w-full rounded-full h-12 bg-primary text-primary-foreground hover:bg-primary/90"
                  >
                    {busy ? "Sending code…" : "Send Verification Code"}
                  </Button>
                </form>

                <p className="text-center text-sm text-muted-foreground mt-6">
                  Have a registered account?{" "}
                  <Link to="/auth?view=signin" className="text-primary underline underline-offset-4">
                    Sign in with password
                  </Link>
                </p>
              </>
            )}

            {step === "otp" && (
              <>
                <div className="text-center space-y-2">
                  <h1 className="font-display text-3xl text-foreground">Check your email</h1>
                  <div className="inline-flex items-center gap-2 text-sm text-muted-foreground justify-center">
                    <Mail className="size-4 text-primary" />
                    <span>Code sent to <span className="text-foreground font-medium">{email}</span></span>
                  </div>
                </div>

                <form onSubmit={handleVerifyOtp} className="space-y-5 mt-8">
                  <div className="flex justify-center">
                    <InputOTP maxLength={6} value={otp} onChange={setOtp}>
                      <InputOTPGroup>
                        <InputOTPSlot index={0} />
                        <InputOTPSlot index={1} />
                        <InputOTPSlot index={2} />
                        <InputOTPSlot index={3} />
                        <InputOTPSlot index={4} />
                        <InputOTPSlot index={5} />
                      </InputOTPGroup>
                    </InputOTP>
                  </div>
                  <Button
                    type="submit"
                    disabled={busy || otp.length !== 6}
                    className="w-full rounded-full h-12 bg-primary text-primary-foreground hover:bg-primary/90"
                  >
                    {busy ? "Verifying…" : "Verify & View Bookings"}
                  </Button>
                  <div className="flex items-center justify-between text-xs text-muted-foreground pt-1">
                    <button
                      type="button"
                      disabled={busy || resendIn > 0}
                      onClick={() => handleSendCode()}
                      className="underline underline-offset-4 disabled:no-underline disabled:opacity-60"
                    >
                      {resendIn > 0 ? `Resend in ${resendIn}s` : "Resend code"}
                    </button>
                    <button
                      type="button"
                      onClick={() => { setStep("email"); setOtp(""); }}
                      className="underline underline-offset-4"
                    >
                      Change email
                    </button>
                  </div>
                </form>
              </>
            )}
          </section>
        )}
      </div>

      <Dialog open={Boolean(reviewTarget)} onOpenChange={(open) => !open && setReviewTarget(null)}>
        <DialogContent className="max-w-md rounded-3xl">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl">Rate your session</DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground pt-1">
              with <strong>{reviewTarget?.practitioner_name || "your guide"}</strong>
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-5 py-2">
            <div className="flex flex-col items-center justify-center gap-2">
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setReviewRating(n)}
                    onMouseEnter={() => setReviewHoverRating(n)}
                    onMouseLeave={() => setReviewHoverRating(0)}
                    className="p-1 focus:outline-none hover:scale-110 transition-transform"
                    aria-label={`${n} star${n > 1 ? "s" : ""}`}
                  >
                    <Star
                      className={cn(
                        "size-8 transition-colors",
                        n <= (reviewHoverRating || reviewRating) ? "fill-accent text-accent" : "text-muted-foreground/30"
                      )}
                    />
                  </button>
                ))}
              </div>
              <p className="text-xs font-medium text-accent">
                {(reviewHoverRating || reviewRating) > 0
                  ? `${reviewHoverRating || reviewRating} of 5 Stars`
                  : "Tap a star to rate (Required)"}
              </p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="guest-review-comment">Share your experience (optional)</Label>
              <Textarea
                id="guest-review-comment"
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="What stood out about your session? (Optional)"
                className="min-h-[100px] rounded-xl"
              />
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setReviewTarget(null)} className="rounded-full h-11">
              Cancel
            </Button>
            <Button
              onClick={handleSubmitGuestReview}
              disabled={reviewRating === 0 || submittingReview}
              className="rounded-full h-11 bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
            >
              {submittingReview ? "Submitting…" : "Submit Feedback"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <RaiseQueryDialog
        open={queryOpen}
        onOpenChange={setQueryOpen}
        defaultEmail={verifiedEmail || email}
      />

      <Footer />
    </main>
  );
};

export default GuestLogin;
