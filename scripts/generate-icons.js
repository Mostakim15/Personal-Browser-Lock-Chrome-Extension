import fs from 'fs';
import path from 'path';
import zlib from 'zlib';

// Minimal pure-JS PNG generator (uncompressed/zlib filtered raw RGBA)
function createPng(width, height, drawFn) {
  const bytesPerPixel = 4;
  const scanlineLength = width * bytesPerPixel;
  const rawData = Buffer.alloc((scanlineLength + 1) * height);

  for (let y = 0; y < height; y++) {
    const rowOffset = y * (scanlineLength + 1);
    rawData[rowOffset] = 0; // Filter type: None

    for (let x = 0; x < width; x++) {
      const pixelOffset = rowOffset + 1 + x * bytesPerPixel;
      const [r, g, b, a] = drawFn(x, y, width, height);
      rawData[pixelOffset] = r;
      rawData[pixelOffset + 1] = g;
      rawData[pixelOffset + 2] = b;
      rawData[pixelOffset + 3] = a;
    }
  }

  const deflated = zlib.deflateSync(rawData);

  function chunk(type, data) {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length, 0);
    const typeBuf = Buffer.from(type, 'ascii');
    const crcBuf = Buffer.alloc(4);

    let c = 0xffffffff;
    const update = (buf) => {
      for (let i = 0; i < buf.length; i++) {
        let byte = buf[i];
        for (let j = 0; j < 8; j++) {
          if ((c ^ byte) & 1) {
            c = 0xedb88320 ^ (c >>> 1);
          } else {
            c = c >>> 1;
          }
          byte >>>= 1;
        }
      }
    };
    update(typeBuf);
    update(data);
    crcBuf.writeInt32BE(~c, 0);

    return Buffer.concat([len, typeBuf, data, crcBuf]);
  }

  const signature = Buffer.from([137, 80, 78, 79, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // color type: RGBA
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // interlace

  return Buffer.concat([
    signature,
    chunk('IHDR', ihdr),
    chunk('IDAT', deflated),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// Deep Forest Green #0C3B2E: rgb(12, 59, 46)
// Golden Yellow #FFBA00: rgb(255, 186, 0)
// Natural Green #6D9773: rgb(109, 151, 115)
function drawLockIcon(x, y, w, h) {
  const cx = w / 2;
  const cy = h / 2;
  const r = w / 2;
  const dist = Math.sqrt((x - cx) ** 2 + (y - cy) ** 2);

  // Rounded outer squircle or circle
  const cornerR = w * 0.22;
  const inBox = (x >= cornerR && x <= w - cornerR) || (y >= cornerR && y <= h - cornerR);
  const inCorners =
    (x < cornerR && y < cornerR && Math.hypot(x - cornerR, y - cornerR) <= cornerR) ||
    (x > w - cornerR && y < cornerR && Math.hypot(x - (w - cornerR), y - cornerR) <= cornerR) ||
    (x < cornerR && y > h - cornerR && Math.hypot(x - cornerR, y - (h - cornerR)) <= cornerR) ||
    (x > w - cornerR && y > h - cornerR && Math.hypot(x - (w - cornerR), y - (h - cornerR)) <= cornerR);

  if (!inBox && !inCorners) {
    return [0, 0, 0, 0]; // transparent outside
  }

  // Draw lock shackle & body
  const bodyLeft = w * 0.26;
  const bodyRight = w * 0.74;
  const bodyTop = h * 0.46;
  const bodyBottom = h * 0.82;

  // Shackle
  const shackleR = w * 0.18;
  const shackleThick = Math.max(1.5, w * 0.08);
  const shackleCenterY = h * 0.46;
  const distToShackleCenter = Math.hypot(x - cx, y - shackleCenterY);

  const isShackle =
    y <= bodyTop &&
    y >= h * 0.22 &&
    distToShackleCenter <= shackleR + shackleThick / 2 &&
    distToShackleCenter >= shackleR - shackleThick / 2;

  // Body
  const isBody = x >= bodyLeft && x <= bodyRight && y >= bodyTop && y <= bodyBottom;

  // Keyhole
  const isKeyholeCircle = Math.hypot(x - cx, y - (bodyTop + h * 0.14)) <= Math.max(1.5, w * 0.05);
  const isKeyholeStem =
    Math.abs(x - cx) <= Math.max(1, w * 0.025) &&
    y >= bodyTop + h * 0.14 &&
    y <= bodyTop + h * 0.25;

  if (isKeyholeCircle || isKeyholeStem) {
    // Keyhole cutout (Deep Forest Green)
    return [12, 59, 46, 255];
  }

  if (isBody || isShackle) {
    // Golden Yellow lock
    return [255, 186, 0, 255];
  }

  // Background: Deep Forest Green #0C3B2E
  return [12, 59, 46, 255];
}

const iconsDir = path.resolve('public', 'icons');
if (!fs.existsSync(iconsDir)) {
  fs.mkdirSync(iconsDir, { recursive: true });
}

[16, 32, 48, 128].forEach((size) => {
  const png = createPng(size, size, drawLockIcon);
  fs.writeFileSync(path.join(iconsDir, `icon${size}.png`), png);
  console.log(`Generated icon${size}.png`);
});
