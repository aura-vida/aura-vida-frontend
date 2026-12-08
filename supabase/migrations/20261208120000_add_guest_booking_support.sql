-- Guest Booking & Verification Support Migration

ALTER TABLE public.bookings
    ADD COLUMN IF NOT EXISTS guest_email text,
    ADD COLUMN IF NOT EXISTS is_guest boolean NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS idx_bookings_guest_email
    ON public.bookings (lower(guest_email))
    WHERE guest_email IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.guest_verifications (
    id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    email           text NOT NULL,
    purpose         text NOT NULL CHECK (purpose IN ('guest_login', 'guest_signup')),
    otp_hash        text NOT NULL,
    token_hash      text NOT NULL,
    expires_at      timestamptz NOT NULL,
    used_at         timestamptz,
    created_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_guest_verifications_email_purpose
    ON public.guest_verifications (lower(email), purpose, created_at DESC);

ALTER TABLE public.guest_verifications ENABLE ROW LEVEL SECURITY;

GRANT ALL ON public.guest_verifications TO service_role;
