const express = require("express");
const multer = require("multer");
const fs = require("fs");
const path = require("path");
const cors = require("cors");
const app = express();
const PORT = 3000;

// Folder where files will be stored
const uploadDir = path.join(process.cwd(), "uploads");
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

// Multer storage configuration
const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadDir),
    filename: (req, file, cb) => {
        const uniqueName = Date.now() + '-' + file.originalname.replace(/\s+/g, '_');
        cb(null, uniqueName);
    }
});
const upload = multer({ storage });

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(__dirname));
app.use('/uploads', express.static(uploadDir));



// List files endpoint
app.get("/files", (req, res) => {
    fs.readdir(uploadDir, (err, files) => {
        if (err) {
            console.error("Error reading uploads directory:", err);
            return res.status(500).json({ error: "Failed to list files" });
        }
        const fileList = files.map(name => {
            const stats = fs.statSync(path.join(uploadDir, name));
            return {
                storedName: name,
                size: stats.size,
                url: `/uploads/${name}`
            };
        });
        res.json({ files: fileList });
    });
});

// Delete file endpoint
app.delete("/files/:name", (req, res) => {
    const filename = req.params.name;
    const filepath = path.join(uploadDir, filename);
    
    if (!fs.existsSync(filepath)) {
        return res.status(404).json({ error: "File not found" });
    }

    fs.unlink(filepath, err => {
        if (err) {
            console.error("Error deleting file:", err);
            return res.status(500).json({ error: "Failed to delete file" });
        }
        res.json({ success: true });
    });
});

// Start server
app.listen(PORT, () => {
    console.log(`🚀 Server running at http://localhost:${PORT}`);
});
// ...existing code...
// Upload endpoint (single, with multer error handling and logging)
app.post("/upload", (req, res) => {
  // call multer middleware manually so we can catch errors reliably
  upload.array("files")(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      console.error("Multer error:", err);
      return res.status(400).json({ error: err.message });
    } else if (err) {
      console.error("Unknown upload error:", err);
      return res.status(500).json({ error: "Upload failed" });
    }

    console.log("Upload received. file count:", req.files?.length || 0);

    if (!req.files || req.files.length === 0) {
      console.log("No files received in request");
      return res.status(400).json({ error: "No files uploaded" });
    }

    const files = req.files.map(f => ({
      storedName: f.filename,
      originalName: f.originalname,
      size: f.size,
      url: `/uploads/${f.filename}`
    }));

    console.log("Files processed:", files.map(p => p.storedName));
    res.json({ success: true, files });
  });
});
// ...existing code...
