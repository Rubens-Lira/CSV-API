import express, { Request, Response } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import csv from 'csv-parser';
import { randomUUID } from 'crypto';

const app = express();
app.use(express.json());

const port = 3000;

const uploadDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir);
    console.log('📁 Uploads folder created successfully!');
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    const fileName = `${randomUUID()}${path.extname(file.originalname)}`;
    cb(null, fileName);
  }
});

const upload = multer({ storage });
const dbPath = path.join(__dirname, '..', 'database.json');

const readDb = (): Record<string, string> => {
  if (!fs.existsSync(dbPath)) {
    fs.writeFileSync(dbPath, JSON.stringify({}, null, 2));
  }
  const data = fs.readFileSync(dbPath, 'utf8');
  return JSON.parse(data || '{}');
};

const saveToDb = (updatedDb: Record<string, string>) => {
  fs.writeFileSync(dbPath, JSON.stringify(updatedDb, null, 2), 'utf8');
};

app.get('/', (req: Request, res: Response) => {
  res.send('Hello, World!');
});

app.get('/read/:name', (req: Request, res: Response) => {
  const { name } = req.params;
  const db = readDb();

  const realFileName = db[name as string];

  if (!realFileName) return res.status(404).json({ error: 'File not found for the given name.' });

  const filePath = path.join(__dirname, '..', 'uploads', realFileName);

  if (!fs.existsSync(filePath)) return res.status(404).json({ error: 'File not found on server.' });

  const results: any[] = [];

  fs.createReadStream(filePath, { encoding: 'utf8' })
    .pipe(csv())
    .on('data', (data) => results.push(data))
    .on('end', () => {
      res.json({
        name,
        data: results
      });
    })
    .on('error', (err) => {
      res.status(500).send('Error processing CSV: ' + err.message);
    });
});

app.get('/list', (req: Request, res: Response) => {
  const db = readDb();
  res.json({
    total: Object.keys(db).length,
    files: Object.keys(db).map(name => ({ name, filename: db[name] }))
  })
});

app.post('/upload', upload.single('file'), (req: Request, res: Response) => {
  const { customerName } = req.body;
  if (!req.file) return res.status(400).send('No file uploaded.');

  let originalNameCorrected = Buffer.from(req.file.originalname, 'binary').toString('utf8');

  const alias = customerName ? customerName.trim() : originalNameCorrected;
  const db = readDb(); 

  if (db[alias]) {
    const oldFileName = db[alias];
    const oldFilePath = path.join(__dirname, '..', 'uploads', oldFileName);

    if (fs.existsSync(oldFilePath)) {
      try {
        fs.unlinkSync(oldFilePath);
        console.log(`🧹 Old file deleted: ${oldFileName}`);
      } catch (err) {
        console.error(`⚠️ Error deleting old file: ${err}`);
      }
    }
  }

  db[alias] = req.file.filename;

  saveToDb(db); 

  res.json({
    message: 'File uploaded and database updated successfully',
    file: req.file.filename,
    alias
  });
});

app.post('/convert', upload.single('file'), (req: Request, res: Response) => {
  if (!req.file) return res.status(400).send('No file uploaded.');

  const results: any[] = [];
  const filePath = req.file.path;

  fs.createReadStream(filePath, { encoding: 'utf8' })
    .pipe(csv())
    .on('data', (data) => results.push(data))
    .on('end', () => {
      res.json(results);

      if (req.file) fs.unlinkSync(filePath);
    })
    .on('error', (err) => {
      res.status(500).send('Error processing CSV: ' + err.message);
    });
});

app.delete('/delete/:name', (req: Request, res: Response) => {
  const { name } = req.params;
  const db = readDb();

  const fileName = db[name as string];

  if (!fileName) {
    return res.status(404).json({ error: 'Alias not found in database.' });
  }

  const filePath = path.join(__dirname, '..', 'uploads', fileName);

  if (fs.existsSync(filePath)) {
    try {
      fs.unlinkSync(filePath);
    } catch (err) {
      return res.status(500).json({ error: 'Error deleting the physical file.' });
    }
  }

  delete db[name as string];
  saveToDb(db);

  res.json({ message: `The alias "${name}" and its file have been deleted successfully.` });
});

app.listen(port, () => {
  console.log(`Server is running at http://localhost:${port}`);
});