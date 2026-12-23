import { api } from "./api";

export interface EventPricingBreakdown {
  baseAmount: number;
  gstPercentage: number;
  gstAmount: number;
  bookingFeeInr?: number;
  totalAmount: number;
  amountPaise: number;
  currency: string;
  unitPrice?: number;
  ticketQuantity?: number;
}

export interface EventGuide {
  name: string;
  craft: string;
  slug?: string;
  photo?: string;
}

export interface EventExpectSection {
  title: string;
  items: string[];
}

export interface StaticEvent {
  id: string;
  title: string;
  subtitle: string;
  badge?: string;
  guide: EventGuide;
  guides?: EventGuide[];
  description: string;
  schedule: {
    date: string;
    isoDate: string;
    time: string;
    sessionOptions?: string[];
    duration: string;
    venue: string;
    status: string;
  };
  pricing: {
    basePriceInr: number;
    currency: string;
  };
  expectSections?: EventExpectSection[];
  whatToExpect: string[];
  goodToKnow: string[];
  image: string;
  video?: string;
  sortOrder?: number;
  isActive?: boolean;
  pricingBreakdown: EventPricingBreakdown;
}

export type KusalaEvent = StaticEvent;

export interface EventBooking {
  id: string;
  event_id: string;
  event_name: string;
  user_id?: string | null;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  ticket_quantity?: number;
  ticket_price?: number;
  base_amount: number;
  gst_percentage: number;
  gst_amount: number;
  booking_fee_inr?: number;
  session_slot?: string;
  event_schedule?: StaticEvent["schedule"];
  total_amount: number;
  currency: string;
  razorpay_order_id: string;
  razorpay_payment_id?: string | null;
  payment_status: "PENDING" | "SUCCESS" | "FAILED";
  booking_status: "PENDING" | "CONFIRMED" | "CANCELLED";
  created_at: string;
  updated_at: string;
}

export interface CreateEventOrderPayload {
  eventId: string;
  customerEmail: string;
  customerName?: string;
  customerPhone?: string;
  ticketQuantity?: number;
  dietaryRequirements?: string;
  sessionSlot?: string;
}

export interface CreateEventOrderResponse {
  orderId: string;
  amount: number;
  currency: string;
  keyId: string;
  pricing: EventPricingBreakdown;
  event: {
    id: string;
    title: string;
    subtitle: string;
    schedule: {
      date: string;
      time: string;
      venue: string;
    };
  };
  booking?: EventBooking;
}

export interface VerifyEventPaymentPayload {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

export interface VerifyEventPaymentResponse {
  success: boolean;
  message?: string;
  booking: EventBooking;
}

export interface EventBookingStatusResponse {
  isBooked: boolean;
  totalTickets?: number;
  booking?: EventBooking | null;
  bookings?: EventBooking[];
}

/**
 * Fetch all available events
 */
export async function listEvents() {
  return api<{ events: StaticEvent[] }>("/api/events");
}

/**
 * Admin: Fetch all events including inactive ones
 */
export async function listAdminEvents() {
  return api<{ events: StaticEvent[] }>("/api/events/admin/all");
}

/**
 * Admin: Create a new event
 */
export async function createEvent(payload: Partial<StaticEvent> & { title: string }) {
  return api<{ event: StaticEvent }>("/api/events", {
    method: "POST",
    body: payload,
  });
}

/**
 * Admin: Update an existing event
 */
export async function updateEvent(eventId: string, payload: Partial<StaticEvent>) {
  return api<{ event: StaticEvent }>(`/api/events/${encodeURIComponent(eventId)}`, {
    method: "PATCH",
    body: payload,
  });
}

/**
 * Admin: Delete (or soft-deactivate) an event
 */
export async function deleteEvent(eventId: string, soft = false) {
  return api<{ deleted?: boolean; event?: StaticEvent }>(`/api/events/${encodeURIComponent(eventId)}${soft ? "?soft=true" : ""}`, {
    method: "DELETE",
  });
}

/**
 * Fetch a single event by ID
 */
export async function getEvent(eventId: string) {
  return api<{ event: StaticEvent }>(`/api/events/${eventId}`);
}

/**
 * Create a Razorpay order on backend for an event booking
 */
export async function createEventOrder(payload: CreateEventOrderPayload) {
  return api<CreateEventOrderResponse>("/api/events/bookings/create-order", {
    method: "POST",
    body: payload,
  });
}

/**
 * Verify Razorpay payment signature on backend
 */
export async function verifyEventPayment(payload: VerifyEventPaymentPayload) {
  return api<VerifyEventPaymentResponse>("/api/events/bookings/verify-payment", {
    method: "POST",
    body: payload,
  });
}

/**
 * List booked events for authenticated user
 */
export async function getMyEventBookings() {
  return api<{ bookings: EventBooking[] }>("/api/events/bookings");
}

/**
 * Check if the authenticated user has already booked a specific event
 */
export async function getEventBookingStatus(eventId: string) {
  return api<EventBookingStatusResponse>(`/api/events/bookings/status/${eventId}`);
}

/**
 * Get single event booking by ID
 */
export async function getEventBooking(id: string) {
  return api<{ booking: EventBooking }>(`/api/events/bookings/${id}`);
}

