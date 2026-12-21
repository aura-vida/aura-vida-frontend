import { useEffect, useMemo, useState } from "react";
import { useSearchParams, Link, useNavigate } from "react-router-dom";
import Nav from "@/components/aura/Nav";
import Footer from "@/components/aura/Footer";
import Practitioners from "@/components/aura/Practitioners";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  Home,
  Video,
  MapPin,
  Search,
  Star,
  User,
  Users,
  Minus,
  Plus,
  Calendar as CalendarIcon,
  Clock,
  ShieldCheck,
  ArrowLeft,
  CheckCircle2,
  Sparkles,
  Tag,
  X,
  Building2,
  ExternalLink,
  Loader2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { toast as toastSonner } from "sonner";
import { listPractitioners, getPractitioner, getPractitionerServices, type Practitioner } from "@/lib/practitionersApi";
import type { Service } from "@/lib/servicesApi";
import { getAvailableSlots } from "@/lib/appointmentsApi";
import { startCheckout } from "@/lib/razorpay";
import { validateCoupon } from "@/lib/couponsApi";
import {
  MAX_GROUP_SIZE,
  BOOKING_FEE_INR,
  formatINR,
  groupTotal,
  sessionTax,
  calculateSessionSubtotal,
  calculateSpaceFee,
  identifySpaceCategory,
  getSpacePricingInfo,
  ENABLE_GST,
  SESSION_TAX_RATE,
} from "@/lib/pricing";
import {
  fetchPractitionerRatingSummary,
  getRatingDisplayInfo,
  type PractitionerRatingSummary,
} from "@/lib/reviewsApi";
import { getPublicSpacesByPin, type PartnerSpace } from "@/lib/locationApi";
import { parseSpaceSchedule } from "@/lib/spacesApi";
import AuraBookingCalendar from "@/components/aura/AuraBookingCalendar";

type Location = "studio" | "online" | "centre" | "host";




const getTomorrowDate = () => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().split("T")[0];
};

const getTodayDate = () => new Date().toISOString().split("T")[0];

const locationOptions: { id: Location; icon: any; title: string; body: string }[] = [
  { id: "studio", icon: Building2, title: "At their studio", body: "Practitioner's own private studio." },
  { id: "online", icon: Video, title: "Online session", body: "Join from anywhere via private video." },
  { id: "centre", icon: MapPin, title: "A partner space near me", body: "Book a session at a vetted partner space." },
  { id: "host", icon: Home, title: "I'll host at home", body: "A vetted practitioner travels to your space." },
];

const Book = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const practitionerSlug = searchParams.get("practitioner") || "";
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user, profile, loading: authLoading } = useAuth();

  // If user is logged in as a practitioner, redirect them to their portal
  useEffect(() => {
    if ((profile?.role || "").toLowerCase() === "practitioner") {
      toast({
        title: "Practitioner Portal",
        description: "You are signed in as a practitioner. Redirecting to your practitioner portal.",
      });
      navigate("/practitioner", { replace: true });
    }
  }, [profile?.role, navigate, toast]);

  // Logged-out visitors can now complete checkout directly as guests with email only.

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [practitionerSlug]);

  // Data fetching states
  const [practitioners, setPractitioners] = useState<Practitioner[]>([]);
  const [selectedPractitioner, setSelectedPractitioner] = useState<Practitioner | null>(null);
  const [loadingPractitioner, setLoadingPractitioner] = useState<boolean>(Boolean(practitionerSlug));
  const [practitionerRatingSummary, setPractitionerRatingSummary] = useState<PractitionerRatingSummary | null>(null);
  const [showGuideReviews, setShowGuideReviews] = useState(false);
  const [services, setServices] = useState<Service[]>([]);

  // Form selections
  const [selectedServiceId, setSelectedServiceId] = useState<string>("");
  const [isGroup, setIsGroup] = useState(false);
  const [guests, setGuests] = useState<{ name: string, email: string }[]>([{ name: "", email: "" }]);
  const [location, setLocation] = useState<Location>("centre");
  const [pin, setPin] = useState("");
  const [searched, setSearched] = useState(false);
  const [selectedCentre, setSelectedCentre] = useState("");
  const [spaceDetailsTarget, setSpaceDetailsTarget] = useState<PartnerSpace | null>(null);
  const [suggestedPlaces, setSuggestedPlaces] = useState<PartnerSpace[]>([]);
  const [loadingPlaces, setLoadingPlaces] = useState(false);
  const [hostAddress, setHostAddress] = useState("");

  // Date and Time
  const [selectedDate, setSelectedDate] = useState<string>(getTomorrowDate());
  const [selectedTime, setSelectedTime] = useState<string>("10:00");
  const [availableSlots, setAvailableSlots] = useState<string[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);

  // User contact
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [paying, setPaying] = useState(false);
  const [bookingSuccessData, setBookingSuccessData] = useState<{
    practitionerName: string;
    serviceName: string;
    date: string;
    time: string;
    location: string;
    amount: number;
  } | null>(null);

  // Coupon
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discountPercent: number } | null>(null);
  const [couponError, setCouponError] = useState("");
  const [validatingCoupon, setValidatingCoupon] = useState(false);

  // Load practitioners
  useEffect(() => {
    if (practitionerSlug) {
      setLoadingPractitioner(true);
      getPractitioner(practitionerSlug)
        .then((res) => {
          setSelectedPractitioner(res.practitioner || null);
        })
        .catch((err) => {
          console.error("Failed to load practitioner by slug:", err);
          setSelectedPractitioner(null);
        })
        .finally(() => setLoadingPractitioner(false));
    } else {
      setSelectedPractitioner(null);
      setLoadingPractitioner(false);
    }

    listPractitioners({ limit: 100 })
      .then((data) => {
        setPractitioners(data.practitioners || []);
      })
      .catch((err) => console.error("Failed to load practitioners list:", err));
  }, [practitionerSlug]);

  // Load practitioner rating & review summary dynamically
  useEffect(() => {
    setShowGuideReviews(false);
    if (!selectedPractitioner?.id) {
      setPractitionerRatingSummary(null);
      return;
    }
    let cancelled = false;
    const loadSummary = () => {
      fetchPractitionerRatingSummary(selectedPractitioner.id!, selectedPractitioner.rating)
        .then((summary) => {
          if (!cancelled) setPractitionerRatingSummary(summary);
        });
    };
    loadSummary();
    const handleReviewSubmitted = (e: Event) => {
      const detail = (e as CustomEvent<{ practitionerId?: string }>).detail;
      if (!detail?.practitionerId || detail.practitionerId === selectedPractitioner.id) {
        loadSummary();
      }
    };
    window.addEventListener("aura:review-submitted", handleReviewSubmitted);
    return () => {
      cancelled = true;
      window.removeEventListener("aura:review-submitted", handleReviewSubmitted);
    };
  }, [selectedPractitioner?.id, selectedPractitioner?.rating]);

  // Load services this practitioner offers (resets selection on practitioner change)
  useEffect(() => {
    setSelectedServiceId("");
    if (!selectedPractitioner?.slug) {
      setServices([]);
      return;
    }
    getPractitionerServices(selectedPractitioner.slug)
      .then((res) => {
        const sList = res.services || [];
        if (sList.length === 0 && selectedPractitioner) {
          // Fallback service so booking is never blocked even if practitioner hasn't created custom services yet
          const fallbackService: Service = {
            id: `default-${selectedPractitioner.id || selectedPractitioner.slug}`,
            practitioner_id: selectedPractitioner.id || "",
            name: `${selectedPractitioner.craft || "1:1 Holistic"} Session`,
            description: `Private 1-on-1 session with ${selectedPractitioner.name}`,
            duration_min: 60,
            price_inr: selectedPractitioner.price_inr || 1500,
            category: selectedPractitioner.craft || "Holistic Healing",
            image_url: selectedPractitioner.image_url || null,
            is_active: true,
          };
          setServices([fallbackService]);
          setSelectedServiceId(fallbackService.id);
        } else {
          setServices(sList);
        }
      })
      .catch((err) => {
        console.error("Failed to load practitioner services:", err);
        setServices([]);
      });
  }, [selectedPractitioner?.slug]);

  // Set default service
  useEffect(() => {
    if (services.length > 0 && !selectedServiceId) {
      const firstActive = services.find((s) => s.is_active !== false) || services[0];
      if (firstActive) setSelectedServiceId(firstActive.id);
    }
  }, [services, selectedServiceId]);

  // Autofill user profile
  useEffect(() => {
    if (profile?.full_name && !name) setName(profile.full_name);
    if (user?.email && !email) setEmail(user.email);
    if (profile?.phone && !phone) setPhone(profile.phone);
  }, [profile, user]);

  // Selected partner space & schedule (when in centre mode)
  const selectedSpace = useMemo(() => {
    if (location !== "centre" || !selectedCentre) return null;
    return suggestedPlaces.find((p) => p.space_name === selectedCentre) || null;
  }, [location, selectedCentre, suggestedPlaces]);

  const selectedSpaceSchedule = useMemo(() => {
    if (!selectedSpace?.availability) return null;
    return parseSpaceSchedule(selectedSpace.availability);
  }, [selectedSpace]);

  // Auto-adjust selectedDate if currently selected date is out of range for the chosen sanctuary
  useEffect(() => {
    if (!selectedSpaceSchedule) return;
    const today = new Date().toISOString().split("T")[0];
    const { available_from, available_to } = selectedSpaceSchedule;

    // If dates are blank or invalid/past, treat as ongoing availability — no restriction
    if (!available_from && !available_to) return;
    if (available_to && available_to < today) return;

    let targetDate = selectedDate;
    if (available_from && targetDate < available_from) {
      targetDate = available_from >= today ? available_from : today;
    }
    if (available_to && targetDate > available_to) {
      if (available_from && available_from <= available_to && available_from >= today) {
        targetDate = available_from;
      } else if (today <= available_to) {
        targetDate = today;
      }
    }

    if (targetDate && targetDate !== selectedDate) {
      setSelectedDate(targetDate);
    }
  }, [selectedSpaceSchedule]);

  // Fetch slots whenever practitioner, date, service, or partner space changes
  useEffect(() => {
    const slug = selectedPractitioner?.slug;
    if (!slug || !selectedDate) return;

    const selectedSpaceId = selectedSpace?.id;

    setLoadingSlots(true);
    getAvailableSlots(slug, selectedDate, selectedServiceId, selectedSpaceId)
      .then((res) => {
        const active = (res.slots || [])
          .filter((s) => s.available !== false)
          .map((s) => s.start.slice(0, 5))
          .sort((a, b) => a.localeCompare(b));
        setAvailableSlots(active);
        if (active.length > 0 && !active.includes(selectedTime)) {
          setSelectedTime(active[0]);
        } else if (active.length === 0) {
          setSelectedTime("");
        }
      })
      .catch(() => {
        setAvailableSlots([]);
        setSelectedTime("");
      })
      .finally(() => setLoadingSlots(false));
  }, [selectedPractitioner?.slug, selectedDate, selectedServiceId, selectedSpace?.id]);

  useEffect(() => {
    if (!selectedPractitioner) return;
    const canStudio = selectedPractitioner.offers_studio === true;
    const canCentre = selectedPractitioner.offers_centre !== false;
    const canHost = selectedPractitioner.offers_host === true;
    const canOnline = selectedPractitioner.offers_online === true;

    const isCurrentValid =
      (location === 'studio' && canStudio) ||
      (location === 'centre' && canCentre) ||
      (location === 'host' && canHost) ||
      (location === 'online' && canOnline);

    if (!isCurrentValid) {
      if (canStudio) setLocation('studio');
      else if (canOnline) setLocation('online');
      else if (canCentre) setLocation('centre');
      else if (canHost) setLocation('host');
    }
  }, [
    selectedPractitioner?.slug,
    selectedPractitioner?.offers_studio,
    selectedPractitioner?.offers_centre,
    selectedPractitioner?.offers_host,
    selectedPractitioner?.offers_online
  ]);

  // Guest actions
  const groupSize = isGroup ? 1 + guests.length : 1;
  const addGuest = () => {
    if (guests.length >= MAX_GROUP_SIZE - 1) return;
    setGuests([...guests, { name: "", email: "" }]);
  };
  const removeGuest = (i: number) => {
    const next = guests.filter((_, idx) => idx !== i);
    setGuests(next.length ? next : [{ name: "", email: "" }]);
  };

  // Pricing calculations
  const selectedService = services.find((s) => s.id === selectedServiceId);
  const duration = selectedService?.duration_min || 60;
  const durationHours = Math.max(1, Math.round(duration / 60));

  // Authoritative dynamic subtotal matching the backend calculation in payment.controller.js
  const total = selectedPractitioner
    ? calculateSessionSubtotal(selectedPractitioner, location, groupSize)
    : (selectedService?.price_inr ? groupTotal(selectedService.price_inr, groupSize) : 0);
  const basePrice = selectedPractitioner
    ? calculateSessionSubtotal(selectedPractitioner, location, 1)
    : (selectedService?.price_inr ?? 0);

  // Partner Space Fee calculation (only when location === "centre" and a space is selected)
  const spaceFee = useMemo(() => {
    if (location !== "centre" || !selectedSpace) return null;
    return calculateSpaceFee(
      selectedSpace.space_type || "",
      groupSize,
      selectedDate,
      durationHours,
      selectedSpace.space_name
    );
  }, [location, selectedSpace, groupSize, selectedDate, durationHours]);

  const spaceCategory = useMemo(() => {
    if (location !== "centre" || !selectedSpace) return null;
    return identifySpaceCategory(selectedSpace.space_type, selectedSpace.space_name);
  }, [location, selectedSpace]);

  const isHourSpace = spaceCategory === "hour_space";

  // Helper to format pricing preview on location format cards based on Who is Joining
  const getFormatPriceLabel = (formatId: Location) => {
    if (!selectedPractitioner) return null;
    let priv = 0;
    let grp = 0;
    if (formatId === "studio") {
      priv = Number(selectedPractitioner.price_studio_private) || 0;
      grp = Number(selectedPractitioner.price_studio_group) || 0;
    } else if (formatId === "online") {
      priv = Number(selectedPractitioner.price_online_private) || 0;
      grp = Number(selectedPractitioner.price_online_group) || 0;
    } else if (formatId === "centre") {
      priv = Number(selectedPractitioner.price_centre_private) || 0;
      grp = Number(selectedPractitioner.price_centre_group) || 0;
    } else if (formatId === "host") {
      priv = Number(selectedPractitioner.price_host_private) || 0;
      grp = Number(selectedPractitioner.price_host_group) || 0;
    }

    const fallback = Number(selectedPractitioner.price_inr) || 0;

    // If "Just me" (Solo) is selected in Step 1
    if (!isGroup) {
      const price = priv || fallback;
      return price > 0 ? formatINR(price) : null;
    }

    // If "Group circle" is selected in Step 1
    if (grp > 0) {
      return `${formatINR(grp)} / person`;
    }
    const base = priv || fallback;
    if (base > 0) {
      return `${formatINR(groupTotal(base, groupSize))} (${groupSize} ${groupSize === 1 ? 'person' : 'people'})`;
    }
    return null;
  };

  // Coupon discount applies to the practitioner subtotal, before tax — mirrors the
  // backend's authoritative order in payment.controller.js.
  const practitionerSubtotal = total;
  const couponDiscount = appliedCoupon && practitionerSubtotal ? Math.round(practitionerSubtotal * appliedCoupon.discountPercent / 100) : 0;
  const discountedPractitionerSubtotal = practitionerSubtotal - couponDiscount;
  // Session tax on the (post-coupon) session subtotal (0 when GST is disabled)
  const practitionerTax = (ENABLE_GST && discountedPractitionerSubtotal) ? sessionTax(discountedPractitionerSubtotal) : 0;
  const practitionerTotalWithTax = discountedPractitionerSubtotal + practitionerTax;

  // Space pricing (spaceSubtotal only when GST is disabled)
  const spaceSubtotal = spaceFee?.spaceSubtotal ?? 0;
  const spaceGst = (ENABLE_GST && spaceFee) ? spaceFee.gstAmount : 0;
  const totalSpaceCost = ENABLE_GST ? (spaceFee?.totalSpaceCost ?? 0) : spaceSubtotal;

  // Combined total (includes flat non-refundable ₹99 booking fee once per booking)
  const bookingFeeInr = practitionerSubtotal > 0 ? BOOKING_FEE_INR : 0;
  const combinedTotal = practitionerTotalWithTax + totalSpaceCost + bookingFeeInr;
  const credit = user ? Number(profile?.credit_inr ?? 0) : 0;
  const creditApplied = credit > 0 && combinedTotal ? Math.min(credit, Math.max(0, combinedTotal - 100)) : 0;
  const payable = combinedTotal - creditApplied;

  const handleApplyCoupon = async () => {
    const code = couponInput.trim().toUpperCase();
    if (!code) return;
    const trimmedEmail = email.trim();
    if (!user && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setCouponError("Please enter your email address below first to apply a coupon.");
      return;
    }
    setValidatingCoupon(true);
    setCouponError("");
    try {
      const res = await validateCoupon(code, total, user ? undefined : trimmedEmail);
      setAppliedCoupon({ code: res.code, discountPercent: res.discountPercent });
      toast({ title: "Coupon applied!", description: `${res.code} — ${res.discountPercent}% off your session.` });
    } catch (err: any) {
      setAppliedCoupon(null);
      setCouponError(err.message || "Invalid coupon code.");
    } finally {
      setValidatingCoupon(false);
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponInput("");
    setCouponError("");
  };
  const extraEach = basePrice ? Math.round(basePrice * 0.6) : 0;

  const handleSearch = async () => {
    if (pin.length !== 6) return;
    setSearched(true);
    setLoadingPlaces(true);
    try {
      const res = await getPublicSpacesByPin(pin);
      const spaces = res.spaces || [];
      setSuggestedPlaces(spaces);
      if (spaces.length > 0) {
        setSelectedCentre(spaces[0].space_name);
      }
    } catch (err) {
      console.error(err);
      toast({ title: "Search failed", description: "Could not fetch nearby spaces.", variant: "destructive" });
    } finally {
      setLoadingPlaces(false);
    }
  };

  // Format Date and Time Slot
  const formatDateDisplay = (dateStr: string) => {
    if (!dateStr) return "";
    try {
      const parts = dateStr.split("-");
      if (parts.length === 3) {
        const y = parseInt(parts[0], 10);
        const m = parseInt(parts[1], 10) - 1;
        const d = parseInt(parts[2], 10);
        const dateObj = new Date(y, m, d);
        return dateObj.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
      }
      return dateStr;
    } catch {
      return dateStr;
    }
  };

  const formatSlot = (slot: string) => {
    if (!slot) return { start: "", end: "" };
    const parts = slot.split(":");
    const h = parseInt(parts[0], 10) || 0;
    const m = parseInt(parts[1], 10) || 0;
    const endTotalMin = h * 60 + m + duration;
    const endH = Math.floor(endTotalMin / 60) % 24;
    const endM = endTotalMin % 60;
    const startAmpm = h >= 12 ? "PM" : "AM";
    const endAmpm = endH >= 12 ? "PM" : "AM";
    return {
      start: `${h % 12 || 12}:${String(m).padStart(2, "0")} ${startAmpm}`,
      end: `${endH % 12 || 12}:${String(endM).padStart(2, "0")} ${endAmpm}`,
    };
  };

  // Checkout Handler
  const trimmedEmail = email.trim();
  const hasValidEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail);
  const effectiveName = name.trim() || trimmedEmail.split("@")[0] || "Guest";
  const currentAttendees = [
    ...(hasValidEmail ? [{ name: effectiveName, email: trimmedEmail }] : []),
    ...(isGroup
      ? guests
          .map((g) => ({ name: g.name.trim() || g.email.trim().split("@")[0] || "Guest", email: g.email.trim() }))
          .filter((g) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(g.email))
      : [])
  ];
  const isFormValid = Boolean(
    selectedServiceId &&
    selectedDate &&
    selectedTime &&
    hasValidEmail &&
    (!isGroup || currentAttendees.length >= groupSize) &&
    (
      (location === "centre" && selectedCentre) ||
      (location === "host" && hostAddress.trim()) ||
      location === "online" ||
      location === "studio"
    )
  );

  const handlePay = async () => {
    if (!selectedServiceId) {
      toast({ title: "Select a service", description: "Please pick a therapy or session." });
      return;
    }
    if (!selectedDate || !selectedTime) {
      toast({ title: "Select date & time", description: "Please pick your preferred session date and time slot." });
      return;
    }
    if (location === "centre" && !selectedCentre) {
      toast({ title: "Select a centre", description: "Please choose a partner space from the list." });
      return;
    }
    if (location === "host" && !hostAddress.trim()) {
      toast({ title: "Address required", description: "Please provide your full address for the home session." });
      return;
    }
    if (!hasValidEmail) {
      toast({ title: "Email required", description: "Please enter a valid email address for your booking confirmation." });
      return;
    }

    const attendees = currentAttendees;

    if (isGroup && attendees.length < groupSize) {
      toast({ title: "Missing guest details", description: "Please ensure every guest has a valid email address so we can send the meeting link." });
      return;
    }

    setPaying(true);

    try {
      const meeting_location = location === "centre" && selectedCentre ? {
        address: selectedCentre,
        pincode: pin || "400001",
        place_id: "centre-" + selectedCentre.toLowerCase().replace(/\s+/g, "-"),
        lat: 19.0760,
        lng: 72.8777,
      } : location === "host" ? {
        address: hostAddress.trim(),
        type: "host"
      } : location === "studio" ? {
        name: selectedPractitioner?.studio_name || `${selectedPractitioner?.name || "Practitioner"}'s Studio`,
        address: selectedPractitioner?.studio_address || "",
        city: selectedPractitioner?.studio_city || "",
        maps_url: selectedPractitioner?.studio_maps_url || null,
        type: "studio"
      } : undefined;

      // Start Razorpay checkout. The booking itself is only created once
      // payment is verified, so an abandoned checkout never reserves a slot.
      await startCheckout({
        booking: {
          service_id: selectedServiceId,
          practitioner_slug: selectedPractitioner?.slug || "session-priya-shah",
          date: selectedDate,
          time: selectedTime,
          mode: location,
          pin: location === "centre" ? pin : null,
          group_size: groupSize,
          attendees,
          meeting_location,
          coupon_code: appliedCoupon?.code || null,
          space_id: location === "centre" ? (selectedSpace?.id || null) : null,
          duration_hours: durationHours,
          ...(!user ? {
            guest_email: trimmedEmail,
            guest_name: name.trim() || undefined,
            guest_phone: phone.trim() || undefined,
          } : {}),
        },
        customerName: effectiveName,
        customerEmail: trimmedEmail,
        customerPhone: phone.trim(),
        onSuccess: () => {
          setPaying(false);
          toastSonner.success("Payment Successful! Your session is booked.", {
            description: "A confirmation email with session details has been sent to you.",
            duration: 8000,
          });
          toast({
            title: "Booking Confirmed! 🎉",
            description: "Your session has been successfully booked and paid.",
          });
          setBookingSuccessData({
            practitionerName: selectedPractitioner?.name || "Your Guide",
            serviceName: selectedService?.name || selectedPractitioner?.craft || "Session",
            date: formatDateDisplay(selectedDate),
            time: formatSlot(selectedTime).start,
            location: location === "studio"
              ? (selectedPractitioner?.studio_name || "Practitioner's Studio")
              : location === "centre"
              ? (selectedCentre || "Partner Centre")
              : location === "host"
              ? "At your Home"
              : "Virtual Video",
            amount: payable,
          });
          window.dispatchEvent(new CustomEvent("aura:booking-confirmed"));
        },
        onError: (msg) => {
          setPaying(false);
          toast({ title: "Payment failed", description: msg, variant: "destructive" });
        },
        onDismiss: () => setPaying(false),
      });
    } catch (error: any) {
      setPaying(false);
      toast({ title: "Booking failed", description: error.message || "Could not reserve slot", variant: "destructive" });
    }
  };

  // Whether the user has chosen a guide and is in the final checkout flow
  const isCheckingOut = Boolean(practitionerSlug && selectedPractitioner);

  return (
    <main className="min-h-screen bg-background">
      <Nav />

      {/* Loading state when direct practitioner URL is accessed or being fetched */}
      {practitionerSlug && loadingPractitioner && (
        <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
          <Loader2 className="size-8 animate-spin text-accent" />
          <p className="text-sm text-muted-foreground">Preparing booking session...</p>
        </div>
      )}

      {/* STATE A: Browse Guides First (When user clicked 'Book a session' without selecting a guide yet) */}
      {!loadingPractitioner && !isCheckingOut && (
        <Practitioners />
      )}

      {/* STATE B: Final Checkout Screen (When user clicked 'Book' on a specific guide) */}
      {!loadingPractitioner && isCheckingOut && (
        <div className="max-w-[1300px] mx-auto px-6 lg:px-12 py-12 lg:py-20">

          {/* Back button to browse all guides */}
          <div className="mb-8">
            <button
              onClick={() => setSearchParams({})}
              className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
            >
              <ArrowLeft className="size-4" /> Back to choose another guide
            </button>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
              <div>
                <span className="text-[11px] tracking-[0.2em] uppercase text-accent font-medium">Checkout &amp; Reserve</span>
                <h1 className="font-display text-3xl md:text-5xl mt-2 text-foreground">
                  Book your session with <em className="italic text-primary">{selectedPractitioner?.name}</em>
                </h1>
              </div>
            </div>
          </div>

          {/* 2-Column Responsive Layout */}
          <div className="grid lg:grid-cols-12 gap-10 items-start">

            {/* LEFT COLUMN: The Step-by-Step Experience (7 Columns) */}
            <div className="lg:col-span-7 space-y-8">

              {/* STEP 1: Practitioner Summary */}
              <section className="rounded-3xl border border-border bg-card p-6 md:p-8 shadow-soft space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] tracking-widest uppercase font-semibold text-accent">Your Chosen Guide</span>
                  <button onClick={() => setSearchParams({})} className="text-xs text-accent hover:underline">Change</button>
                </div>

                <div className="flex items-center gap-4 pt-1">
                  <div className="size-16 rounded-2xl bg-secondary overflow-hidden shrink-0 border border-border">
                    {selectedPractitioner?.image_url ? (
                      <img src={selectedPractitioner.image_url} alt={selectedPractitioner.name} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full grid place-items-center text-xs text-muted-foreground font-medium">Guide</div>
                    )}
                  </div>
                  <div>
                    <h3 className="font-display text-xl text-foreground">{selectedPractitioner?.name}</h3>
                    <p className="text-xs text-muted-foreground mt-0.5">{selectedPractitioner?.craft} · {selectedPractitioner?.city}</p>
                    {(() => {
                      const ratingInfo = getRatingDisplayInfo(
                        selectedPractitioner?.rating,
                        practitionerRatingSummary ?? undefined
                      );
                      if (!ratingInfo.hasRatingOrReviews) return null;
                      return (
                        <div className="flex items-center gap-1.5 text-xs text-accent mt-1">
                          {ratingInfo.averageRating > 0 && (
                            <>
                              <Star className="size-3.5 fill-accent" />
                              <span className="font-semibold">
                                {ratingInfo.averageRating.toFixed(1)}
                              </span>
                            </>
                          )}
                          {ratingInfo.reviewCount > 0 && (
                            <span className="text-muted-foreground">
                              ({ratingInfo.reviewCount} {ratingInfo.reviewCount === 1 ? "review" : "reviews"})
                            </span>
                          )}
                          {ratingInfo.reviews.length > 0 && (
                            <button
                              type="button"
                              onClick={() => setShowGuideReviews((v) => !v)}
                              className="text-accent underline underline-offset-2 hover:text-accent/80 ml-1 cursor-pointer"
                            >
                              {showGuideReviews ? "Hide reviews" : "Read reviews"}
                            </button>
                          )}
                        </div>
                      );
                    })()}
                  </div>
                </div>

                {showGuideReviews && (practitionerRatingSummary?.reviews?.length ?? 0) > 0 && (
                  <div className="pt-4 border-t border-border/60 space-y-2.5">
                    {practitionerRatingSummary!.reviews.map((rev) => (
                      <div
                        key={rev.id}
                        className="p-3.5 rounded-2xl bg-secondary/40 border border-border/60 space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <div className="flex items-center gap-2">
                            <div className="flex items-center gap-0.5">
                              {[1, 2, 3, 4, 5].map((n) => (
                                <Star
                                  key={n}
                                  className={cn(
                                    "size-3",
                                    n <= rev.rating ? "fill-accent text-accent" : "text-muted-foreground/30"
                                  )}
                                />
                              ))}
                            </div>
                            <span className="text-xs font-medium text-foreground">
                              Verified Client
                            </span>
                          </div>
                          <span className="text-[11px] text-muted-foreground">
                            {new Date(rev.created_at).toLocaleDateString("en-IN", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })}
                          </span>
                        </div>
                        {rev.comment && (
                          <p className="text-xs text-muted-foreground leading-relaxed">
                            &ldquo;{rev.comment}&rdquo;
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* STEP 2: Service & Circle Size */}
              <section className="rounded-3xl border border-border bg-card p-6 md:p-8 shadow-soft space-y-6">
                <span className="text-[11px] tracking-widest uppercase font-semibold text-accent">Step 1 · Service &amp; Circle</span>

                <div className="space-y-3">
                  <Label className="text-sm font-medium">Select Therapy / Session</Label>
                  <Select value={selectedServiceId} onValueChange={setSelectedServiceId}>
                    <SelectTrigger className="w-full h-14 rounded-2xl border-border px-5 bg-background text-left">
                      {/* Radix mirrors the full SelectItem content into the trigger by
                          default — overriding with children here keeps the closed
                          trigger to one clean truncated line, regardless of how long
                          a service's name or category text is. */}
                      <SelectValue placeholder="Choose a therapy...">
                        {(() => {
                          const selected = services.find((s) => s.id === selectedServiceId);
                          return selected ? (
                            <span className="block truncate font-medium text-foreground">{selected.name}</span>
                          ) : null;
                        })()}
                      </SelectValue>
                    </SelectTrigger>

                    <SelectContent className="rounded-2xl border-border max-h-72 p-2">
                      {services.filter((s) => s.is_active !== false).map((s) => (
                        <SelectItem
                          key={s.id}
                          value={s.id}
                          className="relative py-3.5 pl-10 pr-4 cursor-pointer focus:bg-accent/5 focus:text-accent rounded-xl my-1"
                        >
                          <div className="flex flex-col gap-1">
                            <span className="font-medium text-sm leading-snug text-foreground line-clamp-2">
                              {s.name}
                            </span>

                            <span className="text-xs leading-tight text-muted-foreground">
                              Category: {s.category || "Holistic"}
                            </span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Solo or Group Circle */}
                <div className="space-y-3 pt-2">
                  <Label className="text-sm font-medium">Who is joining?</Label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {[
                      { id: "solo", icon: User, title: "Just me", body: "A private one-on-one session" },
                      { id: "group", icon: Users, title: "Group circle", body: `Up to ${MAX_GROUP_SIZE} people together` },
                    ].map((o) => {
                      const active = (o.id === "group") === isGroup;
                      return (
                        <button
                          key={o.id}
                          type="button"
                          onClick={() => setIsGroup(o.id === "group")}
                          className={cn(
                            "text-left rounded-2xl border p-5 transition-all",
                            active
                              ? "border-primary bg-accent-soft shadow-soft ring-1 ring-primary"
                              : "border-border bg-background hover:border-foreground/30 hover:bg-secondary/40"
                          )}
                        >
                          <o.icon className={cn("size-5 mb-2.5", active ? "text-primary" : "text-muted-foreground")} />
                          <div className="font-medium text-sm text-foreground">{o.title}</div>
                          <div className="text-xs text-muted-foreground mt-1 leading-snug">{o.body}</div>
                        </button>
                      );
                    })}
                  </div>

                  {isGroup && (
                    <div className="mt-4 rounded-2xl border border-border p-5 bg-secondary/30 space-y-3">
                      <div className="flex items-center justify-between">
                        <Label className="text-xs font-medium">Guest Names ({groupSize} of {MAX_GROUP_SIZE})</Label>
                        <span className="text-xs text-muted-foreground">{formatINR(extraEach)} each extra person</span>
                      </div>
                      {guests.map((g, i) => (
                        <div key={i} className="flex gap-2">
                          <Input
                            value={g.name}
                            onChange={(e) => setGuests(guests.map((v, idx) => (idx === i ? { ...v, name: e.target.value } : v)))}
                            placeholder={`Guest ${i + 1} full name`}
                            className="rounded-xl h-11 bg-background flex-1"
                          />
                          <Input
                            type="email"
                            value={g.email}
                            onChange={(e) => setGuests(guests.map((v, idx) => (idx === i ? { ...v, email: e.target.value } : v)))}
                            placeholder={`Email`}
                            className="rounded-xl h-11 bg-background flex-1"
                          />
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => removeGuest(i)}
                            className="rounded-xl h-11 w-11 p-0 shrink-0"
                            aria-label="Remove guest"
                          >
                            <Minus className="size-4" />
                          </Button>
                        </div>
                      ))}
                      <Button
                        type="button"
                        variant="ghost"
                        onClick={addGuest}
                        disabled={guests.length >= MAX_GROUP_SIZE - 1}
                        className="rounded-full text-xs"
                      >
                        <Plus className="size-3.5 mr-1" /> Add another person
                      </Button>
                    </div>
                  )}
                </div>
              </section>

              {/* STEP 3: Location Mode & Partner Spaces */}
              <section className="rounded-3xl border border-border bg-card p-6 md:p-8 shadow-soft space-y-6">
                <span className="text-[11px] tracking-widest uppercase font-semibold text-accent">Step 2 · Location &amp; Space</span>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {locationOptions.filter(o => {
                    if (!selectedPractitioner) return true;
                    if (o.id === 'studio') return selectedPractitioner.offers_studio === true;
                    if (o.id === 'centre') return selectedPractitioner.offers_centre !== false;
                    if (o.id === 'host') return selectedPractitioner.offers_host === true;
                    if (o.id === 'online') return selectedPractitioner.offers_online === true;
                    return true;
                  }).map((o) => {
                    const active = location === o.id;
                    const priceLabel = getFormatPriceLabel(o.id);
                    const subtitle = o.id === "studio" && selectedPractitioner?.studio_city
                      ? `Practitioner's own studio · ${selectedPractitioner.studio_city}`
                      : o.body;

                    return (
                      <button
                        key={o.id}
                        type="button"
                        onClick={() => { setLocation(o.id); setSearched(false); }}
                        className={cn(
                          "text-left rounded-2xl border p-4 transition-all flex flex-col justify-between",
                          active
                            ? "border-primary bg-accent-soft shadow-soft ring-1 ring-primary"
                            : "border-border bg-background hover:border-foreground/30 hover:bg-secondary/40"
                        )}
                      >
                        <div>
                          <o.icon className={cn("size-5 mb-2.5", active ? "text-primary" : "text-muted-foreground")} />
                          <div className="font-medium text-sm text-foreground">{o.title}</div>
                          <div className="text-xs text-muted-foreground mt-1 leading-snug">{subtitle}</div>
                        </div>
                        {priceLabel && (
                          <div className="mt-3 pt-2 border-t border-border/50 text-[11px] font-medium text-primary">
                            {priceLabel}
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>

                {location === "studio" && (
                  <div className="rounded-2xl border border-border p-5 bg-secondary/30 space-y-2">
                    <div className="flex items-start gap-3">
                      <div className="size-8 rounded-full bg-accent/15 flex items-center justify-center shrink-0 mt-0.5">
                        <MapPin className="size-4 text-accent" />
                      </div>
                      <div className="space-y-1 flex-1">
                        <div className="font-medium text-sm text-foreground">
                          {selectedPractitioner?.studio_name || `${selectedPractitioner?.name || "Practitioner"}'s Studio`}
                          {selectedPractitioner?.studio_city && ` · ${selectedPractitioner.studio_city}`}
                        </div>
                        {selectedPractitioner?.studio_address ? (
                          <p className="text-xs text-muted-foreground leading-relaxed">
                            {selectedPractitioner.studio_address}
                            {selectedPractitioner.studio_city && !selectedPractitioner.studio_address.toLowerCase().includes(selectedPractitioner.studio_city.toLowerCase()) ? `, ${selectedPractitioner.studio_city}` : ""}
                          </p>
                        ) : (
                          <p className="text-xs text-muted-foreground italic">
                            Full studio address will be sent to your email upon booking confirmation.
                          </p>
                        )}
                        {selectedPractitioner?.studio_maps_url && (
                          <div className="pt-1.5">
                            <a
                              href={selectedPractitioner.studio_maps_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
                            >
                              Open in Maps <ExternalLink className="size-3" />
                            </a>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {location === "centre" && (
                  <div className="space-y-4 pt-2">
                    <Label htmlFor="pin-co" className="text-xs font-medium">Enter your 6-digit PIN code to discover partner spaces near you</Label>
                    <div className="flex gap-2 max-w-sm">
                      <Input
                        id="pin-co"
                        inputMode="numeric"
                        maxLength={6}
                        placeholder="e.g. 400050"
                        value={pin}
                        onChange={(e) => { setPin(e.target.value.replace(/\D/g, "")); setSearched(false); }}
                        className="rounded-full h-11 bg-background"
                      />
                      <Button
                        type="button"
                        onClick={handleSearch}
                        disabled={pin.length !== 6 || loadingPlaces}
                        className="rounded-full h-11 px-6 bg-foreground text-background hover:bg-foreground/90"
                      >
                        {loadingPlaces ? <Clock className="size-4 mr-1.5 animate-spin" /> : <Search className="size-4 mr-1.5" />} Find
                      </Button>
                    </div>

                    {searched && loadingPlaces && (
                      <p className="text-sm py-4 text-muted-foreground flex items-center gap-2">
                        <Clock className="size-4 animate-spin" /> Finding safe meeting spaces midway...
                      </p>
                    )}

                    {searched && !loadingPlaces && suggestedPlaces.length === 0 && (
                      <div className="rounded-2xl border border-border p-4 bg-secondary/40 space-y-2 mt-4">
                        <p className="text-sm text-foreground">
                          Could not find a place halfway matching this pincode.
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Try a different location or choose Virtual from the options above.
                        </p>
                      </div>
                    )}

                    {searched && !loadingPlaces && suggestedPlaces.length > 0 && (
                      <ul className="space-y-2.5 pt-2 max-h-[340px] overflow-y-auto pr-2">
                        {suggestedPlaces.map((c, i) => {
                          const isSelected = selectedCentre === c.space_name;
                          if (selectedCentre && !isSelected) return null;
                          return (
                            <li
                              key={c.id}
                              onClick={() => setSelectedCentre(c.space_name)}
                              className={cn(
                                "relative flex items-center justify-between gap-3 rounded-2xl border p-4 cursor-pointer transition-all",
                                isSelected
                                  ? "bg-accent/10 border-primary ring-2 ring-primary/40 shadow-sm"
                                  : "bg-background border-border hover:border-accent/50 hover:bg-secondary/20"
                              )}
                            >
                              <div className="flex items-start gap-3 w-full pr-24">
                                {c.space_images && c.space_images.length > 0 ? (
                                  <img
                                    src={[...c.space_images].sort((a, b) => a.sort_order - b.sort_order)[0].image_url}
                                    alt=""
                                    className="size-11 rounded-xl object-cover border border-border shrink-0"
                                  />
                                ) : (
                                  <div className="size-11 rounded-xl border border-border bg-secondary/60 grid place-items-center shrink-0">
                                    <MapPin className="size-4 text-accent" />
                                  </div>
                                )}
                                <div>
                                  <div className="text-sm font-medium text-foreground">{c.space_name}</div>
                                  <div className="text-xs text-muted-foreground mt-0.5 max-w-[200px] sm:max-w-md flex flex-wrap items-center gap-1.5">
                                    <span>{c.address}, {c.city}</span>
                                    {c.pin && (
                                      <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-semibold bg-secondary text-foreground border border-border/80">
                                        PIN: {c.pin}
                                      </span>
                                    )}
                                  </div>
                                  {c.availability && (
                                    <div className="text-[11px] text-foreground/85 mt-1 flex items-center gap-1 font-medium">
                                      <Clock className="size-3 text-accent" />
                                      {parseSpaceSchedule(c.availability).summary}
                                    </div>
                                  )}
                                  <div className="text-[10px] text-muted-foreground mt-1 flex items-center gap-1.5 flex-wrap">
                                    <span className="flex items-center gap-1">
                                      <Users className="size-3 text-primary" /> Up to {c.capacity} people
                                    </span>
                                    {(() => {
                                      const pInfo = getSpacePricingInfo(c.space_type, c.space_name);
                                      return pInfo ? (
                                        <span className="font-semibold text-accent bg-accent/10 px-1.5 py-0.5 rounded text-[10px]">
                                          {pInfo.startingPriceText}
                                        </span>
                                      ) : null;
                                    })()}
                                    <button
                                      type="button"
                                      onClick={(e) => { e.stopPropagation(); setSpaceDetailsTarget(c); }}
                                      className="ml-1 text-accent underline underline-offset-2 hover:text-accent/80 font-medium"
                                    >
                                      View details &amp; photos
                                    </button>
                                  </div>
                                </div>
                              </div>
                              {isSelected ? (
                                <div className="absolute right-3 top-3 flex items-center gap-1.5">
                                  <span className="text-[11px] font-semibold text-primary flex items-center gap-1 bg-primary/10 px-2 py-0.5 rounded-full">
                                    <CheckCircle2 className="size-3 text-primary" /> Selected
                                  </span>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={(e) => { e.stopPropagation(); setSelectedCentre(""); }}
                                    className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground"
                                  >
                                    Change
                                  </Button>
                                </div>
                              ) : (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={(e) => { e.stopPropagation(); setSelectedCentre(c.space_name); }}
                                  className="absolute right-3 top-3 h-8 text-xs rounded-full hover:bg-primary hover:text-primary-foreground"
                                >
                                  Select
                                </Button>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                )}

                {/* Partner Space Details & Photo Gallery */}
                <Dialog open={!!spaceDetailsTarget} onOpenChange={(open) => !open && setSpaceDetailsTarget(null)}>
                  <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto rounded-[2rem] p-6 sm:p-8">
                    {spaceDetailsTarget && (
                      <>
                        <DialogHeader className="text-left">
                          <DialogTitle className="font-display text-2xl text-foreground">
                            {spaceDetailsTarget.space_name}
                          </DialogTitle>
                        </DialogHeader>

                        <div className="space-y-1.5 text-sm text-muted-foreground">
                          <div className="flex items-center gap-1.5">
                            <MapPin className="size-4 text-accent shrink-0" />
                            {spaceDetailsTarget.address}, {spaceDetailsTarget.city}
                            {spaceDetailsTarget.pin && (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-semibold bg-secondary text-foreground border border-border/80">
                                PIN: {spaceDetailsTarget.pin}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5">
                            <Users className="size-4 text-accent shrink-0" /> Up to {spaceDetailsTarget.capacity} people
                          </div>
                          {spaceDetailsTarget.space_type && (
                            <div className="flex items-center gap-1.5">
                              <Building2 className="size-4 text-accent shrink-0" /> {spaceDetailsTarget.space_type}
                            </div>
                          )}
                        </div>

                        {spaceDetailsTarget.amenities && spaceDetailsTarget.amenities.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {spaceDetailsTarget.amenities.map((a, i) => (
                              <span key={i} className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-accent/10 text-accent border border-accent/20">
                                {a}
                              </span>
                            ))}
                          </div>
                        )}

                        {spaceDetailsTarget.notes && (
                          <p className="text-sm text-muted-foreground leading-relaxed pt-2 border-t border-border/60 mt-2">
                            <span className="font-medium text-foreground">Space Instructions: </span>
                            {spaceDetailsTarget.notes}
                          </p>
                        )}

                        {(() => {
                          const priceInfo = getSpacePricingInfo(spaceDetailsTarget.space_type, spaceDetailsTarget.space_name);
                          if (!priceInfo) return null;
                          const calculatedCurrent = calculateSpaceFee(
                            spaceDetailsTarget.space_type,
                            groupSize,
                            selectedDate,
                            durationHours,
                            spaceDetailsTarget.space_name
                          );
                          return (
                            <div className="rounded-2xl border border-border/80 bg-secondary/30 p-4 space-y-3 mt-3">
                              <div className="flex items-center justify-between">
                                <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                  Space Pricing &amp; Hire Rates
                                </div>
                                <span className="text-xs font-semibold text-accent bg-accent/10 px-2.5 py-0.5 rounded-full border border-accent/20">
                                  {priceInfo.startingPriceText}
                                </span>
                              </div>

                              {calculatedCurrent && (
                                <div className="p-3 rounded-xl bg-card border border-border flex items-center justify-between">
                                  <div>
                                    <div className="text-xs font-medium text-foreground">For your selected session:</div>
                                    <div className="text-[11px] text-muted-foreground mt-0.5">
                                      {groupSize} {groupSize === 1 ? "person" : "people"} · {durationHours} hr{durationHours > 1 ? "s" : ""}
                                    </div>
                                  </div>
                                  <div className="text-right">
                                    <div className="font-semibold text-sm text-foreground">
                                      ₹{calculatedCurrent.spaceSubtotal.toLocaleString("en-IN")}
                                    </div>
                                    {ENABLE_GST && calculatedCurrent.gstAmount > 0 && (
                                      <div className="text-[10px] text-muted-foreground">+ 18% GST (₹{calculatedCurrent.gstAmount.toLocaleString("en-IN")})</div>
                                    )}
                                  </div>
                                </div>
                              )}

                              <div className="space-y-1.5 pt-1">
                                <div className="text-[11px] font-medium text-foreground/80">
                                  {priceInfo.category === "hour_space" ? "Standard Hourly Rates (Mon – Sat)" : "Standard Hourly Rates"}
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                                  {priceInfo.slabs.map((slab, i) => (
                                    <div key={i} className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-card/80 border border-border/60 text-xs">
                                      <span className="text-muted-foreground">{slab.label}</span>
                                      <span className="font-medium text-foreground">₹{slab.rate.toLocaleString("en-IN")}/hr</span>
                                    </div>
                                  ))}
                                </div>

                                {priceInfo.weekendSlabs && (
                                  <>
                                    <div className="text-[11px] font-medium text-foreground/80 pt-1.5">
                                      Sunday Hourly Rates
                                    </div>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                                      {priceInfo.weekendSlabs.map((slab, i) => (
                                        <div key={i} className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-card/80 border border-border/60 text-xs">
                                          <span className="text-muted-foreground">{slab.label}</span>
                                          <span className="font-medium text-foreground">₹{slab.rate.toLocaleString("en-IN")}/hr</span>
                                        </div>
                                      ))}
                                    </div>
                                  </>
                                )}
                              </div>

                              <div className="text-[11px] text-muted-foreground flex flex-col gap-1 pt-1.5 border-t border-border/60">
                                {ENABLE_GST && priceInfo.gstNote && <div>• {priceInfo.gstNote}</div>}
                                {priceInfo.policy && (
                                  <div className="text-amber-800 dark:text-amber-400 font-medium">• {priceInfo.policy}</div>
                                )}
                              </div>
                            </div>
                          );
                        })()}

                        {spaceDetailsTarget.space_images && spaceDetailsTarget.space_images.length > 0 ? (
                          <div className="pt-4 mt-2 border-t border-border/60">
                            <div className="text-[11px] uppercase tracking-[0.2em] text-accent font-medium mb-3">Photos</div>
                            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                              {[...spaceDetailsTarget.space_images]
                                .sort((a, b) => a.sort_order - b.sort_order)
                                .map((img) => (
                                  <a
                                    key={img.id}
                                    href={img.image_url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="aspect-square rounded-xl overflow-hidden border border-border block hover:opacity-90 transition-opacity"
                                  >
                                    <img src={img.image_url} alt="" className="w-full h-full object-cover" />
                                  </a>
                                ))}
                            </div>
                          </div>
                        ) : (
                          <p className="text-xs text-muted-foreground pt-4 mt-2 border-t border-border/60">No photos uploaded yet.</p>
                        )}
                      </>
                    )}
                  </DialogContent>
                </Dialog>

                {location === "host" && (
                  <div className="rounded-2xl border border-border p-5 bg-secondary/30 space-y-3">
                    <p className="text-xs text-muted-foreground">
                      Your practitioner travels to you. Please provide your full address with landmark.
                    </p>
                    <Input
                      value={hostAddress}
                      onChange={(e) => setHostAddress(e.target.value)}
                      placeholder="e.g. Flat 402, Building Name, Street..."
                      className="rounded-xl h-11 bg-background text-sm"
                    />
                  </div>
                )}

                {location === "online" && (
                  <div className="rounded-2xl border border-border p-5 bg-secondary/30">
                    <p className="text-xs text-muted-foreground">
                      You'll receive a secure, private video link 15 minutes before your scheduled session.
                    </p>
                  </div>
                )}
              </section>

              {/* STEP 4: Date & Available Time Slots */}
              <section className="rounded-3xl border border-border bg-card p-6 md:p-8 shadow-soft space-y-6">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] tracking-widest uppercase font-semibold text-accent">Step 3 · When</span>
                  {/* <span className="text-xs font-medium text-accent bg-accent/10 px-3 py-1 rounded-full">
                    {duration} mins session
                  </span> */}
                </div>

                {location === "centre" &&
                  selectedSpaceSchedule &&
                  (selectedSpaceSchedule.available_from || selectedSpaceSchedule.available_to) &&
                  (!selectedSpaceSchedule.available_to || selectedSpaceSchedule.available_to >= new Date().toISOString().split("T")[0]) && (
                  <div className="flex items-center gap-2.5 p-3.5 rounded-2xl bg-accent/10 border border-accent/25 text-xs text-foreground">
                    <CalendarIcon className="size-4 text-accent shrink-0" />
                    <span>
                      Sanctuary operating window:{" "}
                      <strong>{selectedSpaceSchedule.available_from || "Today"}</strong> to{" "}
                      <strong>{selectedSpaceSchedule.available_to || "Ongoing"}</strong>
                      {selectedSpaceSchedule.open_time && selectedSpaceSchedule.close_time && (
                        <span className="text-muted-foreground ml-1">
                          ({selectedSpaceSchedule.summary})
                        </span>
                      )}
                    </span>
                  </div>
                )}

                <AuraBookingCalendar
                  selectedDate={selectedDate}
                  onDateChange={setSelectedDate}
                  availableSlots={availableSlots}
                  selectedTime={selectedTime}
                  onTimeChange={setSelectedTime}
                  loadingSlots={loadingSlots}
                  durationMin={duration}
                  formatSlot={formatSlot}
                  practitionerSlug={selectedPractitioner?.slug}
                  spaceSchedule={selectedSpaceSchedule}
                  spaceId={selectedSpace?.id}
                />
              </section>

              {/* STEP 5: Contact Details */}
              <section className="rounded-3xl border border-border bg-card p-6 md:p-8 shadow-soft space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] tracking-widest uppercase font-semibold text-accent">Step 4 · Your Details</span>
                  {!user && (
                    <Link
                      to={`/auth?view=signin&redirect=${encodeURIComponent(`/book${practitionerSlug ? `?practitioner=${practitionerSlug}` : ""}`)}`}
                      className="text-xs text-primary hover:underline font-medium"
                    >
                      Already have an account? Sign in
                    </Link>
                  )}
                </div>

                {!user && (
                  <p className="text-xs text-muted-foreground rounded-2xl bg-secondary/40 px-3.5 py-2.5 border border-border/60">
                    Booking as a guest — only your email address is required. We’ll send your confirmation and session details there, no password needed.
                  </p>
                )}

                <div className="grid sm:grid-cols-3 gap-3 pt-1">
                  <div className="space-y-1.5">
                    <Label htmlFor="b-email" className="text-xs">
                      Email {!user && <span className="text-destructive">*</span>}
                    </Label>
                    <Input id="b-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="rounded-xl h-11 bg-background" placeholder="you@email.com" required />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="b-name" className="text-xs">
                      Your Name {!user && <span className="text-muted-foreground font-normal">(Optional)</span>}
                    </Label>
                    <Input id="b-name" value={name} onChange={(e) => setName(e.target.value)} className="rounded-xl h-11 bg-background" placeholder="Full name" />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="b-phone" className="text-xs">
                      Phone {!user && <span className="text-muted-foreground font-normal">(Optional)</span>}
                    </Label>
                    <Input id="b-phone" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className="rounded-xl h-11 bg-background" placeholder="+91" />
                  </div>
                </div>
              </section>

            </div>

            {/* RIGHT COLUMN: Sticky Order Summary & Pay CTA (5 Columns) */}
            <aside className="lg:col-span-5 lg:sticky lg:top-24 space-y-6">
              <div className="rounded-3xl border border-border bg-card p-6 md:p-8 shadow-soft space-y-6">
                <div className="flex items-center justify-between pb-4 border-b border-border">
                  <span className="font-display text-xl text-foreground">Session Summary</span>
                  <span className="text-[11px] text-accent tracking-widest uppercase font-medium flex items-center gap-1">
                    <Sparkles className="size-3" /> Kusala
                  </span>
                </div>

                {/* Selected Guide & Service Header */}
                {selectedPractitioner && (
                  <div className="flex items-center gap-3.5 pb-4 border-b border-border">
                    <div className="size-12 rounded-xl bg-secondary overflow-hidden shrink-0 border border-border">
                      {selectedPractitioner.image_url ? (
                        <img src={selectedPractitioner.image_url} alt={selectedPractitioner.name} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full grid place-items-center text-xs text-muted-foreground font-medium">Guide</div>
                      )}
                    </div>
                    <div>
                      <h4 className="font-medium text-sm text-foreground">{selectedPractitioner.name}</h4>
                      <p className="text-xs text-muted-foreground">{selectedService?.name || selectedPractitioner.craft}</p>
                    </div>
                  </div>
                )}

                {/* Quick specs */}
                <div className="space-y-3 text-xs">
                  {/* <div className="flex items-center justify-between text-muted-foreground">
                    <span>Therapy</span>
                    <span className="font-medium text-foreground">{selectedService?.name || "Standard Session"} ({duration}m)</span>
                  </div> */}
                  <div className="flex items-center justify-between text-muted-foreground">
                    <span>Date &amp; Time</span>
                    <span className={cn("font-medium", selectedTime ? "text-foreground" : "text-amber-600 dark:text-amber-400")}>
                      {formatDateDisplay(selectedDate)}
                      {selectedTime ? (
                        ` · ${formatSlot(selectedTime).start}`
                      ) : loadingSlots ? (
                        " · Checking slots…"
                      ) : availableSlots.length === 0 ? (
                        " · No slots available"
                      ) : (
                        " · Select time"
                      )}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-muted-foreground">
                    <span>Location</span>
                    <span className="font-medium text-foreground">
                      {location === "studio"
                        ? (selectedPractitioner?.studio_name || "Practitioner's Studio")
                        : location === "centre"
                        ? (selectedCentre || "Partner Centre")
                        : location === "host"
                        ? "At your Home"
                        : "Virtual Video"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-muted-foreground">
                    <span>Circle</span>
                    <span className="font-medium text-foreground">{groupSize === 1 ? "1 person (Solo)" : `${groupSize} people (Group)`}</span>
                  </div>
                </div>

                {/* Coupon */}
                <div className="pt-2">
                  {appliedCoupon ? (
                    <div className="flex items-center justify-between rounded-xl border border-accent/30 bg-accent-soft px-4 py-2.5">
                      <span className="flex items-center gap-1.5 text-xs font-medium text-accent">
                        <Tag className="size-3.5" /> {appliedCoupon.code} applied — {appliedCoupon.discountPercent}% off
                      </span>
                      <button
                        type="button"
                        onClick={handleRemoveCoupon}
                        className="text-muted-foreground hover:text-foreground"
                        aria-label="Remove coupon"
                      >
                        <X className="size-3.5" />
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      <div className="flex gap-2">
                        <Input
                          value={couponInput}
                          onChange={(e) => { setCouponInput(e.target.value); setCouponError(""); }}
                          placeholder="Have a coupon code?"
                          className="rounded-xl h-11 bg-background flex-1 uppercase placeholder:normal-case"
                        />
                        <Button
                          type="button"
                          variant="outline"
                          onClick={handleApplyCoupon}
                          disabled={!couponInput.trim() || validatingCoupon}
                          className="rounded-xl h-11 px-5 shrink-0"
                        >
                          {validatingCoupon ? "Checking…" : "Apply"}
                        </Button>
                      </div>
                      {couponError && <p className="text-xs text-destructive">{couponError}</p>}
                    </div>
                  )}
                </div>

                {/* Pricing Breakdown */}
                <div className="pt-4 border-t border-border space-y-2.5 text-xs">
                  <div className="flex items-center justify-between text-muted-foreground">
                    <span>Practitioner Session Fee {isGroup ? `(${groupSize} people)` : "(Solo)"}</span>
                    <span className="font-medium text-foreground">{formatINR(practitionerSubtotal)}</span>
                  </div>
                  {couponDiscount > 0 && (
                    <div className="flex items-center justify-between text-accent font-medium">
                      <span>Coupon {appliedCoupon?.code} (−{appliedCoupon?.discountPercent}%)</span>
                      <span>−{formatINR(couponDiscount)}</span>
                    </div>
                  )}
                  {ENABLE_GST && practitionerTax > 0 && (
                    <div className="flex items-center justify-between text-muted-foreground">
                      <span>Session Tax ({Math.round(SESSION_TAX_RATE * 100)}%)</span>
                      <span>{formatINR(practitionerTax)}</span>
                    </div>
                  )}

                  {spaceFee && (
                    <div className="pt-2 border-t border-dashed border-border/70 space-y-2">
                      <div className="flex items-center justify-between text-muted-foreground">
                        <span>Partner Space Fee ({spaceFee.durationHours} {spaceFee.durationHours === 1 ? 'hr' : 'hrs'})</span>
                        <span className="font-medium text-foreground">{formatINR(spaceSubtotal)}</span>
                      </div>
                      {ENABLE_GST && spaceGst > 0 && (
                        <div className="flex items-center justify-between text-muted-foreground">
                          <span>Space GST ({spaceFee.gstPercent}%)</span>
                          <span>{formatINR(spaceGst)}</span>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="flex items-center justify-between text-muted-foreground">
                    <span>Booking Fee (Non-refundable)</span>
                    <span className="font-medium text-foreground">{formatINR(bookingFeeInr)}</span>
                  </div>
                  {creditApplied > 0 && (
                    <div className="flex items-center justify-between text-accent font-medium pt-1">
                      <span>Referral credit applied</span>
                      <span>−{formatINR(creditApplied)}</span>
                    </div>
                  )}
                  <div className="flex items-center justify-between pt-3 border-t border-border text-base font-display">
                    <span>Total payable</span>
                    <span className="text-primary text-xl font-bold">{formatINR(payable)}</span>
                  </div>
                </div>

                {/* Hour Space Cancellation Policy Notice */}
                {isHourSpace && (
                  <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-900 dark:text-amber-200 space-y-1">
                    <p className="font-semibold flex items-center gap-1.5">
                      <ShieldCheck className="size-4 text-amber-600 dark:text-amber-400 shrink-0" />
                      Hour Space Cancellation Policy
                    </p>
                    <p className="text-[11px] leading-relaxed opacity-90">
                      Cancellation can be accepted only if 12 hours prior notification is provided, with no exceptions. No refund will be provided if cancellation is not initiated within this timeframe.
                    </p>
                  </div>
                )}

                {/* Pay Button */}
                <Button
                  onClick={handlePay}
                  disabled={paying || !isFormValid}
                  className={cn(
                    "w-full rounded-full h-14 text-base font-medium shadow-soft transition-all",
                    isFormValid
                      ? "bg-primary text-primary-foreground hover:bg-primary/90"
                      : "bg-muted text-muted-foreground cursor-not-allowed"
                  )}
                >
                  {paying ? "Opening secure checkout…" : `Pay ${formatINR(payable)} securely`}
                </Button>

                {/* Trust Badges */}
                <div className="space-y-2 pt-2 text-[11px] text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="size-4 text-accent shrink-0" />
                    <span>256-bit encrypted Razorpay checkout</span>
                  </div>
                  {!isHourSpace && (
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="size-4 text-accent shrink-0" />
                      <span>Free cancellation up to 4 hours prior</span>
                    </div>
                  )}
                </div>

              </div>
            </aside>

          </div>
        </div>
      )}

      {/* Booking Confirmed Success Modal */}
      <Dialog
        open={!!bookingSuccessData}
        onOpenChange={(open) => {
          if (!open) {
            setBookingSuccessData(null);
            navigate(user ? "/account" : `/guest-login?email=${encodeURIComponent(trimmedEmail)}`);
          }
        }}
      >
        <DialogContent className="max-w-md rounded-[2.5rem] p-7 text-center space-y-5 border-border shadow-soft">
          {bookingSuccessData && (
            <>
              <div className="size-16 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 mx-auto grid place-items-center">
                <CheckCircle2 className="size-9 stroke-[2.5]" />
              </div>

              <div className="space-y-1.5">
                <DialogTitle className="font-display text-2xl text-foreground">
                  Booking Confirmed!
                </DialogTitle>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Your session payment was successful and your slot has been reserved.
                </p>
              </div>

              <div className="rounded-2xl border border-border/80 bg-secondary/30 p-4 text-left text-xs space-y-2.5">
                <div className="flex justify-between items-center pb-2 border-b border-border/60">
                  <span className="text-muted-foreground">Guide</span>
                  <span className="font-medium text-foreground">{bookingSuccessData.practitionerName}</span>
                </div>
                <div className="flex justify-between items-center pb-2 border-b border-border/60">
                  <span className="text-muted-foreground">Therapy / Session</span>
                  <span className="font-medium text-foreground">{bookingSuccessData.serviceName}</span>
                </div>
                <div className="flex justify-between items-center pb-2 border-b border-border/60">
                  <span className="text-muted-foreground">Date &amp; Time</span>
                  <span className="font-medium text-foreground">{bookingSuccessData.date} · {bookingSuccessData.time}</span>
                </div>
                <div className="flex justify-between items-center pb-2 border-b border-border/60">
                  <span className="text-muted-foreground">Location</span>
                  <span className="font-medium text-foreground">{bookingSuccessData.location}</span>
                </div>
                <div className="flex justify-between items-center pt-0.5">
                  <span className="text-muted-foreground font-medium">Total Paid</span>
                  <span className="font-bold text-primary text-sm">{formatINR(bookingSuccessData.amount)}</span>
                </div>
              </div>

              <p className="text-[11px] text-muted-foreground">
                A confirmation email with session details and directions has been sent to your email.
              </p>

              <div className="pt-2 flex flex-col gap-2">
                {user ? (
                  <Button
                    onClick={() => {
                      setBookingSuccessData(null);
                      navigate("/account");
                    }}
                    className="w-full h-12 rounded-full bg-primary text-primary-foreground font-medium"
                  >
                    View My Sessions in Account
                  </Button>
                ) : (
                  <>
                    <Button
                      onClick={() => {
                        setBookingSuccessData(null);
                        navigate(`/guest-login?email=${encodeURIComponent(trimmedEmail)}`);
                      }}
                      className="w-full h-12 rounded-full bg-primary text-primary-foreground font-medium"
                    >
                      View Booking via Guest Login
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => {
                        setBookingSuccessData(null);
                        navigate(`/auth?view=signup&email=${encodeURIComponent(trimmedEmail)}`);
                      }}
                      className="w-full h-11 rounded-full text-xs font-medium"
                    >
                      Create Permanent Account
                    </Button>
                  </>
                )}
                <Button
                  variant="ghost"
                  onClick={() => {
                    setBookingSuccessData(null);
                    window.location.reload();
                  }}
                  className="w-full h-10 rounded-full text-xs text-muted-foreground hover:text-foreground"
                >
                  Book Another Session
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      <Footer />
    </main>
  );
};

export default Book;
