import { useEffect, useState } from "react";
import { base44 } from "@/api/data";
import { visibleCards } from "@/lib/csServiceCards";
import useCsRecentActions from "@/hooks/useCsRecentActions";

// The Customer Service desk's state: which service cards this store shows, the lane's
// recently used actions and the action currently open. Shared by the standard
// register's desk and the beta register's.
export default function useCsDesk() {
  const [enabledCards, setEnabledCards] = useState(null);
  const [active, setActive] = useState(null);   // action id currently open
  const { recent, remember } = useCsRecentActions();

  useEffect(() => {
    base44.entities.StoreSettings.list()
      .then((rows) => setEnabledCards(rows[0]?.cs_service_cards ?? null))
      .catch(() => {});
  }, []);

  const cards = visibleCards(enabledCards);
  const close = () => setActive(null);

  const run = (actionId) => { remember(actionId); setActive(actionId); };

  return { cards, recent, active, run, close };
}