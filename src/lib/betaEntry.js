// What a beta amount field keeps of what was keyed: digits and one decimal point.
export const cleanAmount = (v) => String(v).replace(/[^0-9.]/g, "").replace(/(\..*)\./g, "$1");