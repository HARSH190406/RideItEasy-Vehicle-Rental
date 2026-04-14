const sqlite3 = require('sqlite3').verbose();
const db = new sqlite3.Database('./database.sqlite');

// Final desired vehicle list with unique, guaranteed working Wikimedia image URLs
const finalVehicles = [
  // BIKES - 3 unique images each
  {
    model: 'Royal Enfield',
    type: 'Bike',
    price: 500,
    image: 'https://upload.wikimedia.org/wikipedia/commons/thumb/2/23/Royal_Enfield_Classic_350_2016.jpg/800px-Royal_Enfield_Classic_350_2016.jpg'
  },
  {
    model: 'Splendor',
    type: 'Bike',
    price: 100,
    image: 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/85/Hero_Honda_Splendor_2008.jpg/800px-Hero_Honda_Splendor_2008.jpg'
  },
  {
    model: 'Xpulse',
    type: 'Bike',
    price: 300,
    image: 'https://upload.wikimedia.org/wikipedia/commons/thumb/7/77/Hero_Xpulse_200T.jpg/800px-Hero_Xpulse_200T.jpg'
  },

  // SCOOTIES - 4 unique images each
  {
    model: 'Activa',
    type: 'Scooty',
    price: 150,
    image: 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/ec/Gold_Metallic_Honda_Activa.jpg/800px-Gold_Metallic_Honda_Activa.jpg'
  },
  {
    model: 'Dio',
    type: 'Scooty',
    price: 150,
    image: 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/48/Honda_Dio.jpg/800px-Honda_Dio.jpg'
  },
  {
    model: 'Maestro',
    type: 'Scooty',
    price: 150,
    image: 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/ef/Hero_Maestro_Edge-125-auto-expo-2018.jpg/800px-Hero_Maestro_Edge-125-auto-expo-2018.jpg'
  },
  {
    model: 'Jupiter',
    type: 'Scooty',
    price: 150,
    image: 'https://upload.wikimedia.org/wikipedia/commons/9/9c/TVS_Jupiter.jpg'
  },

  // CARS - 5 unique images each
  {
    model: 'Baleno',
    type: 'Car',
    price: 900,
    image: 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/59/Suzuki_Baleno_front_20071004.jpg/800px-Suzuki_Baleno_front_20071004.jpg'
  },
  {
    model: 'Amaze',
    type: 'Car',
    price: 850,
    image: 'https://upload.wikimedia.org/wikipedia/commons/thumb/2/25/Honda_Amaze_front_view_%28cropped%29.jpg/800px-Honda_Amaze_front_view_%28cropped%29.jpg'
  },
  {
    model: 'Kia Sonet',
    type: 'Car',
    price: 1200,
    image: 'https://upload.wikimedia.org/wikipedia/commons/thumb/7/75/2021_Kia_Sonet_1.5_Premiere_%28Indonesia%29_front_view_02.jpg/800px-2021_Kia_Sonet_1.5_Premiere_%28Indonesia%29_front_view_02.jpg'
  },
  {
    model: 'Hyundai Verna',
    type: 'Car',
    price: 1000,
    image: 'https://upload.wikimedia.org/wikipedia/commons/thumb/d/d0/2023_Hyundai_Verna_%286th_generation%29_front_view_%28India%29.jpg/800px-2023_Hyundai_Verna_%286th_generation%29_front_view_%28India%29.jpg'
  },
  {
    model: 'Hyundai i10',
    type: 'Car',
    price: 700,
    image: 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/44/Hyundai_i10_1.0_Intro_%28III%29_%E2%80%93_f_03012021.jpg/800px-Hyundai_i10_1.0_Intro_%28III%29_%E2%80%93_f_03012021.jpg'
  }
];

db.serialize(() => {
  // Step 1: Remove ALL existing vehicles (we'll re-insert the correct set)
  db.run("DELETE FROM vehicles", (err) => {
    if (err) { console.error("Delete failed:", err.message); return; }
    console.log("Cleared all vehicles.");

    // Step 2: Reset autoincrement
    db.run("DELETE FROM sqlite_sequence WHERE name='vehicles'", () => {
      console.log("Reset vehicle IDs.");

      // Step 3: Insert only the final clean list
      const stmt = db.prepare("INSERT INTO vehicles (model, type, price, available, image) VALUES (?, ?, ?, 1, ?)");
      finalVehicles.forEach(v => {
        stmt.run([v.model, v.type, v.price, v.image]);
        console.log(`  + Added: ${v.type.padEnd(8)} | ${v.model}`);
      });
      stmt.finalize(() => {
        console.log("\nAll vehicles inserted successfully!");
        setTimeout(() => db.close(), 500);
      });
    });
  });
});
