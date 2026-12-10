export interface ExtraIdPreset {
  id: string;
  country: string;
  document: string;
  widthMm: number;
  heightMm: number;
  bgHex: string;
  maxKb?: number;
  headPctLabel: string;
  sourceLabel: string;
  sourceUrl: string;
}

export const EXTRA_VISA_PRESETS: ExtraIdPreset[] = [
  {
    id: "us-passport-2x2",
    country: "United States",
    document: "US Passport & DS-160 Visa (2 x 2 in)",
    widthMm: 51,
    heightMm: 51,
    bgHex: "#ffffff",
    maxKb: 240,
    headPctLabel: "50% to 69% of height",
    sourceLabel: "U.S. Dept. of State",
    sourceUrl: "https://travel.state.gov/content/travel/en/passports/how-apply/photos.html",
  },
  {
    id: "uk-passport",
    country: "United Kingdom",
    document: "UK Passport (35 x 45 mm)",
    widthMm: 35,
    heightMm: 45,
    bgHex: "#f4f4f4",
    headPctLabel: "64% to 75% (29-34 mm)",
    sourceLabel: "GOV.UK Passport Photos",
    sourceUrl: "https://www.gov.uk/photos-for-passports",
  },
  {
    id: "eu-schengen",
    country: "EU / Schengen",
    document: "Schengen Visa & EU ID (35 x 45 mm)",
    widthMm: 35,
    heightMm: 45,
    bgHex: "#f2f3f5",
    headPctLabel: "70% to 80% (32-36 mm)",
    sourceLabel: "European Commission Visa Rules",
    sourceUrl: "https://home-affairs.ec.europa.eu/policies/schengen/visa-policy_en",
  },
  {
    id: "pk-nadra-cnic",
    country: "Pakistan",
    document: "NADRA CNIC / Passport (35 x 45 mm)",
    widthMm: 35,
    heightMm: 45,
    bgHex: "#ffffff",
    maxKb: 100,
    headPctLabel: "65% to 75%",
    sourceLabel: "NADRA / DGIP Pakistan",
    sourceUrl: "https://onlinemrp.dgip.gov.pk/",
  },
  {
    id: "in-passport-seva",
    country: "India",
    document: "India Passport / OCI / PAN (35 x 45 mm)",
    widthMm: 35,
    heightMm: 45,
    bgHex: "#ffffff",
    maxKb: 50,
    headPctLabel: "60% to 72%",
    sourceLabel: "Passport Seva India",
    sourceUrl: "https://www.passportindia.gov.in/",
  },
  {
    id: "ae-uae-id",
    country: "United Arab Emirates",
    document: "Emirates ID & UAE Visa (40 x 60 mm)",
    widthMm: 40,
    heightMm: 60,
    bgHex: "#ffffff",
    headPctLabel: "60% to 70%",
    sourceLabel: "ICP UAE Guidelines",
    sourceUrl: "https://icp.gov.ae/",
  },
  {
    id: "sa-visa",
    country: "Saudi Arabia",
    document: "Saudi eVisa / Iqama (200 x 200 px / 40x60mm)",
    widthMm: 40,
    heightMm: 60,
    bgHex: "#ffffff",
    maxKb: 100,
    headPctLabel: "60% to 75%",
    sourceLabel: "Saudi Ministry of Foreign Affairs",
    sourceUrl: "https://visa.mofa.gov.sa/",
  },
  {
    id: "ca-passport",
    country: "Canada",
    document: "Canada Passport (50 x 70 mm)",
    widthMm: 50,
    heightMm: 70,
    bgHex: "#ffffff",
    headPctLabel: "31 to 36 mm chin-to-crown",
    sourceLabel: "IRCC Canada",
    sourceUrl: "https://www.canada.ca/en/immigration-refugees-citizenship/services/canadian-passports/photos.html",
  },
  {
    id: "au-passport",
    country: "Australia",
    document: "Australia Passport (35 x 45 mm)",
    widthMm: 35,
    heightMm: 45,
    bgHex: "#ffffff",
    headPctLabel: "32 to 36 mm chin-to-crown",
    sourceLabel: "Australian Passport Office",
    sourceUrl: "https://www.passports.gov.au/how-it-works/photo-guidelines",
  },
  {
    id: "cn-visa",
    country: "China",
    document: "China Visa Digital (33 x 48 mm)",
    widthMm: 33,
    heightMm: 48,
    bgHex: "#ffffff",
    maxKb: 120,
    headPctLabel: "28 to 33 mm head height",
    sourceLabel: "Chinese Visa Application",
    sourceUrl: "https://bio.visaforchina.cn/",
  },
];

export const SOCIAL_PLATFORM_REFS: Record<string, { verified: string; docUrl: string }> = {
  Instagram: { verified: "2026 spec", docUrl: "https://help.instagram.com/" },
  YouTube: { verified: "2026 spec", docUrl: "https://support.google.com/youtube/answer/2972003" },
  LinkedIn: { verified: "2026 spec", docUrl: "https://www.linkedin.com/help/linkedin/answer/a568715" },
  X: { verified: "2026 spec", docUrl: "https://help.x.com/" },
  TikTok: { verified: "2026 spec", docUrl: "https://support.tiktok.com/" },
  Facebook: { verified: "2026 spec", docUrl: "https://www.facebook.com/help/" },
};
