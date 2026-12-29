// LISAT · Press page data. To add a story, add one object to pressItems (newest first or any order: the page sorts by date).
// title is the original title. For a story published in Portuguese, add titleEn: the page shows it in English and the original as a small line.
// Only add stories you have opened and checked. type must be "News", "Radio" or "Institutional"; lang is "PT" or "EN".
export type PressItem = { id: string; date: string; outlet: string; type: "News" | "Radio" | "Institutional"; lang: "PT" | "EN"; title: string; summary: string; url: string; cta: string; meta?: string; titleEn?: string };
export type PressFact = { big: string; text: string; src: string; url: string };

export const pressItems: PressItem[] = [
  {
    "id": "aep",
    "date": "2026-11-20",
    "outlet": "Portuguese Space Agency",
    "type": "Institutional",
    "lang": "PT",
    "title": "Nanossatélites universitários disputam viagem ao espaço",
    "summary": "The agency presents the four finalists of CubeSat Portugal. LISAT-01 is one of them, with a mission that came from a challenge set by the Portuguese Navy.",
    "url": "https://ptspace.pt/pt/nanossatelites-universitarios-disputam-viagem-ao-espaco/",
    "cta": "Read on ptspace.pt",
    "titleEn": "University nanosatellites compete for a trip to space"
  },
  {
    "id": "tecnico",
    "date": "2026-07-10",
    "outlet": "Técnico Lisboa",
    "type": "Institutional",
    "lang": "EN",
    "title": "Two years after launching a satellite, Técnico prepares a new generation of space missions",
    "summary": "Técnico's news on its next space missions names LISAT as a student team building its own satellite, guided by researchers from IST NanoSatLab.",
    "url": "https://tecnico.ulisboa.pt/en/news/campus-community/two-years-after-launching-a-satellite-tecnico-prepares-a-new-generation-of-space-missions/",
    "cta": "Read on tecnico.ulisboa.pt"
  },
  {
    "id": "eco",
    "date": "2026-07-09",
    "outlet": "ECO",
    "type": "News",
    "lang": "PT",
    "title": "Técnico prepara duas novas missões espaciais, dois anos após lançar nanossatélite",
    "summary": "ECO covers Técnico's new space missions and mentions LISAT as one of the student groups that grew around the ISTSat-1 project.",
    "url": "https://eco.sapo.pt/2026/07/09/tecnico-prepara-duas-novas-missoes-espaciais-dois-anos-apos-lancar-nanossatelite/",
    "cta": "Read on eco.sapo.pt",
    "titleEn": "Técnico prepares two new space missions, two years after launching a nanosatellite"
  },
  {
    "id": "antena1",
    "date": "2026-06-12",
    "outlet": "Antena 1 · RTP",
    "type": "Radio",
    "lang": "PT",
    "title": "LISAT - Núcleo Universitário",
    "meta": "10 min",
    "summary": "Antena 1's Sociedade programme visits the team to hear about the satellite a group of university students is building.",
    "url": "https://www.rtp.pt/play/p9821/e944628/antena-1-sociedade",
    "cta": "Listen on RTP Play",
    "titleEn": "LISAT: a university student group"
  },
  {
    "id": "uniarea",
    "date": "2025-02-28",
    "outlet": "Uniarea",
    "type": "News",
    "lang": "PT",
    "title": "LISAT: O Novo Núcleo de Estudantes do Técnico que trouxe o desenvolvimento de satélites aos estudantes universitários",
    "summary": "A profile of the new student group: how it started in 2024 with seven members, the LISAT-01 mission and the partners mentoring the team.",
    "url": "https://uniarea.com/lisat-o-novo-nucleo-de-estudantes-do-tecnico-que-trouxe-o-desenvolvimento-de-satelites-aos-estudantes-universitarios/",
    "cta": "Read on uniarea.com",
    "titleEn": "LISAT: the new Técnico student group that brought satellite development to university students"
  },
  {
    "id": "diferencial",
    "date": "2025-02-03",
    "outlet": "Diferencial",
    "type": "News",
    "lang": "PT",
    "title": "Novo núcleo de estudantes do Técnico promete construir nano-satélite até 2026",
    "summary": "Técnico's student newspaper meets the newly official group and asks about CubeSat Portugal and its plans beyond the competition.",
    "url": "https://diferencial.tecnico.ulisboa.pt/noticia/novo-nucleo-de-estudantes-do-tecnico-promete-construir-nano-satelite-ate-2026/",
    "cta": "Read on diferencial.tecnico.ulisboa.pt",
    "titleEn": "New Técnico student group promises to build a nanosatellite by 2026"
  }
];

export const pressFacts: PressFact[] = [
  {
    "big": "1U",
    "text": "A CubeSat measuring 10 × 10 × 10 cm",
    "src": "LISAT-01 mission page",
    "url": "https://www.lisat.space/mission/lisat-01"
  },
  {
    "big": "AIS",
    "text": "The ship signals it will pick up from orbit",
    "src": "SmallSat Europe 2026 paper",
    "url": "https://2026.smallsateurope.com/paper/lisat-01-a-student-nanosatellite-for-maritime-monitoring/"
  },
  {
    "big": "3",
    "text": "Ground stations, on the mainland, Madeira and the Azores",
    "src": "Portuguese Space Agency, 20 Nov 2026",
    "url": "https://ptspace.pt/pt/nanossatelites-universitarios-disputam-viagem-ao-espaco/"
  },
  {
    "big": "8",
    "text": "Departments working on LISAT-01",
    "src": "About Us page",
    "url": "https://www.lisat.space/departments"
  },
  {
    "big": "1 of 4",
    "text": "Finalists in CubeSat Portugal",
    "src": "Portuguese Space Agency, 20 Nov 2026",
    "url": "https://ptspace.pt/pt/nanossatelites-universitarios-disputam-viagem-ao-espaco/"
  },
  {
    "big": "Q1 2027",
    "text": "When the agency announces which satellite will launch",
    "src": "Portuguese Space Agency, 20 Nov 2026",
    "url": "https://ptspace.pt/pt/nanossatelites-universitarios-disputam-viagem-ao-espaco/"
  }
];
