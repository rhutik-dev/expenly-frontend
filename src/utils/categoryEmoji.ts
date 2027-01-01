const CATEGORY_EMOJI: Record<string, string> = {
  'Food & Dining': '🍽️',
  Groceries: '🛒',
  'Coffee & Tea': '☕',
  Snacks: '🍿',
  Rent: '🏠',
  Electricity: '💡',
  'Water Bill': '💧',
  Gas: '🔥',
  Internet: '🌐',
  Transport: '🚌',
  Fuel: '⛽',
  'Cab / Taxi': '🚕',
  Parking: '🅿️',
  Health: '❤️',
  Medical: '💊',
  Fitness: '💪',
  Shopping: '🛍️',
  Clothing: '👕',
  'Personal Care': '🧴',
  Entertainment: '🎉',
  Movies: '🎬',
  Subscriptions: '📺',
  Education: '📚',
  'Office Expenses': '💼',
  'EMI / Loans': '🏦',
  Insurance: '🛡️',
  Savings: '💰',
  Gifts: '🎁',
  Miscellaneous: '📦',
};

/** Emoji for a category name; a receipt for uncategorized or newly added ones. */
export function getCategoryEmoji(category?: string | null): string {
  return (category && CATEGORY_EMOJI[category]) || '🧾';
}
