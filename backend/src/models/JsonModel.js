const fs = require('fs');
const path = require('path');

const DATA_DIR = process.env.DATA_PATH || path.join(__dirname, '..', 'data');

function getDataPath(filename) {
  return path.join(DATA_DIR, filename);
}

function readData(filename) {
  const filePath = getDataPath(filename);
  if (!fs.existsSync(filePath)) {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, JSON.stringify([], null, 2));
    return [];
  }
  const raw = fs.readFileSync(filePath, 'utf-8');
  return JSON.parse(raw);
}

function writeData(filename, data) {
  const filePath = getDataPath(filename);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
}

// Mongoose-like interface for JSON file storage
class JsonModel {
  constructor(filename) {
    this.filename = filename;
  }

  find(filter = {}) {
    let data = readData(this.filename);
    if (Object.keys(filter).length > 0) {
      data = data.filter(item => {
        return Object.keys(filter).every(key => {
          if (typeof filter[key] === 'object' && filter[key] !== null) {
            // Support $ne operator
            if (filter[key].$ne !== undefined) {
              return item[key] !== filter[key].$ne;
            }
          }
          return item[key] === filter[key];
        });
      });
    }
    return data;
  }

  findById(id) {
    const data = readData(this.filename);
    return data.find(item => item.id === id) || null;
  }

  findOne(filter) {
    const data = this.find(filter);
    return data.length > 0 ? data[0] : null;
  }

  create(item) {
    const data = readData(this.filename);
    data.push(item);
    writeData(this.filename, data);
    return item;
  }

  findByIdAndUpdate(id, updates) {
    const data = readData(this.filename);
    const index = data.findIndex(item => item.id === id);
    if (index === -1) return null;
    data[index] = { ...data[index], ...updates };
    writeData(this.filename, data);
    return data[index];
  }

  findByIdAndDelete(id) {
    const data = readData(this.filename);
    const index = data.findIndex(item => item.id === id);
    if (index === -1) return null;
    const deleted = data.splice(index, 1)[0];
    writeData(this.filename, data);
    return deleted;
  }
}

module.exports = { JsonModel, readData, writeData };
