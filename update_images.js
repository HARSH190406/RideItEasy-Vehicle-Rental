const sqlite3 = require('sqlite3').verbose();
const https = require('https');

const db = new sqlite3.Database('./database.sqlite');

const vehicles = [
  { id: 1, model: 'Royal Enfield', query: 'Royal_Enfield_Classic_350', type: 'Bike', price: 500 },
  { id: 2, model: 'Splendor', query: 'Hero_Splendor', type: 'Bike', price: 100 },
  { id: 3, model: 'Xpulse', query: 'Hero_MotoCorp', type: 'Bike', price: 300 },
  { id: 4, model: 'Activa', query: 'Honda_Activa', type: 'Scooty', price: 150 },
  { id: 5, model: 'Dio', query: 'Honda_Dio', type: 'Scooty', price: 150 },
  { id: 6, model: 'Maestro', query: 'Hero_MotoCorp', type: 'Scooty', price: 150 },
  { id: 7, model: 'Jupiter', query: 'TVS_Jupiter', type: 'Scooty', price: 150 },
  { id: 8, model: 'Swift', query: 'Suzuki_Swift', type: 'Car', price: 800 },
  { id: 9, model: 'Baleno', query: 'Suzuki_Baleno', type: 'Car', price: 900 },
  { id: 10, model: 'Amaze', query: 'Honda_Amaze', type: 'Car', price: 850 },
  { id: 11, model: 'Kia Sonet', query: 'Kia_Sonet', type: 'Car', price: 1200 },
  { id: 12, model: 'Hyundai Verna', query: 'Hyundai_Verna', type: 'Car', price: 1000 },
  { id: 13, model: 'Hyundai i10', query: 'Hyundai_i10', type: 'Car', price: 700 }
];

async function getWikiImage(title) {
  return new Promise((resolve) => {
    const url = `https://en.wikipedia.org/w/api.php?action=query&titles=${title}&prop=pageimages&format=json&pithumbsize=400`;
    https.get(url, { headers: { 'User-Agent': 'DBMSProject/1.0' } }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const json = JSON.parse(data);
          const pages = json.query.pages;
          const pageId = Object.keys(pages)[0];
          if (pages[pageId].thumbnail) {
            resolve(pages[pageId].thumbnail.source);
          } else {
            resolve(null);
          }
        } catch (e) {
          resolve(null);
        }
      });
    }).on('error', () => resolve(null));
  });
}

// Ensure the db corresponds to the array logic
db.serialize(async () => {
  // Add new vehicles if they don't exist
  for (let v of vehicles) {
    const imgUrl = await getWikiImage(v.query) || `https://ui-avatars.com/api/?name=${v.model.replace(' ', '+')}&size=400&background=random`;
    db.get('SELECT * FROM vehicles WHERE model = ?', [v.model], (err, row) => {
      if (!row) {
        db.run('INSERT INTO vehicles (model, type, price, available, image) VALUES (?, ?, ?, 1, ?)', [v.model, v.type, v.price, imgUrl]);
      } else {
        db.run('UPDATE vehicles SET image = ? WHERE id = ?', [imgUrl, row.id]);
      }
    });
  }
  
  setTimeout(() => {
    console.log("Database updated successfully.");
    db.close();
  }, 3000);
});
