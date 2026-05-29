const path = require("path");
const express = require("express");
const cors = require("cors");
const { convert } = require("./converter");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json({ limit: "1mb" }));

const publicDir = path.join(__dirname, "..", "frontend");
app.use(express.static(publicDir));

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", service: "python-c-converter" });
});

app.post("/api/convert", (req, res) => {
  try {
    const { direction, code } = req.body;

    if (!direction) {
      return res.status(400).json({ error: "direction is required (python-to-c or c-to-python)" });
    }
    if (typeof code !== "string" || !code.trim()) {
      return res.status(400).json({ error: "code must be a non-empty string" });
    }

    const converted = convert(direction, code);
    res.json({ converted, direction });
  } catch (err) {
    res.status(400).json({ error: err.message || "Conversion failed" });
  }
});

app.get("*", (_req, res) => {
  res.sendFile(path.join(publicDir, "index.html"));
});

app.listen(PORT, () => {
  console.log(`Python <-> C Converter running at http://localhost:${PORT}`);
});
