// Small helpers shared by controllers.

// Escape user text before putting it in a RegExp (prevents regex injection / crashes).
function escapeRegex(text) {
  return String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// A query parameter can arrive as an array (?q=a&q=b) or an object (?q[x]=1).
// Only a plain string is usable; anything else counts as empty.
function queryText(value) {
  return typeof value === 'string' ? value.trim() : '';
}

// Turn a Mongoose ValidationError (or duplicate-key error) into a flat list of messages.
function extractErrors(err) {
  if (err && err.name === 'ValidationError') {
    return Object.values(err.errors).map((e) => e.message);
  }
  if (err && err.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || 'value';
    return [`That ${field} is already taken`];
  }
  return null;
}

// Parse ?page= safely. Always returns an integer >= 1.
function parsePage(value) {
  const n = parseInt(value, 10);
  return Number.isFinite(n) && n > 0 ? n : 1;
}

// Build the pagination info passed to views.
function paginationInfo(total, page, limit) {
  const totalPages = Math.max(1, Math.ceil(total / limit));
  return { total, page: Math.min(page, totalPages), limit, totalPages };
}

// Admin can change anything; other users only their own documents.
function canModify(user, ownerId) {
  if (!user) return false;
  return user.role === 'admin' || String(user.id) === String(ownerId);
}

module.exports = { queryText, escapeRegex, extractErrors, parsePage, paginationInfo, canModify };
