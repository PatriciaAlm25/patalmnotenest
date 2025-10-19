const express = require('express');
const multer = require('multer');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

const UPLOAD_DIR = path.join(__dirname, 'uploads');
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

// configure multer (stores files on disk)
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => cb(null, `${Date.now()}-${file.originalname.replace(/\s+/g,'_')}`)
});
const upload = multer({ storage });

const app = express();
app.use(cors());
app.use(express.json());
app.use('/', express.static(__dirname));
app.use('/uploads', express.static(UPLOAD_DIR));

// MySQL config - change credentials or use env vars
const DB_CONFIG = {
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASS || '',
  database: process.env.DB_NAME || 'notenest',
};

async function getDb() {
  return mysql.createPool(DB_CONFIG);
}

// upload endpoint: saves file to disk and records metadata in MySQL
app.post('/upload', upload.array('files'), async (req, res) => {
  const pool = await getDb();
  const files = req.files || [];
  const results = [];
  try {
    for (const f of files) {
      // optional: read file into buffer to store in DB (comment out if not needed)
      // const content = fs.readFileSync(f.path);
      const [r] = await pool.query(
        `INSERT INTO files (original_name, stored_name, mime_type, size, path /*, content */) VALUES (?, ?, ?, ?, ? )`,
        [f.originalname, path.basename(f.path), f.mimetype, f.size, `/uploads/${path.basename(f.path)}`]
      );
      results.push({
        id: r.insertId,
        originalName: f.originalname,
        storedName: path.basename(f.path),
        size: f.size,
        url: `/uploads/${path.basename(f.path)}`
      });
    }
    res.json({ ok: true, files: results });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// list files (metadata from DB)
app.get('/files', async (req, res) => {
  try {
    const pool = await getDb();
    const [rows] = await pool.query('SELECT id, original_name, stored_name, mime_type, size, path, created_at FROM files ORDER BY created_at DESC');
    res.json({ files: rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// download / view file by id (streams disk file if path exists, otherwise 404)
app.get('/files/:id/download', async (req, res) => {
  try {
    const pool = await getDb();
    const [rows] = await pool.query('SELECT original_name, stored_name, mime_type, size, path, content FROM files WHERE id = ?', [req.params.id]);
    if (!rows.length) return res.status(404).send('Not found');
    const f = rows[0];
    if (f.path) {
      const fp = path.join(__dirname, f.path);
      if (!fs.existsSync(fp)) return res.status(404).send('File not found on disk');
      res.setHeader('Content-Type', f.mime_type || 'application/octet-stream');
      res.setHeader('Content-Disposition', `attachment; filename="${f.original_name}"`);
      res.sendFile(fp);
    } else if (f.content) {
      res.setHeader('Content-Type', f.mime_type || 'application/octet-stream');
      res.setHeader('Content-Disposition', `attachment; filename="${f.original_name}"`);
      res.send(f.content);
    } else {
      res.status(404).send('No file data available');
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// delete file (removes disk file and DB row)
app.delete('/files/:id', async (req, res) => {
  try {
    const pool = await getDb();
    const [rows] = await pool.query('SELECT path FROM files WHERE id = ?', [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'Not found' });
    const f = rows[0];
    if (f.path) {
      const fp = path.join(__dirname, f.path);
      if (fs.existsSync(fp)) fs.unlinkSync(fp);
    }
    await pool.query('DELETE FROM files WHERE id = ?', [req.params.id]);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, ()=> console.log(`Server listening on http://localhost:${PORT}`));