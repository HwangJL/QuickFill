#!/usr/bin/env python3
import os
import struct
import zlib

def create_png(width, height):
    signature = b'\x89PNG\r\n\x1a\n'
    
    def crc32(data):
        crc = 0xFFFFFFFF
        for byte in data:
            crc ^= byte
            for _ in range(8):
                crc = (crc >> 1) ^ (0xEDB88320 if crc & 1 else 0)
        return (crc ^ 0xFFFFFFFF) & 0xFFFFFFFF
    
    def create_chunk(chunk_type, chunk_data):
        length = struct.pack('>I', len(chunk_data))
        crc_val = crc32(chunk_type + chunk_data)
        crc = struct.pack('>I', crc_val)
        return length + chunk_type + chunk_data + crc
    
    ihdr_data = struct.pack('>IIBBBBB', width, height, 8, 6, 0, 0, 0)
    ihdr = create_chunk(b'IHDR', ihdr_data)
    
    raw_data = bytearray()
    for y in range(height):
        raw_data.append(0)
        for x in range(width):
            center_x = width / 2
            center_y = height / 2
            dist = ((x - center_x) ** 2 + (y - center_y) ** 2) ** 0.5
            max_dist = min(width, height) / 2
            
            if dist < max_dist * 0.7:
                raw_data.extend([0x25, 0x63, 0xEB, 0xFF])
            elif dist < max_dist * 0.9:
                raw_data.extend([0x60, 0xA5, 0xFA, 0xFF])
            else:
                raw_data.extend([0xE0, 0xE7, 0xFF, 0xFF])
    
    compressed = zlib.compress(bytes(raw_data))
    idat = create_chunk(b'IDAT', compressed)
    
    iend = create_chunk(b'IEND', b'')
    
    return signature + ihdr + idat + iend

icon_dir = 'popup/assets/icons'
os.makedirs(icon_dir, exist_ok=True)

sizes = [16, 48, 128]

for size in sizes:
    png_data = create_png(size, size)
    with open(f'{icon_dir}/icon{size}.png', 'wb') as f:
        f.write(png_data)
    print(f'Created icon{size}.png')

print('All icons created successfully!')
