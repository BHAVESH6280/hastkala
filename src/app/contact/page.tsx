import React from "react";
import type { Metadata } from "next";
import { ContactClient } from "@/components/contact/ContactClient";

export const metadata: Metadata = {
  title: "Contact Us",
  description:
    "Reach out to the HASTKALA curation and patron support team for orders, artisan onboarding, or craft inquiries.",
};

export default function ContactPage() {
  return (
    <div className="bg-indian-pattern min-h-[75vh]">
      <ContactClient />
    </div>
  );
}
