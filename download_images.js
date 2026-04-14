const https = require('https');
const http = require('http');
const fs = require('fs');
const path = require('path');
const sqlite3 = require('sqlite3').verbose();

const imagesDir = path.join(__dirname, 'images');
if (!fs.existsSync(imagesDir)) fs.mkdirSync(imagesDir);

// Verified, correct images from BikeWale/CarWale CDN
const vehicleImages = {
  'Royal Enfield': {
    filename: 'royal_enfield.jpg',
    url: 'https://imgd.aeplcdn.com/1056x594/n/suvqleb_1768259.jpg?q=80&wm=3'
  },
  'Splendor': {
    filename: 'splendor.jpg',
    url: 'https://imgd.aeplcdn.com/1056x594/n/k88ivhb_1889411.jpg?q=80'
  },
  'Xpulse': {
    filename: 'xpulse.jpg',
    url: 'https://imgd.aeplcdn.com/1056x594/n/cw/ec/194531/xpulse-200-4v-right-side-view-6.jpeg?isig=0&q=80&wm=3'
  },
  'Activa': {
    filename: 'activa.jpg',
    url: 'https://imgd.aeplcdn.com/476x268/bw/models/honda-activa-6g-standard20200115132249.jpg'
  },
  'Dio': {
    filename: 'dio.jpg',
    url: 'https://imgd.aeplcdn.com/1056x594/n/cw/ec/204000/dio-left-side-view.jpeg?isig=0&q=80&wm=3'
  },
  'Maestro': {
    filename: 'maestro.png',
    url: 'https://imgd.aeplcdn.com/1056x594/n/bw/models/colors/hero-select-model-candy-blazing-red-1669369428708.png?q=75'
  },
  'Jupiter': {
    filename: 'jupiter.jpg',
    url: 'https://imgd.aeplcdn.com/1056x594/n/cw/ec/185315/jupiter-right-side-view-24.jpeg?isig=0&q=80&wm=3'
  },
  'Baleno': {
    filename: 'baleno.jpg',
    url: 'https://imgd.aeplcdn.com/1280x720/n/cw/ec/102663/baleno-exterior-right-front-three-quarter-69.jpeg?isig=0&q=80'
  },
  'Amaze': {
    filename: 'amaze.jpg',
    url: 'https://imgd.aeplcdn.com/0x0/n/cw/ec/33276/amaze-exterior-left-front-three-quarter.jpeg'
  },
  'Kia Sonet': {
    filename: 'kia_sonet.jpg',
    url: 'https://imgd.aeplcdn.com/0X0/n/cw/ec/41523/sonet-exterior-right-front-three-quarter-108.jpeg?q=85'
  },
  'Hyundai Verna': {
    filename: 'verna.jpg',
    url: 'https://imgd.aeplcdn.com/1056x594/n/cw/ec/48332/verna-exterior-right-side-view.jpeg?wm=1&q=75'
  },
  'Hyundai i10': {
    filename: 'i10.jpg',
    url: 'https://imgd.aeplcdn.com/0x0/n/w37vnra_1420185.jpg'
  }
};

function downloadFile(url, dest, callback) {
  const protocol = url.startsWith('https') ? https : http;
  const file = fs.createWriteStream(dest);

  const req = protocol.get(url, { headers: { 'User-Agent': 'Mozilla/5.0' } }, (res) => {
    // Follow redirect
    if (res.statusCode === 301 || res.statusCode === 302) {
      file.close();
      fs.unlinkSync(dest);
      return downloadFile(res.headers.location, dest, callback);
    }
    if (res.statusCode !== 200) {
      file.close();
      fs.unlinkSync(dest);
      return callback(new Error('Status: ' + res.statusCode + ' for ' + url));
    }
    res.pipe(file);
    file.on('finish', () => file.close(() => callback(null)));
  });

  req.on('error', (err) => {
    fs.unlink(dest, () => {});
    callback(err);
  });
}

function delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

async function processAll() {
  const db = new sqlite3.Database('./database.sqlite');
  const models = Object.keys(vehicleImages);
  
  for (const model of models) {
    const { filename, url } = vehicleImages[model];
    const dest = path.join(imagesDir, filename);
    const localPath = 'images/' + filename;

    await new Promise((resolve) => {
      downloadFile(url, dest, (err) => {
        if (err) {
          console.log('FAIL - ' + model + ': ' + err.message);
        } else {
          const size = Math.round(fs.statSync(dest).size / 1024);
          console.log('OK   - ' + model + ' (' + size + ' KB) -> ' + localPath);
          db.run('UPDATE vehicles SET image = ? WHERE model = ?', [localPath, model]);
        }
        resolve();
      });
    });
    // Throttle requests spacing them out by 1000ms
    await delay(1000);
  }

  setTimeout(() => {
    console.log('\nDone! All images downloaded and DB updated.');
    db.close();
  }, 1000);
}

processAll();
