const express = require('express');
const cors = require('cors');
require('dotenv').config();

const { testConnection } = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const pelangganRoutes = require('./routes/pelangganRoutes');
const kendaraanRoutes = require('./routes/kendaraanRoutes');
const sparepartRoutes = require('./routes/sparepartRoutes');
const servisRoutes = require('./routes/servisRoutes');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors({
  origin: process.env.CORS_ORIGIN || '*',
  credentials: true,
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

app.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'MotoLogger API is running',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
  });
});

app.get('/api', (req, res) => {
  res.json({
    success: true,
    message: 'Welcome to MotoLogger API',
    version: '1.0.0',
    documentation: '/api/docs',
    endpoints: {
      auth: '/api/auth',
      users: '/api/users',
      pelanggan: '/api/pelanggan',
      kendaraan: '/api/kendaraan',
      sparepart: '/api/sparepart',
      servis: '/api/servis',
    },
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/pelanggan', pelangganRoutes);
app.use('/api/kendaraan', kendaraanRoutes);
app.use('/api/sparepart', sparepartRoutes);
app.use('/api/servis', servisRoutes);

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Endpoint tidak ditemukan',
    code: 'NOT_FOUND',
  });
});

app.use((err, req, res, next) => {
  console.error('Error:', err);

  if (err.name === 'ValidationError') {
    return res.status(400).json({
      success: false,
      message: 'Validasi gagal',
      code: 'VALIDATION_ERROR',
      errors: err.errors,
    });
  }

  if (err.name === 'UnauthorizedError') {
    return res.status(401).json({
      success: false,
      message: 'Token tidak valid',
      code: 'UNAUTHORIZED',
    });
  }

  res.status(500).json({
    success: false,
    message: 'Terjadi kesalahan server internal',
    code: 'INTERNAL_SERVER_ERROR',
  });
});

const startServer = async () => {
  try {
    const connected = await testConnection();
    if (!connected) {
      console.error('Failed to connect to database. Exiting...');
      process.exit(1);
    }

    app.listen(PORT, () => {
      console.log(`
╔══════════════════════════════════════════════════════════════╗
║                    MotoLogger API Server                     ║
╠══════════════════════════════════════════════════════════════╣
║  Server running on http://localhost:${PORT}                      ║
║  Environment: ${process.env.NODE_ENV || 'development'}                                      ║
║  Health Check: http://localhost:${PORT}/health                   ║
║  API Base: http://localhost:${PORT}/api                          ║
╚══════════════════════════════════════════════════════════════╝
      `);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

if (require.main === module) {
  startServer();
}

module.exports = app;