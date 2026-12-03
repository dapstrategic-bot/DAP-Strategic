const assert = require('node:assert/strict');
const { createHash, randomBytes, randomUUID } = require('node:crypto');
const { existsSync, readFileSync, rmSync } = require('node:fs');
const { join } = require('node:path');
const { DatabaseSync } = require('node:sqlite');

const base = process.env.BASE_URL || 'http://127.0.0.1:3899';
const state = process.env.DONGFUNDA_LEARNER_STATE_DIR;
assert(state && new URL(base).hostname === '127.0.0.1', 'Use only the dedicated local review server and state directory');
const statementsPath = '/dongfunda/financial-statements/bdms';
const learnerPath = statementsPath + '/dashboard';
const accessPath = learnerPath + '/access';
const rosterPath = '/dongfunda/members/admin/course-roster';
const student = `student-${randomUUID()}@example.test`;
const unknown = 'unlisted@example.test';
const privateValues = /11,842\.82|11,842\.8|160,781\.99|86,745\.32|60,172\.9/;
const mailbox = email => join(state, 'outbox', createHash('sha256').update(email).digest('hex') + '.txt');
const adminToken = randomBytes(32).toString('base64url');
const adminHash = createHash('sha256').update(adminToken).digest('hex');
const adminCookie = { cookie: 'df_dongfunda_session=' + adminToken };
function withDatabase(callback) {
  const db = new DatabaseSync(join(state, 'sessions.sqlite'));
  try { return callback(db); } finally { db.close(); }
}
const removeEnrollment = () => withDatabase(db => db.prepare('DELETE FROM course_enrollments WHERE email = ?').run(student));
const addEnrollment = () => post({ intent: 'add', name: 'Test Student', email: student }, adminCookie, rosterPath);
const get = (path, headers) => fetch(base + path, { headers, redirect: 'manual' });
const post = (form, extra = {}, path = accessPath) => fetch(base + path, {
  method: 'POST',
  body: new URLSearchParams(form),
  redirect: 'manual',
  headers: { origin: base, ...extra },
});

async function checkAccess() {
  for (const prefix of ['', '/en']) {
    const response = await get(prefix + statementsPath);
    assert.equal(response.status, 200);
    const html = await response.text();
    assert.match(html, /id="financial-period"/);
    assert.match(html, /15,848\.2/);
    assert.match(html, /60,172\.9/);
    assert.ok(html.includes('href="' + prefix + learnerPath + '"'), 'The public statements link directly to the dashboard');
    assert.ok(html.includes(prefix ? 'For DongFunda learners' : 'สำหรับผู้เรียน DongFunda'));
  }
  for (const path of ['/en' + learnerPath, learnerPath + '/learner']) {
    const response = await get(path);
    assert.equal(response.status, 307);
    assert.equal(new URL(response.headers.get('location'), base).pathname, learnerPath);
  }
  assert.equal((await get('/dongfunda-assets/financial-statements/data.js')).status, 404);

  let response = await get(learnerPath);
  assert.equal(response.status, 303);
  assert.equal(new URL(response.headers.get('location')).pathname, accessPath);
  assert.match(response.headers.get('cache-control'), /no-store/);
  assert.doesNotMatch(await response.text(), privateValues);
  const signIn = await get(accessPath);
  assert.match(await signIn.text(), /<h1>สำหรับผู้เรียน DongFunda<\/h1>/);
  assert.equal((await post({ intent: 'request', email: student }, { origin: 'https://example.test' })).status, 403);

  response = await post({ intent: 'request', email: unknown });
  assert.equal(response.status, 303);
  assert.ok(!existsSync(mailbox(unknown)));
  const genericResult = response.headers.get('location');
  const [admin] = JSON.parse(readFileSync(join(state, 'member-admin-emails.json'), 'utf8').replace(/^\uFEFF/, ''));
  withDatabase(db => db.prepare('INSERT INTO sessions (hash, email, expires) VALUES (?, ?, ?)')
    .run(adminHash, admin.trim().toLowerCase(), Math.floor(Date.now() / 1000) + 300));
  assert.equal((await get(rosterPath)).status, 303);
  assert.equal((await post({ intent: 'add', name: 'Test', email: student }, {}, rosterPath)).status, 403);
  assert.equal((await post({ intent: 'add', name: 'Test', email: student }, { ...adminCookie, origin: 'https://example.test' }, rosterPath)).status, 403);
  const importCsv = rows => post({ intent: 'import', rows }, adminCookie, rosterPath);
  const invalid = await importCsv(`name,email\n"Test, Student",${student}\nMissing Email,invalid`);
  assert.equal(new URL(invalid.headers.get('location')).searchParams.get('line'), '3');
  assert.ok(!(await (await get(rosterPath, adminCookie)).text()).includes(student));
  const imported = await importCsv(`name,email\n"Test, Student",${student.toUpperCase()}\nDuplicate,${student}`);
  const counts = new URL(imported.headers.get('location')).searchParams;
  assert.equal(counts.get('added'), '1');
  assert.equal(counts.get('duplicates'), '1');
  assert.ok((await (await get(rosterPath, adminCookie)).text()).includes(student));
  response = await post({ intent: 'request', email: student.toUpperCase() });
  assert.equal(response.status, 303);
  assert.equal(response.headers.get('location'), genericResult);
  assert.ok(!existsSync(mailbox(student)), 'Course enrollment alone must not issue a learner sign-in link');

  const legacyToken = randomBytes(32).toString('base64url');
  const db = new DatabaseSync(join(state, 'sessions.sqlite'));
  try {
    const hash = createHash('sha256').update(legacyToken).digest('hex');
    db.prepare('INSERT INTO sessions (hash, email, expires) VALUES (?, ?, ?)')
      .run(hash, student, Math.floor(Date.now() / 1000) + 60);
    const legacy = await get(learnerPath, { cookie: 'df_bdms_learner=' + legacyToken });
    assert.equal(legacy.status, 303, 'An existing session from a course email without a member profile is denied');
    assert.doesNotMatch(await legacy.text(), privateValues);
  } finally {
    db.close();
  }

  const registration = await post({
    email: student.toUpperCase(), name: 'Test', surname: 'Student',
    phone: '0800000000', gender: 'woman', ageRange: '25-34',
  }, {}, '/dongfunda/members');
  assert.equal(new URL(registration.headers.get('location'), base).searchParams.get('status'), 'requested');
  const signupUrl = new URL(readFileSync(mailbox(student), 'utf8').split('\n')[2].trim());
  const signupToken = new URLSearchParams(signupUrl.hash.slice(1)).get('token');
  assert.equal((await post({ intent: 'verify', token: signupToken, mode: 'member' })).status, 303);

  response = await post({ intent: 'request', email: student });
  assert.equal(response.headers.get('location'), genericResult);
  const url = new URL(readFileSync(mailbox(student), 'utf8').split('\n')[2].trim());
  assert.equal(url.origin, base);
  assert.equal(url.search, '');
  const token = new URLSearchParams(url.hash.slice(1)).get('token');
  assert(token, 'The approved email gets a confirmation link');
  const claimed = await Promise.all([post({ intent: 'verify', token }), post({ intent: 'verify', token })]);
  const successful = claimed.filter(result => result.headers.get('set-cookie'));
  assert.equal(successful.length, 1, 'Concurrent confirmations must create only one session');
  assert.equal(new URL(successful[0].headers.get('location')).pathname, learnerPath);
  const header = successful[0].headers.get('set-cookie');
  assert.match(header, /HttpOnly/i);
  assert.match(header, /SameSite=lax/i);
  const cookie = header.split(';')[0];
  const forged = cookie.split('=')[0] + '=' + 'x'.repeat(43);
  assert.equal((await get(learnerPath, { cookie: forged })).status, 303);
  const authenticated = await get(learnerPath, { cookie });
  assert.equal(authenticated.status, 200);
  assert.match(authenticated.headers.get('cache-control'), /private, no-store/);
  assert.match(authenticated.headers.get('x-robots-tag'), /noindex/);
  assert.match(authenticated.headers.get('content-security-policy'), /script-src 'nonce-/);
  const dashboard = await authenticated.text();
  assert.match(dashboard, /ชุดข้อมูล.*|เงินสดจ่ายปันผลรวม/);
  assert.doesNotMatch(dashboard, /รายได้รวม BDMS ย้อนหลัง 5 ปี/);

  removeEnrollment();
  assert.equal((await get(learnerPath, { cookie })).status, 303);
  assert.equal(new URL((await addEnrollment()).headers.get('location')).searchParams.get('added'), '1');
  assert.equal((await get(learnerPath, { cookie })).status, 200);
  const logout = await post({ intent: 'logout' }, { cookie });
  assert.equal(logout.status, 303);
  assert.equal(new URL(logout.headers.get('location')).pathname, statementsPath);
  assert.equal((await get(learnerPath, { cookie })).status, 303);
  console.log('PASS public data, confirmed website membership plus course enrollment, replay protection, revocation and logout.');
}

(async () => {
  try {
    await checkAccess();
  } finally {
    withDatabase(db => {
      db.exec('PRAGMA foreign_keys = ON');
      for (const table of ['links', 'sessions', 'members', 'course_enrollments']) {
        db.prepare(`DELETE FROM ${table} WHERE email = ?`).run(student);
      }
      db.prepare('DELETE FROM sessions WHERE hash = ?').run(adminHash);
    });
    rmSync(mailbox(student), { force: true });
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
