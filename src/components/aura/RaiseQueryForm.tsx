import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { submitContact } from "@/lib/contactApi";
import { useAuth } from "@/hooks/useAuth";
import { CheckCircle2, Loader2, MessageSquare, Send } from "lucide-react";
import { toast } from "sonner";

const QUERY_CATEGORIES = [
  "Booking or Rescheduling Issue",
  "Payment or Refund",
  "Online Session Link / Access",
  "Practitioner Feedback",
  "Account / Technical Issue",
  "General Query",
] as const;

export interface RaiseQueryFormProps {
  defaultName?: string;
  defaultEmail?: string;
  defaultPhone?: string;
  defaultCategory?: string;
  onSuccess?: () => void;
  onCancel?: () => void;
  submitLabel?: string;
}

export function RaiseQueryForm({
  defaultName = "",
  defaultEmail = "",
  defaultPhone = "",
  defaultCategory = QUERY_CATEGORIES[0],
  onSuccess,
  onCancel,
  submitLabel = "Submit Query",
}: RaiseQueryFormProps) {
  const { user, profile } = useAuth();

  const resolvedDefaultName = defaultName || profile?.full_name || user?.email?.split("@")[0] || "";
  const resolvedDefaultEmail = defaultEmail || user?.email || "";
  const resolvedDefaultPhone = defaultPhone || profile?.phone || "";

  const [name, setName] = useState(resolvedDefaultName);
  const [email, setEmail] = useState(resolvedDefaultEmail);
  const [phone, setPhone] = useState(resolvedDefaultPhone);
  const [category, setCategory] = useState(defaultCategory);
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!name && resolvedDefaultName) setName(resolvedDefaultName);
  }, [resolvedDefaultName, name]);

  useEffect(() => {
    if (!email && resolvedDefaultEmail) setEmail(resolvedDefaultEmail);
  }, [resolvedDefaultEmail, email]);

  useEffect(() => {
    if (!phone && resolvedDefaultPhone) setPhone(resolvedDefaultPhone);
  }, [resolvedDefaultPhone, phone]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const trimmedSubject = subject.trim();
    const trimmedMessage = message.trim();

    if (!trimmedName || !trimmedEmail || !trimmedSubject || !trimmedMessage) {
      toast.error("Please fill in your name, email, subject, and query details.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await submitContact({
        name: trimmedName,
        email: trimmedEmail,
        phone: phone.trim() || undefined,
        category,
        subject: trimmedSubject,
        message: trimmedMessage,
        type: "query",
      });
      toast.success(res.message || "Your query has been sent to our team via email!");
      setSubject("");
      setMessage("");
      setSubmitted(true);
      onSuccess?.();
    } catch (err: any) {
      toast.error(err?.message || "Could not submit your query. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted && !onSuccess) {
    return (
      <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/5 p-6 text-center space-y-3">
        <div className="size-11 rounded-full bg-emerald-500/15 text-emerald-700 mx-auto grid place-items-center">
          <CheckCircle2 className="size-6" />
        </div>
        <h3 className="font-display text-xl text-foreground">Query submitted</h3>
        <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
          We’ve emailed your query to our team and sent a confirmation copy to{" "}
          <span className="font-medium text-foreground">{email}</span>.
        </p>
        <Button
          type="button"
          variant="outline"
          onClick={() => setSubmitted(false)}
          className="rounded-full h-10 px-5 text-xs"
        >
          Raise another query
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="query-category" className="text-xs font-medium text-foreground">
          Topic / Category
        </Label>
        <Select value={category} onValueChange={setCategory}>
          <SelectTrigger id="query-category" className="rounded-xl bg-background border-border text-xs h-10">
            <SelectValue placeholder="Select category" />
          </SelectTrigger>
          <SelectContent className="rounded-xl">
            {QUERY_CATEGORIES.map((cat) => (
              <SelectItem key={cat} value={cat}>
                {cat}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid sm:grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="query-name" className="text-xs font-medium text-foreground">
            Your Name <span className="text-destructive">*</span>
          </Label>
          <Input
            id="query-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Full name"
            className="rounded-xl bg-background border-border text-xs h-10"
            required
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="query-email" className="text-xs font-medium text-foreground">
            Email <span className="text-destructive">*</span>
          </Label>
          <Input
            id="query-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@email.com"
            className="rounded-xl bg-background border-border text-xs h-10"
            required
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="query-phone" className="text-xs font-medium text-foreground">
          Phone <span className="text-muted-foreground font-normal">(Optional)</span>
        </Label>
        <Input
          id="query-phone"
          type="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="+91"
          className="rounded-xl bg-background border-border text-xs h-10"
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="query-subject" className="text-xs font-medium text-foreground">
          Subject / Issue Summary <span className="text-destructive">*</span>
        </Label>
        <Input
          id="query-subject"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="Brief summary of your issue or query"
          className="rounded-xl bg-background border-border text-xs h-10"
          maxLength={150}
          required
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="query-message" className="text-xs font-medium text-foreground">
          Description <span className="text-destructive">*</span>
        </Label>
        <Textarea
          id="query-message"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Share session date, booking ID, or details so we can help quickly..."
          rows={4}
          className="rounded-xl bg-background border-border text-xs resize-none"
          required
        />
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
        {onCancel && (
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            disabled={submitting}
            className="rounded-full h-10 text-xs px-5"
          >
            Cancel
          </Button>
        )}
        <Button
          type="submit"
          disabled={submitting || !name.trim() || !email.trim() || !subject.trim() || !message.trim()}
          className="rounded-full h-10 text-xs px-6 bg-primary text-primary-foreground hover:bg-primary/90 gap-1.5"
        >
          {submitting ? (
            <>
              <Loader2 className="size-3.5 animate-spin" />
              Sending…
            </>
          ) : (
            <>
              <Send className="size-3.5" />
              {submitLabel}
            </>
          )}
        </Button>
      </div>
    </form>
  );
}

export interface RaiseQueryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultName?: string;
  defaultEmail?: string;
  defaultPhone?: string;
}

export function RaiseQueryDialog({
  open,
  onOpenChange,
  defaultName,
  defaultEmail,
  defaultPhone,
}: RaiseQueryDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg rounded-3xl bg-card border-border max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-2 text-accent text-xs font-semibold uppercase tracking-wider mb-1">
            <MessageSquare className="size-4" />
            <span>Client Support</span>
          </div>
          <DialogTitle className="font-display text-2xl text-foreground">
            Raise a Query
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Having trouble with a booking, payment, or session? Send your query directly to our support team by email.
          </DialogDescription>
        </DialogHeader>

        <div className="pt-1">
          <RaiseQueryForm
            defaultName={defaultName}
            defaultEmail={defaultEmail}
            defaultPhone={defaultPhone}
            onSuccess={() => onOpenChange(false)}
            onCancel={() => onOpenChange(false)}
          />
        </div>

        <DialogFooter className="sr-only" />
      </DialogContent>
    </Dialog>
  );
}
