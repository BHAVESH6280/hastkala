"use client";

import React, { useState } from "react";
import { Mail, MapPin, Send, Clock } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { useStorefront } from "@/components/providers/StorefrontProvider";
import { useToast } from "@/components/ui/ToastProvider";

export function ContactClient() {
  const { userId, userEmail, userName } = useStorefront();
  const { showToast } = useToast();

  const [name, setName] = useState(userName ?? "");
  const [email, setEmail] = useState(userEmail ?? "");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSupabaseConfigured()) {
      showToast("Supabase is not configured yet.", "error");
      return;
    }

    setSubmitting(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.from("contact_messages").insert({
        user_id: userId,
        name: name.trim(),
        email: email.trim(),
        subject: subject.trim(),
        message: message.trim(),
      });
      if (error) throw error;
      setSent(true);
      setSubject("");
      setMessage("");
      showToast("Your message has been received by the HASTKALA team.", "success");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Could not send message.",
        "error"
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 lg:grid-cols-12 gap-10">
      <div className="lg:col-span-5 space-y-6">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-terracotta">
          Get in Touch
        </p>
        <h1 className="font-serif text-4xl font-bold text-earthy">
          Contact HASTKALA
        </h1>
        <p className="text-sm text-clay leading-relaxed">
          Have a question about an order, custom craft commission, or artisan
          studio onboarding? Write to our curation and patron support desk.
        </p>

        <div className="space-y-4 pt-2 text-sm">
          <div className="flex items-start gap-3">
            <Mail className="h-5 w-5 text-terracotta shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-earthy">Patron &amp; Artisan Desk</p>
              <p className="text-clay">support@hastkala.in</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <MapPin className="h-5 w-5 text-terracotta shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-earthy">Curation Office</p>
              <p className="text-clay">Jaipur, Rajasthan, India</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Clock className="h-5 w-5 text-terracotta shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-earthy">Support Hours</p>
              <p className="text-clay">Monday – Saturday, 10:00 AM – 6:30 PM IST</p>
            </div>
          </div>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="lg:col-span-7 rounded-3xl border border-border-warm bg-surface p-6 sm:p-8 space-y-4"
      >
        <h2 className="font-serif text-2xl font-bold text-earthy">
          Send a Message
        </h2>

        {sent && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-900">
            Thank you for reaching out. Our team will respond within 1–2 business days.
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-earthy mb-1">
              Your Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-border-warm bg-cream/50 px-3 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-earthy mb-1">
              Email Address *
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-border-warm bg-cream/50 px-3 py-2.5 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-earthy mb-1">
            Subject *
          </label>
          <input
            type="text"
            required
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Order inquiry / Artisan onboarding / Custom craft"
            className="w-full rounded-xl border border-border-warm bg-cream/50 px-3 py-2.5 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-earthy mb-1">
            Message *
          </label>
          <textarea
            rows={5}
            required
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="w-full rounded-xl border border-border-warm bg-cream/50 px-3 py-2.5 text-sm"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center gap-2 rounded-full bg-terracotta px-7 py-3 text-sm font-semibold text-white hover:bg-terracotta-dark transition disabled:opacity-60"
        >
          <Send className="h-4 w-4" />
          {submitting ? "Sending..." : "Send Message"}
        </button>
      </form>
    </div>
  );
}
