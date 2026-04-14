const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const app = express();
const port = 3000;

app.use(cors());
app.use(express.json());

// Ensure images directory exists
const imagesDir = path.join(__dirname, 'images');
if (!fs.existsSync(imagesDir)) fs.mkdirSync(imagesDir);

// Configure multer for vehicle image uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, imagesDir),
  filename: (req, file, cb) => {
    const uniqueName = Date.now() + '_' + file.originalname.replace(/\s+/g, '_');
    cb(null, uniqueName);
  }
});
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB max
  fileFilter: (req, file, cb) => {
    const allowed = /jpeg|jpg|png|gif|webp/;
    const ext = allowed.test(path.extname(file.originalname).toLowerCase());
    const mime = allowed.test(file.mimetype);
    if (ext && mime) return cb(null, true);
    cb(new Error('Only image files (jpg, png, gif, webp) are allowed.'));
  }
});

// Serve static html files directly from the current folder
app.use(express.static(__dirname));

// Initialize SQLite database
const db = new sqlite3.Database('./database.sqlite', (err) => {
  if (err) {
    console.error('Error opening database', err.message);
  } else {
    console.log('Connected to the SQLite database.');
    db.serialize(() => {
      // Create Users table
      db.run(`CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT,
        email TEXT UNIQUE,
        age INTEGER,
        mobile TEXT,
        password TEXT,
        role TEXT
      )`);

      // Create Vehicles table
      db.run(`CREATE TABLE IF NOT EXISTS vehicles (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        model TEXT,
        type TEXT,
        price INTEGER,
        available BOOLEAN DEFAULT 1,
        image TEXT
      )`);

      // Create Bookings table
      db.run(`CREATE TABLE IF NOT EXISTS bookings (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER,
        vehicle_id INTEGER,
        start_time DATETIME DEFAULT CURRENT_TIMESTAMP,
        end_time DATETIME,
        total_cost INTEGER,
        status TEXT,
        FOREIGN KEY (user_id) REFERENCES users (id),
        FOREIGN KEY (vehicle_id) REFERENCES vehicles (id)
      )`);

      // Create Payments table
      db.run(`CREATE TABLE IF NOT EXISTS payments (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        booking_id INTEGER,
        amount INTEGER,
        payment_method TEXT,
        payment_timing TEXT,
        status TEXT,
        bank_name TEXT,
        account_no TEXT,
        account_holder TEXT,
        payment_date DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (booking_id) REFERENCES bookings (id)
      )`);

      // Initialize initial vehicle data if empty
      db.get('SELECT COUNT(*) as count FROM vehicles', (err, row) => {
        if (row.count === 0) {
          const stmt = db.prepare('INSERT INTO vehicles (model, type, price, available, image) VALUES (?, ?, ?, ?, ?)');
          const initVehicles = [
            // Bikes
            ['Royal Enfield', 'Bike', 500, 1, 'https://upload.wikimedia.org/wikipedia/commons/thumb/2/23/Royal_Enfield_Classic_350_2016.jpg/800px-Royal_Enfield_Classic_350_2016.jpg'],
            ['Splendor',      'Bike', 100, 1, 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/85/Hero_Honda_Splendor_2008.jpg/800px-Hero_Honda_Splendor_2008.jpg'],
            ['Xpulse',        'Bike', 300, 1, 'https://upload.wikimedia.org/wikipedia/commons/thumb/7/77/Hero_Xpulse_200T.jpg/800px-Hero_Xpulse_200T.jpg'],
            // Scooties
            ['Activa',  'Scooty', 150, 1, 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/ec/Gold_Metallic_Honda_Activa.jpg/800px-Gold_Metallic_Honda_Activa.jpg'],
            ['Dio',     'Scooty', 150, 1, 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/48/Honda_Dio.jpg/800px-Honda_Dio.jpg'],
            ['Maestro', 'Scooty', 150, 1, 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/ef/Hero_Maestro_Edge-125-auto-expo-2018.jpg/800px-Hero_Maestro_Edge-125-auto-expo-2018.jpg'],
            ['Jupiter', 'Scooty', 150, 1, 'https://upload.wikimedia.org/wikipedia/commons/9/9c/TVS_Jupiter.jpg'],
            // Cars
            ['Baleno',       'Car',  900, 1, 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/59/Suzuki_Baleno_front_20071004.jpg/800px-Suzuki_Baleno_front_20071004.jpg'],
            ['Amaze',        'Car',  850, 1, 'https://upload.wikimedia.org/wikipedia/commons/thumb/2/25/Honda_Amaze_front_view_%28cropped%29.jpg/800px-Honda_Amaze_front_view_%28cropped%29.jpg'],
            ['Kia Sonet',    'Car', 1200, 1, 'https://upload.wikimedia.org/wikipedia/commons/thumb/7/75/2021_Kia_Sonet_1.5_Premiere_%28Indonesia%29_front_view_02.jpg/800px-2021_Kia_Sonet_1.5_Premiere_%28Indonesia%29_front_view_02.jpg'],
            ['Hyundai Verna','Car', 1000, 1, 'https://upload.wikimedia.org/wikipedia/commons/thumb/d/d0/2023_Hyundai_Verna_%286th_generation%29_front_view_%28India%29.jpg/800px-2023_Hyundai_Verna_%286th_generation%29_front_view_%28India%29.jpg'],
            ['Hyundai i10',  'Car',  700, 1, 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/44/Hyundai_i10_1.0_Intro_%28III%29_%E2%80%93_f_03012021.jpg/800px-Hyundai_i10_1.0_Intro_%28III%29_%E2%80%93_f_03012021.jpg']
          ];
          initVehicles.forEach(v => stmt.run(v));
          stmt.finalize();
        }
      });
      
      // Initialize an owner account
      db.get("SELECT COUNT(*) as count FROM users WHERE role='owner'", (err, row) => {
        if (row.count === 0) {
          db.run("INSERT INTO users (name, email, age, mobile, password, role) VALUES ('Admin', 'admin@rideiteasy.com', 30, '0000000000', 'admin123', 'owner')");
        }
      });
    });
  }
});

// Auth Routes
app.post('/api/register', (req, res) => {
  const { name, email, age, mobile, password, role } = req.body;
  const insert = 'INSERT INTO users (name, email, age, mobile, password, role) VALUES (?, ?, ?, ?, ?, ?)';
  db.run(insert, [name, email, age, mobile, password, role || 'customer'], function(err) {
    if (err) {
      return res.status(400).json({ error: err.message });
    }
    res.json({ message: 'User registered successfully', id: this.lastID });
  });
});

app.post('/api/login', (req, res) => {
  const { email, password, role } = req.body;
  db.get('SELECT * FROM users WHERE email = ? AND password = ? AND role = ?', [email, password, role], (err, user) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials or role mismatch' });
    }
    res.json({ message: 'Login successful', user });
  });
});

// Vehicles Routes
app.get('/api/vehicles', (req, res) => {
  db.all('SELECT * FROM vehicles', [], (err, rows) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.json(rows);
  });
});

// Book Vehicle
app.post('/api/book', (req, res) => {
  const { user_id, vehicle_id, duration_hours, payment_timing, bank_name, account_no, account_holder } = req.body;
  
  db.get('SELECT * FROM vehicles WHERE id = ? AND available = 1', [vehicle_id], (err, vehicle) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!vehicle) return res.status(400).json({ error: 'Vehicle unavailable' });
    
    const total_cost = vehicle.price * duration_hours;
    
    // SQLite doesn't natively add hours easily via Date object on JS side, so let's do it:
    const startObj = new Date();
    const endObj = new Date(startObj.getTime() + duration_hours * 60 * 60 * 1000);
    const start_time = startObj.toISOString();
    const end_time = endObj.toISOString();
    
    // Determine payment timing gracefully
    const timing = payment_timing === 'Pre-pay' ? 'Pre-pay' : 'Pay Later';
    const paymentStatus = timing === 'Pre-pay' ? 'Paid' : 'Pending';
    
    db.run("INSERT INTO bookings (user_id, vehicle_id, start_time, end_time, total_cost, status) VALUES (?, ?, ?, ?, ?, 'Active')",
      [user_id, vehicle_id, start_time, end_time, total_cost], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        
        const bookingId = this.lastID;
        db.run('INSERT INTO payments (booking_id, amount, payment_method, payment_timing, status, bank_name, account_no, account_holder) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [bookingId, paymentStatus === 'Paid' ? total_cost : total_cost, paymentStatus === 'Paid' ? 'Bank Transfer' : 'At Complete', timing, paymentStatus, bank_name || null, account_no || null, account_holder || null], (errPay) => {
          db.run('UPDATE vehicles SET available = 0 WHERE id = ?', [vehicle_id], (err2) => {
            if (err2) return res.status(500).json({ error: err2.message });
            
            const msg = timing === 'Pre-pay' ? 'Payment successful and booked via Online Payment!' : 'Booked! You will pay locally upon completion of the ride.';
            res.json({ message: msg, booking_id: bookingId });
          });
        });
      });
  });
});

// Return Vehicle
app.post('/api/return', (req, res) => {
  const { booking_id } = req.body;
  db.get("SELECT b.*, v.type, p.payment_timing FROM bookings b JOIN vehicles v ON b.vehicle_id = v.id JOIN payments p ON b.id = p.booking_id WHERE b.id = ? AND b.status = 'Active'", [booking_id], (err, booking) => {
    if (!booking) return res.status(400).json({ error: 'Invalid booking or already returned' });
    
    const now = new Date();
    const endTime = new Date(booking.end_time);
    let lateFee = 0;
    
    // Check for late fee based on extra hours
    if (now > endTime) {
      const extraMs = now - endTime;
      const extraHours = Math.ceil(extraMs / (1000 * 60 * 60)); // round up
      
      let baseFeePerHour = (booking.type === 'Car') ? 300 : 150;
      let lateFeePerHour = baseFeePerHour;
      
      if (booking.payment_timing === 'Pre-pay') {
        lateFeePerHour += 100;
      }
      
      lateFee = extraHours * lateFeePerHour;
    }
    
    const newTotalCost = booking.total_cost + lateFee;
    
    db.run("UPDATE bookings SET status = 'Completed', total_cost = ? WHERE id = ?", [newTotalCost, booking_id], (err2) => {
      // Regardless of previous payment setup, returning the vehicle finalizes payment to Paid
      db.run("UPDATE payments SET status = 'Paid', amount = ? WHERE booking_id = ?", [newTotalCost, booking_id], (errPay) => {
        db.run("UPDATE vehicles SET available = 1 WHERE id = ?", [booking.vehicle_id], (err3) => {
          let msg = 'Vehicle returned successfully';
          if (lateFee > 0) {
            msg += `. Late fee of ₹${lateFee} applied for extra hours. Total cost updated to ₹${newTotalCost}.`;
          }
          res.json({ message: msg });
        });
      });
    });
  });
});

// Admin Stats
app.get('/api/admin/stats', (req, res) => {
  db.get("SELECT SUM(total_cost) as total_earnings FROM bookings WHERE status='Completed' OR status='Active'", (err, row1) => {
    db.get('SELECT COUNT(*) as available_count FROM vehicles WHERE available=1', (err, row2) => {
      db.get('SELECT COUNT(*) as booked_count FROM vehicles WHERE available=0', (err, row3) => {
        res.json({
          total_earnings: row1.total_earnings || 0,
          available_vehicles: row2.available_count || 0,
          booked_vehicles: row3.booked_count || 0
        });
      });
    });
  });
});

// Admin Bookings
app.get('/api/admin/bookings', (req, res) => {
  const query = `
    SELECT b.id as booking_id, u.name as customer_name, u.mobile as contact, u.email as email, u.age as age, v.model as vehicle_booked, 
           b.start_time, b.end_time, b.total_cost, b.status 
    FROM bookings b
    JOIN users u ON b.user_id = u.id
    JOIN vehicles v ON b.vehicle_id = v.id
    ORDER BY b.start_time DESC
  `;
  db.all(query, [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

// Admin Payments
app.get('/api/admin/payments', (req, res) => {
  const query = `
    SELECT p.id, p.booking_id, u.name as customer_name, v.model as vehicle_booked,
           p.amount, p.payment_timing, p.status, p.payment_method, p.bank_name, p.account_no, p.account_holder, p.payment_date
    FROM payments p
    JOIN bookings b ON p.booking_id = b.id
    JOIN users u ON b.user_id = u.id
    JOIN vehicles v ON b.vehicle_id = v.id
    ORDER BY p.payment_date DESC
  `;
  db.all(query, [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});


// Admin: Add New Vehicle (with image upload)
app.post('/api/admin/vehicles', upload.single('vehicleImage'), (req, res) => {
  const { model, type, price } = req.body;

  if (!model || !type || !price) {
    return res.status(400).json({ error: 'Model, type, and price are required.' });
  }

  const validTypes = ['Bike', 'Scooty', 'Car'];
  if (!validTypes.includes(type)) {
    return res.status(400).json({ error: 'Type must be Bike, Scooty, or Car.' });
  }

  const imagePath = req.file ? 'images/' + req.file.filename : null;

  db.run(
    'INSERT INTO vehicles (model, type, price, available, image) VALUES (?, ?, ?, 1, ?)',
    [model, type, parseInt(price), imagePath],
    function(err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ message: `Vehicle "${model}" added successfully!`, id: this.lastID, image: imagePath });
    }
  );
});

// Admin: Delete Vehicle
app.delete('/api/admin/vehicles/:id', (req, res) => {
  const vehicleId = req.params.id;

  // Check if vehicle has active bookings
  db.get("SELECT COUNT(*) as count FROM bookings WHERE vehicle_id = ? AND status = 'Active'", [vehicleId], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (row.count > 0) {
      return res.status(400).json({ error: 'Cannot delete a vehicle with active bookings.' });
    }

    // Get image path to delete file
    db.get('SELECT image FROM vehicles WHERE id = ?', [vehicleId], (err, vehicle) => {
      if (err) return res.status(500).json({ error: err.message });
      if (!vehicle) return res.status(404).json({ error: 'Vehicle not found.' });

      // Delete the vehicle record
      db.run('DELETE FROM vehicles WHERE id = ?', [vehicleId], function(err) {
        if (err) return res.status(500).json({ error: err.message });

        // Try to delete the image file
        if (vehicle.image) {
          const fullPath = path.join(__dirname, vehicle.image);
          if (fs.existsSync(fullPath)) {
            fs.unlinkSync(fullPath);
          }
        }

        res.json({ message: 'Vehicle deleted successfully.' });
      });
    });
  });
});

// Admin: Update Vehicle
app.put('/api/admin/vehicles/:id', upload.single('vehicleImage'), (req, res) => {
  const vehicleId = req.params.id;
  const { model, type, price } = req.body;

  db.get('SELECT * FROM vehicles WHERE id = ?', [vehicleId], (err, vehicle) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!vehicle) return res.status(404).json({ error: 'Vehicle not found.' });

    const newModel = model || vehicle.model;
    const newType = type || vehicle.type;
    const newPrice = price ? parseInt(price) : vehicle.price;
    let newImage = vehicle.image;

    if (req.file) {
      // Delete old image
      if (vehicle.image) {
        const oldPath = path.join(__dirname, vehicle.image);
        if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
      }
      newImage = 'images/' + req.file.filename;
    }

    db.run(
      'UPDATE vehicles SET model = ?, type = ?, price = ?, image = ? WHERE id = ?',
      [newModel, newType, newPrice, newImage, vehicleId],
      function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: `Vehicle updated successfully!` });
      }
    );
  });
});

// Start Server
app.listen(port, () => {
  console.log(`Server running at http://localhost:${port}`);
});
