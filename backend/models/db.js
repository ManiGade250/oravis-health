const sqlite3 = require('sqlite3').verbose();
const db = new sqlite3.Database(':memory:'); // Use file-based DB for persistence

db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE,
      password TEXT,
      role TEXT CHECK(role IN ('Technician', 'Dentist'))
    )
  `);
  db.run(`
    CREATE TABLE IF NOT EXISTS scans (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      patientName TEXT,
      patientId TEXT,
      scanType TEXT,
      region TEXT,
      imageUrl TEXT,
      uploadDate TEXT
    )
  `);

  // Seed a sample Technician and Dentist (in production, use hashed passwords)
  db.run(`INSERT OR IGNORE INTO users (email, password, role) VALUES (?, ?, ?)`, [
    'tech@example.com',
    'tech123',
    'Technician',
  ]);
  db.run(`INSERT OR IGNORE INTO users (email, password, role) VALUES (?, ?, ?)`, [
    'dentist@example.com',
    'dentist123',
    'Dentist',
  ]);
});

module.exports = db;