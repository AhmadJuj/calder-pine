export const INSTAGRAM_URL = "https://www.instagram.com/emerald_belts/";

/** Social profiles shown in the footer and phone menu. A profile with an empty url stays hidden until its page exists. */
const profiles = [
  { name: "Instagram", url: INSTAGRAM_URL, icon: "instagram" },
  { name: "TikTok", url: "", icon: "tiktok" },
  { name: "Facebook", url: "", icon: "facebook" },
] as const;

export const SOCIALS = profiles.filter((p) => p.url !== "");
