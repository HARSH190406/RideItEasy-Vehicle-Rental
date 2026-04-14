const sqlite3 = require('sqlite3').verbose();
const db = new sqlite3.Database('./database.sqlite');

const vehicles = [
    ['Royal Enfield', 'Bike', 500, 1, 'https://upload.wikimedia.org/wikipedia/commons/2/23/Royal_Enfield_Classic_350_2016.jpg'],
    ['Splendor', 'Bike', 100, 1, 'https://upload.wikimedia.org/wikipedia/commons/e/e0/Hero_Honda_Splendor_Plus.jpg'],
    ['Xpulse', 'Bike', 300, 1, 'https://upload.wikimedia.org/wikipedia/commons/7/77/Hero_Xpulse_200T.jpg'],
    ['Activa', 'Scooty', 150, 1, 'https://upload.wikimedia.org/wikipedia/commons/e/ec/Gold_Metallic_Honda_Activa.jpg'],
    ['Dio', 'Scooty', 150, 1, 'https://upload.wikimedia.org/wikipedia/commons/4/48/Honda_Dio.jpg'],
    ['Maestro', 'Scooty', 150, 1, 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/67/Vespa_LX_125_ie.jpg/800px-Vespa_LX_125_ie.jpg'], 
    ['Jupiter', 'Scooty', 150, 1, 'https://upload.wikimedia.org/wikipedia/commons/9/9c/TVS_Jupiter.jpg'],
    ['Swift', 'Car', 800, 1, 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/3d/Suzuki_Swift_%282024%29_hybrid_DSC_6076.jpg/800px-Suzuki_Swift_%282024%29_hybrid_DSC_6076.jpg'],
    ['Baleno', 'Car', 900, 1, 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/59/Suzuki_Baleno_front_20071004.jpg/800px-Suzuki_Baleno_front_20071004.jpg'],
    ['Amaze', 'Car', 850, 1, 'https://upload.wikimedia.org/wikipedia/commons/thumb/2/25/Honda_Amaze_front_view_%28cropped%29.jpg/800px-Honda_Amaze_front_view_%28cropped%29.jpg'],
    ['Kia Sonet', 'Car', 1200, 1, 'https://upload.wikimedia.org/wikipedia/commons/thumb/7/75/2021_Kia_Sonet_1.5_Premiere_%28Indonesia%29_front_view_02.jpg/800px-2021_Kia_Sonet_1.5_Premiere_%28Indonesia%29_front_view_02.jpg'],
    ['Verna', 'Car', 1000, 1, 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/15/2018_Hyundai_Accent_SEL_in_Symphony_Silver%2C_front_left.jpg/800px-2018_Hyundai_Accent_SEL_in_Symphony_Silver%2C_front_left.jpg'],
    ['i10', 'Car', 700, 1, 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/44/Hyundai_i10_1.0_Intro_%28III%29_%E2%80%93_f_03012021.jpg/800px-Hyundai_i10_1.0_Intro_%28III%29_%E2%80%93_f_03012021.jpg']
];

db.serialize(() => {
  vehicles.forEach(v => {
    db.get('SELECT * FROM vehicles WHERE model = ?', [v[0]], (err, row) => {
      if (row) {
        db.run('UPDATE vehicles SET image = ? WHERE id = ?', [v[4], row.id]);
      } else {
        db.run('INSERT INTO vehicles (model, type, price, available, image) VALUES (?, ?, ?, ?, ?)', [v[0], v[1], v[2], v[3], v[4]]);
      }
    });
  });
  
  setTimeout(() => {
    console.log("DB updated correctly.");
    db.close();
  }, 1000);
});
