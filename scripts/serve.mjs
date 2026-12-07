import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';

const root = resolve('.');
const port = Number(process.env.PORT || 4173);

const mimeTypes = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.jpg': 'image/jpeg'
};

const server = http.createServer(async (req, res) => {
    try {
        const parsedUrl = new URL(req.url, 'http://localhost');
        let filePath = resolve(root, '.' + decodeURIComponent(parsedUrl.pathname));

        if (!filePath.startsWith(root + sep) && filePath !== root) {
            res.writeHead(403).end();
            return;
        }

        const fileStats = await stat(filePath);

        if (fileStats.isDirectory()) {
            filePath = resolve(filePath, 'index.html');
        }

        const content = await readFile(filePath);
        const contentType = mimeTypes[extname(filePath)] || 'application/octet-stream';

        res.writeHead(200, {
            'Content-Type': contentType,
            'Cache-Control': 'no-cache',
            'X-Content-Type-Options': 'nosniff'
        });
        res.end(content);
    } catch {
        res.writeHead(404, {
            'Content-Type': 'text/html; charset=utf-8'
        });
        res.end('<h1>Không tìm thấy trang</h1><a href="/pages/404.html">Về CalculusLab</a>');
    }
});

server.listen(port, '127.0.0.1', () => {
    console.log(`CalculusLab: http://localhost:${port}`);
});
