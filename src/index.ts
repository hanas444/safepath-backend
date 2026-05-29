import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import { config } from './config/index.js';
import { apiRateLimiter } from './middleware/rate-limit.middleware.js';
import authRoutes from './modules/auth/auth.routes.js';
import schoolRoutes from './modules/school/school.routes.js';
import userRoutes from './modules/users/user.routes.js';
import reportRoutes from './modules/reports/report.routes.js';
import appointmentRoutes from './modules/appointments/appointment.routes.js';
import notificationRoutes from './modules/notifications/notification.routes.js';
import maintenanceRoutes from './modules/maintenance/maintenance.routes.js';

const app = express();

// Security Middlewares
app.use(helmet());
app.use(cors({
  origin: config.corsOrigins.length ? config.corsOrigins : true,
  credentials: true,
}));
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());
app.use(morgan(config.nodeEnv === 'production' ? 'combined' : 'dev'));

// Global API Rate Limiting
app.use(apiRateLimiter);

// Routes
app.use('/auth', authRoutes);
app.use('/school', schoolRoutes);
app.use('/users', userRoutes);
app.use('/reports', reportRoutes);
app.use('/appointments', appointmentRoutes);
app.use('/notifications', notificationRoutes);
app.use('/maintenance', maintenanceRoutes);

// Health Check
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'OK', timestamp: new Date().toISOString() });
});

app.listen(config.port, () => {
  console.log(`[server]: SafePath Backend is running at http://localhost:${config.port}`);
});

export default app;
