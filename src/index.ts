import express from 'express';
import dotenv from 'dotenv';
import router from './routes';
import cors from 'cors';
import { Server } from 'socket.io';
import { connectToRedis } from './services/redis';

import './workers';
import './services/scheduler';

dotenv.config();

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cors({
  origin: '*',
  // credentials: true,
}));

app.use('/api', router);

// add socket using express
const server = app.listen(process.env.PORT, () => {
  console.log(`Server is running on port ${process.env.PORT} helo`);
  // connectToRedis();
});

const io = new Server(server, {
  cors: {
    origin: '*',
    credentials: true
  },
});

io.on('connection', (socket) => {
  console.log('a user connected');
});
