const sqlite3 = require('sqlite3').verbose();
const db = new sqlite3.Database('./database.sqlite');
db.all('SELECT id, model, type, price FROM vehicles ORDER BY type, id', [], (err, rows) => {
  console.log('\n=== FINAL VEHICLE LIST ===');
  rows.forEach(r => console.log('ID:' + r.id + ' | ' + r.type.padEnd(8) + ' | ' + r.model.padEnd(15) + ' | Rs.' + r.price + '/hr'));
  console.log('\nTotal: ' + rows.length + ' vehicles');
  db.close();
});
