// Testimonials, shared so the flight page quotes them word for word.
// The classic homepage (index.astro) still keeps its own copy inline.

export interface Testimonial {
  quote: string;
  name: string;
  role: string;
}

export const testimonials: (Testimonial & { rotate: string; margin: string; delay: string | null })[] = [
  {
    quote:
      "“A truly creative and out-of-the-box thinker, the go-to person whenever you want something fresh. He translates ideas into innovative, impactful solutions that often exceed expectations.”",
    name: "Jen Tan",
    role: "SENIOR CREATIVE DIRECTOR, MUSIC TRIBE",
    rotate: "-1.5deg",
    margin: "0",
    delay: null,
  },
  {
    quote:
      "“He consistently brings a collaborative spirit and represented our team in global meetings. His ability to communicate across regions has been a real asset.”",
    name: "Dawn de Guzman",
    role: "CREATIVE OPERATIONS LEAD, MUSIC TRIBE",
    rotate: "1.2deg",
    margin: "48px 0 0",
    delay: "150",
  },
  {
    quote:
      "“An exceptional designer, mentor, and colleague. He has an incredible sense of design and can transform a simple idea into a fully functional prototype.”",
    name: "Jane Acosta",
    role: "SENIOR UI/UX DESIGNER, CASHJAR",
    rotate: "-0.8deg",
    margin: "0",
    delay: "300",
  },
];
