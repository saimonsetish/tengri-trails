// How views turn the stored `image` value into a picture address and a credit line.
const credits = require('../data/photos');

// `image` is either a full link (seed photos) or the name of an uploaded file.
function photoUrl(image, width) {
  if (!image) return '';
  if (!image.startsWith('http')) return `/uploads/${image}`;
  // Wikimedia can deliver the same photo at several widths: ask for the one the page needs
  return width ? image.replace('/1280px-', `/${width}px-`) : image;
}

// Author and licence of a linked photo, or undefined for user uploads
function photoCredit(image) {
  return credits.find((p) => p.url === image);
}

module.exports = { photoUrl, photoCredit, photoCredits: credits };
