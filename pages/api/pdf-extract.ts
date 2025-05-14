import type { NextApiRequest, NextApiResponse } from 'next';
import formidable, { IncomingForm, Fields, Files, File as FormidableFile } from 'formidable';
import fs from 'fs';
import pdfParse from 'pdf-parse';

export const config = {
  api: {
    bodyParser: false, // חשוב בשביל FormData
  },
};

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const form = new IncomingForm({ keepExtensions: true });

  form.parse(req, async (err: any, fields: Fields, files: Files) => {
    if (err) {
      console.error('❌ Form parse error:', err);
      return res.status(500).json({ error: 'שגיאה בהעלאת קובץ' });
    }

    let file: FormidableFile | undefined;
    const uploaded = files.file;
    if (Array.isArray(uploaded)) {
      file = uploaded[0];
    } else {
      file = uploaded;
    }
    if (!file) {
      return res.status(400).json({ error: 'קובץ לא נמצא' });
    }

    const buffer = fs.readFileSync(file.filepath);
    try {
      const data = await pdfParse(buffer);
      res.status(200).json({ text: data.text });
    } catch (e: any) {
      console.error('❌ PDF parse error:', e);
      res.status(500).json({ error: 'שגיאה בקריאת הקובץ' });
    }
  });
} 