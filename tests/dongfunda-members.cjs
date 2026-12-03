const assert = require('node:assert/strict');
const { createHash, randomUUID } = require('node:crypto');
const { existsSync, readFileSync, rmSync } = require('node:fs');
const { join } = require('node:path');
const { DatabaseSync } = require('node:sqlite');

const base = process.env.BASE_URL || 'http://127.0.0.1:3899';
const state = process.env.DONGFUNDA_LEARNER_STATE_DIR;
assert(state && new URL(base).hostname === '127.0.0.1', 'Use the dedicated local review server and state directory');

const members = '/dongfunda/members';
const dashboard = '/dongfunda/financial-statements/bdms/dashboard';
const access = dashboard + '/access';
const email = `member-${randomUUID()}@example.test`;
const mailbox = join(state, 'outbox', createHash('sha256').update(email).digest('hex') + '.txt');
const get = (path, cookie) => fetch(base + path, { redirect: 'manual', headers: cookie ? { cookie } : {} });
const post = (path, fields, origin = base, cookie) => fetch(base + path, {
  method: 'POST', redirect: 'manual', body: new URLSearchParams(fields),
  headers: cookie ? { origin, cookie } : { origin },
});
const location = (response) => new URL(response.headers.get('location'), base);

async function verifyLink() {
  const url = new URL(readFileSync(mailbox, 'utf8').split('\n')[2]);
  assert.equal(url.origin, base);
  assert.equal(url.pathname, access);
  assert.equal(url.searchParams.get('mode'), 'member');
  const token = new URLSearchParams(url.hash.slice(1)).get('token');
  assert(token);
  const response = await post(access, { intent: 'verify', token });
  assert.equal(response.status, 303);
  assert.equal(location(response).pathname, members);
  const cookieHeader = response.headers.get('set-cookie');
  assert.match(cookieHeader, /Path=\/dongfunda;/i);
  assert.match(cookieHeader, /HttpOnly/i);
  assert.equal((await post(access, { intent: 'verify', token })).headers.get('set-cookie'), null);
  return cookieHeader.split(';')[0];
}

async function main() {
  assert.match(await (await get('/dongfunda')).text(), /href="\/dongfunda\/members"/);
  const signup = await (await get(members)).text();
  assert.match(signup, /สมัครสมาชิก DongFunda/);
  assert.match(signup, /aria-current="page">สมัครสมาชิก/);
  const login = await (await get(access + '?mode=member')).text();
  assert.match(login, /aria-current="page">เข้าสู่ระบบ \(Login\)/);
  assert.doesNotMatch(login, /name="surname"/);
  assert.equal((await post(members, { email, name: 'member' }, 'https://example.test')).status, 403);
  const name = 'สมาชิกทดสอบ';
  const surname = '<DongFunda>';
  const displayName = name + ' ' + surname;
  for (const fields of [{ name, email }, { surname, email }, { name, surname }, { name, surname: '   ', email }]) {
    assert.equal(location(await post(members, fields)).searchParams.get('status'), 'invalid');
  }
  assert.equal(existsSync(mailbox), false);
  for (const fields of [{ ageRange: '25-34' }, { gender: 'woman' }, { gender: 'invalid', ageRange: '25-34' }]) {
    const invalid = await post(members, { email, name, surname, phone: '0800000000', ...fields });
    assert.equal(location(invalid).searchParams.get('status'), 'demographics');
  }
  for (const fields of [{}, { phone: '   ' }, { phone: 'contact me' }]) {
    const invalidPhone = await post(members, { email, name, surname, ...fields });
    assert.equal(location(invalidPhone).searchParams.get('status'), 'phone');
  }
  assert.equal(existsSync(mailbox), false);
  const requested = await post(members, {
    email: email.toUpperCase(), name, surname, gender: 'woman', ageRange: '25-34', phone: '๐๘๐-๐๐๐-๐๐๐๐',
  });
  assert.equal(requested.status, 303);
  assert.equal(location(requested).searchParams.get('status'), 'requested');

  const db = new DatabaseSync(join(state, 'sessions.sqlite'));
  try {
    const profile = db.prepare('SELECT display_name, verified_at, gender, age_range, phone FROM members WHERE email = ?');
    assert.equal(profile.get(email), undefined, 'Unverified registrations must not create a profile');
    const cookie = await verifyLink();
    assert.equal(profile.get(email).display_name, displayName);
    assert.ok(profile.get(email).verified_at);
    assert.equal(profile.get(email).gender, 'woman');
    assert.equal(profile.get(email).age_range, '25-34');
    assert.equal(profile.get(email).phone, '0800000000');
    const account = await get(members, cookie);
    assert.equal(account.status, 200);
    assert.match(account.headers.get('cache-control'), /no-store/);
    const html = await account.text();
    assert.match(html, /สมาชิกทดสอบ &lt;DongFunda&gt;/);
    assert.ok(html.includes(email));
    assert.match(html, /<dd>หญิง<\/dd>/);
    assert.match(html, /<dd>25–34 ปี<\/dd>/);
    assert.match(html, /<dd>0800000000<\/dd>/);
    const gated = await get(dashboard, cookie);
    assert.equal(gated.status, 303);
    assert.equal(location(gated).pathname, access);

    await post(members, { email, name: 'ชื่อจากการสมัครซ้ำ', surname, phone: '0810000000', gender: 'man', ageRange: '35-44' });
    const secondCookie = await verifyLink();
    assert.equal(profile.get(email).display_name, displayName);
    assert.equal(profile.get(email).gender, 'woman');
    assert.equal(profile.get(email).phone, '0800000000');
    await post(access, { intent: 'logout', mode: 'member' }, base, secondCookie);
    assert.match(await (await get(members, secondCookie)).text(), /สมัครสมาชิก DongFunda/);
    const loginRequest = await post(access, { intent: 'request', mode: 'member', email });
    assert.equal(location(loginRequest).searchParams.get('status'), 'requested');
    const loginCookie = await verifyLink();
    assert.ok((await (await get(members, loginCookie)).text()).includes(email));
    console.log('PASS registration, verified profile, separate course access, repeated signup, and logout.');
  } finally {
    db.prepare('DELETE FROM sessions WHERE email = ?').run(email);
    db.prepare('DELETE FROM links WHERE email = ?').run(email);
    db.prepare('DELETE FROM members WHERE email = ?').run(email);
    db.close();
    rmSync(mailbox, { force: true });
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
