import app from './app.js';
import { config, connectDB } from './config/db.js';

await connectDB();

app.listen(config.port, () => {
  console.log(`Servidor escuchando en el puerto ${config.port}`);
});
