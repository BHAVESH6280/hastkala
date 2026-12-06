import type { FounderProfile } from "@/types/database";

export const DEFAULT_FOUNDER_PROFILE: FounderProfile = {
  id: "default",
  name: "Bhavesh Yadav",
  role_title: "Founder & Developer of HASTKALA",
  subtitle: "Student Developer · Technology & Heritage",
  headline: "Using Technology to Solve a Real-World Craft Challenge",
  bio: "Bhavesh Yadav is a student developer deeply interested in coding, technology, robotics, and applied innovation. HASTKALA represents his effort to put software engineering to work on a real-world challenge: helping India's traditional handicrafts gain stronger digital visibility and more direct access to customers.",
  inspiration:
    "Seeing how much skill and heritage exist inside traditional handmade crafts—while modern digital tools and multilingual platforms remain out of reach for many independent artisans—inspired building HASTKALA from the ground up.",
  vision:
    "Grow HASTKALA into a dependable, accessible craft platform where Indian-language voice assistants, transparent storytelling, and modern web engineering empower artisans across regions.",
  personal_message:
    "I believe technology should do more than make our lives convenient. It should create opportunities, preserve our heritage, and help people move forward. Through HASTKALA, I aim to connect India's traditional craftsmanship with the possibilities of digital innovation.",
  focus_tags: ["Coding", "Robotics", "Innovation"],
  portrait_url: null,
};

export function mergeFounderDefaults(
  row?: Partial<FounderProfile> | null
): FounderProfile {
  if (!row) return DEFAULT_FOUNDER_PROFILE;
  const focusTags =
    Array.isArray(row.focus_tags) && row.focus_tags.length > 0
      ? row.focus_tags.map((t) => t.trim()).filter(Boolean)
      : DEFAULT_FOUNDER_PROFILE.focus_tags;

  return {
    id: row.id || "default",
    name: row.name?.trim() || DEFAULT_FOUNDER_PROFILE.name,
    role_title: row.role_title?.trim() || DEFAULT_FOUNDER_PROFILE.role_title,
    subtitle: row.subtitle?.trim() || DEFAULT_FOUNDER_PROFILE.subtitle,
    headline: row.headline?.trim() || DEFAULT_FOUNDER_PROFILE.headline,
    bio: row.bio?.trim() || DEFAULT_FOUNDER_PROFILE.bio,
    inspiration: row.inspiration?.trim() || DEFAULT_FOUNDER_PROFILE.inspiration,
    vision: row.vision?.trim() || DEFAULT_FOUNDER_PROFILE.vision,
    personal_message:
      row.personal_message?.trim() || DEFAULT_FOUNDER_PROFILE.personal_message,
    focus_tags: focusTags,
    portrait_url: row.portrait_url?.trim() || null,
    updated_by: row.updated_by ?? null,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}
