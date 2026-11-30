export interface NewsFlashItem {
  id: number; // 1..10
  triggerAfterPosition: number; // 14, 20, 20, 22, 25, 35, 40, 50, 50, 55
  eventTitle: string;
  category: string;
  headline: string;
  body: string;
  punchline: string;
}

// STRICT PRIVACY: News Flashes NEVER contain credit point changes or affected score deltas.
// Scheduled after startup numbers: 14, 20, 20, 22, 25, 35, 40, 50, 50, 55.
export const NEWS_FLASHES: NewsFlashItem[] = [
  {
    id: 1,
    triggerAfterPosition: 14,
    eventTitle: 'Major Rabies Diagnostic Lab Research Fraud Exposed!',
    category: 'Extreme Market Crash',
    headline: 'RABIES DETECTION KITS FAILS QUALITY CHECKS!',
    body: 'A massive scandal breaks out as leading researchers behind point-of-care rabies diagnostic antigen kits are caught falsifying accuracy data. Municipal bodies pull all tenders instantly, freezing clinic adoptions nationwide.',
    punchline:
      'From hero to zero in one test tube! Better luck next time, diagnostic team!',
  },
  {
    id: 2,
    triggerAfterPosition: 20,
    eventTitle:
      'Government Mandates EV Charging Infrastructure in All Residential Societies',
    category: 'Regulatory Boom',
    headline: 'EV MANDATE DIRECTIVE ISSUED!',
    body: 'The Ministry of Power issues a strict directive making EV charging access mandatory in every residential complex with over 20 apartments, offering heavily subsidized installation grants.',
    punchline:
      'Plug in or get left out! The government just paid your marketing bill!',
  },
  {
    id: 3,
    triggerAfterPosition: 20,
    eventTitle: 'Defense Border Surge & High-Alert Protocol Announced',
    category: 'Defense Sector Surge',
    headline: 'DEFENSE CONTRACTS UNLOCKED!',
    body: 'Following border tension escalations, emergency defense procurement budgets unlock multi-billion rupee fast-track tenders for threat prevention and autonomous surveillance technologies.',
    punchline:
      "High-tech security isn't just smart—it's gold-plated standard now!",
  },
  {
    id: 4,
    triggerAfterPosition: 22,
    eventTitle: 'Gen-Z Dating & Brainrot App Backlash',
    category: 'Niche Market Crash',
    headline: '"BRAINROT" APPS DELETED EN MASSE!',
    body: 'A mental health movement urges youth to detox from shallow apps. Quiz and meme platforms see massive drop-offs in active usage and app store ratings.',
    punchline: "Turns out screenshot analysis can't pay the server bills!",
  },
  {
    id: 5,
    triggerAfterPosition: 25,
    eventTitle: 'Campus Water Supply Contamination Scare',
    category: 'Local Crisis Shift',
    headline: 'CLEAN WATER DEMAND SURGES!',
    body: 'Bacterial contamination reports in municipal groundwater pipelines force universities and hostels to ban direct tap water usage immediately.',
    punchline: 'Clean water just became the most valuable asset on campus!',
  },
  {
    id: 6,
    triggerAfterPosition: 35,
    eventTitle: 'Municipal Water Supply Rationing Enforced Across Tier-1 Cities',
    category: 'Macro Environmental Emergency',
    headline: 'WATER CONSERVATION MANDATE ACT!',
    body: 'Acute water table depletion forces urban local bodies to penalize high water usage homes and incentivize automated leak detection and solar water services.',
    punchline: 'Every drop saved is literally cash earned today!',
  },
  {
    id: 7,
    triggerAfterPosition: 40,
    eventTitle: 'Corporate Relocation & Hybrid Work Expansion',
    category: 'B2B Market Boom',
    headline: 'WORKFORCE MOBILITY SKYROCKETS!',
    body: 'Tech conglomerates announce massive employee shifts across tech hubs, driving unprecedented demand for hassle-free moving management and flexible home setups.',
    punchline: 'New cities, new furniture, big startup wins!',
  },
  {
    id: 8,
    triggerAfterPosition: 50,
    eventTitle: 'Senior Citizen Digital Inclusion Initiative',
    category: 'Social Sector Boom',
    headline: 'GOVERNMENT GRANTS FOR ELDERLY TECH HELP!',
    body: 'The Ministry of Social Justice introduces matching subsidies for tech literacy, digital safety, and healthcare coordination for senior citizens.',
    punchline: 'Bridging the digital divide just paid off big time!',
  },
  {
    id: 9,
    triggerAfterPosition: 50,
    eventTitle: 'Event Luggage Security Crackdown',
    category: 'Travel Sector Surge',
    headline: 'SHORT-TERM STORAGE MANDATES IN CITIES!',
    body: 'Strict security bans on carrying large luggage into public event venues and transit spaces drive tourists toward verified cloakroom and locker networks.',
    punchline: 'Bags stay behind, but your startup credits travel far!',
  },
  {
    id: 10,
    triggerAfterPosition: 55,
    eventTitle: 'Corporate Wellness Tax Incentive Passed',
    category: 'Health & Wellness Boom',
    headline: 'OFFICE WELLNESS TAX DEDUCTIONS!',
    body: 'New tax laws permit 100% tax deductions on corporate spending towards employee preventive healthcare, healthy food vending, and workplace dental/vision checkups.',
    punchline: 'Healthy employees, tax-free gains—every HR just signed up!',
  },
];

export function getNewsFlashesAfterPosition(
  completedPosition: number
): NewsFlashItem[] {
  return NEWS_FLASHES.filter(
    (item) => item.triggerAfterPosition === completedPosition
  );
}
