let connection;

async function database() {
    if (!globalThis.indexedDB) {
        throw Error('Trình duyệt không hỗ trợ lưu ảnh bằng IndexedDB.');
    }

    if (!connection) {
        connection = new Promise((resolve, reject) => {
            const req = indexedDB.open('calculuslab-images', 1);

            req.onupgradeneeded = () => {
                req.result.createObjectStore('images', {
                    keyPath: 'id'
                });
            };

            req.onsuccess = () => {
                resolve(req.result);
            };

            req.onerror = () => {
                connection = null;
                reject(Error('Không mở được bộ nhớ ảnh.'));
            };
        });
    }

    return connection;
}

async function transaction(mode, operation) {
    const db = await database();

    return new Promise((resolve, reject) => {
        const tx = db.transaction('images', mode);
        const result = operation(tx.objectStore('images'));

        tx.oncomplete = () => {
            resolve(result?.result);
        };

        tx.onerror = () => {
            reject(Error('Không lưu hoặc đọc được ảnh bài làm.'));
        };

        tx.onabort = () => {
            reject(Error('Thao tác lưu ảnh bị hủy.'));
        };
    });
}

export async function putImage(file) {
    if (!['image/jpeg', 'image/png'].includes(file.type)) {
        throw Error('Chỉ nhận ảnh JPG hoặc PNG.');
    }

    if (file.size > 5 * 1024 * 1024) {
        throw Error('Ảnh vượt quá 5 MB.');
    }

    if (!file.size) {
        throw Error('Ảnh trống.');
    }

    const bytes = new Uint8Array(await file.arrayBuffer());
    const isPng = bytes[0] === 137 && bytes[1] === 80 && bytes[2] === 78 && bytes[3] === 71;
    const isJpg = bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;

    if ((file.type === 'image/png' && !isPng) || (file.type === 'image/jpeg' && !isJpg)) {
        throw Error('Nội dung tệp không phải ảnh JPG/PNG hợp lệ.');
    }

    const id = crypto.randomUUID();

    await transaction('readwrite', (store) => {
        return store.put({
            id,
            blob: file
        });
    });

    return {
        id,
        name: file.name,
        type: file.type,
        size: file.size
    };
}

export async function getImage(id) {
    const record = await transaction('readonly', (store) => {
        return store.get(id);
    });

    return record?.blob || null;
}

export async function deleteImage(id) {
    await transaction('readwrite', (store) => {
        return store.delete(id);
    });
}

export async function clearImages() {
    await transaction('readwrite', (store) => {
        return store.clear();
    });
}
