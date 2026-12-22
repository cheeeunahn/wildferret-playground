const KEY = 'christmas-card:v1';

// The card has no backend: the name and the tree stay in this browser.
export function loadCard() {
  try {
    const data = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    return data && typeof data === 'object' ? data : {};
  } catch {
    return {};
  }
}

export function saveCard(data) {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    // Private browsing or a full quota: the card still works for this visit.
  }
}
