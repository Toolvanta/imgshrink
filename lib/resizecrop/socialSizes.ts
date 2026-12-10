// Social media image size presets. Sizes go stale: keep this table dated. No DOM.

import type { Rect } from "./geometry.ts";

export const SIZES_UPDATED = "2026-12";
export const SIZES_UPDATED_LABEL = "Dec 2026";

export type SocialPreset = {
  id: string;
  platform: string;
  name: string;
  w: number;
  h: number;
  /** Safe area as fractions of the image (x, y, w, h in 0..1): keep key content inside. */
  safe?: { x: number; y: number; w: number; h: number; label: string };
  /** The platform shows the image inside a circle. */
  circle?: boolean;
  /** Platform upload limit in bytes. */
  maxBytes?: number;
};

const storySafe = { x: 0, y: 250 / 1920, w: 1, h: (1920 - 250 - 340) / 1920, label: "Story UI-safe area (keep text clear of the top 250 px and bottom 340 px)" };

export const SOCIAL_PRESETS: SocialPreset[] = [
  { id: "instagram-post", platform: "Instagram", name: "Post (4:5)", w: 1080, h: 1350 },
  { id: "instagram-square", platform: "Instagram", name: "Square post", w: 1080, h: 1080 },
  { id: "instagram-story", platform: "Instagram", name: "Story & Reel", w: 1080, h: 1920, safe: storySafe },
  { id: "instagram-profile", platform: "Instagram", name: "Profile picture", w: 320, h: 320, circle: true },
  { id: "facebook-post", platform: "Facebook", name: "Post", w: 1200, h: 630 },
  { id: "facebook-cover", platform: "Facebook", name: "Cover photo", w: 851, h: 315 },
  { id: "facebook-event", platform: "Facebook", name: "Event cover", w: 1920, h: 1005 },
  { id: "x-post", platform: "X", name: "Post image", w: 1600, h: 900, maxBytes: 5 * 1024 * 1024 },
  { id: "x-header", platform: "X", name: "Header", w: 1500, h: 500, maxBytes: 5 * 1024 * 1024 },
  { id: "linkedin-post", platform: "LinkedIn", name: "Post", w: 1200, h: 627 },
  { id: "linkedin-banner", platform: "LinkedIn", name: "Banner", w: 1584, h: 396 },
  { id: "youtube-thumbnail", platform: "YouTube", name: "Thumbnail", w: 1280, h: 720, maxBytes: 2 * 1024 * 1024 },
  {
    id: "youtube-banner",
    platform: "YouTube",
    name: "Channel banner",
    w: 2560,
    h: 1440,
    safe: { x: (2560 - 1546) / 2 / 2560, y: (1440 - 423) / 2 / 1440, w: 1546 / 2560, h: 423 / 1440, label: "Safe area visible on every device (1546 × 423 px)" },
    maxBytes: 6 * 1024 * 1024,
  },
  { id: "tiktok", platform: "TikTok", name: "Video cover", w: 1080, h: 1920, safe: storySafe },
  { id: "pinterest-pin", platform: "Pinterest", name: "Pin (2:3)", w: 1000, h: 1500 },
  { id: "whatsapp-status", platform: "WhatsApp", name: "Status", w: 1080, h: 1920, safe: storySafe },
  { id: "threads-post", platform: "Threads", name: "Post", w: 1080, h: 1350 },
];

export function presetLabel(p: SocialPreset): string {
  return `${p.platform} ${p.name}`;
}

/** Lowercase, hyphenated slug safe for file names. */
export function slugify(text: string): string {
  return (
    text
      .normalize("NFKD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "image"
  );
}

/** "My Photo.png" + preset instagram-post + "jpg" -> "my-photo-instagram-post.jpg". */
export function presetFileName(fileName: string, presetId: string, ext: string): string {
  const dot = fileName.lastIndexOf(".");
  const base = dot > 0 ? fileName.slice(0, dot) : fileName;
  return `${slugify(base)}-${presetId}.${ext}`;
}

/** Safe-zone rectangle in output pixels for a preset rendered at (outW, outH). */
export function safeZoneRect(preset: SocialPreset, outW: number, outH: number): Rect | null {
  if (!preset.safe) return null;
  const { x, y, w, h } = preset.safe;
  return { x: Math.round(x * outW), y: Math.round(y * outH), w: Math.round(w * outW), h: Math.round(h * outH) };
}

export type CustomPreset = { id: string; name: string; w: number; h: number };

/** Validates a custom preset entered by the user; returns an error message or null. */
export function validateCustomPreset(name: string, w: number, h: number): string | null {
  if (!name.trim()) return "Give the preset a name.";
  if (!Number.isInteger(w) || !Number.isInteger(h) || w < 16 || h < 16 || w > 8000 || h > 8000) {
    return "Width and height must be whole numbers between 16 and 8000 px.";
  }
  return null;
}
