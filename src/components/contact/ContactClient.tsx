"use client";

import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, MapPin, Send } from "lucide-react";
import { contactSubmitSchema } from "@/lib/validation";
import { useToast } from "@/components/ui/Toast";
import type { z } from "zod";

type ContactValues = z.infer<typeof contactSubmitSchema>;

export function ContactClient() {
  const { showToast } = useToast();
  const [sent, setSent] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ContactValues>({
    resolver: zodResolver(contactSubmitSchema),
    defaultValues: {
      name: "",
      phone: "",
      email: "",
      subject: "",
      message: "",
      website: "",
    },
  });

  const onInvalid = () => {
    showToast("Please fill in the highlighted contact fields before sending.", "error");
  };

  const onSubmit = async (data: ContactValues) => {
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        showToast(json.error || "Could not send message.", "error");
        return;
      }
      setSent(true);
      reset();
      showToast("Your message has been sent to Magizhini Home Bakes!");
    } catch {
      showToast("Network error while sending message.", "error");
    }
  };

  return (
    <div className="stitched-panel p-5 sm:p-8 space-y-5">
      <h2 className="font-serif text-2xl sm:text-3xl font-bold text-cream">
        Send Us a Message
      </h2>
      <p className="text-sm text-oat">
        Planning a birthday hamper, bulk return gifts, or have a custom dietary request? Write to us directly.
      </p>

      {sent && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-leaf-badge bg-leaf/50 p-4 text-sm text-cream">
          <CheckCircle2 className="h-5 w-5 shrink-0 text-gold-bright mt-0.5" aria-hidden="true" />
          <span>Thank you for reaching out! We will reply or call you shortly.</span>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit, onInvalid)} noValidate className="space-y-4">
        <div className="visually-hidden" aria-hidden="true">
          <input type="text" tabIndex={-1} {...register("website")} />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="c-name"
              className="block text-sm font-medium text-cream mb-1"
            >
              Your Name <span className="text-rose">*</span>
            </label>
            <input
              id="c-name"
              type="text"
              autoComplete="name"
              {...register("name")}
              className="min-h-[46px] w-full rounded-xl border border-gold/40 bg-darker/80 px-3.5 py-2.5 text-base lg:text-sm text-cream"
            />
            {errors.name && (
              <p className="mt-1 text-xs text-rose">{errors.name.message}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="c-phone"
              className="block text-sm font-medium text-cream mb-1"
            >
              Mobile Number <span className="text-rose">*</span>
            </label>
            <input
              id="c-phone"
              type="tel"
              inputMode="numeric"
              autoComplete="tel-national"
              placeholder="9876543210"
              {...register("phone")}
              className="min-h-[46px] w-full rounded-xl border border-gold/40 bg-darker/80 px-3.5 py-2.5 text-base lg:text-sm text-cream"
            />
            {errors.phone && (
              <p className="mt-1 text-xs text-rose">{errors.phone.message}</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="c-email"
              className="block text-sm font-medium text-cream mb-1"
            >
              Email <span className="text-rose">*</span>
            </label>
            <input
              id="c-email"
              type="email"
              inputMode="email"
              autoComplete="email"
              {...register("email")}
              className="min-h-[46px] w-full rounded-xl border border-gold/40 bg-darker/80 px-3.5 py-2.5 text-base lg:text-sm text-cream"
            />
            {errors.email && (
              <p className="mt-1 text-xs text-rose">{errors.email.message}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="c-subject"
              className="block text-sm font-medium text-cream mb-1"
            >
              Subject <span className="text-rose">*</span>
            </label>
            <input
              id="c-subject"
              type="text"
              placeholder="Custom birthday cake / Festive hamper"
              {...register("subject")}
              className="min-h-[46px] w-full rounded-xl border border-gold/40 bg-darker/80 px-3.5 py-2.5 text-base lg:text-sm text-cream"
            />
            {errors.subject && (
              <p className="mt-1 text-xs text-rose">{errors.subject.message}</p>
            )}
          </div>
        </div>

        <div>
          <label
            htmlFor="c-message"
            className="block text-sm font-medium text-cream mb-1"
          >
            Message <span className="text-rose">*</span>
          </label>
          <textarea
            id="c-message"
            rows={4}
            placeholder="Share what you're looking for, preferred date, or quantity..."
            {...register("message")}
            className="w-full rounded-xl border border-gold/40 bg-darker/80 px-3.5 py-2.5 text-base lg:text-sm text-cream"
          />
          {errors.message && (
            <p className="mt-1 text-xs text-rose">{errors.message.message}</p>
          )}
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex min-h-[48px] w-full sm:w-auto items-center justify-center gap-2 rounded-full bg-gradient-to-r from-gold to-gold-bright px-8 py-3 text-sm font-bold text-ink shadow-lg hover:brightness-110 disabled:opacity-60 transition"
        >
          <Send className="h-4 w-4" aria-hidden="true" />
          <span>{isSubmitting ? "Sending..." : "Send Message"}</span>
        </button>
      </form>
    </div>
  );
}

export function InteractiveMapEmbed({
  title,
  src,
}: {
  title: string;
  src: string;
}) {
  const [interactive, setInteractive] = useState(false);

  return (
    <div className="relative aspect-[16/10] w-full overflow-hidden rounded-3xl border border-gold/35 bg-darker shadow-xl">
      <iframe
        title={title}
        src={src}
        className={`h-full w-full border-0 ${interactive ? "pointer-events-auto" : "pointer-events-none lg:pointer-events-auto"}`}
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
      />
      {!interactive && (
        <button
          type="button"
          onClick={() => setInteractive(true)}
          className="lg:hidden absolute inset-0 flex items-end justify-center bg-gradient-to-t from-darker/75 via-transparent to-transparent p-4"
        >
          <span className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-gold-bright/60 bg-darker/90 px-4 py-2 text-xs font-semibold text-cream shadow-lg">
            <MapPin className="h-4 w-4 text-gold-bright" aria-hidden="true" />
            Tap to interact with map
          </span>
        </button>
      )}
    </div>
  );
}
