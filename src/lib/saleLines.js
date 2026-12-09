// The one place that decides what a cart line looks like once it is saved.
//
// A cart line carries extras that only matter while the sale is on screen (the
// serialized marker, gift card flags). A record keeps nothing it has no place for,
// and it does so silently, so every save builds its lines here instead of passing
// the cart line through.

// A line on the sale record (Transaction).
export const toSaleLine = (item) => ({
  sku: item.sku, name: item.name, qty: item.qty, price: item.price, total: item.total,
  // The rate charged stays on the sale so returns and exchanges give back the tax
  // the customer actually paid, not whatever the product is taxed at today.
  tax_rate: item.tax_rate || 0,
  discount_type: item.discount_type || null,
  discount_percentage: item.discount_percentage || 0,
  original_price: item.original_price || item.price,
  ...(item.serial_numbers?.length ? { serial_numbers: item.serial_numbers } : {}),
});

// The same line on the Register Log, which keeps the discount but not the tax rate
// or serials. Nothing reads those from the log.
export const toLogLine = (item) => ({
  sku: item.sku, name: item.name, qty: item.qty, price: item.price, total: item.total,
  discount_type: item.discount_type || null,
  discount_percentage: item.discount_percentage || 0,
  original_price: item.original_price || item.price,
});