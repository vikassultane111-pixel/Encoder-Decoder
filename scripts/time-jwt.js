'use strict';

// The editor and both inspectors share millisecond precision and date formatting.
const localZoneName = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Device time';
const timeZones = { local: 'Local', ist: 'IST', utc: 'UTC' };

function checkedTime(ms) {
    if (!Number.isSafeInteger(ms) || !Number.isFinite(new Date(ms).getTime())) {
        throw new Error('Date is outside the supported range.');
    }
    return ms;
}

function unixTime(value, unit = 'auto') {
    const match = /^([+-]?)(\d+)(?:\.(\d+))?$/.exec(value.trim());
    if (!match) throw new Error('Enter a numeric Unix timestamp.');
    const [, sign, whole, fraction = ''] = match;
    const seconds = unit === 's' || (unit === 'auto' && (fraction || Number(whole) < 1e10));
    if (fraction && !seconds) throw new Error('Enter milliseconds as a whole number.');
    if (fraction.length > 3) throw new Error('Use up to 3 decimal places for seconds.');
    const magnitude = seconds ? Number(whole) * 1000 + Number(fraction.padEnd(3, '0')) : Number(whole);
    return checkedTime(sign === '-' ? -magnitude : magnitude);
}

function dateText(ms, zone = 'local') {
    const wall = new Date(ms);
    if (zone === 'local') {
        const d = new Date(ms);
        wall.setUTCFullYear(d.getFullYear(), d.getMonth(), d.getDate());
        wall.setUTCHours(d.getHours(), d.getMinutes(), d.getSeconds(), d.getMilliseconds());
    } else if (zone === 'ist') {
        wall.setUTCMinutes(wall.getUTCMinutes() + 330);
    }
    if (!Number.isFinite(wall.getTime())) return 'Outside date range';
    return wall.toISOString().replace('T', ' ').replace(/(?:\.000)?Z$/, '');
}

// Require a real calendar date. A pasted Z or numeric offset takes priority.
function calendarTime(value, zone = 'local') {
    const input = value.trim().replace(/^(\d{2})\/(\d{2})\/(\d{4})/, '$3-$2-$1');
    const m = /^(\d{4}|[+-]\d{6})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?)?(?:\s*(Z|UTC|IST|[+-]\d{2}:?\d{2}))?$/i.exec(input);
    if (!m) throw new Error('Use YYYY-MM-DD HH:mm:ss or paste an ISO 8601 date.');
    const [, year, month, day, hh = '00', mm = '00', ss = '00', fraction = '', suffix] = m;
    const iso = `${year}-${month}-${day}T${hh}:${mm}:${ss}.${fraction.padEnd(3, '0')}`;
    const wall = new Date(iso + 'Z');
    if (!Number.isFinite(wall.getTime()) || wall.toISOString() !== iso + 'Z') {
        throw new Error('Check the calendar date and time.');
    }
    const tz = (suffix || zone).toLowerCase();
    if (tz === 'local') {
        const local = new Date(iso);
        if (dateText(checkedTime(local.getTime())) !== iso.replace('T', ' ').replace(/\.000$/, '')) {
            throw new Error('This time does not exist in your local time zone.');
        }
        return local.getTime();
    }
    let minutes = tz === 'ist' ? 330 : 0;
    if (/^[+-]/.test(tz)) {
        const hours = Number(tz.slice(1, 3)), mins = Number(tz.slice(-2));
        if (hours > 23 || mins > 59) throw new Error('Invalid UTC offset.');
        minutes = (hours * 60 + mins) * (tz[0] === '-' ? -1 : 1);
    }
    return checkedTime(wall.getTime() - minutes * 60000);
}

function epochReport(input) {
    const ms = /^[+-]?\d+(?:\.\d+)?$/.test(input.trim()) ? unixTime(input) : calendarTime(input);
    return [
        'Epoch (sec): ' + ms / 1000, 'Epoch (ms):  ' + ms,
        'UTC:   ' + dateText(ms, 'utc') + ' UTC',
        'IST:   ' + dateText(ms, 'ist') + ' IST',
        'Local: ' + dateText(ms) + ' (' + localZoneName + ')',
        'ISO:   ' + new Date(ms).toISOString()
    ].join('\n');
}

const jwtTimes = { iat: 'Issued at', nbf: 'Not before', exp: 'Expires' };
const withoutBearer = value => value.trim().replace(/^(?:Authorization:\s*)?Bearer\s+/i, '');
function jwtBytes(segment) {
    if (!/^[\w-]+$/.test(segment) || segment.length % 4 === 1) throw new Error('Invalid Base64URL.');
    const binary = atob(segment.replace(/-/g, '+').replace(/_/g, '/'));
    return Uint8Array.from(binary, c => c.charCodeAt(0));
}

function jwtObject(segment, name) {
    try {
        const data = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(jwtBytes(segment)));
        if (data && typeof data === 'object' && !Array.isArray(data)) {
            // Keep a deeply nested document from breaking the formatted view.
            JSON.stringify(data);
            return data;
        }
    } catch {}
    throw new Error(`Invalid ${name}. Expected a Base64URL-encoded JSON object.`);
}

function inspectJWT(input) {
    const parts = withoutBearer(input).split('.');
    if (parts.length === 5) throw new Error('Encrypted JWT (JWE). Its payload cannot be read here.');
    if (parts.length < 2 || parts.length > 3) throw new Error('Expected a JWT with header.payload.signature.');
    const header = jwtObject(parts[0], 'header');
    if (typeof header.alg !== 'string' || !header.alg) throw new Error('Missing or invalid header algorithm.');
    const payload = jwtObject(parts[1], 'payload');
    const signature = parts[2] || '';
    const times = Object.keys(jwtTimes).filter(key => Object.hasOwn(payload, key)).map(key => {
        const seconds = payload[key];
        const ms = Number.isFinite(seconds) ? Math.round(seconds * 1000) : NaN;
        return { key, ms: Number.isFinite(new Date(ms).getTime()) ? ms : null };
    });
    let warning = '';
    if (parts.length === 2) warning = 'Incomplete token · no signature segment';
    else if (header.alg === 'none') warning = signature ? 'Unexpected signature for alg none' : 'Unsigned token';
    else if (!signature) warning = 'Missing signature';
    else if (!/^[\w-]+$/.test(signature) || signature.length % 4 === 1) warning = 'Malformed signature';
    else if (header.crit !== undefined || header.b64 === false) warning = 'Unsupported header parameters';
    else if (header.alg !== 'HS256') warning = 'Verification only supports HS256';
    return { header, payload, signature, times, warning, signingInput: parts[0] + '.' + parts[1] };
}

async function checkSignature(token, secret) {
    if (token.warning) return token.warning;
    if (!secret) return 'Not verified';
    try {
        const bytes = jwtBytes(token.signature);
        if (bytes.length !== 32 || btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') !== token.signature) return 'Invalid signature';
        const enc = new TextEncoder();
        const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']);
        const verified = await crypto.subtle.verify('HMAC', key, bytes, enc.encode(token.signingInput));
        return verified ? 'Signature verified' : 'Invalid signature';
    } catch {
        return 'Verification unavailable';
    }
}

function claimStatus(times, now) {
    const get = key => times.find(t => t.key === key)?.ms;
    if (times.some(t => t.ms === null)) return 'Invalid time claim';
    if (get('exp') <= now) return 'Expired';
    if (get('nbf') > now) return 'Not yet active';
    if (get('iat') > now) return 'Issued in the future';
    return get('exp') === undefined ? 'No expiry claim' : 'Not expired';
}

async function jwtReport(input, secret) {
    const token = inspectJWT(input);
    const status = await checkSignature(token, secret);
    return JSON.stringify({
        Header: token.header, Payload: token.payload, Signature: token.signature,
        Signature_Verification: status, Time_Status: claimStatus(token.times, Date.now()),
        Notes: token.times.map(({ key, ms }) => jwtTimes[key] + ': ' + (ms === null
            ? 'Expected Unix seconds' : new Date(ms).toISOString() + ' / ' + dateText(ms, 'ist') + ' IST'))
    }, null, 4);
}

function timeDistance(ms, now) {
    const delta = Math.ceil(Math.abs(ms - now) / 1000);
    if (!delta) return 'now';
    const [unit, amount] = delta >= 86400 ? ['d', 86400] : delta >= 3600 ? ['h', 3600] : delta >= 60 ? ['m', 60] : ['s', 1];
    const count = Math.floor(delta / amount);
    const extra = amount === 1 ? '' : ' ' + Math.floor((delta % amount) / (unit === 'd' ? 3600 : amount / 60)) + ({ d: 'h', h: 'm', m: 's' })[unit];
    return (ms > now ? 'in ' : '') + count + unit + extra + (ms < now ? ' ago' : '');
}
