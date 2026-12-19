import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import User from './models/User.js';

dotenv.config();

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*', methods: ['GET', 'POST'] },
});

app.use(cors());
app.use(express.json({ limit: '10mb' }));

const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || 'checkmate_dev_secret_2026';

// Optional MongoDB connection (graceful if MongoDB is not running locally)
if (process.env.MONGO_URI) {
  mongoose
    .connect(process.env.MONGO_URI)
    .then(() => console.log('✅ MongoDB connected'))
    .catch((err) => console.warn('⚠️ MongoDB not connected:', err.message));
}

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'CheckMate Realtime Server' });
});

app.post('/api/analyze-game', async (req, res) => {
  try {
    const { pgn, currentFen, lastMoveSan, ply, evalScore, lang = 'uz' } = req.body;
    if (!pgn && !currentFen) {
      return res.status(400).json({ error: 'PGN or FEN is required.' });
    }
    if (!process.env.GEMINI_API_KEY) {
      return res.status(503).json({ error: 'GEMINI_API_KEY is not configured.' });
    }

    const langName = lang === 'ru' ? 'Russian' : lang === 'en' ? 'English' : 'Uzbek (Latin script)';
    const prompt = `You are a Grandmaster Chess Coach AI. Analyze this REAL game position strictly and accurately.
Language for response: ${langName}.
PGN: ${pgn || 'N/A'}
Current FEN (ply ${ply}): ${currentFen}
Last move played: ${lastMoveSan || 'Start'}
Engine static evaluation (pawns, + = White, - = Black): ${evalScore}

Provide a concise, 100% accurate chess coaching analysis based strictly on the real position & PGN:
1. Evaluate the last move honestly (was it strong, solid, inaccurate, mistake, or blunder?).
2. Suggest the single strongest concrete continuation/idea in this exact position.
3. Give 1 short tip on how to improve from this game.
Keep the total response under 4 short sentences. Respond ONLY with valid JSON: {"insight": "..."}`;

    const geminiResp = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${process.env.GEMINI_API_KEY}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: 'application/json' },
        }),
      }
    );
    const geminiData = await geminiResp.json();
    if (!geminiResp.ok) {
      return res.status(502).json({ error: geminiData?.error?.message || 'AI error' });
    }
    const rawText = geminiData?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
    const parsed = JSON.parse(rawText);
    return res.json({ insight: parsed.insight || '' });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.post('/api/verify-payment', async (req, res) => {
  try {
    const { imageBase64, mimeType = 'image/jpeg', expectedAmount = 10000, cardLast4 = '6968' } = req.body;
    if (!imageBase64) {
      return res.status(400).json({ verified: false, reason: "Pul tushmadi, bu yolg'on rasm" });
    }

    const now = new Date();
    const tashkentDate = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Tashkent',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    }).format(now); // e.g. 19/12/2026
    const dottedDate = tashkentDate.replace(/\//g, '.'); // e.g. 19.12.2026
    const isoDate = tashkentDate.split('/').reverse().join('-'); // e.g. 2026-12-19

    const prompt = `You are a strict payment receipt verification AI for CheckMate.
Carefully inspect this screenshot and verify ALL 4 mandatory conditions:
1. Recipient card MUST match 4916 9903 6263 6968 (full number or masked starting with 4916 and ending with ${cardLast4}).
2. Payment confirmation text MUST be clearly visible (e.g., "pul tushdi", "muvaffaqiyatli", "o'tkazildi", "успешно", "переведено", "completed", "success").
3. Amount MUST be at least ${expectedAmount} so'm / UZS (e.g., 10 000, 10000, 10,000).
4. Receipt date MUST be TODAY's date (${dottedDate} or ${isoDate} or matching day/month/year in Uzbek/Russian/English).

IMPORTANT: If ANY single one of these 4 conditions is missing, unclear, altered, forged, or does not match, you MUST reject it and respond strictly with:
{"verified": false, "reason": "Pul tushmadi, bu yolg'on rasm"}

Only if ALL 4 conditions are clearly verified in the image, respond with:
{"verified": true, "reason": "To'lov tasdiqlandi! 1 oylik (30 kun) PRO podpiska faollashtirildi."}

Respond ONLY with valid JSON.`;

    if (process.env.GEMINI_API_KEY) {
      const geminiResp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${process.env.GEMINI_API_KEY}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  { text: prompt },
                  { inline_data: { mime_type: mimeType, data: imageBase64 } },
                ],
              },
            ],
            generationConfig: { responseMimeType: 'application/json' },
          }),
        }
      );
      const geminiData = await geminiResp.json();
      if (!geminiResp.ok) {
        return res.status(502).json({
          verified: false,
          reason: geminiData?.error?.message || "Pul tushmadi, bu yolg'on rasm",
        });
      }
      const rawText = geminiData?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
      let parsed = {};
      try {
        parsed = JSON.parse(rawText);
      } catch {
        parsed = { verified: false, reason: "Pul tushmadi, bu yolg'on rasm" };
      }
      const isOk = Boolean(parsed.verified);
      return res.json({
        verified: isOk,
        reason: isOk
          ? parsed.reason || "To'lov tasdiqlandi! 30 kunlik PRO faollashtirildi."
          : "Pul tushmadi, bu yolg'on rasm",
      });
    }

    if (process.env.OPENAI_API_KEY) {
      const openaiResp = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          response_format: { type: 'json_object' },
          messages: [
            {
              role: 'user',
              content: [
                { type: 'text', text: prompt },
                { type: 'image_url', image_url: { url: `data:${mimeType};base64,${imageBase64}` } },
              ],
            },
          ],
        }),
      });
      const openaiData = await openaiResp.json();
      const rawText = openaiData?.choices?.[0]?.message?.content || '{}';
      let parsed = {};
      try {
        parsed = JSON.parse(rawText);
      } catch {
        parsed = { verified: false, reason: "Pul tushmadi, bu yolg'on rasm" };
      }
      const isOk = Boolean(parsed.verified);
      return res.json({
        verified: isOk,
        reason: isOk
          ? parsed.reason || "To'lov tasdiqlandi! 30 kunlik PRO faollashtirildi."
          : "Pul tushmadi, bu yolg'on rasm",
      });
    }

    return res.status(503).json({
      verified: false,
      reason: 'AI API kaliti (GEMINI_API_KEY yoki OPENAI_API_KEY) server/.env faylida sozlanmagan.',
    });
  } catch (err) {
    return res.status(500).json({ verified: false, reason: "Pul tushmadi, bu yolg'on rasm" });
  }
});

app.post('/api/auth/register', async (req, res) => {
  try {
    const { username, email, password } = req.body;
    if (!username || !email || !password) {
      return res.status(400).json({ error: 'All fields are required' });
    }
    const passwordHash = await bcrypt.hash(password, 10);
    if (mongoose.connection.readyState === 1) {
      const user = await User.create({ username, email, passwordHash });
      const token = jwt.sign({ id: user._id, username }, JWT_SECRET, { expiresIn: '7d' });
      return res.json({ token, user: { id: user._id, username, elo: user.elo } });
    }
    const token = jwt.sign({ username }, JWT_SECRET, { expiresIn: '7d' });
    return res.json({ token, user: { username, elo: { rapid: 1600, blitz: 1600 } } });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    if (mongoose.connection.readyState === 1) {
      const user = await User.findOne({ username });
      if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }
      const token = jwt.sign({ id: user._id, username }, JWT_SECRET, { expiresIn: '7d' });
      return res.json({ token, user: { id: user._id, username, elo: user.elo } });
    }
    const token = jwt.sign({ username }, JWT_SECRET, { expiresIn: '7d' });
    return res.json({ token, user: { username, elo: { rapid: 1685, blitz: 1642 } } });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// Real-time 1v1 Socket.io Matchmaking
let waitingPlayer = null;

io.on('connection', (socket) => {
  socket.on('find_match', ({ username, elo, mode }) => {
    if (waitingPlayer && waitingPlayer.socket.id !== socket.id) {
      const roomId = `room_${waitingPlayer.socket.id}_${socket.id}`;
      const whiteSocket = waitingPlayer.socket;
      const blackSocket = socket;

      whiteSocket.join(roomId);
      blackSocket.join(roomId);

      whiteSocket.emit('match_found', {
        roomId,
        color: 'w',
        opponentName: username || 'Challenger',
        mode,
      });
      blackSocket.emit('match_found', {
        roomId,
        color: 'b',
        opponentName: waitingPlayer.username || 'Challenger',
        mode,
      });

      waitingPlayer = null;
    } else {
      waitingPlayer = { socket, username, elo, mode };
    }
  });

  socket.on('make_move', ({ roomId, from, to, promotion }) => {
    socket.to(roomId).emit('opponent_move', { from, to, promotion });
  });

  socket.on('disconnect', () => {
    if (waitingPlayer && waitingPlayer.socket.id === socket.id) {
      waitingPlayer = null;
    }
  });
});

server.listen(PORT, () => {
  console.log(`🚀 CheckMate server listening on http://localhost:${PORT}`);
});
