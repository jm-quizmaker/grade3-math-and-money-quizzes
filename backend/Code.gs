/**
 * Google Apps Script backend for Math & Money Quizzes (MIT License).
 * Setup: see README.md. Create a Google Sheet, Extensions > Apps Script, paste this, run setupRoster(), deploy as a web app.
 *
 * First tab = raw log, one row per attempt: Time | Name | Quiz | Level | Score | Out of | Result
 * Rebuilt after every submission (or run rebuildReports() by hand):
 *   "Student Summary"  one row per student per module: attempts, best, average, first, latest,
 *                      last-3 average, highest level reached / passed, status
 *   "Class Overview"   one row per module: students, attempts, average, pass rate, mastery rate
 *   "Needs Support"    students whose latest score is below the pass mark, or who dropped a lot
 *   "Chapters"         per student: chapters passed in each module and in total (leaderboard order)
 *   "Streaks"          most successive perfect 20s (longest and current), per student
 *   "Improving"        who is improving: early vs recent average and trend per attempt
 *   "Chapter Progress" first-try score on every chapter, with chapter-to-chapter change
 *   "Standards"        per subject: Grade 3 standards practiced, average, pass rate, challenge chapters passed
 *
 * Scores are out of 20. Rows with level data (v2+) fill the level columns; older rows without a
 * level still count toward scores.
 *
 * EDIT THE CONFIG BELOW: test IDs to ignore, and ID variants that mean the same student.
 */
var CFG = {
  PASS: 14,
  MASTERY: 18,
  DROP: 5,                      // flag if latest score is this far below the student's best
  EXCLUDE: ['test'],            // any name containing one of these (any capitalization) is ignored
  ALIASES: {}                  // optional: lowercase variant : lowercase main ID (e.g. 'k3-7': 'k3-07')
};
var HEADERS = ['Time', 'Student ID', 'Quiz', 'Level', 'Score', 'Out of', 'Result'];

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getSheets()[0];
    sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
    var d = JSON.parse(e.postData.contents);
    var name = String(d.name || '').trim().toUpperCase().slice(0, 12);
    // FERPA: only teacher-assigned Student IDs are accepted. Real names never enter this sheet.
    if (!/^(?=.*\d)[A-Z0-9-]{3,12}$/.test(name) || !onRoster(ss, name)) {
      return ContentService.createTextOutput('rejected');
    }
    // Only known quiz names, whole-number levels within that quiz's range, whole scores 0-20.
    var quiz = String(d.quiz || '');
    if (!MAXL.hasOwnProperty(quiz)) return ContentService.createTextOutput('rejected');
    var level = Number(d.level), score = Number(d.score);
    if (!(level >= 1 && level <= MAXL[quiz] && level % 1 === 0)) return ContentService.createTextOutput('rejected');
    if (!(score >= 0 && score <= 20 && score % 1 === 0)) return ContentService.createTextOutput('rejected');
    // Slow down floods: at most 4 saved scores per ID per minute.
    var cache = CacheService.getScriptCache(), ck = 'n|' + name, n = Number(cache.get(ck) || 0);
    if (n >= 4) return ContentService.createTextOutput('rejected');
    cache.put(ck, String(n + 1), 60);
    var result = score >= CFG.MASTERY ? 'Excellent' : (score >= CFG.PASS ? 'Pass' : 'Practice');
    sheet.appendRow([new Date(), name, quiz, level, score, 20, result]);
    updateReports(ss, sheet);
  } catch (err) {
    return ContentService.createTextOutput('error');
  } finally {
    lock.releaseLock();
  }
  return ContentService.createTextOutput('ok');
}

/**
 * Roster tab: one Student ID per row in column A (no names!). Scores are only saved for IDs listed here.
 * Run setupRoster() once to create the tab, then paste your IDs under the header.
 * Keep the ID-to-name list OFF this spreadsheet (a paper copy or a separate private file).
 */
function setupRoster() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName('Roster') || ss.insertSheet('Roster');
  sh.getRange(1, 1, 1, 2).setValues([['Student ID', 'Active (leave blank = yes, type NO to turn off)']]);
  sh.setFrozenRows(1);
  sh.setColumnWidth(1, 140); sh.setColumnWidth(2, 330);
}
function onRoster(ss, id) {
  var sh = ss.getSheetByName('Roster');
  if (!sh || sh.getLastRow() < 2) return false;   // no roster yet = nothing is saved
  var v = sh.getRange(2, 1, sh.getLastRow() - 1, 2).getValues();
  for (var i = 0; i < v.length; i++) {
    if (String(v[i][0]).trim().toUpperCase() === id && String(v[i][1]).trim().toUpperCase() !== 'NO') return true;
  }
  return false;
}

/** Run this by hand once after pasting the script, to build the reports from existing rows. */
function rebuildReports() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  updateReports(ss, ss.getSheets()[0]);
}

function canon(name) {
  var k = String(name).trim().toLowerCase().replace(/\s+/g, ' ');
  return CFG.ALIASES[k] || k;
}
function isTest(name) {
  var k = String(name).toLowerCase();
  return CFG.EXCLUDE.some(function (x) { return k.indexOf(x) >= 0; });
}
function pretty(k) { return k.replace(/\b\w/g, function (c) { return c.toUpperCase(); }); }
function avg(a) { return a.reduce(function (t, x) { return t + x; }, 0) / (a.length || 1); }
function round1(x) { return Math.round(x * 10) / 10; }

// Chapters per subject. Names must match what the quiz page sends.
var MAXL = { 'Division': 12, 'Perimeter': 12, 'Area': 12, 'Financial Literacy': 4, 'Base Ten': 14,
             'Fractions': 14, 'Time and Measurement': 14, 'Graphs and Data': 14, 'Geometry': 14, 'Patterns': 14,
 };
// First challenge chapter in each subject (the star levels).
var CH = { 'Division': 11, 'Perimeter': 11, 'Area': 11, 'Financial Literacy': 4, 'Base Ten': 13,
           'Fractions': 13, 'Time and Measurement': 13, 'Graphs and Data': 13, 'Geometry': 13, 'Patterns': 13,
 };
// Grade 3 standards (Hawaii Core = Common Core) that each subject practices.
var STD = {
  'Division': '3.OA.A.2, A.3, A.4, B.6, C.7',
  'Perimeter': '3.MD.D.8',
  'Area': '3.MD.C.5, C.6, C.7',
  'Financial Literacy': '3.OA.D.8, 3.NBT.A.2 (money contexts)',
  'Base Ten': '3.NBT.A.1, A.2, A.3',
  'Fractions': '3.NF.A.1, A.2, A.3',
  'Time and Measurement': '3.MD.A.1, A.2, B.4',
  'Graphs and Data': '3.MD.B.3, B.4',
  'Geometry': '3.G.A.1, A.2, 3.MD.D.8',
  'Patterns': '3.OA.D.9',
};


function readAttempts(sheet) {
  var last = sheet.getLastRow();
  if (last < 2) return [];
  var data = sheet.getRange(2, 1, last - 1, 7).getValues();
  var out = [];
  data.forEach(function (r) {
    var name = String(r[1]).trim();
    if (!name || isTest(name)) return;
    var hasLevel = Number(r[5]) === 20;          // v2+ rows: Level, Score, 20. Older rows: Score, 20.
    var score = Number(hasLevel ? r[4] : r[3]);
    if (isNaN(score)) return;
    out.push({ key: canon(name), quiz: String(r[2]), score: score, level: hasLevel ? Number(r[3]) : null, time: r[0] });
  });
  return out;                                     // sheet order = time order
}

function slope(ys) {                              // least-squares trend: points gained per attempt
  var n = ys.length; if (n < 2) return 0;
  var mx = (n - 1) / 2, my = avg(ys), num = 0, den = 0;
  for (var i = 0; i < n; i++) { num += (i - mx) * (ys[i] - my); den += (i - mx) * (i - mx); }
  return num / den;
}

function updateReports(ss, sheet) {
  var rows = readAttempts(sheet);
  var map = {};
  rows.forEach(function (r) {
    var k = r.key + '|' + r.quiz;
    var m = map[k] || (map[k] = { key: r.key, quiz: r.quiz, scores: [], reached: 0, passed: 0, passedSet: {}, first: {} });
    m.scores.push(r.score);
    if (r.level) {
      m.reached = Math.max(m.reached, r.level);
      if (m.first[r.level] === undefined) m.first[r.level] = r.score;
      if (r.score >= CFG.PASS) { m.passed = Math.max(m.passed, r.level); m.passedSet[r.level] = true; }
    }
  });
  Object.keys(map).forEach(function (k) { map[k].chapters = Object.keys(map[k].passedSet).length; });

  var students = [['Student ID', 'Module', 'Attempts', 'Best', 'Average', 'First', 'Latest', 'Last 3 avg',
                   'Highest level reached', 'Highest level passed (14+)', 'Chapters passed', 'Status', 'Note']];
  var support = [['Student ID', 'Module', 'Latest', 'Best', 'Attempts', 'Status', 'Note']];
  var byQuiz = {};

  Object.keys(map).sort(function (a, b) {
    var x = map[a], y = map[b];
    return x.quiz === y.quiz ? (x.key < y.key ? -1 : 1) : (x.quiz < y.quiz ? -1 : 1);
  }).forEach(function (k) {
    var m = map[k], s = m.scores, n = s.length;
    var best = Math.max.apply(null, s), latest = s[n - 1], l3 = avg(s.slice(-3));
    var status = latest < CFG.PASS ? 'Needs support' : (latest >= CFG.MASTERY && l3 >= CFG.MASTERY ? 'Mastering' : 'On track');
    var note = (best - latest >= CFG.DROP) ? 'Dropped from best' : '';
    students.push([pretty(m.key), m.quiz, n, best, round1(avg(s)), s[0], latest, round1(l3),
                   m.reached || '\u2014', m.passed || '\u2014', m.chapters, status, note]);
    if (status === 'Needs support' || note) support.push([pretty(m.key), m.quiz, latest, best, n, status, note]);

    var q = byQuiz[m.quiz] || (byQuiz[m.quiz] = { students: 0, attempts: 0, scores: [], needs: 0, mastering: 0 });
    q.students++; q.attempts += n; q.scores = q.scores.concat(s);
    if (status === 'Needs support') q.needs++;
    if (status === 'Mastering') q.mastering++;
  });

  var overview = [['Module', 'Students', 'Attempts', 'Average score', 'Pass rate (14+)', 'Mastery rate (18+)',
                   'Perfect 20s', 'Students needing support', 'Students mastering']];
  Object.keys(byQuiz).sort().forEach(function (quiz) {
    var q = byQuiz[quiz], t = q.scores.length;
    overview.push([quiz, q.students, q.attempts, round1(avg(q.scores)),
      Math.round(100 * q.scores.filter(function (x) { return x >= CFG.PASS; }).length / t) + '%',
      Math.round(100 * q.scores.filter(function (x) { return x >= CFG.MASTERY; }).length / t) + '%',
      q.scores.filter(function (x) { return x === 20; }).length, q.needs, q.mastering]);
  });

  writeTab(ss, 'Student Summary', students);
  writeTab(ss, 'Class Overview', overview);
  writeTab(ss, 'Needs Support', support);
  writeTab(ss, 'Chapters', chaptersTable(map));
  writeTab(ss, 'Streaks', streaksTable(rows));
  writeTab(ss, 'Improving', improvingTable(rows));
  writeTab(ss, 'Chapter Progress', progressTable(map));
  writeTab(ss, 'Standards', standardsTable(map, byQuiz));
}

/** Chapters passed per student: one column per module plus a total, most chapters first. */
function chaptersTable(map) {
  var mods = Object.keys(MAXL), total = 0;
  mods.forEach(function (q) { total += MAXL[q]; });
  var by = {};
  Object.keys(map).forEach(function (k) {
    var m = map[k], s = by[m.key] || (by[m.key] = { key: m.key, per: {}, sum: 0, ch: 0 });
    s.per[m.quiz] = m.chapters; s.sum += m.chapters; s.ch += challengeCount(m);
  });
  var list = Object.keys(by).map(function (k) { return by[k]; })
    .sort(function (a, b) { return b.sum - a.sum || (a.key < b.key ? -1 : 1); });
  var out = [['Rank', 'Student ID'].concat(mods, ['Total chapters passed', 'Out of ' + total, 'Challenge chapters passed'])];
  list.forEach(function (s, i) {
    out.push([i + 1, pretty(s.key)].concat(mods.map(function (q) { return s.per[q] || 0; }), [s.sum, total, s.ch]));
  });
  return out;
}

function challengeCount(m) {
  var from = CH[m.quiz] || 99, n = 0;
  Object.keys(m.passedSet).forEach(function (l) { if (Number(l) >= from) n++; });
  return n;
}

/** One row per subject: standards, class average, pass rate, chapters and challenge chapters passed. */
function standardsTable(map, byQuiz) {
  var out = [['Subject', 'Standards practiced', 'Students', 'Average score', 'Pass rate (14+)',
              'Chapters passed (all students)', 'Challenge chapters passed (all students)', 'Students who passed a challenge chapter']];
  Object.keys(MAXL).forEach(function (quiz) {
    var q = byQuiz[quiz];
    if (!q) { out.push([quiz, STD[quiz] || '', 0, '', '', 0, 0, 0]); return; }
    var chapters = 0, challenge = 0, who = 0;
    Object.keys(map).forEach(function (k) {
      var m = map[k]; if (m.quiz !== quiz) return;
      chapters += m.chapters; var c = challengeCount(m); challenge += c; if (c > 0) who++;
    });
    var t = q.scores.length;
    out.push([quiz, STD[quiz] || '', q.students, round1(avg(q.scores)),
      Math.round(100 * q.scores.filter(function (x) { return x >= CFG.PASS; }).length / t) + '%',
      chapters, challenge, who]);
  });
  return out;
}


/** Successive perfect 20s, in the order the scores were saved (all modules together). */
function streaksTable(rows) {
  var by = {};
  rows.forEach(function (r) {
    var s = by[r.key] || (by[r.key] = { key: r.key, longest: 0, cur: 0, perfects: 0, attempts: 0 });
    s.attempts++;
    if (r.score === 20) { s.cur++; s.perfects++; if (s.cur > s.longest) s.longest = s.cur; } else { s.cur = 0; }
  });
  var list = Object.keys(by).map(function (k) { return by[k]; })
    .sort(function (a, b) { return b.longest - a.longest || b.cur - a.cur || b.perfects - a.perfects || (a.key < b.key ? -1 : 1); });
  var out = [['Rank', 'Student ID', 'Longest streak of perfect 20s', 'Current streak', 'Total perfect 20s', 'Attempts', 'Perfect rate']];
  list.forEach(function (s, i) {
    out.push([i + 1, pretty(s.key), s.longest, s.cur, s.perfects, s.attempts, Math.round(100 * s.perfects / s.attempts) + '%']);
  });
  return out;
}

/** Who is improving: early average vs recent average over all of a student's attempts (needs 4+). */
function improvingTable(rows) {
  var by = {};
  rows.forEach(function (r) { (by[r.key] = by[r.key] || []).push(r.score); });
  var list = [];
  Object.keys(by).forEach(function (k) {
    var s = by[k], n = s.length;
    if (n < 4) { list.push({ key: k, n: n, few: true }); return; }
    var e = avg(s.slice(0, 3)), l = avg(s.slice(-3)), sl = slope(s);
    list.push({ key: k, n: n, early: e, late: l, change: l - e, slope: sl });
  });
  list.sort(function (a, b) {
    if (a.few !== b.few) return a.few ? 1 : -1;
    if (a.few) return a.key < b.key ? -1 : 1;
    return b.change - a.change;
  });
  var out = [['Rank', 'Student ID', 'Attempts', 'First 3 avg', 'Latest 3 avg', 'Change', 'Trend per attempt', 'Verdict']];
  var rank = 0;
  list.forEach(function (s) {
    if (s.few) { out.push(['\u2014', pretty(s.key), s.n, '', '', '', '', 'Need 4+ attempts']); return; }
    rank++;
    var v = s.change >= 2 ? 'Improving' : (s.change <= -2 ? 'Slipping' : (s.late >= CFG.MASTERY ? 'Steady - high' : 'Steady'));
    out.push([rank, pretty(s.key), s.n, round1(s.early), round1(s.late), (s.change > 0 ? '+' : '') + round1(s.change),
              (s.slope > 0 ? '+' : '') + round1(s.slope), v]);
  });
  return out;
}

/** First-try score on every chapter, per student per module, and the chapter-to-chapter change. */
function progressTable(map) {
  var out = [['Student ID', 'Module']];
  for (var i = 1; i <= 14; i++) out[0].push('Ch ' + i);
  out[0].push('Chapters passed', 'Chapter-to-chapter change', 'Trend');
  Object.keys(map).sort(function (a, b) {
    var x = map[a], y = map[b];
    return x.key === y.key ? (x.quiz < y.quiz ? -1 : 1) : (x.key < y.key ? -1 : 1);
  }).forEach(function (k) {
    var m = map[k], row = [pretty(m.key), m.quiz], seq = [];
    for (var l = 1; l <= 14; l++) {
      if (l <= (MAXL[m.quiz] || 14) && m.first[l] !== undefined) { row.push(m.first[l]); seq.push(m.first[l]); } else row.push('');
    }
    var chg = seq.length >= 2 ? seq[seq.length - 1] - seq[0] : '';
    var tr = seq.length < 2 ? '' : (slope(seq) > 0.25 ? 'Improving' : (slope(seq) < -0.25 ? 'Slipping' : 'Steady'));
    row.push(m.chapters, chg === '' ? '' : (chg > 0 ? '+' : '') + chg, tr);
    out.push(row);
  });
  return out;
}

function writeTab(ss, name, table) {
  var sh = ss.getSheetByName(name) || ss.insertSheet(name);
  sh.clear();
  sh.getRange(1, 1, table.length, table[0].length).setValues(table);
  sh.getRange(1, 1, 1, table[0].length).setFontWeight('bold');
  sh.setFrozenRows(1);
}
