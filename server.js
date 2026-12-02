import mongoose from 'mongoose';
import { config } from './config.js';
import { createApp } from './app.js';

await mongoose.connect(config.mongoUri);
console.log('Connected to MongoDB');

const server = createApp().listen(config.port, () => {
  console.log(`Frostmoon API listening on port ${config.port}`);
});

// Finish open requests and close the database cleanly when Render stops the service
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    server.close(async () => {
      await mongoose.disconnect();
      process.exit(0);
    });
  });
}