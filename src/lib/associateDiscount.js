// The associate discount on a sale in progress: which lines it marks down, what it adds
// up to, and what a sale, a return or an exchange records about it. The server decides
// who gets it, at what rate and how much of the month's limit is left (the
// associateDiscount function). The lane applies that answer here.

export const ASSOCIATE_DISCOUNT = "Associate Discount";

const AGE_CHECKED = ["18", "21"];
const cents = (n) => Math.round(n * 100) / 100;
const money = (n) => `$${Number(n || 0).toFixed(2)}`;
const marked = (line) => line.discount_type === ASSOCIATE_DISCOUNT;
const savedOn = (line) => cents(Math.max(0, (line.original_price ?? line.price) - line.price) * (line.qty || 0));

// What the discount took off these lines.
export const associateSavings = (lines) => cents((lines || []).filter(marked).reduce((s, l) => s + savedOn(l), 0));

// The product behind a line that can take the discount: still selling at its shelf
// price, with no store discount, price match or changed price on it, not age-restricted
// and not flagged Promotional in Inventory. Anything with no product behind it is out.
function shelfPriced(line, products) {
  if (line.discount_type) return null;
  const product = products.find((p) => p.sku === line.sku);
  if (!product || product.promotional || AGE_CHECKED.includes(product.id_required)) return null;
  return Math.abs(line.total - product.price * line.qty) < 0.005 ? product : null;
}

const atShelfPrice = (line) => {
  const price = line.original_price ?? line.price;
  return { ...line, price, total: cents(price * line.qty), discount_type: null, discount_percentage: 0 };
};

// Marks down every line that qualifies, in the order rung, until the month's limit is
// used up. A line whose discount does not fit in what is left stays at, or goes back
// to, its shelf price, and `held` counts those lines. `remaining` blank = no limit.
// Hands back the same cart when nothing changes, so it can run after every change.
export function fitAssociateDiscount(cart, products, { rate, remaining }) {
  let left = remaining == null ? Infinity : remaining;
  let held = 0;
  let changed = false;
  const fitted = cart.map((line) => {
    if (marked(line)) {
      const off = savedOn(line);
      if (off <= left + 0.005) { left -= off; return line; }
      held += 1; changed = true;
      return atShelfPrice(line);
    }
    const product = shelfPriced(line, products);
    if (!product) return line;
    const price = cents(product.price * (1 - rate / 100));
    const off = cents((product.price - price) * line.qty);
    if (!(off > 0)) return line;
    if (off > left + 0.005) { held += 1; return line; }
    left -= off; changed = true;
    return {
      ...line, price, total: cents(price * line.qty), original_price: product.price,
      discount_type: ASSOCIATE_DISCOUNT, discount_percentage: rate,
    };
  });
  return { cart: changed ? fitted : cart, held };
}

// Takes the discount back off: every marked line returns to its shelf price.
export const clearAssociateDiscount = (cart) => (cart.some(marked) ? cart.map((l) => (marked(l) ? atShelfPrice(l) : l)) : cart);

// What a lane shows about a discount that is on. `applied` is the server's answer:
// { associate: { operator_id, full_name }, rate, remaining, month }.
export const associateSummary = (applied, saved) => (!applied ? [] : [
  { label: "Associate", value: `${applied.associate.full_name} (${applied.associate.operator_id})` },
  { label: "Discount", value: `${applied.rate}% off` },
  { label: "Saved on this sale", value: money(saved) },
  { label: "Left this month", value: applied.remaining == null ? "" : money(Math.max(0, applied.remaining - saved)) },
]);

// What a sale records: who the associate was and what the discount came to. A sale that
// ends with no marked line records nothing.
export function associateStamp(cart, applied) {
  const amount = associateSavings(cart);
  if (!applied || !(amount > 0)) return {};
  return {
    associate_operator_id: applied.associate.operator_id,
    associate_name: applied.associate.full_name,
    associate_discount_rate: applied.rate,
    associate_discount_amount: amount,
    associate_discount_month: applied.month,
  };
}

// What a return or exchange records: the discount on the lines that came back, as a
// negative amount against the month of the sale they came from. That gives the same
// amount of the associate's limit for that month back.
export function associateReturnStamp(sale, returned) {
  const back = associateSavings(returned);
  if (!sale?.associate_operator_id || !sale.associate_discount_month || !(back > 0)) return {};
  return {
    associate_operator_id: sale.associate_operator_id,
    associate_name: sale.associate_name || "",
    associate_discount_rate: sale.associate_discount_rate || 0,
    associate_discount_amount: -back,
    associate_discount_month: sale.associate_discount_month,
  };
}