import { useEffect, useRef, useState } from "react";
import { base44, invalidateEntity } from "@/api/data";
import { fetchCatalog } from "@/lib/relayClient";
import { scopeCatalogToStore } from "@/lib/storeCatalog";
import { savePosReceiptContext } from "@/lib/posReceiptContext";

const laneId = () => sessionStorage.getItem("pos_register_num") || "REG-001";

const EMPTY = {
  products: [], functionKeys: [], actionCodes: [], discounts: [],
  keyboardSlots: [], categoryLabels: {}, storeConfig: null,
};

// Everything the beta register reads to run a lane: the store's catalog, keys, action
// codes, discounts, receipt setup, and this register's own record. Same sources and the
// same offline fallback as the standard register.
export default function useBetaLaneData() {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(EMPTY);
  const [storeInfo, setStoreInfo] = useState(null);
  const [register, setRegister] = useState(null);
  const [registerPaused, setRegisterPaused] = useState(false);
  const [remoteLogout, setRemoteLogout] = useState({ requested: false, reason: "" });
  const timer = useRef(null);

  const loadStoreInfo = async (storeId, storeConfig) => {
    try {
      const [stores, settings] = await Promise.all([
        storeId ? base44.entities.Store.filter({ store_number: storeId }) : Promise.resolve([]),
        base44.entities.StoreSettings.list(),
      ]);
      const st = stores[0] || null;
      const sett = settings.find(s => s.store_id === storeId) || settings[0] || null;
      const resolved = {
        store_number: st?.store_number || storeId,
        manager_name: st?.manager_name || "",
        default_tax_rate: sett?.default_tax_rate ?? 0,
        store_name: st?.name || sett?.store_name || "",
        store_address: st ? [st.address_street, st.address_city, st.address_state, st.address_zip].filter(Boolean).join(", ") : sett?.store_address || "",
        store_phone: st?.phone || sett?.store_phone || "",
      };
      setStoreInfo(resolved);
      savePosReceiptContext({ storeInfo: resolved, storeConfig });
    } catch (e) { console.error("Store info unavailable:", e); }
  };

  const load = async () => {
    try {
      const [prods, fkeys, regs, discs, config, acodes, layouts, cats] = await Promise.all([
        base44.entities.Product.filter({ status: "active" }),
        base44.entities.FunctionKey.list("key_number"),
        base44.entities.Register.filter({ register_id: laneId() }),
        base44.entities.DiscountType.list(),
        base44.entities.ReceiptConfig.list(),
        base44.entities.ActionCode.list(),
        base44.entities.KeyboardLayout.list(),
        base44.entities.Category.list(),
      ]);
      const reg = regs[0] || null;
      const active = (layouts || []).filter(l => l.active !== false);
      const layout = active.find(l => l.keyboard_model === reg?.keyboard_model) || active[0];
      const storeId = reg?.store_id || sessionStorage.getItem("pos_store_id") || "";
      const storeConfig = config[0] || null;
      if (storeId) sessionStorage.setItem("pos_store_id", storeId);
      setData({
        products: scopeCatalogToStore(prods, storeId),
        functionKeys: fkeys, actionCodes: acodes, discounts: discs,
        keyboardSlots: layout?.slots || [], storeConfig,
        categoryLabels: Object.fromEntries(cats.map(c => [c.name, c.description || c.name])),
      });
      if (reg) { setRegister(reg); setRegisterPaused(!!reg.paused); }
      setStoreInfo({ store_number: storeId });
      savePosReceiptContext({ storeInfo: { store_number: storeId }, storeConfig });
      loadStoreInfo(storeId, storeConfig);
    } catch (e) {
      console.error("Error loading lane data:", e);
      // Cloud unreachable: fall back to the relay's locally cached catalog.
      try {
        const cat = await fetchCatalog();
        const prods = scopeCatalogToStore(
          (cat.products || []).filter(p => p.status === "active"),
          sessionStorage.getItem("pos_store_id") || ""
        );
        setData(prev => ({ ...prev, products: prods, functionKeys: cat.function_keys || [], discounts: cat.discounts || [] }));
      } catch (relayErr) { console.error("Relay catalog unavailable:", relayErr); }
    }
    setLoading(false);
  };

  const loadData = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(load, 500);
  };

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  // Pause and remote sign-out requests from the admin panel arrive as live updates.
  useEffect(() => {
    const refresh = async () => {
      invalidateEntity("Register");
      const regs = await base44.entities.Register.filter({ register_id: laneId() });
      if (!regs[0]) return;
      setRegisterPaused(!!regs[0].paused);
      setRemoteLogout({ requested: !!regs[0].remote_logout_requested, reason: regs[0].remote_logout_reason || "" });
    };
    refresh().catch(() => {});
    const unsub = base44.entities.Register.subscribe(() => refresh().catch(() => {}));
    return () => unsub();
  }, []);

  return { loading, data, storeInfo, register, registerPaused, setRegisterPaused, remoteLogout, loadData };
}