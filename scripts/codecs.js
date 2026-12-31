'use strict';

const utf8Encoder = new TextEncoder();
const utf8Decoder = new TextDecoder('utf-8', { fatal: false });

const algosLib = {
    toHex: s => Array.from(utf8Encoder.encode(s)).map(b => b.toString(16).padStart(2, '0')).join(' '),
    fromHex: h => {
        let clean = h.replace(/\s|0x|\\x|,|;|:/gi, '');
        if (clean.length % 2 !== 0) throw new Error("Invalid Hex (Odd length)");
        if (!/^[0-9a-fA-F]*$/.test(clean)) throw new Error("Invalid Hex Characters");
        let bytes = new Uint8Array(clean.length / 2);
        for (let i = 0; i < clean.length; i += 2) bytes[i / 2] = parseInt(clean.substr(i, 2), 16);
        return utf8Decoder.decode(bytes);
    },
    toBin: s => Array.from(utf8Encoder.encode(s)).map(b => b.toString(2).padStart(8, '0')).join(' '),
    fromBin: b => {
        let clean = b.replace(/\s/g, '');
        if (/[^01]/.test(clean)) throw new Error('Only 0 and 1 are allowed.');
        if (clean.length === 0 || clean.length % 8 !== 0) throw new Error("Invalid Binary (Must be a multiple of 8 bits)");
        let bytes = new Uint8Array(clean.length / 8);
        for (let i = 0; i < clean.length; i += 8) bytes[i / 8] = parseInt(clean.substr(i, 8), 2);
        return utf8Decoder.decode(bytes);
    },
    toOctal: s => Array.from(utf8Encoder.encode(s)).map(b => '\\' + b.toString(8).padStart(3, '0')).join(''),
    fromOctal: s => {
        const parts = s.includes('\\') ? s.split('\\').map(p => p.trim()).filter(Boolean) : s.trim().split(/\s+/).filter(Boolean);
        let bytes = new Uint8Array(parts.length);
        for (let i = 0; i < parts.length; i++) {
            let p = parts[i];
            if (!/^[0-7]{1,3}$/.test(p) || parseInt(p,8)>255) throw new Error("Invalid Octal formatting");
            bytes[i] = parseInt(p, 8);
        }
        return utf8Decoder.decode(bytes);
    },
    toUnicode: s => s.split('').map(c => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0')).join(''),
    fromUnicode: s => s.replace(/\\u([0-9a-fA-F]{4})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16))),
    htmlDecode: s => rawHtmlDecode(s),
    rev: s => Array.from(s).reverse().join(''),
    atbash: s => s.replace(/[a-zA-Z]/g, c => String.fromCharCode((c <= 'Z' ? 90 + 65 : 122 + 97) - c.charCodeAt(0))),
    rot47: s => s.replace(/[!-~]/g, c => String.fromCharCode((c.charCodeAt(0) - 33 + 47) % 94 + 33)),
    defang: s => s.replace(/\./g, '[.]').replace(/http/gi, 'hxxp').replace(/:\/\//g, '[://]'),
    refang: s => s.replace(/\[\.\]/g, '.').replace(/\(dot\)/gi, '.').replace(/hxxp/gi, 'http').replace(/\[:\/\/\]/g, '://').replace(/\[:\]/g, ':'),
    cidrCalc: (s) => {
        const m = s.trim().match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})\/(\d{1,2})$/);
        if (!m) throw new Error("Invalid CIDR format. Example: 192.168.1.10/24");
        const octets = [parseInt(m[1]), parseInt(m[2]), parseInt(m[3]), parseInt(m[4])];
        const prefix = parseInt(m[5]);
        if (octets.some(o => o > 255) || prefix < 0 || prefix > 32) throw new Error("IP octets must be 0-255 and prefix 0-32");
        const ipInt = ((octets[0] << 24) | (octets[1] << 16) | (octets[2] << 8) | octets[3]) >>> 0;
        const mask = prefix === 0 ? 0 : (0xFFFFFFFF << (32 - prefix)) >>> 0;
        const wildcard = (~mask) >>> 0;
        const netInt = (ipInt & mask) >>> 0;
        const bcastInt = (netInt | wildcard) >>> 0;
        const intToIp = (n) => `${(n >>> 24) & 255}.${(n >>> 16) & 255}.${(n >>> 8) & 255}.${n & 255}`;
        const firstHost = prefix >= 31 ? netInt : (netInt + 1) >>> 0;
        const lastHost = prefix >= 31 ? bcastInt : (bcastInt - 1) >>> 0;
        const totalHosts = prefix === 32 ? 1 : prefix === 31 ? 2 : Math.pow(2, 32 - prefix) - 2;
        return JSON.stringify({
            Input_CIDR: s.trim(),
            Network_Address: `${intToIp(netInt)}/${prefix}`,
            Subnet_Mask: intToIp(mask),
            Wildcard_Mask: intToIp(wildcard),
            Broadcast_Address: intToIp(bcastInt),
            Usable_Host_Range: `${intToIp(firstHost)} - ${intToIp(lastHost)}`,
            Total_Usable_Hosts: totalHosts
        }, null, 4);
    },
    caesarCipher: (str, shift, dec) => {
        const s = ((shift % 26) + 26) % 26;
        return str.replace(/[a-zA-Z]/g, c => {
            const base = c <= 'Z' ? 65 : 97;
            return String.fromCharCode(((c.charCodeAt(0) - base + (dec ? (26 - s) : s)) % 26) + base);
        });
    },
    vigenereCipher: (str, key, dec) => {
        let k = (key || 'KEY').toUpperCase().replace(/[^A-Z]/g, '') || 'A', ki = 0;
        return str.replace(/[a-zA-Z]/g, c => {
            const shift = k.charCodeAt(ki % k.length) - 65;
            ki++;
            const base = c <= 'Z' ? 65 : 97;
            return String.fromCharCode(((c.charCodeAt(0) - base + (dec ? (26 - shift) : shift)) % 26) + base);
        });
    },
    aesEncrypt: async (plaintext, passphrase) => {
        const salt = crypto.getRandomValues(new Uint8Array(16));
        const iv = crypto.getRandomValues(new Uint8Array(12));
        const keyMaterial = await crypto.subtle.importKey('raw', utf8Encoder.encode(passphrase), 'PBKDF2', false, ['deriveKey']);
        const key = await crypto.subtle.deriveKey(
            { name: 'PBKDF2', salt, iterations: 100000, hash: 'SHA-256' },
            keyMaterial,
            { name: 'AES-GCM', length: 256 },
            false,
            ['encrypt']
        );
        const encrypted = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, utf8Encoder.encode(plaintext));
        const toB64 = (buf) => bytesToBase64(new Uint8Array(buf));
        return `DX_AES1:${toB64(salt)}:${toB64(iv)}:${toB64(encrypted)}`;
    },
    aesDecrypt: async (bundle, passphrase) => {
        const parts = bundle.trim().split(':');
        if (parts.length !== 4 || parts[0] !== 'DX_AES1') {
            throw new Error("Invalid AES-GCM bundle format.");
        }
        const fromB64 = (b64) => Uint8Array.from(atob(b64), c => c.charCodeAt(0));
        const salt = fromB64(parts[1]);
        const iv = fromB64(parts[2]);
        const data = fromB64(parts[3]);
        const keyMaterial = await crypto.subtle.importKey('raw', utf8Encoder.encode(passphrase), 'PBKDF2', false, ['deriveKey']);
        const key = await crypto.subtle.deriveKey(
            { name: 'PBKDF2', salt, iterations: 100000, hash: 'SHA-256' },
            keyMaterial,
            { name: 'AES-GCM', length: 256 },
            false,
            ['decrypt']
        );
        try {
            const decrypted = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, data);
            return utf8Decoder.decode(decrypted);
        } catch (e) {
            throw new Error("Decryption failed.");
        }
    },
    toMorse: s => s.toUpperCase().split('').map(c => ({'A':'.-','B':'-...','C':'-.-.','D':'-..','E':'.','F':'..-.','G':'--.','H':'....','I':'..','J':'.---','K':'-.-','L':'.-..','M':'--','N':'-.','O':'---','P':'.--.','Q':'--.-','R':'.-.','S':'...','T':'-','U':'..-','V':'...-','W':'.--','X':'-..-','Y':'-.--','Z':'--..','1':'.----','2':'..---','3':'...--','4':'....-','5':'.....','6':'-....','7':'--...','8':'---..','9':'----.','0':'-----',' ':'/','.':'.-.-.-',',':'--..--','?':'..--..',"'":'.----.','!':'-.-.--','/':'-..-.','(':'-.--.',')':'-.--.-','&':'.-...',':':'---...',';':'-.-.-.','=':'-...-','+':'.-.-.','-':'-....-','_':'..--.-','"':'.-..-.','$':'...-..-','@':'.--.-.'}[c] || c)).join(' '),
    fromMorse: s => {
        const d = Object.entries({'A':'.-','B':'-...','C':'-.-.','D':'-..','E':'.','F':'..-.','G':'--.','H':'....','I':'..','J':'.---','K':'-.-','L':'.-..','M':'--','N':'-.','O':'---','P':'.--.','Q':'--.-','R':'.-.','S':'...','T':'-','U':'..-','V':'...-','W':'.--','X':'-..-','Y':'-.--','Z':'--..','1':'.----','2':'..---','3':'...--','4':'....-','5':'.....','6':'-....','7':'--...','8':'---..','9':'----.','0':'-----',' ':'/','.':'.-.-.-',',':'--..--','?':'..--..',"'":'.----.','!':'-.-.--','/':'-..-.','(':'-.--.',')':'-.--.-','&':'.-...',':':'---...',';':'-.-.-.','=':'-...-','+':'.-.-.','-':'-....-','_':'..--.-','"':'.-..-.','$':'...-..-','@':'.--.-.'}).reduce((a, [k, v]) => (a[v] = k, a), {});
        return s.trim().split(/\s+/).map(c => c === '/' ? ' ' : d[c] || c).join('');
    },
    formatJSON: (str, min) => {
        if (!str.trim()) return '';
        try { return min ? JSON.stringify(JSON.parse(str)) : JSON.stringify(JSON.parse(str), null, 4); }
        catch (e) { throw new Error("Invalid JSON Format: " + e.message); }
    },
    parseJWT: jwtReport,
    b64Encode: (str) => {
        const bytes = utf8Encoder.encode(str);
        let binStr = "";
        for (let i = 0; i < bytes.byteLength; i++) binStr += String.fromCharCode(bytes[i]);
        return btoa(binStr);
    },
    b64Decode: (b64) => {
        let clean = b64.trim().replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/');
        while (clean.length % 4 !== 0) clean += '=';
        if (!/^[A-Za-z0-9+/]*={0,2}$/.test(clean)) throw new Error("Invalid Base64 characters");
        const binStr = atob(clean);
        const bytes = new Uint8Array(binStr.length);
        for (let i = 0; i < binStr.length; i++) bytes[i] = binStr.charCodeAt(i);
        return utf8Decoder.decode(bytes);
    },
    b64UrlEncode: (str) => algosLib.b64Encode(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''),
    b64UrlDecode: (b64u) => algosLib.b64Decode(b64u),
    b32Encode: (s) => {
        const bytes = utf8Encoder.encode(s);
        let bits = 0, value = 0, output = '';
        for (let i = 0; i < bytes.length; i++) {
            value = (value << 8) | bytes[i];
            bits += 8;
            while (bits >= 5) {
                output += "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567"[(value >>> (bits - 5)) & 31];
                bits -= 5;
            }
        }
        if (bits > 0) output += "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567"[(value << (5 - bits)) & 31];
        while (output.length % 8 !== 0) output += '=';
        return output;
    },
    b32Decode: (s) => {
        s = s.replace(/=+$/, '').toUpperCase().replace(/\s+/g, '');
        let bits = 0, value = 0;
        let bytes = [];
        for (let i = 0; i < s.length; i++) {
            let val = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567".indexOf(s[i]);
            if (val === -1) throw new Error(`Invalid Base32 character: '${s[i]}'`);
            value = (value << 5) | val;
            bits += 5;
            if (bits >= 8) {
                bytes.push((value >>> (bits - 8)) & 255);
                bits -= 8;
            }
        }
        return utf8Decoder.decode(new Uint8Array(bytes));
    },
    extractIPs: (s) => {
        const ipv4 = s.match(/\b(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\b/g) || [];
        const ipv6 = s.match(/\b(?:[a-fA-F0-9]{1,4}:){7}[a-fA-F0-9]{1,4}\b/g) || [];
        const all = [...new Set([...ipv4, ...ipv6])];
        return all.length ? all.join('\n') : 'No IPs found.';
    },
    extractURLs: (s) => {
        const urls = s.match(/https?:\/\/[^\s"'<>`]+/gi) || [];
        return urls.length ? [...new Set(urls)].join('\n') : 'No URLs found.';
    },
    hexdump: (s) => {
        const bytes = utf8Encoder.encode(s);
        let out = '';
        for (let i = 0; i < bytes.length; i += 16) {
            let chunk = bytes.slice(i, i + 16);
            let hex = Array.from(chunk).map(b => b.toString(16).padStart(2, '0')).join(' ');
            let ascii = Array.from(chunk).map(b => (b >= 32 && b <= 126) ? String.fromCharCode(b) : '.').join('');
            out += i.toString(16).padStart(8, '0') + '  ' + hex.padEnd(48, ' ') + '  |' + ascii + '|\n';
        }
        return out || 'No data.';
    },
    epochConvert: epochReport,
    urlParse: (s) => {
        try {
            const cleanUrl = s.trim();
            const u = new URL(/^https?:\/\//i.test(cleanUrl) ? cleanUrl : `https://${cleanUrl}`);
            const paramsObj = Object.create(null);
            for (const [k, v] of u.searchParams.entries()) {
                paramsObj[k] = v;
            }
            return JSON.stringify({
                Protocol: u.protocol.replace(':', ''),
                Host: u.hostname,
                Port: u.port || (u.protocol === 'https:' ? '443' : '80'),
                Path: u.pathname,
                Hash: u.hash || "None",
                Parameters: Object.keys(paramsObj).length ? paramsObj : "None"
            }, null, 4);
        } catch (e) { throw new Error("Invalid URL Format"); }
    },
    stringUtils: (s, mode) => {
        if (mode === 'upper') return s.toUpperCase();
        if (mode === 'lower') return s.toLowerCase();
        return s.replace(/\w\S*/g, t => t.charAt(0).toUpperCase() + t.substring(1).toLowerCase());
    },
    uuid: () => {
        if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
        if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
            return ([1e7]+-1e3+-4e3+-8e3+-1e11).replace(/[018]/g, c =>
                (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16)
            );
        }
        throw new Error("Secure random generation is unavailable.");
    },
    hash: async (s, algo) => {
        if (typeof crypto === 'undefined' || !crypto.subtle) throw new Error("Web Crypto API unavailable.");
        const name = algo === 'sha512' ? 'SHA-512' : algo === 'sha1' ? 'SHA-1' : 'SHA-256';
        const hashBuffer = await crypto.subtle.digest(name, utf8Encoder.encode(s));
        return Array.from(new Uint8Array(hashBuffer)).map(b => b.toString(16).padStart(2, '0')).join('');
    },
    hmacSha256: async (msg, keyStr) => {
        if (typeof crypto === 'undefined' || !crypto.subtle) throw new Error("Web Crypto API unavailable.");
        const key = await crypto.subtle.importKey('raw', utf8Encoder.encode(keyStr), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
        const sig = await crypto.subtle.sign('HMAC', key, utf8Encoder.encode(msg));
        return Array.from(new Uint8Array(sig)).map(b => b.toString(16).padStart(2, '0')).join('');
    },
    csv2json: (s) => {
        const parseCSVLine = (line) => {
            const res = [];
            let cur = '', inQuotes = false;
            for (let i = 0; i < line.length; i++) {
                const c = line[i];
                if (c === '"') {
                    if (inQuotes && line[i + 1] === '"') { cur += '"'; i++; }
                    else inQuotes = !inQuotes;
                } else if (c === ',' && !inQuotes) {
                    res.push(cur.trim());
                    cur = '';
                } else {
                    cur += c;
                }
            }
            res.push(cur.trim());
            return res;
        };
        let lines = s.trim().split(/\r?\n/).filter(l => l.trim().length > 0);
        if (lines.length < 2) throw new Error("CSV requires a header and data row.");
        let headers = parseCSVLine(lines[0]);
        let res = [];
        for (let i = 1; i < lines.length; i++) {
            let obj = Object.create(null);
            let currentLine = parseCSVLine(lines[i]);
            for (let j = 0; j < headers.length; j++) {
                obj[headers[j]] = currentLine[j] !== undefined ? currentLine[j] : '';
            }
            res.push(obj);
        }
        return JSON.stringify(res, null, 4);
    }
};
