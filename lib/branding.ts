export const branding = {
  appName: "Passeport de formations",
  companyName: "Yassir Algeria",
  companyShortName: "Yassir",
  logoPath: "/Logo_Yassir_2023.png",
  logoAlt: "Logo Yassir Algeria",
  workbookCreator: "Yassir App",
  supportTeamName: "L'équipe Yassir Algeria",
  passportWatermark: "YASSIR ALGERIA • CONFIDENTIEL",
  passportLabel: "Document officiel Yassir Algeria",
  passportSubtitle: "Yassir Algeria",
  sampleManagerEmail: "manager@yassir-app.local",
} as const;

export const brandPalette = {
  primary: "#6407d8",
  primaryDark: "#4d06a9",
  secondary: "#ff2678",
  secondaryDark: "#d91e66",
  surface: "#f7efff",
  surfaceAlt: "#fff0f7",
  border: "#dcc6ff",
  ink: "#33145a",
  excelHeaderArgb: "FF6407D8",
} as const;

export function getBrandCopyright(year = new Date().getFullYear()) {
  return `© ${year} ${branding.companyName}`;
}
