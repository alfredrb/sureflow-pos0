// Reads every record matching a query, page by page, for jobs that need the whole
// set. A plain list() or filter() stops silently at 5,000 records.
const PAGE_SIZE = 5000;

export async function listAll(entity, { query, sort } = {}) {
  const rows = [];
  let cursor = null;
  do {
    const options = { limit: PAGE_SIZE, ...(sort ? { sort } : {}), ...(cursor ? { cursor } : {}) };
    const page = query ? await entity.filter(query, options) : await entity.list(options);
    rows.push(...page.items);
    cursor = page.has_more ? page.next_cursor : null;
  } while (cursor);
  return rows;
}