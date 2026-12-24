import { base44 } from "@/api/data";

// How a lane uses the beta register. Set per register in Admin > Registers.
export const BETA_MODES = [
  { value: "off", label: "Off", description: "This lane never opens the beta. The link is hidden on its sign-on screen." },
  { value: "optional", label: "Optional", description: "The standard register opens first, with a link to the beta on the sign-on screen." },
  { value: "default", label: "Opens by default", description: "This lane opens the beta sign-on first. The standard register stays one tap away." },
];

// A lane with nothing set behaves as it always has: the beta is offered as a link.
export const betaModeOf = (reg) => reg?.beta_mode || "optional";
export const betaModeLabel = (reg) => BETA_MODES.find((m) => m.value === betaModeOf(reg))?.label || "Optional";

// HQ switches the beta on store by store, on the Stores page. A lane follows its own
// setting only once its store has it on. Until then the lane runs as "off" whatever its
// setting says, and so does a lane that belongs to no store. Two Store records can share
// a number, so the beta is on for a store number when any record with it has it on.
export const storeHasBeta = (store) => store?.beta_enabled === true;
export const betaStoreSet = (stores) => new Set((stores || []).filter(storeHasBeta).map((s) => s.store_number));
// storeOn = the lane's store has the beta switched on.
export const laneBetaMode = (reg, storeOn) => (storeOn ? betaModeOf(reg) : "off");
export const laneBetaLabel = (reg, storeOn) => (storeOn ? betaModeLabel(reg) : "Off for this store");

// The mode a lane runs in right now, read together with its store's switch.
export async function loadLaneBetaMode(reg) {
  const stores = reg?.store_id ? await base44.entities.Store.filter({ store_number: reg.store_id }) : [];
  return laneBetaMode(reg, stores.some(storeHasBeta));
}

// The beta is every screen under /beta (see App.jsx). A pop-up the standard register
// shares with the beta asks this to know which look to draw itself in. A beta screen
// moved elsewhere would be drawn in the standard look and its records left unmarked.
export const onBetaScreen = () => window.location.pathname.startsWith("/beta");

// Added to every sale, return and exchange record written from the beta's screens.
export const betaStamp = () => (onBetaScreen() ? { beta_register: true } : {});