"""afconvert pads every .m4a with a ~3 KB `free` box between `moov` and `mdat` (room to edit tags in place).
   For 20,000 one-second clips that padding is a third of the bytes. tight() removes it and moves the chunk
   offsets (stco / co64) back by the same amount, so the file is the same audio, byte for byte, in a smaller box."""
import struct

def _boxes(b, start, end):
    o = start
    while o + 8 <= end:
        n, t = struct.unpack(">I4s", b[o:o + 8])
        hdr = 8
        if n == 1: n = struct.unpack(">Q", b[o + 8:o + 16])[0]; hdr = 16
        elif n == 0: n = end - o
        yield t, o, n, hdr
        o += n

def tight(data):
    b = bytearray(data)
    top = list(_boxes(b, 0, len(b)))
    names = [t for t, *_ in top]
    if b"free" not in names or b"moov" not in names or b"mdat" not in names: return bytes(b)
    mdat_at = next(o for t, o, n, h in top if t == b"mdat")
    cut = [(o, n) for t, o, n, h in top if t == b"free" and o < mdat_at]
    if not cut: return bytes(b)
    shift = sum(n for _, n in cut)
    def fix(start, end):
        for t, o, n, h in _boxes(b, start, end):
            if t in (b"moov", b"trak", b"mdia", b"minf", b"stbl"): fix(o + h, o + n)
            elif t == b"stco":
                cnt = struct.unpack(">I", b[o + 12:o + 16])[0]
                for i in range(cnt):
                    p = o + 16 + 4 * i; v = struct.unpack(">I", b[p:p + 4])[0]
                    if v >= mdat_at: b[p:p + 4] = struct.pack(">I", v - shift)
            elif t == b"co64":
                cnt = struct.unpack(">I", b[o + 12:o + 16])[0]
                for i in range(cnt):
                    p = o + 16 + 8 * i; v = struct.unpack(">Q", b[p:p + 8])[0]
                    if v >= mdat_at: b[p:p + 8] = struct.pack(">Q", v - shift)
    for t, o, n, h in top:
        if t == b"moov": fix(o + h, o + n)
    for o, n in sorted(cut, reverse=True): del b[o:o + n]
    return bytes(b)

if __name__ == "__main__":
    import sys
    src, dst = sys.argv[1], sys.argv[2]
    d = open(src, "rb").read(); t = tight(d); open(dst, "wb").write(t)
    print(len(d), "->", len(t))
