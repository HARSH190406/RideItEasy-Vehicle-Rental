const http = require('http');
const https = require('https');

function fetchFinal(url) {
  return new Promise((resolve, reject) => {
    const req = (url.startsWith('https') ? https : http).get(url, (response) => {
      if (response.statusCode >= 300 && response.statusCode < 400 && response.headers.location) {
        return fetchFinal(response.headers.location).then(resolve).catch(reject);
      }
      let body = '';
      response.on('data', chunk => { body += chunk; });
      response.on('end', () => {
        const ogImageMatch = body.match(/<meta property="og:image" name="og:image" content="([^"]+)"/);
        if (ogImageMatch) {
          resolve(ogImageMatch[1]);
        } else {
          const jpgMatch = body.match(/https:\/\/[^"]+\.jpg/g);
          resolve(jpgMatch ? jpgMatch[0] : 'not found');
        }
      });
    });
    req.on('error', reject);
  });
}

Promise.all([
  fetchFinal('https://pin.it/1vuf8kzyz'),
  fetchFinal('https://pin.it/4u1YsGEAH')
]).then(console.log).catch(console.error);
