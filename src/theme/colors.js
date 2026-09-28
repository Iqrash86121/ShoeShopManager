// Theme derived from the Anwar Shoes House logo: warm gold + near-black on a light background.
const colors = {
  bg: "#F4F4F2",          // app background (light grey)
  surface: "#FFFFFF",     // cards, inputs, sheets
  surfaceAlt: "#FAF8F4",  // logo cream, subtle panels
  border: "#E6E4DF",

  text: "#141414",
  textMuted: "#6E6B66",
  textFaint: "#A19E98",

  gold: "#C39240",        // icons, highlights
  primary: "#A97A25",     // buttons (enough contrast with white text)
  primaryDark: "#8F6620",
  primarySoft: "#F6EBD5",

  success: "#2F9E62",
  successSoft: "#E4F5EB",
  danger: "#D64545",
  dangerSoft: "#FCE9E9",
  warning: "#D98A1B",
  warningSoft: "#FCF1DC",
  info: "#3B7DD8",
  infoSoft: "#E6EFFB",

  white: "#FFFFFF",
  overlay: "rgba(20,20,20,0.45)",
};

export const shadow = {
  shadowColor: "#000",
  shadowOpacity: 0.06,
  shadowRadius: 8,
  shadowOffset: { width: 0, height: 2 },
  elevation: 2,
};

export default colors;
