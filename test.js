/* Core-logic tests for library-reader-pwa. No dependencies.
 * Run: node test.js   (from this directory)
 * The DOM/pdf.js layer is browser-only; these tests cover the pure
 * logic that the UI calls, with fixed dates so results never drift. */
'use strict';
var app = require('./app.js');

var passed = 0, failed = 0;
function check(name, cond) {
  if (cond) { passed++; console.log('ok   - ' + name); }
  else { failed++; console.log('FAIL - ' + name); }
}
function throws(name, fn) {
  try { fn(); check(name, false); }
  catch (e) { check(name + ' (' + e.message + ')', true); }
}

/* --- bytes + formatting --- */
check('isPdfBytes accepts %PDF-', app.isPdfBytes(new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2D, 0x31])) === true);
check('isPdfBytes rejects a ZIP header', app.isPdfBytes(new Uint8Array([0x50, 0x4B, 0x03, 0x04, 0x14, 0x00])) === false);
check('isPdfBytes rejects a short buffer', app.isPdfBytes(new Uint8Array([0x25, 0x50])) === false);
check('isPdfBytes rejects null', app.isPdfBytes(null) === false);
check('fmtSize bytes', app.fmtSize(512) === '512 B');
check('fmtSize kilobytes', app.fmtSize(2048) === '2.0 KB');
check('fmtSize megabytes', app.fmtSize(35.5 * 1024 * 1024) === '35.5 MB');
check('fmtSize garbage is a dash', app.fmtSize('x') === '—');
check('fmtDateUTC is deterministic', app.fmtDateUTC(Date.UTC(2026, 10, 25)) === '2026-11-25');
check('fmtDateUTC rejects garbage', app.fmtDateUTC(NaN) === '—');
check('escapePdfString escapes parens and backslash',
  app.escapePdfString('a(b) \\ c') === 'a\\(b\\) \\\\ c');
check('escapePdfString strips non-ASCII', app.escapePdfString('café') === 'caf?');

/* --- example PDF: a real, valid file, generated on the device --- */
(function () {
  var pdf = app.buildExamplePdf();
  check('example PDF is a Uint8Array', pdf instanceof Uint8Array);
  var text = Buffer.from(pdf).toString('latin1');
  check('example PDF starts with %PDF-1.4', text.indexOf('%PDF-1.4\n') === 0);
  check('example PDF ends with %%EOF', text.trimEnd().endsWith('%%EOF'));
  check('example PDF declares 3 pages', text.indexOf('/Count 3') >= 0);
  check('example PDF holds the page-1 title', text.indexOf('(Example document)') >= 0);
  check('example PDF holds the page-2 title', text.indexOf('(Searching)') >= 0);
  check('example PDF holds the page-3 title', text.indexOf('(Your files stay yours)') >= 0);
  check('example PDF says it is not a real manual',
    text.indexOf('It is not a real manual') >= 0);
  check('example PDF is pure ASCII', Buffer.from(pdf).every(function (b) { return b < 128; }));
  /* xref offsets must point at the "N 0 obj" markers — a wrong
   * offset makes the file unreadable, so this is the real test. */
  var xrefAt = text.indexOf('\nxref\n');
  check('example PDF has an xref table', xrefAt >= 0);
  var xrefSection = text.slice(xrefAt + 6);
  var lines = xrefSection.split('\n');
  check('xref header is "0 11"', lines[0] === '0 11');
  var offsetsOk = true;
  for (var n = 1; n <= 10; n++) {
    var off = parseInt(lines[1 + n].slice(0, 10), 10);
    if (text.slice(off, off + ('' + n).length + 6) !== n + ' 0 obj') { offsetsOk = false; }
  }
  check('every xref offset points at its object', offsetsOk);
  var startxref = parseInt(text.slice(text.indexOf('startxref\n') + 10).split('\n')[0], 10);
  check('startxref points at the xref keyword', text.slice(startxref, startxref + 4) === 'xref');
  /* The same call twice must produce the same bytes — the duplicate
   * check (title + size) depends on it. */
  var pdf2 = app.buildExamplePdf();
  check('example PDF is deterministic', pdf.length === pdf2.length &&
    Buffer.from(pdf).equals(Buffer.from(pdf2)));
})();

/* --- search --- */
var PAGES = {
  1: 'Torque the axle nut to 60 foot-pounds. Never exceed 65 foot-pounds.',
  2: 'The clutch cable runs along the frame. Clutch adjustment is on page 40.',
  3: 'Torque specifications are in chapter two. Torque the axle nut first.'
};
check('countOccurrences is case-insensitive',
  app.countOccurrences('Torque torque TORQUE', 'torque') === 3);
check('countOccurrences does not overlap', app.countOccurrences('aaaa', 'aa') === 2);
check('countOccurrences of nothing is 0', app.countOccurrences('abc', 'z') === 0);
(function () {
  var sn = app.snippetFor('The axle nut is torqued to 60 foot-pounds here.', 'axle');
  check('snippetFor finds the match', sn && sn.match === 'axle');
  check('snippetFor keeps the context', sn && sn.before.indexOf('The') === 0 && sn.after.indexOf('foot-pounds') >= 0);
  check('snippetFor returns null with no match', app.snippetFor('nothing here', 'axle') === null);
  var r = app.searchPages(PAGES, 'torque');
  check('searchPages ranks by count first', r.length === 2 && r[0].page === 3 && r[0].count === 2 && r[1].page === 1 && r[1].count === 1);
  check('searchPages finds a one-hit page', app.searchPages(PAGES, 'clutch').length === 1);
  check('searchPages needs two letters', app.searchPages(PAGES, 'a').length === 0);
  check('searchPages needs a real query', app.searchPages(PAGES, '  ').length === 0);
  check('searchPages finds nothing when absent', app.searchPages(PAGES, 'stator').length === 0);
})();

/* --- id minting --- */
check('mintId starts at 1', app.mintId([], 'bk') === 'bk1');
check('mintId is highest + 1', app.mintId([{ id: 'bk1' }, { id: 'bk3' }], 'bk') === 'bk4');
check('mintId ignores other prefixes', app.mintId([{ id: 'bm2' }], 'bk') === 'bk1');

/* --- books --- */
function sampleState() {
  var s = app.emptyState();
  app.addBook(s, { title: 'Fat Boy FSM', fileName: 'fatboy.pdf', size: 35500000, pageCount: 433, addedAt: 1000 });
  app.addBook(s, { title: 'Sportster Trouble', fileName: 'sportster.pdf', size: 1200000, pageCount: 80, addedAt: 2000 });
  return s;
}
(function () {
  var s = sampleState();
  check('books get sequential ids', s.books[0].id === 'bk1' && s.books[1].id === 'bk2');
  check('lastPage defaults to 1', s.books[0].lastPage === 1);
  throws('duplicate title + size refused', function () {
    app.addBook(s, { title: 'Fat Boy FSM', fileName: 'fatboy.pdf', size: 35500000, pageCount: 433 });
  });
  check('same title, different size is a different edition', (function () {
    app.addBook(s, { title: 'Fat Boy FSM', fileName: 'fatboy-2.pdf', size: 35500001, pageCount: 433 });
    return s.books.length === 3;
  })());
  throws('book with no title refused', function () {
    app.addBook(s, { title: '  ', fileName: 'x.pdf', size: 100, pageCount: 5 });
  });
  throws('book with zero pages refused', function () {
    app.addBook(s, { title: 'X', fileName: 'x.pdf', size: 100, pageCount: 0 });
  });
  throws('book with zero size refused', function () {
    app.addBook(s, { title: 'X', fileName: 'x.pdf', size: 0, pageCount: 5 });
  });
  check('rename works', app.renameBook(s, 'bk1', 'Fat Boy FSM (renamed)').title === 'Fat Boy FSM (renamed)');
  throws('rename to an empty title refused', function () { app.renameBook(s, 'bk1', ' '); });
  throws('rename of a missing book refused', function () { app.renameBook(s, 'bk99', 'X'); });
  check('setLastPage clamps to the book', app.setLastPage(s, 'bk1', 200).lastPage === 200);
  throws('setLastPage beyond the book refused', function () { app.setLastPage(s, 'bk1', 500); });
  throws('setLastPage of zero refused', function () { app.setLastPage(s, 'bk1', 0); });
  var c = app.counts(s);
  check('counts add up', c.books === 3 && c.pages === 433 + 80 + 433 && c.bytes === 35500000 + 1200000 + 35500001);
})();

/* --- bookmarks + notes, incl. cascade on book delete --- */
(function () {
  var s = sampleState();
  var bm = app.addBookmark(s, { bookId: 'bk1', page: 59, label: 'Axle torque' });
  check('bookmark gets an id and keeps its label', bm.id === 'bm1' && bm.label === 'Axle torque');
  check('bookmark without a label defaults to the page',
    app.addBookmark(s, { bookId: 'bk1', page: 60 }).label === 'Page 60');
  throws('bookmark past the last page refused', function () {
    app.addBookmark(s, { bookId: 'bk1', page: 500 });
  });
  throws('bookmark for a missing book refused', function () {
    app.addBookmark(s, { bookId: 'bk99', page: 1 });
  });
  var nt = app.addNote(s, { bookId: 'bk1', page: 59, text: 'Check this before ordering' });
  check('note keeps its text', nt.text === 'Check this before ordering');
  throws('empty note refused', function () {
    app.addNote(s, { bookId: 'bk1', page: 59, text: '   ' });
  });
  check('updateNote edits in place',
    app.updateNote(s, nt.id, 'Check this first').text === 'Check this first');
  throws('updateNote to empty refused', function () { app.updateNote(s, nt.id, ''); });
  app.removeBookmark(s, 'bm1');
  check('removeBookmark drops it', s.bookmarks.length === 1);
  throws('removeBookmark of a missing id refused', function () { app.removeBookmark(s, 'bm99'); });
  app.removeNote(s, nt.id);
  check('removeNote drops it', s.notes.length === 0);
  /* Cascade: deleting the book takes its bookmarks and notes. */
  app.addBookmark(s, { bookId: 'bk2', page: 3, label: 'X' });
  app.addNote(s, { bookId: 'bk2', page: 3, text: 'Y' });
  app.removeBook(s, 'bk2');
  check('removeBook cascades only that book\'s bookmarks and notes',
    s.books.length === 1 && s.bookmarks.length === 1 && s.notes.length === 0 &&
    s.bookmarks[0].bookId === 'bk1');
})();

/* --- export / import --- */
(function () {
  var s = sampleState();
  app.addBookmark(s, { bookId: 'bk1', page: 59, label: 'Axle torque' });
  app.addNote(s, { bookId: 'bk1', page: 59, text: 'Check this first' });
  var out = app.exportState(s);
  check('export names the app and version', out.app === 'library-reader-pwa' && out.version === 1);
  check('export carries books, bookmarks, notes',
    out.books.length === 2 && out.bookmarks.length === 1 && out.notes.length === 1);
  check('export carries no file bytes',
    JSON.stringify(out).indexOf('blob') < 0 && JSON.stringify(out).indexOf('ArrayBuffer') < 0);
  /* Import into a fresh library that has the same books. */
  var s2 = sampleState();
  var res = app.importState(s2, out);
  check('import applies the bookmark and note',
    res.applied.bookmarks === 1 && res.applied.notes === 1);
  check('import skips nothing when the books match',
    res.skipped.bookmarks === 0 && res.skipped.notes === 0 && res.missingBooks.length === 0);
  check('import is idempotent — a second import adds nothing',
    app.importState(s2, out).applied.bookmarks === 0 &&
    app.importState(s2, out).applied.notes === 0);
  /* Import into a library missing one book: those marks skip. */
  var s3 = app.emptyState();
  app.addBook(s3, { title: 'Fat Boy FSM', fileName: 'fatboy.pdf', size: 35500000, pageCount: 433, addedAt: 1000 });
  var res3 = app.importState(s3, out);
  check('import skips marks for books not in the library',
    res3.applied.bookmarks === 1 && res3.applied.notes === 1);
  check('import names the missing book',
    res3.missingBooks.length === 1 && res3.missingBooks[0] === 'Sportster Trouble');
  check('import never deletes what is already there',
    s3.bookmarks.length === 1 && s3.notes.length === 1);
  throws('import rejects a foreign file', function () {
    app.importState(s3, { app: 'fuel-log-pwa', version: 1, books: [], bookmarks: [], notes: [] });
  });
  throws('import rejects a shapeless file', function () {
    app.importState(s3, { app: 'library-reader-pwa', version: 1 });
  });
  throws('import rejects null', function () { app.importState(s3, null); });
})();

/* --- Dec 11 sweep regressions --- */
(function () {
  var fs = require('fs');
  var path = require('path');
  var appSrc = fs.readFileSync(path.join(__dirname, 'app.js'), 'utf8');
  var swSrc = fs.readFileSync(path.join(__dirname, 'sw.js'), 'utf8');
  var htmlSrc = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
  /* CVE-2024-4367: every getDocument call carries the mitigation. */
  var getDocs = (appSrc.match(/getDocument\(/g) || []).length;
  var mitigated = (appSrc.match(/isEvalSupported: false/g) || []).length;
  check('every getDocument call has isEvalSupported: false (' + mitigated + '/' + getDocs + ')',
    getDocs === 3 && mitigated >= getDocs);
  check('PG_SWUpdate.init is wired', appSrc.indexOf('PG_SWUpdate.init') >= 0);
  check('indexing generation token present', appSrc.indexOf('indexGen') >= 0 &&
    appSrc.indexOf('gen !== indexGen') >= 0);
  check('openBook staleness token present', appSrc.indexOf('token !== openToken') >= 0);
  check('loadState quarantines corrupt raw under .corrupt',
    appSrc.indexOf("STORAGE_KEY + '.corrupt'") >= 0);
  check('quota failure is surfaced, not silent',
    appSrc.indexOf('Storage is full') >= 0);
  check('sw.js cache is library-reader-v17', swSrc.indexOf('library-reader-v17') >= 0);
  check('sw.js precaches bike-profile.js', swSrc.indexOf("'./bike-profile.js'") >= 0);
  check('sw.js activate deletes only own-prefix caches',
    swSrc.indexOf("k !== CACHE && k.indexOf('library-reader-') === 0") >= 0);
  check('styles.css embeds self-hosted fonts (precached with shell)',
    (fs.readFileSync(path.join(__dirname, 'styles.css'), 'utf8')
      .match(/data:font\/woff2;base64,/g) || []).length === 2 &&
    swSrc.indexOf("'./styles.css'") >= 0);
  check('sw.js has an offline navigation fallback',
    swSrc.indexOf("event.request.mode === 'navigate'") >= 0);
  check('no Google Fonts request (self-hosted)',
    htmlSrc.indexOf('fonts.googleapis.com') < 0 && htmlSrc.indexOf('fonts.gstatic.com') < 0);
  check('example document does not promise swipe navigation',
    JSON.stringify(app.EXAMPLE_PAGES).indexOf('Swipe') < 0);
  /* Duplicate bookmarks dedupe; a different label is a new bookmark. */
  var s = sampleState();
  var first = app.addBookmark(s, { bookId: 'bk1', page: 10 });
  var again = app.addBookmark(s, { bookId: 'bk1', page: 10 });
  check('duplicate bookmark returns existing, no copy stacked',
    again.id === first.id && s.bookmarks.length === 1);
  app.addBookmark(s, { bookId: 'bk1', page: 10, label: 'Torque table' });
  check('same page with a different label is a separate bookmark',
    s.bookmarks.length === 2);
  /* File-size cap/warning verdicts. */
  check('fileSizeVerdict ok / warn / too-large',
    app.fileSizeVerdict(10 * 1024 * 1024) === 'ok' &&
    app.fileSizeVerdict(app.WARN_PDF_BYTES + 1) === 'warn' &&
    app.fileSizeVerdict(app.MAX_PDF_BYTES + 1) === 'too-large' &&
    app.fileSizeVerdict(0) === 'too-large');
  /* Corrupt-but-shaped storage: valid entries survive, bad ones drop. */
  var clean = app.sanitizeState({
    books: [
      { id: 'bk1', title: 'Good', fileName: 'g.pdf', size: 100, pageCount: 10, addedAt: 5, lastPage: 99 },
      { id: 'bk1', title: 'Dupe id', fileName: 'd.pdf', size: 100, pageCount: 10 },
      { id: 'bk2', title: 42, fileName: 'x.pdf', size: 100, pageCount: 10 },
      null, 'junk'
    ],
    bookmarks: [
      { id: 'bm1', bookId: 'bk1', page: 3, label: 'Keep', createdAt: 5 },
      { id: 'bm2', bookId: 'bk1', page: 3, label: 'Keep' },
      { id: 'bm3', bookId: 'bkGone', page: 1, label: 'Orphan' },
      { id: 'bm4', bookId: 'bk1', page: 500, label: 'Past end' }
    ],
    notes: [
      { id: 'nt1', bookId: 'bk1', page: 2, text: 'Keep me' },
      { id: 'nt2', bookId: 'bk1', page: 2, text: '   ' }
    ]
  });
  check('sanitizeState keeps valid entries, clamps lastPage',
    clean.shaped && clean.state.books.length === 1 &&
    clean.state.books[0].lastPage === 10 &&
    clean.state.bookmarks.length === 1 && clean.state.notes.length === 1);
  check('sanitizeState counts dropped entries', clean.dropped === 8);
  check('sanitizeState rejects unshaped storage without throwing',
    app.sanitizeState(null).shaped === false &&
    app.sanitizeState({ books: [] }).shaped === false &&
    app.sanitizeState('junk').state.books.length === 0);
  check('sanitizeState round-trips a healthy state untouched',
    (function () {
      var healthy = sampleState();
      app.addBookmark(healthy, { bookId: 'bk1', page: 5, label: 'X' });
      var c = app.sanitizeState(JSON.parse(JSON.stringify(healthy)));
      return c.dropped === 0 && c.state.books.length === 2 && c.state.bookmarks.length === 1;
    })());
})();

/* --- bike-profile-first: one demo Fat Boy, book tagging --- */
(function () {
  var mem = {}; var adapter = {
    getItem: function (k) { return mem.hasOwnProperty(k) ? mem[k] : null; },
    setItem: function (k, v) { mem[k] = String(v); },
    removeItem: function (k) { delete mem[k]; }
  };
  var prof = require('./bike-profile.js').create(adapter);
  var list = prof.listBikes();
  check('roster seeds exactly one bike: the demo Fat Boy', list.length === 1 &&
    list[0].key === 'b1' && list[0].name === '1995 Harley-Davidson Fat Boy (demo)');
  check('demo removable, does not reseed', prof.removeBike('b1') === true &&
    require('./bike-profile.js').create(adapter).listBikes().length === 0);
  var s = app.emptyState();
  var a = app.addBook(s, { title: 'Fat Boy manual', fileName: 'a.pdf', size: 100, pageCount: 10, bike_key: 'b1' });
  var b = app.addBook(s, { title: 'Untagged book', fileName: 'b.pdf', size: 200, pageCount: 20 });
  var c = app.addBook(s, { title: 'Other bike manual', fileName: 'c.pdf', size: 300, pageCount: 30, bike_key: 'b4' });
  check('new books default untagged', b.bike_key === '');
  check('scoped shelf = tagged + untagged, other bike hidden',
    app.booksInScope(s, 'b1').length === 2 &&
    app.booksInScope(s, 'b1').every(function (x) { return x.id !== c.id; }));
  app.setBookBike(s, b.id, 'b1');
  check('setBookBike tags a book', app.findBook(s, b.id).bike_key === 'b1');
  var exp = app.exportState(s);
  check('export carries bike tags', exp.books[0].bike_key === 'b1' && exp.books[2].bike_key === 'b4');
  var clean = app.sanitizeState(JSON.parse(JSON.stringify(s)));
  check('sanitize keeps bike tags', clean.state.books[0].bike_key === 'b1');
  var s2 = app.emptyState();
  app.addBook(s2, { title: 'Fat Boy manual', fileName: 'a.pdf', size: 100, pageCount: 10 });
  app.importState(s2, exp);
  check('import restores tag on matched untagged book', s2.books[0].bike_key === 'b1');
  var fs = require('fs');
  var html = fs.readFileSync(__dirname + '/index.html', 'utf8');
  var js = fs.readFileSync(__dirname + '/app.js', 'utf8');
  check('first screen starts with the bike picker + browse-all path',
    html.indexOf('id="bike-picker"') >= 0 && html.indexOf('Start with your bike') >= 0 &&
    js.indexOf('All bikes — browse everything') >= 0 && app.SELECTED_BIKE_KEY === 'library-reader-selected-bike');
  check('no other demo profiles in app or page copy',
    !/Knucklehead|Challenger/.test(html) && !/Knucklehead|Challenger/.test(js));
})();

console.log('\n' + passed + ' passed, ' + failed + ' failed');
if (failed) process.exit(1);
