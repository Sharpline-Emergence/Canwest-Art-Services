/* Live Google reviews for the homepage.
   Reviews come straight from Google each time, so new ones appear on their own.
   Nothing from Google is saved on this site (Google's rules don't allow it).
   If the key is empty, or Google can't be reached, visitors see the reviews
   section already written in index.html. */
(function () {
  // Paste the Google key between the quotes. It is visible to visitors, which is
  // normal: in Google Cloud it must be restricted to canwestart.ca.
  var KEY = 'AIzaSyDJA2LIfPIBY6rF2BNeACvYdQN0pWRB9cU';
  var PLACE_ID = 'ChIJL_QaOsE4hFQR_-Jx-lqDEH8'; // Canwest Art Services

  var box = document.getElementById('google-reviews');
  if (!KEY || !box || !('IntersectionObserver' in window)) return;

  // Only http(s) links from Google are used.
  function safeUrl(u) { return /^https?:\/\//i.test(u || '') ? u : ''; }

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  }

  function link(text, url, cls) {
    var href = safeUrl(url);
    var a = el(href ? 'a' : 'span', cls, text);
    if (href) { a.href = href; a.target = '_blank'; a.rel = 'noopener'; }
    return a;
  }

  function stars(rating) {
    var n = Math.max(0, Math.min(5, Math.round(rating)));
    var s = el('span', 'stars', '★★★★★'.slice(0, n) + '☆☆☆☆☆'.slice(n));
    s.setAttribute('role', 'img');
    s.setAttribute('aria-label', rating + ' out of 5 stars');
    return s;
  }

  function card(r) {
    var who = r.authorAttribution || {};
    var c = el('div', 'review-card');
    var head = el('div', 'review-author');
    if (safeUrl(who.photoURI)) {
      var img = el('img');
      img.src = who.photoURI; img.alt = ''; img.width = 36; img.height = 36;
      img.referrerPolicy = 'no-referrer';
      img.onerror = function () { img.remove(); };
      head.appendChild(img);
    }
    head.appendChild(link(who.displayName || 'Google user', who.uri));
    c.appendChild(head);
    c.appendChild(stars(r.rating));
    c.appendChild(el('blockquote', '', r.originalText || r.text));
    var src = el('div', 'review-source');
    if (r.relativePublishTimeDescription) src.appendChild(el('span', '', r.relativePublishTimeDescription + ' · '));
    src.appendChild(link('View on Google Maps', r.googleMapsURI || r.googleMapsUri));
    c.appendChild(src);
    return c;
  }

  function show(place) {
    if (!place.rating || !place.userRatingCount) return; // keep the built-in section
    var out = document.createDocumentFragment();

    var sum = el('div', 'reviews-summary');
    sum.appendChild(el('span', 'reviews-score', place.rating.toFixed(1)));
    sum.appendChild(stars(place.rating));
    var n = place.userRatingCount;
    sum.appendChild(el('span', 'reviews-count', 'Based on ' + n + (n === 1 ? ' review' : ' reviews')));
    var maps = el('span', 'reviews-maps', 'Google Maps');
    maps.setAttribute('translate', 'no');
    sum.appendChild(maps);
    out.appendChild(sum);

    var written = (place.reviews || []).filter(function (r) { return r.originalText || r.text; });
    if (written.length) {
      var list = el('div', 'reviews-list');
      written.forEach(function (r) { list.appendChild(card(r)); });
      out.appendChild(list);
      out.appendChild(el('p', 'reviews-note', 'Up to five reviews with written comments, in Google’s order of relevance. Google does not verify reviews.'));
    }
    box.replaceChildren(out);
  }

  function load() {
    window.canwestReviewsReady = async function () {
      try {
        var lib = await google.maps.importLibrary('places');
        var place = new lib.Place({ id: PLACE_ID });
        await place.fetchFields({ fields: ['rating', 'userRatingCount', 'reviews'] });
        show(place);
      } catch (e) {
        console.warn('Google reviews could not load, showing the built-in section.', e);
      }
    };
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://maps.googleapis.com/maps/api/js?key=' + encodeURIComponent(KEY) +
      '&v=weekly&loading=async&language=en&region=CA&callback=canwestReviewsReady';
    document.head.appendChild(s);
  }

  // Ask Google only when a visitor scrolls near this section. This keeps the page
  // fast and the number of Google lookups low.
  var seen = new IntersectionObserver(function (entries) {
    if (entries.some(function (e) { return e.isIntersecting; })) { seen.disconnect(); load(); }
  }, { rootMargin: '300px' });
  seen.observe(box);
})();
