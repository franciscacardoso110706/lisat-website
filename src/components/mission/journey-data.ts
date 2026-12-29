// LISAT · Mission · the timeline, one object per step. To add a step or a photo, edit only this file.
// Every date and fact here is public. The source is written next to each step.
export type Photo = { src: string; alt: string; caption: string };
export type Step = { date: string; short: string; title: string; text: string; photos: Photo[]; link?: { label: string; href: string } };

export const NOW = 6; // position of the step the team is in today (the first step is 0)

export const steps: Step[] = [
  {
    // lisat.space/updates/two-years-of-lisat (11 March 2024) and uniarea.com, 28 Feb 2025 (seven members)
    date: "March 2024", short: "Mar 2024",
    title: "Seven students, one idea",
    text: "LISAT starts at Instituto Superior Técnico with a team of seven and a clear goal: to build Lisbon’s next satellite.",
    photos: [{ src: "/images/updates/altice-01.jpg", alt: "The LISAT team in front of a large satellite dish", caption: "The team at MEO, December 2024" }],
    link: { label: "Two years of LISAT", href: "/updates/two-years-of-lisat" },
  },
  {
    // ptspace.pt, 20 Nov 2026 (challenge from the Navy) and lisat.space/updates/cinav-lab-inauguration
    date: "November 2024", short: "Nov 2024",
    title: "The Navy sets the challenge",
    text: "Ships and aircraft cannot watch all of Portugal’s sea. LISAT-01 will listen from orbit for the signals ships send to say who and where they are.",
    photos: [
      { src: "/images/updates/cinav-01.jpg", alt: "Four LISAT members at the opening of CINAV-Lab", caption: "LISAT at the opening of the Navy’s CINAV-Lab" },
      { src: "/images/updates/cinav-04.jpg", alt: "Guests and Navy officers talking at CINAV-Lab", caption: "Opening day at CINAV-Lab" },
    ],
    link: { label: "Inside CINAV-Lab", href: "/updates/cinav-lab-inauguration" },
  },
  {
    // Text already on the Mission page
    date: "April 2025", short: "Apr 2025",
    title: "The plan goes on paper",
    text: "The first full report sets out how the mission works, what each part of the satellite needs and how everything will be tested.",
    photos: [{ src: "/images/mission/team-work-01.jpg", alt: "LISAT members around a meeting table", caption: "A working session at Thales" }],
  },
  {
    // lisat.space/updates/cubesat-portugal-bootcamp
    date: "May 2025", short: "May 2025",
    title: "Three days with the experts",
    text: "At the CubeSat Portugal bootcamp, the team puts its questions to engineers from the Portuguese Space Agency, D-\u2060Orbit and IST NanoSat Lab.",
    photos: [
      { src: "/images/updates/bootcamp-02.jpg", alt: "LISAT members explaining their work to an engineer", caption: "Explaining the design, face to face" },
      { src: "/images/updates/bootcamp-04.jpg", alt: "LISAT members in conversation at the bootcamp", caption: "One of the mentoring sessions" },
      { src: "/images/mission/hero-team.jpg", alt: "The LISAT team on the CubeSat Portugal stage", caption: "The team at the end of the bootcamp" },
    ],
    link: { label: "The bootcamp", href: "/updates/cubesat-portugal-bootcamp" },
  },
  {
    // lisat.space/updates/critical-design-review
    date: "December 2025", short: "Dec 2025",
    title: "500 pages in front of a jury",
    text: "In the Critical Design Review, the team defends every decision behind LISAT-01, with more than 500 pages of technical work to back them up.",
    photos: [
      { src: "/images/updates/cdr-03.jpg", alt: "The LISAT team following the jury’s questions", caption: "Listening to the jury’s questions" },
      { src: "/images/updates/cdr-05.jpg", alt: "LISAT members at their laptops during the review", caption: "Finding the right page, fast" },
      { src: "/images/updates/cdr-02.jpg", alt: "LISAT members around the table at the review", caption: "Around the table on review day" },
    ],
    link: { label: "The review", href: "/updates/critical-design-review" },
  },
  {
    // lisat.space/updates/smallsat-europe-2026
    date: "May 2026", short: "May 2026",
    title: "From Lisbon to Amsterdam",
    text: "The team presents the project at SmallSat Europe, the largest small satellite conference in Europe, and meets the people who build them for a living.",
    photos: [
      { src: "/images/updates/smallsat-02.jpg", alt: "LISAT members in team sweatshirts at SmallSat Europe", caption: "LISAT at SmallSat Europe" },
      { src: "/images/updates/smallsat-06.jpg", alt: "The LISAT group at SmallSat Europe 2026", caption: "The group in Amsterdam" },
      { src: "/images/updates/smallsat-01.jpg", alt: "LISAT members talking on the event floor", caption: "On the event floor" },
    ],
    link: { label: "Three days in Amsterdam", href: "/updates/smallsat-europe-2026" },
  },
  {
    // ptspace.pt, 20 Nov 2026, and photographs of LISAT-01
    date: "November 2026", short: "Nov 2026",
    title: "One of four finalists",
    text: "The drawings are now a real satellite, presented in Lisbon as a CubeSat Portugal finalist. The Portuguese Space Agency is evaluating all four.",
    photos: [
      { src: "/images/mission/lisat-01-inside.jpg", alt: "LISAT-01 with one side open, showing its circuit boards", caption: "LISAT-01 with one side open" },
      { src: "/images/mission/lisat-01-boards.jpg", alt: "Close view of the circuit boards inside LISAT-01", caption: "The boards inside" },
      { src: "/images/mission/lisat-01-complete.jpg", alt: "LISAT-01 with all its sides closed", caption: "LISAT-01, closed" },
    ],
    link: { label: "Read it on ptspace.pt", href: "https://ptspace.pt/pt/nanossatelites-universitarios-disputam-viagem-ao-espaco/" },
  },
  {
    // ptspace.pt, 20 Nov 2026 (result expected at the end of the first quarter of 2027)
    date: "Early 2027", short: "2027",
    title: "Next stop: orbit?",
    text: "The agency expects to announce by the end of March which satellite gets the chance to launch. If it is ours, LISAT-01 starts listening.",
    photos: [{ src: "/images/mission/earth-night.jpg", alt: "Portugal and the Atlantic at night, seen from orbit", caption: "Illustration" }],
  },
];
