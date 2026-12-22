import { useState, useEffect, useCallback, useRef } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import {
  Calendar,
  Clock,
  MapPin,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ArrowRight,
  ShieldCheck,
  User,
  Mail,
  Phone,
  Ticket,
  Plus,
  Minus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import {
  listEvents,
  createEventOrder,
  verifyEventPayment,
  getMyEventBookings,
  type StaticEvent,
  type EventBooking,
} from "@/lib/eventsApi";
import { ENABLE_GST, BOOKING_FEE_INR } from "@/lib/pricing";

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

const FALLBACK_EVENTS: StaticEvent[] = [
  {
    id: "the-gut-feeling",
    title: "The Gut Feeling",
    subtitle: "A curated gut wellness workshop with Johann Arora and Janvi Chitalia",
    badge: "Curated Gut Wellness Workshop",
    guide: {
      name: "Johann Arora & Janvi Chitalia",
      craft: "Craniosacral & Yoga Therapy · Integrative Gut Microbiome Nutrition",
      photo: "/images/events/johann-arora.jpg",
    },
    guides: [
      {
        name: "Johann Arora",
        craft: "Craniosacral Therapist & Celebrity Yoga Therapist",
        photo: "/images/events/johann-arora.jpg",
      },
      {
        name: "Janvi Chitalia",
        craft: "Integrative Gut Microbiome Coach & Functional Medicine Nutritionist",
        photo: "/images/events/janvi-chitalia.png",
      },
    ],
    description:
      "Ever noticed that stress shows up in your stomach first? Your gut and your nervous system are in constant conversation, and when one is unsettled, the other feels it. Learning to listen to both can change how you eat, breathe and feel.\n\nJoin Johann Arora, a craniosacral therapist and celebrity yoga therapist, and Janvi Chitalia, an integrative gut microbiome coach and functional medicine nutritionist, for a slow, hands-on morning exploring gut health through the body and the plate. You'll leave with simple practices to calm your system and a clearer, kinder way of eating for your gut. Then we'll sit down together for a Sattvic lunch.",
    schedule: {
      date: "Sunday, 17th January 2027",
      isoDate: "2027-01-17",
      time: "11:00 AM – 12:30 PM, followed by a Sattvic lunch",
      duration: "90 minutes + Sattvic lunch",
      venue: "Aum Wellness, Worli, Mumbai",
      status: "Limited Seats Available",
    },
    pricing: {
      basePriceInr: 2500,
      currency: "INR",
    },
    expectSections: [
      {
        title: "With Johann: the body",
        items: [
          "How the gut and brain are connected, including the vagus nerve, the gut's own nervous system and the stress response",
          "A gentle contraction and softening practice to release held tension",
          "Diaphragm awareness, and how the way we breathe connects to the emotions we hold",
          "Somatic pendulation, a simple way to work with discomfort without forcing it",
          "A rest and digest meditation to close",
        ],
      },
      {
        title: "With Janvi: the plate",
        items: [
          "Your gut microbiome, simply explained",
          "Everyday foods that feed and calm your gut",
          "How what you eat shapes sleep, mood and stress",
          "Building a better relationship with food, without rigid diet plans",
          "Habits that last, and how to handle lapses",
        ],
      },
      {
        title: "Followed by",
        items: [
          "A Sattvic lunch: light, seasonal and gut-friendly",
        ],
      },
    ],
    whatToExpect: [
      "How the gut and brain are connected, including the vagus nerve, the gut's own nervous system and the stress response",
      "A gentle contraction and softening practice to release held tension",
      "Diaphragm awareness, and how the way we breathe connects to the emotions we hold",
      "Somatic pendulation, a simple way to work with discomfort without forcing it",
      "A rest and digest meditation to close",
      "Your gut microbiome, simply explained",
      "Everyday foods that feed and calm your gut",
      "How what you eat shapes sleep, mood and stress",
      "Building a better relationship with food, without rigid diet plans",
      "Habits that last, and how to handle lapses",
      "A Sattvic lunch: light, seasonal and gut-friendly",
    ],
    goodToKnow: [
      "No prior experience needed.",
      "Wear comfortable clothing; you may be lying down or sitting on a mat.",
      "Please let us know about any dietary requirements when you book.",
    ],
    image: "/images/events/johann-arora.jpg",
    pricingBreakdown: {
      baseAmount: 2500,
      gstPercentage: ENABLE_GST ? 5 : 0,
      gstAmount: ENABLE_GST ? 125 : 0,
      bookingFeeInr: BOOKING_FEE_INR,
      totalAmount: (ENABLE_GST ? 2625 : 2500) + BOOKING_FEE_INR,
      amountPaise: ((ENABLE_GST ? 2625 : 2500) + BOOKING_FEE_INR) * 100,
      currency: "INR",
    },
  },
  {
    id: "read-the-cards-trust-yourself",
    title: "Read the Cards. Trust Yourself.",
    subtitle: "A live tarot taster with Vandana Melwani",
    badge: "60-Minute Live Tarot Taster",
    guide: {
      name: "Vandana Melwani",
      craft: "Tarot Reader on Kuśala",
      slug: "vandana-melwani",
      photo: "/images/events/vandana-melwani.jpg",
    },
    description:
      "Tarot isn't about predicting the future. It's a way to pause, reflect and hear what you already know. With the right guidance, anyone can learn to read the cards.\n\nJoin Vandana Melwani, a tarot reader on Kuśala, for a live 60-minute taster session. You'll experience how she teaches before committing to a full course, and leave with a feel for how the cards can become a tool for clarity and self-reflection.",
    schedule: {
      date: "Wednesday, 27th January 2027",
      isoDate: "2027-01-27",
      time: "7:00 PM – 8:00 PM",
      duration: "60 minutes",
      venue: "Online",
      status: "Limited Seats Available",
    },
    pricing: {
      basePriceInr: 499,
      currency: "INR",
    },
    expectSections: [
      {
        title: "During the live session",
        items: [
          "A short introduction to tarot and how a reading works",
          "A first look at the Major Arcana, the cards at the heart of the deck",
          "A live demonstration of a simple 3-card spread",
          "Time for your questions",
          "An overview of the full learning path, so you can decide if it's right for you",
        ],
      },
      {
        title: "The full path (optional, after the taster)",
        items: [
          "Month 1: Major Arcana & 3-card spreads, a standalone 4-week module, ₹2,499",
          "Months 2–4: optional, ₹2,499 per month",
          "Full 4-month track: ₹8,999",
        ],
      },
    ],
    whatToExpect: [
      "A short introduction to tarot and how a reading works",
      "A first look at the Major Arcana, the cards at the heart of the deck",
      "A live demonstration of a simple 3-card spread",
      "Time for your questions",
      "An overview of the full learning path, so you can decide if it's right for you",
    ],
    goodToKnow: [
      "No prior experience needed.",
      "Joining link shared after booking.",
    ],
    image: "/images/events/vandana-melwani.jpg",
    video: "/videos/events/tarot-taster-vandana-web.mp4",
    pricingBreakdown: {
      baseAmount: 499,
      gstPercentage: ENABLE_GST ? 5 : 0,
      gstAmount: ENABLE_GST ? 25 : 0,
      bookingFeeInr: BOOKING_FEE_INR,
      totalAmount: (ENABLE_GST ? 524 : 499) + BOOKING_FEE_INR,
      amountPaise: ((ENABLE_GST ? 524 : 499) + BOOKING_FEE_INR) * 100,
      currency: "INR",
    },
  },
  {
    id: "the-art-of-unwinding",
    title: "The Art of Unwinding",
    subtitle: "The Human Reset and Resonance Experience by Kuśala, with Dr Drashti Shah and Sonique Soul",
    badge: "2-Hour Reset & Sound Bath",
    guide: {
      name: "Dr Drashti Shah & Sonique Soul",
      craft: "Fascia Health & Physiotherapy · Sound Healing Resonance",
      photo: "/images/events/dr-drashti-shah.jpg",
    },
    guides: [
      {
        name: "Dr Drashti Shah",
        craft: "Fascia Health Specialist & Physiotherapist",
        photo: "/images/events/dr-drashti-shah.jpg",
      },
      {
        name: "Sonique Soul",
        craft: "Sound Healers & Gong Resonance Collective",
        photo: "/images/events/sonique-soul.jpg",
      },
    ],
    description:
      "Hours at a desk, long commutes, carrying stress in your shoulders and hips: our bodies hold on to more than we realise. Much of that tension settles deep in the pelvis and the fascia around it, quietly shaping how we stand, sit, breathe and feel.\n\nJoin Dr Drashti Shah, a fascia health specialist and physiotherapist, and the sound healers of Sonique Soul for a two-hour reset that works on two levels. First, you'll release physical tension through guided pelvic tilt work. Then you'll let your nervous system settle with a deep sound bath. You'll leave with a few simple movements to keep using at home, and the feeling of having finally switched off.",
    schedule: {
      date: "Saturday, 30th January 2027",
      isoDate: "2027-01-30",
      time: "11:00 AM – 1:00 PM",
      duration: "2 hours",
      venue: "The Quorum, Lower Parel, Mumbai",
      status: "Limited Seats Available",
    },
    pricing: {
      basePriceInr: 2500,
      currency: "INR",
    },
    expectSections: [
      {
        title: "With Dr Drashti: the body",
        items: [
          "Why tension collects in the pelvis, hips and lower back, and how fascia plays a part",
          "Guided pelvic tilt work to gently realign and release",
          "Simple posture and movement cues you can use every day",
          "Time for your questions",
        ],
      },
      {
        title: "With Sonique Soul: the resonance",
        items: [
          "A deep sound bath with gongs and other healing instruments",
          "Guided rest to let the body absorb the work and the mind quieten",
        ],
      },
    ],
    whatToExpect: [
      "Why tension collects in the pelvis, hips and lower back, and how fascia plays a part",
      "Guided pelvic tilt work to gently realign and release",
      "Simple posture and movement cues you can use every day",
      "Time for your questions",
      "A deep sound bath with gongs and other healing instruments",
      "Guided rest to let the body absorb the work and the mind quieten",
    ],
    goodToKnow: [
      "No prior experience needed.",
      "Wear comfortable clothing you can move and lie down in.",
      "Mats provided.",
    ],
    image: "/images/events/dr-drashti-shah.jpg",
    pricingBreakdown: {
      baseAmount: 2500,
      gstPercentage: ENABLE_GST ? 5 : 0,
      gstAmount: ENABLE_GST ? 125 : 0,
      bookingFeeInr: BOOKING_FEE_INR,
      totalAmount: (ENABLE_GST ? 2625 : 2500) + BOOKING_FEE_INR,
      amountPaise: ((ENABLE_GST ? 2625 : 2500) + BOOKING_FEE_INR) * 100,
      currency: "INR",
    },
  },
  {
    id: "breathe-release-return",
    title: "Breathe. Release. Return.",
    subtitle: "A guided breathwork workshop with Neelam Chheda",
    badge: "2-Hour Breathwork Workshop",
    guide: {
      name: "Neelam Chheda",
      craft: "Breathwork & Elemental Healing",
      slug: "neelam-chheda",
      photo: "/images/journal/neelam-chheda.jpg",
    },
    description:
      "Most of us carry more than we realise: tension in the body, a mind that won’t settle, emotions we never found time to feel. Breathwork gives your body a safe, simple way to let go.\n\nJoin Neelam Chheda, a breathwork guide who works with all five elements, for a 2-hour workshop. You’ll learn the technique, then be guided through a deep breathwork journey. You’ll leave feeling lighter, calmer and more connected to yourself.",
    schedule: {
      date: "Sunday, 6 December 2026",
      isoDate: "2026-12-06",
      time: "11:00 AM – 1:00 PM",
      duration: "2 hours",
      venue: "Eclipse Wellbeing – Yoga Studio, Santacruz (West), Mumbai",
      status: "The event is now over.",
    },
    pricing: {
      basePriceInr: 2500,
      currency: "INR",
    },
    whatToExpect: [
      "A short introduction to breathwork and what may come up, such as tingling, emotion, laughter or stillness.",
      "A step-by-step demonstration of the technique.",
      "A guided breathwork journey with music.",
      "Deep relaxation to bring you back gently.",
      "A short sharing circle.",
      "Two simple practices to take home: The 40 CCB breath (1 minute a round), and a daily solar plexus balance exercise (1 to 2 minutes).",
    ],
    goodToKnow: [
      "No prior experience needed.",
      "Wear comfortable clothes and bring a water bottle.",
      "Eye covers are provided.",
      "Not suitable for people who are pregnant or have epilepsy, heart conditions or recent surgery.",
      "Please message us before booking if you're unsure about suitability.",
    ],
    image: "/images/journal/neelam-chheda.jpg",
    pricingBreakdown: {
      baseAmount: 2500,
      gstPercentage: ENABLE_GST ? 5 : 0,
      gstAmount: ENABLE_GST ? 125 : 0,
      bookingFeeInr: BOOKING_FEE_INR,
      totalAmount: (ENABLE_GST ? 2625 : 2500) + BOOKING_FEE_INR,
      amountPaise: ((ENABLE_GST ? 2625 : 2500) + BOOKING_FEE_INR) * 100,
      currency: "INR",
    },
  },
];

const isEventOver = (event: StaticEvent): boolean => {
  if (/\b(over|ended|past|closed|completed)\b/i.test(event.schedule?.status || "")) {
    return true;
  }
  if (event.schedule?.isoDate) {
    const todayIst = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kolkata",
    }).format(new Date());
    return todayIst > event.schedule.isoDate;
  }
  return false;
};

const loadRazorpayScript = () =>
  new Promise<boolean>((resolve) => {
    if (window.Razorpay) return resolve(true);
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });

function EventPreviewVideo({ src, poster }: { src: string; poster?: string }) {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    el.muted = false;
    el.play().catch(() => {
      // Browser autoplay policy blocked unmuted playback; fall back to muted autoplay so video starts by default
      el.muted = true;
      el.play().catch(() => {});
    });
  }, [src]);

  return (
    <video
      ref={videoRef}
      src={src}
      poster={poster}
      autoPlay
      loop
      controls
      playsInline
      preload="auto"
      className="w-full max-h-[380px] object-contain mx-auto"
    />
  );
}

export default function EventsSection() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [events, setEvents] = useState<StaticEvent[]>(FALLBACK_EVENTS);
  const [loading, setLoading] = useState(false);
  const [bookedEventIds, setBookedEventIds] = useState<Set<string>>(new Set());
  const [ticketsByEventId, setTicketsByEventId] = useState<Record<string, number>>({});
  const [checkingBookings, setCheckingBookings] = useState(false);

  // Modal states
  const [detailsEvent, setDetailsEvent] = useState<StaticEvent | null>(null);
  const [bookingEvent, setBookingEvent] = useState<StaticEvent | null>(null);

  // Booking Form State
  const [ticketQuantity, setTicketQuantity] = useState<number>(1);
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [selectedSession, setSelectedSession] = useState("");
  const [dietaryRequirements, setDietaryRequirements] = useState("");
  const [isPaying, setIsPaying] = useState(false);

  // Success Confirmation State
  const [confirmedBooking, setConfirmedBooking] = useState<EventBooking | null>(null);

  useEffect(() => {
    listEvents()
      .then((res) => {
        if (res.events && res.events.length > 0) {
          const backendById = new Map(res.events.map((evt) => [evt.id, evt]));
          const merged = FALLBACK_EVENTS.map((fe) => backendById.get(fe.id) || fe);
          const fallbackIds = new Set(FALLBACK_EVENTS.map((fe) => fe.id));
          res.events.forEach((evt) => {
            if (!fallbackIds.has(evt.id)) {
              merged.unshift(evt);
            }
          });
          setEvents(merged);
        }
      })
      .catch((err) => {
        console.warn("Using fallback static event data:", err);
      });
  }, []);

  // Synchronize and refresh booked events from backend
  const refreshBookedEvents = useCallback(async () => {
    if (!user) {
      setBookedEventIds(new Set());
      setTicketsByEventId({});
      return new Set<string>();
    }

    try {
      setCheckingBookings(true);
      const res = await getMyEventBookings();
      const ids = new Set<string>();
      const countMap: Record<string, number> = {};
      (res.bookings || []).forEach((b) => {
        if (b.booking_status === "CONFIRMED" || b.payment_status === "SUCCESS") {
          ids.add(b.event_id);
          countMap[b.event_id] = (countMap[b.event_id] || 0) + (Number(b.ticket_quantity) || 1);
        }
      });
      setBookedEventIds(ids);
      setTicketsByEventId(countMap);
      return ids;
    } catch (err) {
      console.warn("Could not load user's event bookings:", err);
      return new Set<string>();
    } finally {
      setCheckingBookings(false);
    }
  }, [user]);

  // Fetch booked events whenever the authenticated user changes or focus returns
  useEffect(() => {
    refreshBookedEvents();

    const handleBookingUpdate = () => {
      refreshBookedEvents();
    };

    window.addEventListener("aura:event-booked", handleBookingUpdate);
    window.addEventListener("focus", handleBookingUpdate);

    return () => {
      window.removeEventListener("aura:event-booked", handleBookingUpdate);
      window.removeEventListener("focus", handleBookingUpdate);
    };
  }, [refreshBookedEvents]);

  // Handle open booking for both authenticated users and guests
  const handleOpenBooking = (event: StaticEvent) => {
    if (isEventOver(event)) {
      toast.info("The event is now over.");
      return;
    }

    setTicketQuantity(1);
    setBookingEvent(event);
    setCustomerName(user ? (profile?.full_name || user.email?.split("@")[0] || "") : "");
    setCustomerEmail(user?.email || "");
    setCustomerPhone(user ? (profile?.phone || "") : "");
    setSelectedSession(event.schedule.sessionOptions?.[0] || "");
    setDietaryRequirements("");
  };

  const handleProceedToPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookingEvent) return;

    const trimmedEmail = customerEmail.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      toast.error("Please enter a valid email address.");
      return;
    }

    const trimmedName = customerName.trim();
    const trimmedPhone = customerPhone.trim();

    const currentEvent = bookingEvent;
    setIsPaying(true);

    try {
      // 1. Ensure Razorpay script is loaded
      const scriptOk = await loadRazorpayScript();
      if (!scriptOk) {
        throw new Error("Unable to load payment portal. Please check your internet connection.");
      }

      // 2. Call backend to create Razorpay Order with multiple ticket support
      const orderRes = await createEventOrder({
        eventId: currentEvent.id,
        customerEmail: trimmedEmail,
        ...(trimmedName ? { customerName: trimmedName } : {}),
        ...(trimmedPhone ? { customerPhone: trimmedPhone } : {}),
        ticketQuantity,
        ...(selectedSession ? { sessionSlot: selectedSession } : {}),
        ...(dietaryRequirements.trim() ? { dietaryRequirements: dietaryRequirements.trim() } : {}),
      });

      // 3. Close the Radix Dialog BEFORE opening Razorpay modal.
      // This releases Radix's modal focus-trap and removes pointer-events: none from document.body,
      // allowing the user to click Cards, Netbanking, type numbers, and select options inside Razorpay!
      setBookingEvent(null);

      // 4. Open Razorpay Checkout modal
      const options = {
        key: orderRes.keyId,
        amount: orderRes.amount,
        currency: orderRes.currency || "INR",
        name: "Kuśala",
        description: `${currentEvent.title} (${ticketQuantity} Ticket${ticketQuantity > 1 ? "s" : ""})`,
        order_id: orderRes.orderId,
        prefill: {
          ...(trimmedName ? { name: trimmedName } : {}),
          email: trimmedEmail,
          ...(trimmedPhone ? { contact: trimmedPhone } : {}),
        },
        theme: {
          color: "#0d9488",
        },
        config: {
          display: {
            blocks: {
              cards: {
                name: "Cards",
                instruments: [{ method: "card" }],
              },
              netbanking: {
                name: "Netbanking",
                instruments: [{ method: "netbanking" }],
              },
              upi: {
                name: "UPI",
                instruments: [{ method: "upi" }],
              },
            },
            sequence: ["block.cards", "block.netbanking", "block.upi"],
            preferences: {
              show_default_blocks: true,
            },
          },
        },
        modal: {
          ondismiss: () => {
            setIsPaying(false);
            // Re-open booking dialog if dismissed without completing payment
            setBookingEvent(currentEvent);
          },
        },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          try {
            // 5. Verify signature on backend
            const verifyRes = await verifyEventPayment({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });

            if (verifyRes.success) {
              setConfirmedBooking(verifyRes.booking);
              // Optimistically update booked event IDs
              setBookedEventIds((prev) => new Set([...prev, currentEvent.id, verifyRes.booking?.event_id].filter(Boolean)));
              
              // Immediately refresh from backend to ensure state consistency
              await refreshBookedEvents();

              // Notify any other components listening for booking events
              window.dispatchEvent(
                new CustomEvent("aura:event-booked", {
                  detail: { eventId: currentEvent.id, booking: verifyRes.booking },
                })
              );

              toast.success("Workshop booking confirmed! Confirmation email has been sent.");
            } else {
              toast.error("Payment verification was unsuccessful. Please reach out to support.");
            }
          } catch (verErr: any) {
            console.error("Payment verification error:", verErr);
            toast.error(verErr.message || "Failed to verify payment with server.");
          } finally {
            setIsPaying(false);
          }
        },
      };

      const rzp = new window.Razorpay!(options);
      rzp.open();
    } catch (err: any) {
      console.error("Booking order error:", err);
      toast.error(err.message || "Failed to initiate payment. Please try again.");
      setIsPaying(false);
      setBookingEvent(currentEvent);
    }
  };

  return (
    <section id="events" className="py-20 lg:py-28 px-6 lg:px-12 max-w-[1500px] mx-auto">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
        <div>
          <span className="text-[11px] tracking-[0.2em] uppercase text-accent font-semibold flex items-center gap-1.5">
            <Sparkles className="size-3.5 text-accent" /> Upcoming Gatherings &amp; Workshops
          </span>
          <h2 className="font-display text-3xl md:text-5xl mt-3 text-foreground tracking-tight">
            Events &amp; Immersions
          </h2>
          <p className="text-muted-foreground text-sm md:text-base max-w-2xl mt-2 font-light">
            In-person sacred journeys, group breathwork, and transformative wellness circles curated in Mumbai’s finest sanctuaries.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {events.map((event) => {
          const breakdown = event.pricingBreakdown || {
            baseAmount: 2500,
            gstPercentage: ENABLE_GST ? 5 : 0,
            gstAmount: ENABLE_GST ? 125 : 0,
            totalAmount: ENABLE_GST ? 2625 : 2500,
          };
          const isBooked = bookedEventIds.has(event.id);
          const isOver = isEventOver(event);

          return (
            <article
              key={event.id}
              className="lg:col-span-12 rounded-[2.5rem] border border-border bg-card overflow-hidden shadow-soft hover:shadow-hover transition-all duration-300 flex flex-col lg:flex-row"
            >
              {/* Event Image & Guide Badge */}
              <div className="lg:w-5/12 relative min-h-[320px] lg:min-h-full bg-secondary/30 overflow-hidden">
                <img
                  src={event.image || "/images/journal/neelam-chheda.jpg"}
                  alt={event.title}
                  className="w-full h-full object-cover object-top transform hover:scale-105 transition-transform duration-700"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />

                <div className="absolute bottom-6 left-6 right-6 text-white space-y-2">
                  {event.guides && event.guides.length > 1 && (
                    <div className="flex items-center -space-x-2.5">
                      {event.guides.map((g) => (
                        <img
                          key={g.name}
                          src={g.photo}
                          alt={g.name}
                          className="size-12 rounded-full object-cover object-top border-2 border-white/90 bg-white shadow-md"
                        />
                      ))}
                    </div>
                  )}
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-black/40 backdrop-blur-md border border-white/20 text-xs font-medium text-white/90">
                    <Sparkles className="size-3 text-accent shrink-0" />
                    <span>{event.guides && event.guides.length > 1 ? `Guides: ${event.guide.name}` : `Guide: ${event.guide.name}`}</span>
                  </div>
                  <p className="text-xs text-white/80 font-light">{event.guide.craft}</p>
                </div>

                <div className="absolute top-6 left-6">
                  {isOver ? (
                    <Badge className="bg-zinc-900/85 text-white backdrop-blur-md border border-white/15 text-[11px] tracking-wide font-semibold px-3.5 py-1 rounded-full shadow-sm">
                      The event is now over.
                    </Badge>
                  ) : isBooked ? (
                    <Badge className="bg-emerald-600/90 text-white backdrop-blur-md border border-white/20 text-[11px] uppercase tracking-wider font-semibold px-3 py-1 rounded-full flex items-center gap-1 shadow-sm">
                      <CheckCircle2 className="size-3 text-white" /> Booked
                    </Badge>
                  ) : (
                    <Badge className="bg-primary/95 text-primary-foreground backdrop-blur-md border-0 text-[11px] uppercase tracking-wider font-semibold px-3 py-1 rounded-full">
                      {event.schedule.status}
                    </Badge>
                  )}
                </div>
              </div>

              {/* Event Details Content */}
              <div className="lg:w-7/12 p-8 lg:p-12 flex flex-col justify-between space-y-8">
                <div className="space-y-4">
                  <div>
                    <h3 className="font-display text-3xl lg:text-4xl text-foreground tracking-tight">
                      {event.title}
                    </h3>
                    <p className="text-accent text-sm md:text-base font-medium mt-1">
                      {event.subtitle}
                    </p>
                  </div>

                  <p className="text-sm md:text-base text-muted-foreground leading-relaxed line-clamp-3">
                    {event.description.split("\n\n")[0]}
                  </p>

                  {/* Schedule & Location Pills */}
                  <div className="grid sm:grid-cols-2 gap-3.5 pt-2">
                    <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-secondary/50 border border-border/60">
                      <Calendar className="size-4 text-accent shrink-0 mt-0.5" />
                      <div>
                        <span className="text-[10px] uppercase tracking-wider text-muted-foreground block font-medium">Date &amp; Time</span>
                        <span className="text-xs md:text-sm font-semibold text-foreground">
                          {event.schedule.date}
                        </span>
                        <div className="text-[11px] text-muted-foreground flex items-center gap-1 mt-0.5">
                          <Clock className="size-3" /> {event.schedule.time}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-secondary/50 border border-border/60">
                      <MapPin className="size-4 text-accent shrink-0 mt-0.5" />
                      <div>
                        <span className="text-[10px] uppercase tracking-wider text-muted-foreground block font-medium">Sanctuary Venue</span>
                        <span className="text-xs md:text-sm font-semibold text-foreground line-clamp-2">
                          {event.schedule.venue}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Pricing & CTA Controls */}
                <div className="pt-6 border-t border-border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
                  <div>
                    <span className="text-[10px] uppercase tracking-wider text-muted-foreground block font-medium">
                      {ENABLE_GST && breakdown.gstPercentage > 0
                        ? `Event Price (${breakdown.gstPercentage}% GST Included)`
                        : "Event Price"}
                    </span>
                    <div className="flex items-baseline gap-2 mt-0.5">
                      <span className="font-display text-3xl font-medium text-foreground">
                        ₹{((ENABLE_GST ? breakdown.baseAmount + breakdown.gstAmount : breakdown.baseAmount)).toLocaleString("en-IN")}
                      </span>
                      {ENABLE_GST && breakdown.gstAmount > 0 && (
                        <span className="text-xs text-muted-foreground line-through">
                          ₹{breakdown.baseAmount.toLocaleString("en-IN")}
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] text-muted-foreground block mt-0.5">
                      {ENABLE_GST && breakdown.gstAmount > 0
                        ? `₹${breakdown.baseAmount.toLocaleString("en-IN")} + ₹${breakdown.gstAmount} GST + ₹${breakdown.bookingFeeInr ?? BOOKING_FEE_INR} booking fee`
                        : `+ ₹${breakdown.bookingFeeInr ?? BOOKING_FEE_INR} booking fee per booking`}
                    </span>
                    {isBooked && (
                      <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                        <CheckCircle2 className="size-3.5 text-emerald-600 shrink-0" />
                        <span>
                          You’re attending this workshop · Booked
                          {ticketsByEventId[event.id] ? ` (${ticketsByEventId[event.id]} ticket${ticketsByEventId[event.id] > 1 ? "s" : ""})` : ""}
                        </span>
                        {!isOver && (
                          <>
                            <span className="text-muted-foreground font-normal">·</span>
                            <button
                              type="button"
                              onClick={() => handleOpenBooking(event)}
                              className="underline text-accent hover:text-accent/80 font-medium cursor-pointer"
                            >
                              + Add more tickets
                            </button>
                          </>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
                    <Button
                      variant="outline"
                      onClick={() => setDetailsEvent(event)}
                      className="rounded-full h-12 px-5 text-xs font-medium border-border/80 hover:bg-secondary flex-1 sm:flex-none"
                    >
                      View Details
                    </Button>
                    {isOver ? (
                      <span className="inline-flex items-center justify-center rounded-full h-12 px-5 text-xs font-medium bg-muted text-muted-foreground border border-border flex-1 sm:flex-none">
                        The event is now over.
                      </span>
                    ) : isBooked ? (
                      <div className="flex items-center gap-2 flex-1 sm:flex-none">
                        <Button
                          disabled
                          className="rounded-full h-12 px-5 text-xs font-semibold bg-emerald-600/15 border border-emerald-600/30 text-emerald-800 dark:text-emerald-400 cursor-default flex-1 sm:flex-none shadow-none"
                        >
                          <CheckCircle2 className="size-4 mr-1.5 text-emerald-600" /> Booked
                        </Button>
                        <Button
                          onClick={() => handleOpenBooking(event)}
                          className="rounded-full h-12 px-5 text-xs font-semibold bg-primary text-primary-foreground hover:bg-primary/90 flex-1 sm:flex-none shadow-sm"
                        >
                          + Add More
                        </Button>
                      </div>
                    ) : (
                      <Button
                        onClick={() => handleOpenBooking(event)}
                        className="rounded-full h-12 px-7 text-xs font-semibold bg-primary text-primary-foreground hover:bg-primary/90 flex-1 sm:flex-none shadow-sm"
                      >
                        Book Now <ArrowRight className="size-3.5 ml-1.5" />
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* ─── 1. View Details Modal ────────────────────────────────────────── */}
      <Dialog open={!!detailsEvent} onOpenChange={(open) => !open && setDetailsEvent(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto p-7 md:p-9 rounded-[2.5rem]">
          {detailsEvent && (
            <div className="space-y-6">
              <DialogHeader>
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-accent/10 text-accent text-xs font-semibold w-fit mb-2">
                  <Sparkles className="size-3.5" /> {detailsEvent.badge || detailsEvent.schedule.duration || "Wellness Workshop"}
                </div>
                <DialogTitle className="font-display text-2xl md:text-3xl">
                  {detailsEvent.title}
                </DialogTitle>
                <DialogDescription className="text-sm font-medium text-foreground/80 mt-1">
                  {detailsEvent.subtitle}
                </DialogDescription>
              </DialogHeader>

              {/* Hosts strip when multiple hosts exist */}
              {detailsEvent.guides && detailsEvent.guides.length > 0 && (
                <div className="grid sm:grid-cols-2 gap-3">
                  {detailsEvent.guides.map((g) => (
                    <div
                      key={g.name}
                      className="flex items-center gap-3 p-3 rounded-2xl bg-secondary/40 border border-border/60"
                    >
                      {g.photo && (
                        <img
                          src={g.photo}
                          alt={g.name}
                          className="size-12 rounded-full object-cover object-top border border-border bg-white shrink-0"
                        />
                      )}
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-foreground truncate">{g.name}</p>
                        <p className="text-[11px] text-muted-foreground leading-snug">{g.craft}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Schedule Info Box */}
              <div className="p-4 rounded-2xl bg-secondary/50 border border-border/70 space-y-2 text-xs md:text-sm">
                <div className="flex items-center gap-2 text-foreground font-medium">
                  <Calendar className="size-4 text-accent" />
                  <span>{detailsEvent.schedule.date} · {detailsEvent.schedule.time}</span>
                </div>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <MapPin className="size-4 text-accent" />
                  <span>{detailsEvent.schedule.venue}</span>
                </div>
              </div>

              {/* Video Preview (when available) */}
              {detailsEvent.video && (
                <div className="space-y-2">
                  <h4 className="text-xs uppercase tracking-wider font-semibold text-muted-foreground">Workshop Preview</h4>
                  <div className="rounded-2xl overflow-hidden border border-border/80 bg-black/95 shadow-soft">
                    <EventPreviewVideo src={detailsEvent.video} poster={detailsEvent.image} />
                  </div>
                </div>
              )}

              {/* Description */}
              <div className="space-y-3">
                <h4 className="text-xs uppercase tracking-wider font-semibold text-muted-foreground">About the Experience</h4>
                <p className="text-sm text-foreground/90 leading-relaxed whitespace-pre-line">
                  {detailsEvent.description}
                </p>
              </div>

              {/* What to Expect */}
              <div className="space-y-4">
                <h4 className="text-xs uppercase tracking-wider font-semibold text-muted-foreground">What to Expect</h4>
                {detailsEvent.expectSections && detailsEvent.expectSections.length > 0 ? (
                  <div className="space-y-4">
                    {detailsEvent.expectSections.map((section) => (
                      <div key={section.title} className="space-y-2">
                        <h5 className="text-sm font-semibold text-foreground">{section.title}</h5>
                        <ul className="space-y-2 text-sm text-foreground/80">
                          {section.items.map((item, idx) => (
                            <li key={idx} className="flex items-start gap-2.5">
                              <CheckCircle2 className="size-4 text-emerald-600 shrink-0 mt-0.5" />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                ) : (
                  <ul className="space-y-2 text-sm text-foreground/80">
                    {detailsEvent.whatToExpect.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2.5">
                        <CheckCircle2 className="size-4 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Good to Know */}
              <div className="space-y-3 p-4 rounded-2xl bg-amber-500/5 border border-amber-500/20">
                <h4 className="text-xs uppercase tracking-wider font-semibold text-amber-900 flex items-center gap-1.5">
                  <AlertCircle className="size-4 text-amber-600" /> Good to Know &amp; Guidelines
                </h4>
                <ul className="space-y-1.5 text-xs text-amber-950/90 leading-relaxed">
                  {detailsEvent.goodToKnow.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="text-amber-600 font-bold">•</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Pricing Breakdown Card */}
              <div className="p-4 rounded-2xl bg-muted/40 border border-border/80">
                <h4 className="text-xs uppercase tracking-wider font-semibold text-muted-foreground mb-2.5">
                  {ENABLE_GST ? "Pricing & Tax Breakdown" : "Pricing Summary"}
                </h4>
                <div className="space-y-1.5 text-xs text-foreground/90">
                  <div className="flex justify-between">
                    <span>Event Price (per ticket):</span>
                    <span>₹{detailsEvent.pricingBreakdown?.baseAmount?.toLocaleString("en-IN") || "2,500"}</span>
                  </div>
                  {ENABLE_GST && (detailsEvent.pricingBreakdown?.gstAmount || 0) > 0 && (
                    <div className="flex justify-between">
                      <span>GST ({detailsEvent.pricingBreakdown?.gstPercentage || 5}%):</span>
                      <span>₹{detailsEvent.pricingBreakdown?.gstAmount?.toLocaleString("en-IN") || "125"}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span>Booking Fee (Non-refundable):</span>
                    <span>₹{(detailsEvent.pricingBreakdown?.bookingFeeInr ?? BOOKING_FEE_INR).toLocaleString("en-IN")}</span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-border font-bold text-sm text-foreground">
                    <span>Total Payable:</span>
                    <span className="text-accent">
                      ₹{(
                        detailsEvent.pricingBreakdown?.totalAmount ??
                        ((detailsEvent.pricingBreakdown?.baseAmount ?? 2500) +
                          (ENABLE_GST ? (detailsEvent.pricingBreakdown?.gstAmount ?? 0) : 0) +
                          (detailsEvent.pricingBreakdown?.bookingFeeInr ?? BOOKING_FEE_INR))
                      ).toLocaleString("en-IN")}
                    </span>
                  </div>
                </div>
              </div>

              <DialogFooter className="pt-2 flex flex-col sm:flex-row sm:items-center gap-3">
                <Button
                  variant="outline"
                  onClick={() => setDetailsEvent(null)}
                  className="rounded-full h-11"
                >
                  Close
                </Button>
                {isEventOver(detailsEvent) ? (
                  <span className="inline-flex items-center justify-center rounded-full h-11 px-5 text-xs font-medium bg-muted text-muted-foreground border border-border w-full sm:w-auto">
                    The event is now over.
                  </span>
                ) : bookedEventIds.has(detailsEvent.id) ? (
                  <div className="flex items-center gap-2 w-full sm:w-auto">
                    <Button
                      disabled
                      className="rounded-full h-11 px-5 bg-emerald-600/15 border border-emerald-600/30 text-emerald-800 dark:text-emerald-400 cursor-default flex-1 sm:flex-none"
                    >
                      <CheckCircle2 className="size-4 mr-1.5 text-emerald-600" /> Booked
                    </Button>
                    <Button
                      onClick={() => {
                        const evt = detailsEvent;
                        setDetailsEvent(null);
                        handleOpenBooking(evt);
                      }}
                      className="rounded-full h-11 px-5 bg-primary text-primary-foreground hover:bg-primary/90 flex-1 sm:flex-none"
                    >
                      + Add More Tickets
                    </Button>
                  </div>
                ) : (
                  <Button
                    onClick={() => {
                      const evt = detailsEvent;
                      setDetailsEvent(null);
                      handleOpenBooking(evt);
                    }}
                    className="rounded-full h-11 px-7 bg-primary text-primary-foreground hover:bg-primary/90"
                  >
                    Book Seat for ₹{(
                      detailsEvent.pricingBreakdown?.totalAmount ??
                      ((detailsEvent.pricingBreakdown?.baseAmount ?? 2500) +
                        (ENABLE_GST ? (detailsEvent.pricingBreakdown?.gstAmount ?? 0) : 0) +
                        (detailsEvent.pricingBreakdown?.bookingFeeInr ?? BOOKING_FEE_INR))
                    ).toLocaleString("en-IN")}
                  </Button>
                )}
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* ─── 2. Book Now Checkout Modal ────────────────────────────────────── */}
      <Dialog open={!!bookingEvent} onOpenChange={(open) => !isPaying && !open && setBookingEvent(null)}>
        <DialogContent className="max-w-lg p-7 rounded-[2.5rem]">
          {bookingEvent && (() => {
            const unitPrice = bookingEvent.pricing?.basePriceInr || 2500;
            const subtotal = unitPrice * ticketQuantity;
            const gstRate = ENABLE_GST ? 5 : 0;
            const gstAmount = ENABLE_GST ? Math.round(subtotal * 0.05) : 0;
            const bookingFeeInr = bookingEvent.pricingBreakdown?.bookingFeeInr ?? BOOKING_FEE_INR;
            const totalPayable = subtotal + gstAmount + bookingFeeInr;

            return (
              <form onSubmit={handleProceedToPayment} className="space-y-5">
                <DialogHeader>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] uppercase tracking-wider text-accent font-semibold">
                      Secure Workshop Registration
                    </span>
                    {!user && (
                      <Link
                        to={`/auth?view=signin&redirect=${encodeURIComponent(`${location.pathname}${location.search}${location.hash || "#events"}`)}`}
                        className="text-[11px] text-primary hover:underline font-medium"
                      >
                        Already have an account? Sign in
                      </Link>
                    )}
                  </div>
                  <DialogTitle className="font-display text-2xl">
                    {bookingEvent.title}
                  </DialogTitle>
                  <DialogDescription className="text-xs text-muted-foreground">
                    {bookingEvent.schedule.date} · {selectedSession || bookingEvent.schedule.time}
                  </DialogDescription>
                </DialogHeader>

                {!user && (
                  <p className="text-[11px] text-muted-foreground rounded-2xl bg-secondary/40 px-3.5 py-2.5 border border-border/60">
                    Booking as a guest — only your email address is required. We’ll send your workshop confirmation there, no password needed.
                  </p>
                )}

                {/* Session Time Picker when an event offers multiple slots */}
                {bookingEvent.schedule.sessionOptions && bookingEvent.schedule.sessionOptions.length > 0 && (
                  <div className="p-4 rounded-2xl bg-secondary/40 border border-border/80 space-y-2.5">
                    <Label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                      <Clock className="size-3.5 text-accent" /> Choose Your Session
                    </Label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {bookingEvent.schedule.sessionOptions.map((slot) => {
                        const active = selectedSession === slot;
                        return (
                          <button
                            key={slot}
                            type="button"
                            disabled={isPaying}
                            onClick={() => setSelectedSession(slot)}
                            className={`rounded-xl px-3.5 py-2.5 text-xs font-medium border text-left transition-all cursor-pointer ${
                              active
                                ? "border-accent bg-accent/10 text-accent shadow-xs"
                                : "border-border bg-card text-foreground hover:border-accent/50"
                            }`}
                          >
                            {slot}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Existing Booking Notice */}
                {bookedEventIds.has(bookingEvent.id) && (
                  <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-900 dark:text-emerald-300 flex items-center gap-2">
                    <CheckCircle2 className="size-4 text-emerald-600 shrink-0" />
                    <span>
                      You have an existing booking for this workshop. Select additional tickets below to add more seats.
                    </span>
                  </div>
                )}

                {/* Ticket Quantity Stepper */}
                <div className="p-4 rounded-2xl bg-secondary/40 border border-border/80">
                  <div className="flex items-center justify-between">
                    <div>
                      <Label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                        <Ticket className="size-3.5 text-accent" /> Number of Tickets
                      </Label>
                      <span className="text-[11px] text-muted-foreground block mt-0.5">
                        ₹{unitPrice.toLocaleString("en-IN")} per ticket
                      </span>
                    </div>

                    <div className="flex items-center gap-2 bg-card border border-border rounded-full p-1 shadow-sm">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        disabled={isPaying || ticketQuantity <= 1}
                        onClick={() => setTicketQuantity((q) => Math.max(1, q - 1))}
                        className="size-8 rounded-full hover:bg-secondary"
                        aria-label="Decrease tickets"
                      >
                        <Minus className="size-3.5" />
                      </Button>

                      <span className="w-8 text-center font-display font-semibold text-sm text-foreground">
                        {ticketQuantity}
                      </span>

                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        disabled={isPaying || ticketQuantity >= 10}
                        onClick={() => setTicketQuantity((q) => Math.min(10, q + 1))}
                        className="size-8 rounded-full hover:bg-secondary"
                        aria-label="Increase tickets"
                      >
                        <Plus className="size-3.5" />
                      </Button>
                    </div>
                  </div>
                </div>

                {/* Contact Information Fields */}
                <div className="space-y-3.5">
                  <div className="space-y-1.5">
                    <Label htmlFor="evt_email" className="text-xs font-medium flex items-center gap-1.5">
                      <Mail className="size-3.5 text-accent" /> Email Address {!user && <span className="text-destructive">*</span>}
                    </Label>
                    <Input
                      id="evt_email"
                      type="email"
                      required
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      placeholder="name@example.com"
                      className="rounded-2xl h-11 text-xs"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="evt_name" className="text-xs font-medium flex items-center gap-1.5">
                      <User className="size-3.5 text-accent" /> Full Name {!user && <span className="text-muted-foreground font-normal">(Optional)</span>}
                    </Label>
                    <Input
                      id="evt_name"
                      required={Boolean(user)}
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="e.g. Neelam Dave"
                      className="rounded-2xl h-11 text-xs"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="evt_phone" className="text-xs font-medium flex items-center gap-1.5">
                      <Phone className="size-3.5 text-accent" /> Phone Number {!user && <span className="text-muted-foreground font-normal">(Optional)</span>}
                    </Label>
                    <Input
                      id="evt_phone"
                      required={Boolean(user)}
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="e.g. +91 9876543210"
                      className="rounded-2xl h-11 text-xs"
                    />
                  </div>

                  {bookingEvent.goodToKnow.some((item) => /dietary/i.test(item)) && (
                    <div className="space-y-1.5">
                      <Label htmlFor="evt_dietary" className="text-xs font-medium text-muted-foreground">
                        Dietary Requirements / Notes (Optional)
                      </Label>
                      <Input
                        id="evt_dietary"
                        value={dietaryRequirements}
                        onChange={(e) => setDietaryRequirements(e.target.value)}
                        placeholder="e.g. Allergies, vegan, gluten-free, or special notes"
                        className="rounded-2xl h-11 text-xs"
                      />
                    </div>
                  )}
                </div>

                {/* Exact Pricing Breakdown */}
                <div className="rounded-2xl bg-secondary/50 p-4 border border-border/80 space-y-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground block">
                    {ENABLE_GST ? "Pricing Breakdown" : "Pricing Summary"}
                  </span>
                  <div className="space-y-1.5 text-xs">
                    <div className="flex justify-between text-muted-foreground">
                      <span>Tickets ({ticketQuantity} × ₹{unitPrice.toLocaleString("en-IN")}):</span>
                      <span>₹{subtotal.toLocaleString("en-IN")}</span>
                    </div>
                    {ENABLE_GST && gstAmount > 0 && (
                      <div className="flex justify-between text-muted-foreground">
                        <span>GST ({gstRate}%):</span>
                        <span>₹{gstAmount.toLocaleString("en-IN")}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-muted-foreground">
                      <span>Booking Fee (Non-refundable):</span>
                      <span>₹{bookingFeeInr.toLocaleString("en-IN")}</span>
                    </div>
                    <div className="flex justify-between pt-2 border-t border-border font-bold text-sm text-foreground">
                      <span>Total Payable:</span>
                      <span className="text-emerald-700 font-display text-base">
                        ₹{totalPayable.toLocaleString("en-IN")}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                  <ShieldCheck className="size-4 text-emerald-600 shrink-0" />
                  <span>Encrypted 256-bit checkout powered by Razorpay. Official ticket sent via email.</span>
                </div>

                <DialogFooter className="pt-2 flex flex-col sm:flex-row gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={isPaying}
                    onClick={() => setBookingEvent(null)}
                    className="rounded-full h-11 text-xs"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={isPaying}
                    className="rounded-full h-11 px-6 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm flex-1"
                  >
                    {isPaying ? (
                      <>
                        <Loader2 className="size-3.5 mr-2 animate-spin" /> Processing Payment…
                      </>
                    ) : (
                      `Proceed to Pay ₹${totalPayable.toLocaleString("en-IN")}`
                    )}
                  </Button>
                </DialogFooter>
              </form>
            );
          })()}
        </DialogContent>
      </Dialog>

      {/* ─── 3. Booking Confirmed Ticket Modal ────────────────────────────── */}
      <Dialog
        open={!!confirmedBooking}
        onOpenChange={(open) => {
          if (!open) {
            setConfirmedBooking(null);
            refreshBookedEvents();
          }
        }}
      >
        <DialogContent className="max-w-lg p-7 md:p-8 rounded-[2.5rem]">
          {confirmedBooking && (
            <div className="space-y-6 text-center">
              <div className="size-16 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle2 className="size-8" />
              </div>

              <div>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-600 block">
                  Registration Confirmed
                </span>
                <DialogTitle className="font-display text-2xl md:text-3xl mt-1">
                  You’re Going to {confirmedBooking.event_name}!
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground mt-2">
                  A confirmation receipt and workshop instructions have been emailed to{" "}
                  <strong>{confirmedBooking.customer_email}</strong>.
                </DialogDescription>
              </div>

              <div className="rounded-2xl border border-border bg-card p-5 text-left space-y-3 shadow-soft">
                <div className="flex items-center gap-2 text-xs font-semibold text-accent uppercase tracking-wider border-b border-border pb-2.5">
                  <Ticket className="size-4" /> Admission Ticket Details
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="text-muted-foreground block text-[10px] uppercase">Attendee</span>
                    <span className="font-medium text-foreground">{confirmedBooking.customer_name}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block text-[10px] uppercase">Tickets</span>
                    <span className="font-semibold text-foreground">
                      {confirmedBooking.ticket_quantity || 1} Ticket{(confirmedBooking.ticket_quantity || 1) > 1 ? "s" : ""}
                    </span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block text-[10px] uppercase">Total Paid</span>
                    <span className="font-semibold text-emerald-700">₹{confirmedBooking.total_amount?.toLocaleString("en-IN")}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block text-[10px] uppercase">Booking Status</span>
                    <Badge variant="outline" className="border-emerald-500/30 bg-emerald-500/10 text-emerald-700 text-[10px]">
                      {confirmedBooking.booking_status}
                    </Badge>
                  </div>
                  {confirmedBooking.session_slot && (
                    <div className="col-span-2">
                      <span className="text-muted-foreground block text-[10px] uppercase">Selected Session</span>
                      <span className="font-medium text-foreground">{confirmedBooking.session_slot}</span>
                    </div>
                  )}
                  <div className="col-span-2">
                    <span className="text-muted-foreground block text-[10px] uppercase">Payment Ref</span>
                    <span className="font-mono text-[10px] text-muted-foreground truncate block">
                      {confirmedBooking.razorpay_payment_id || confirmedBooking.razorpay_order_id}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <Link
                  to={
                    user
                      ? "/account"
                      : `/guest-login?email=${encodeURIComponent(confirmedBooking.customer_email || customerEmail.trim())}`
                  }
                  className="flex-1"
                >
                  <Button variant="outline" className="rounded-full h-11 text-xs w-full">
                    {user ? "View in My Sessions" : "View Booking via Guest Login"}
                  </Button>
                </Link>
                <Button
                  onClick={() => {
                    setConfirmedBooking(null);
                    refreshBookedEvents();
                  }}
                  className="rounded-full h-11 text-xs px-6 bg-primary text-primary-foreground hover:bg-primary/90 flex-1"
                >
                  Done
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}

