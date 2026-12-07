import { api } from "@/lib/api";

export type Review = {
  id: string;
  practitioner_id: string;
  booking_id: string | null;
  rating: number;
  comment: string | null;
  status: "pending" | "approved" | "rejected";
  created_at: string;
  client_name?: string | null;
};

export interface PractitionerReviewsResponse {
  data: Review[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface PractitionerRatingSummary {
  averageRating: number;
  reviewCount: number;
  reviews: Review[];
}

export const listPractitionerReviews = (
  practitionerId: string,
  params?: { page?: number; limit?: number }
) => {
  const qs = new URLSearchParams();
  if (params?.page) qs.append("page", String(params.page));
  if (params?.limit) qs.append("limit", String(params.limit));
  const query = qs.toString();
  return api<PractitionerReviewsResponse>(
    `/api/reviews/practitioner/${encodeURIComponent(practitionerId)}${query ? `?${query}` : ""}`
  );
};

export const fetchPractitionerRatingSummary = async (
  practitionerId: string,
  fallbackRating?: number | null
): Promise<PractitionerRatingSummary> => {
  const fallback = Number(fallbackRating || 0);
  try {
    const res = await listPractitionerReviews(practitionerId, { page: 1, limit: 100 });
    const reviews = res.data || [];
    const reviewCount = res.pagination?.total ?? reviews.length;

    let averageRating = fallback;
    if (reviews.length > 0 && (reviewCount <= reviews.length || fallback <= 0)) {
      const sum = reviews.reduce((acc, r) => acc + (Number(r.rating) || 0), 0);
      averageRating = Number((sum / reviews.length).toFixed(1));
    }

    return {
      averageRating: Number.isFinite(averageRating) ? averageRating : 0,
      reviewCount: Math.max(0, Number(reviewCount) || 0),
      reviews,
    };
  } catch {
    return {
      averageRating: Number.isFinite(fallback) ? fallback : 0,
      reviewCount: 0,
      reviews: [],
    };
  }
};

export const getRatingDisplayInfo = (
  practitionerRating?: number | null,
  summary?: PractitionerRatingSummary
) => {
  const reviewCount = summary?.reviewCount ?? 0;
  const rawAvg = summary && summary.averageRating > 0
    ? summary.averageRating
    : Number(practitionerRating || 0);
  const averageRating = Number.isFinite(rawAvg) ? rawAvg : 0;
  const reviews = summary?.reviews ?? [];
  const hasRatingOrReviews = averageRating > 0 || reviewCount > 0;

  return {
    hasRatingOrReviews,
    averageRating,
    reviewCount,
    reviews,
  };
};

export const submitReview = (fields: { practitioner_id: string; booking_id?: string; rating: number; comment?: string }) =>
  api<{ message: string; data: Review }>("/api/reviews", {
    method: "POST",
    body: fields,
  });

// The logged-in client's own submitted reviews — used to show "already
// reviewed" instead of offering the form again for a booking.
export const listMyReviews = () =>
  api<{ reviews: Review[] }>("/api/reviews/mine");
