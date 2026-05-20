const fs = require('fs');
const path = require('path');

const iconDir = path.join(__dirname, 'popup/assets/icons');

const createSimplePNG = (width, height) => {
    const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
    
    const createChunk = (type, data) => {
        const length = Buffer.alloc(4);
        length.writeUInt32BE(data.length);
        const typeBuffer = Buffer.from(type);
        const crcData = Buffer.concat([typeBuffer, data]);
        let crc = 0xFFFFFFFF;
        for (let i = 0; i < crcData.length; i++) {
            crc ^= crcData[i];
            for (let j = 0; j < 8; j++) {
                crc = (crc >>> 1) ^ (crc & 1 ? 0xEDB88320 : 0);
            }
        }
        crc = (crc ^ 0xFFFFFFFF) >>> 0;
        const crcBuffer = Buffer.alloc(4);
        crcBuffer.writeUInt32BE(crc);
        return Buffer.concat([length, typeBuffer, data, crcBuffer]);
    };

    const ihdr = Buffer.alloc(13);
    ihdr.writeUInt32BE(width, 0);
    ihdr.writeUInt32BE(height, 4);
    ihdr[8] = 8;
    ihdr[9] = 6;
    ihdr[10] = 0;
    ihdr[11] = 0;
    ihdr[12] = 0;

    const rawData = [];
    for (let y = 0; y < height; y++) {
        rawData.push(0);
        for (let x = 0; x < width; x++) {
            const centerX = width / 2;
            const centerY = height / 2;
            const dist = Math.sqrt(Math.pow(x - centerX, 2) + Math.pow(y - centerY, 2));
            const maxDist = Math.min(width, height) / 2;
            
            if (dist < maxDist * 0.7) {
                rawData.push(0x25, 0x63, 0xEB, 0xFF);
            } else if (dist < maxDist * 0.9) {
                rawData.push(0x60, 0xA5, 0xFA, 0xFF);
            } else {
                rawData.push(0xE0, 0xE7, 0xFF, 0xFF);
            }
        }
    }

    const rawBuffer = Buffer.from(rawData);
    
    const { deflateSync } = require('zlib');
    const compressed = deflateSync(rawBuffer);

    const ihdrChunk = createChunk('IHDR', ihdr);
    const idatChunk = createChunk('IDAT', compressed);
    const iendChunk = createChunk('IEND', Buffer.alloc(0));

    return Buffer.concat([signature, ihdrChunk, idatChunk, iendChunk]);
};

if (!fs.existsSync(iconDir)) {
    fs.mkdirSync(iconDir, { recursive: true });
}

const sizes = [16, 48, 128];

sizes.forEach(size => {
    const png = createSimplePNG(size, size);
    const filePath = path.join(iconDir, `icon${size}.png`);
    fs.writeFileSync(filePath, png);
    console.log(`Created icon${size}.png`);
});

console.log('All icons created successfully!');
