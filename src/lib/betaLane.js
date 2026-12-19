// How a lane uses the beta register. Set per register in Admin > Registers.
export const BETA_MODES = [
  { value: "off", label: "Off", description: "This lane never opens the beta. The link is hidden on its sign-on screen." },
  { value: "optional", label: "Optional", description: "The standard register opens first, with a link to the beta on the sign-on screen." },
  { value: "default", label: "Opens by default", description: "This lane opens the beta sign-on first. The standard register stays one tap away." },
];

// A lane with nothing set behaves as it always has: the beta is offered as a link.
export const betaModeOf = (reg) => reg?.beta_mode || "optional";
export const betaModeLabel = (reg) => BETA_MODES.find((m) => m.value === betaModeOf(reg))?.label || "Optional";

// Added to every sale, return and exchange record written from the beta's screens.
// The beta is every screen under /beta (see App.jsx); a beta screen moved elsewhere
// would stop being marked.
export const betaStamp = () => (window.location.pathname.startsWith("/beta") ? { beta_register: true } : {});