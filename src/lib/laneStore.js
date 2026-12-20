// The store a lane belongs to. Every lane screen reads it off the lane's register
// record when it opens and remembers it for the session; it is the same store number
// the lane prints on its receipts.
//
// Added to every return and exchange record a lane writes (a sale is handed its store
// by the screen that rings it, see posSaleCommit), so the record keeps the store it
// was rung in. A record placed only by its lane moves when the lane is moved to
// another store, and belongs to no store once the lane is removed from Registers.
//
// A lane with no store adds nothing, never a blank value: the record is then placed by
// its lane, as every record was before this existed.
export const storeStamp = () => {
  const storeId = sessionStorage.getItem("pos_store_id");
  return storeId ? { store_id: storeId } : {};
};