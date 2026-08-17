/** All copy and data for the session, in one place. */

export type SectionMarker = {
  id: string;
  index: string;
  label: string;
};

export const SECTIONS: SectionMarker[] = [
  { id: "count-in", index: "00", label: "Count in" },
  { id: "tempo", index: "01", label: "Tempo" },
  { id: "kit", index: "02", label: "The kit" },
  { id: "set", index: "03", label: "The set" },
  { id: "phase", index: "04", label: "In phase" },
  { id: "contact", index: "05", label: "Count us in" },
];

export type Service = {
  index: string;
  name: string;
  line: string;
  detail: string;
  /** Which of the sixteen steps in the bar this service plays on. */
  pattern: number[];
  /** Pitch used for this strip when the click track is on. */
  hz: number;
};

export const SERVICES: Service[] = [
  {
    index: "01",
    name: "Brand rhythm",
    line: "Positioning, tone, and the cadence a brand actually speaks in.",
    detail: "Listening study · voice guide · messaging map · naming",
    pattern: [0, 4, 8, 12],
    hz: 196,
  },
  {
    index: "02",
    name: "Content systems",
    line: "Pillars, formats and a production model that still works in week forty.",
    detail: "Format architecture · production model · editorial calendar",
    pattern: [0, 3, 6, 10, 12],
    hz: 233,
  },
  {
    index: "03",
    name: "Film & motion",
    line: "Direction, shoot, edit, sound. Built to survive a second watch.",
    detail: "Direction · production · post · sound design · versioning",
    pattern: [0, 6, 11],
    hz: 262,
  },
  {
    index: "04",
    name: "Always-on social",
    line: "The weekly pulse. Publishing as a habit, not as a campaign.",
    detail: "Channel strategy · weekly production · community · reporting",
    pattern: [0, 2, 4, 6, 8, 10, 12, 14],
    hz: 311,
  },
  {
    index: "05",
    name: "Campaign direction",
    line: "The loud bars. Big ideas with a first frame and a last one.",
    detail: "Platform idea · integrated assets · launch · paid rollout",
    pattern: [0, 7, 8, 15],
    hz: 349,
  },
  {
    index: "06",
    name: "Creator partnerships",
    line: "Borrowing somebody else's rhythm, and doing it honestly.",
    detail: "Casting · brief writing · usage & rights · always-on rosters",
    pattern: [2, 5, 9, 13],
    hz: 415,
  },
];

export type Project = {
  index: string;
  client: string;
  discipline: string;
  year: string;
  /** Track length, because the set list is a set list. */
  runtime: string;
  result: string;
  note: string;
};

export const PROJECTS: Project[] = [
  {
    index: "01",
    client: "Orbit Athletic",
    discipline: "Brand rhythm · Always-on",
    year: "2025",
    runtime: "04:12",
    result: "3× weekly output, 41% lower cost per asset",
    note: "A run club that had never missed a Tuesday. We built the brand around that, not around the shoe.",
  },
  {
    index: "02",
    client: "Kiln & Co",
    discipline: "Film · Campaign direction",
    year: "2025",
    runtime: "03:38",
    result: "One 90-second film, nine months on air",
    note: "Ceramics move slowly. We stopped fighting it and cut the film at the speed of the wheel.",
  },
  {
    index: "03",
    client: "Meridian",
    discipline: "Content systems",
    year: "2024",
    runtime: "05:07",
    result: "Four markets, one calendar, no scramble",
    note: "Not a rebrand. A production model four regional teams could actually keep time with.",
  },
  {
    index: "04",
    client: "Paloma Records",
    discipline: "Creator partnerships",
    year: "2024",
    runtime: "02:54",
    result: "38 creators, one release week",
    note: "Everyone posted in the same 72 hours. It sounded like a scene rather than a schedule.",
  },
  {
    index: "05",
    client: "Northbound",
    discipline: "Brand rhythm · Film",
    year: "2023",
    runtime: "06:20",
    result: "Voice rebuilt, then the schedule that carries it",
    note: "The tone of voice was fine. The frequency was the problem.",
  },
];

export const CONTACT = {
  email: "hello@layaa.studio",
  socials: [
    { label: "Instagram", href: "https://instagram.com" },
    { label: "LinkedIn", href: "https://linkedin.com" },
    { label: "Vimeo", href: "https://vimeo.com" },
  ],
  availability: "Taking on three projects for 2027",
};
