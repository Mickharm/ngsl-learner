/**
 * SHA-1 of a string (UTF-8), as lowercase hex — synchronous and dependency-free.
 *
 * Used only to name recorded speech clips (lib/audioTts.js): the build names a
 * clip after the hash of what it says, the app works the same name out from
 * the text it is about to speak. `crypto.subtle` would do, but it is async and
 * missing on plain http (testing on a phone over the local network).
 * Not for anything secret.
 */
export function sha1 (str) {
  const bytes = new TextEncoder().encode(String(str))
  const n = bytes.length
  const words = new Uint32Array((((n + 8) >> 6) + 1) << 4)
  for (let i = 0; i < n; i++) words[i >> 2] |= bytes[i] << (24 - (i % 4) * 8)
  words[n >> 2] |= 0x80 << (24 - (n % 4) * 8)
  words[words.length - 2] = Math.floor(n / 0x20000000)
  words[words.length - 1] = (n << 3) >>> 0
  let h0 = 0x67452301; let h1 = 0xEFCDAB89; let h2 = 0x98BADCFE; let h3 = 0x10325476; let h4 = 0xC3D2E1F0
  const w = new Uint32Array(80)
  for (let o = 0; o < words.length; o += 16) {
    for (let i = 0; i < 16; i++) w[i] = words[o + i]
    for (let i = 16; i < 80; i++) { const x = w[i - 3] ^ w[i - 8] ^ w[i - 14] ^ w[i - 16]; w[i] = (x << 1) | (x >>> 31) }
    let a = h0; let b = h1; let c = h2; let d = h3; let e = h4
    for (let i = 0; i < 80; i++) {
      const f = i < 20 ? (b & c) | (~b & d) : i < 40 ? b ^ c ^ d : i < 60 ? (b & c) | (b & d) | (c & d) : b ^ c ^ d
      const k = i < 20 ? 0x5A827999 : i < 40 ? 0x6ED9EBA1 : i < 60 ? 0x8F1BBCDC : 0xCA62C1D6
      const t = (((a << 5) | (a >>> 27)) + f + e + k + w[i]) | 0
      e = d; d = c; c = (b << 30) | (b >>> 2); b = a; a = t
    }
    h0 = (h0 + a) | 0; h1 = (h1 + b) | 0; h2 = (h2 + c) | 0; h3 = (h3 + d) | 0; h4 = (h4 + e) | 0
  }
  return [h0, h1, h2, h3, h4].map(x => (x >>> 0).toString(16).padStart(8, '0')).join('')
}
