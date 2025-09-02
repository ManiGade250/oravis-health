const express = require('express');
const jwt = require('jsonwebtoken');
const cloudinary = require('../config/cloudinary');
const multer = require('multer');
const PDFDocument = require('pdfkit');
const db = require('../models/db');
const router = express.Router();

const upload = multer({ storage: multer.memoryStorage() });

const authenticate = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'No token provided' });
  jwt.verify(token, 'your_jwt_secret', (err, decoded) => {
    if (err) return res.status(401).json({ error: 'Invalid token' });
    req.user = decoded;
    next();
  });
};

router.post('/upload', authenticate, upload.single('image'), (req, res) => {
  if (req.user.role !== 'Technician') {
    return res.status(403).json({ error: 'Only Technicians can upload' });
  }
  const { patientName, patientId, scanType, region } = req.body;
  cloudinary.uploader.upload_stream({ resource_type: 'image' }, (error, result) => {
    if (error) return res.status(500).json({ error: 'Image upload failed' });
    const imageUrl = result.secure_url;
    const uploadDate = new Date().toISOString();
    db.run(
      `INSERT INTO scans (patientName, patientId, scanType, region, imageUrl, uploadDate) VALUES (?, ?, ?, ?, ?, ?)`,
      [patientName, patientId, scanType, region, imageUrl, uploadDate],
      (err) => {
        if (err) return res.status(500).json({ error: 'Database error' });
        res.json({ message: 'Scan uploaded successfully' });
      }
    );
  }).end(req.file.buffer);
});

router.get('/scans', authenticate, (req, res) => {
  if (req.user.role !== 'Dentist') {
    return res.status(403).json({ error: 'Only Dentists can view scans' });
  }
  db.all(`SELECT * FROM scans`, (err, rows) => {
    if (err) return res.status(500).json({ error: 'Database error' });
    res.json(rows);
  });
});

router.get('/scan/:id/pdf', authenticate, (req, res) => {
  if (req.user.role !== 'Dentist') {
    return res.status(403).json({ error: 'Only Dentists can download PDFs' });
  }
  db.get(`SELECT * FROM scans WHERE id = ?`, [req.params.id], (err, scan) => {
    if (err || !scan) return res.status(404).json({ error: 'Scan not found' });
    const doc = new PDFDocument();
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=scan-${scan.id}.pdf`);
    doc.pipe(res);
    doc.fontSize(16).text('OralVis Healthcare - Scan Report', { align: 'center' });
    doc.moveDown();
    doc.fontSize(12).text(`Patient Name: ${scan.patientName}`);
    doc.text(`Patient ID: ${scan.patientId}`);
    doc.text(`Scan Type: ${scan.scanType}`);
    doc.text(`Region: ${scan.region}`);
    doc.text(`Upload Date: ${scan.uploadDate}`);
    doc.moveDown();
    doc.image(scan.imageUrl, { width: 300 });
    doc.end();
  });
});

module.exports = router;