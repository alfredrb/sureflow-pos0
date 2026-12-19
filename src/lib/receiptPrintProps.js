// The receipt as it is sent to print: one payload shared by the roll print and the
// slip-station chit print, and by the standard and the beta receipt pop-up.
export function buildReceiptPrintProps({ receiptData, taxExempt, storeConfig, storeInfo, operator, registerId }) {
  return {
    transactionId: receiptData.transactionId,
    // The sale's own time, so a reprint carries the same time as the first copy.
    date: receiptData.completedAt,
    operatorName: receiptData.operatorName,
    registerName: receiptData.registerName,
    items: receiptData.items,
    subtotal: receiptData.subtotal,
    tax: receiptData.tax,
    total: receiptData.total,
    paymentMethod: receiptData.paymentMethod,
    tenders: receiptData.tenders || [],
    amountTendered: receiptData.amountTendered,
    changeDue: receiptData.changeDue,
    taxExempt,
    storeConfig,
    loyaltyMember: receiptData.loyaltyMember,
    rewardsApplied: receiptData.rewardsApplied || 0,
    rewardsEarned: receiptData.rewardsEarned || 0,
    newBalance: receiptData.newBalance,
    operatorPin: operator?.operator_id,
    registerId,
    storeNumber: storeInfo?.store_number,
    managerName: storeInfo?.manager_name,
    taxRate: storeInfo?.default_tax_rate,
    storeInfo,
  };
}