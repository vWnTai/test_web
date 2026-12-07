import { test } from 'node:test';
import assert from 'node:assert/strict';
import { File } from 'node:buffer';
import { indexedDB } from 'fake-indexeddb';

globalThis.indexedDB = indexedDB;

const images = await import('../js/images.js');
const pngBytes = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j1ioAAAAASUVORK5CYII=',
    'base64'
);

test('photo persists in IndexedDB as blob; rejects wrong type, signature and size', async () => {
    const meta = await images.putImage(
        new File([pngBytes], 'paper.png', { type: 'image/png' })
    );

    assert.equal(meta.name, 'paper.png');

    const loaded = await images.getImage(meta.id);
    assert.equal(loaded.size, pngBytes.length);
    assert.deepEqual(Buffer.from(await loaded.arrayBuffer()), pngBytes);

    await assert.rejects(() => {
        return images.putImage(new File(['html'], 'file.html', { type: 'text/html' }));
    }, /JPG/);

    await assert.rejects(() => {
        return images.putImage(new File(['not png'], 'fake.png', { type: 'image/png' }));
    }, /hợp lệ/);

    await assert.rejects(() => {
        return images.putImage(
            new File([Buffer.alloc(5 * 1024 * 1024 + 1)], 'large.png', { type: 'image/png' })
        );
    }, /5 MB/);

    await images.deleteImage(meta.id);
    assert.equal(await images.getImage(meta.id), null);
});
