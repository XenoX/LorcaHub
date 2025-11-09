/**
 * PM2 Ecosystem Configuration for LorcaHub
 *
 * Usage:
 *   pm2 start ecosystem.config.js --env production
 *   pm2 start ecosystem.config.js --env staging
 *   pm2 start ecosystem.config.js --env development
 *
 * Commands:
 *   pm2 list                    - List all processes
 *   pm2 logs                    - View logs
 *   pm2 monit                   - Monitor processes
 *   pm2 restart lorcahub-api    - Restart API
 *   pm2 stop lorcahub-api       - Stop API
 *   pm2 delete lorcahub-api     - Delete process
 *   pm2 save                    - Save current process list
 *   pm2 startup                 - Generate startup script
 */

module.exports = {
  apps: [
    {
      name: 'lorcahub-api',
      script: './backend/dist/server.js',
      cwd: __dirname,

      // Instances
      instances: 1,
      exec_mode: 'fork',  // Use 'cluster' for load balancing with multiple instances

      // Auto-restart configuration
      autorestart: true,
      watch: false,  // Set to true in development to auto-reload on file changes
      max_memory_restart: '500M',  // Restart if memory usage exceeds 500MB

      // Restart strategies
      min_uptime: '10s',  // Consider app unstable if it exits in less than 10s
      max_restarts: 10,   // Max number of unstable restarts
      restart_delay: 4000, // Delay between restarts (ms)

      // Logging
      error_file: './logs/pm2-error.log',
      out_file: './logs/pm2-out.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      merge_logs: true,

      // Environment variables - Development
      env: {
        NODE_ENV: 'development',
        PORT: 3000,
      },

      // Environment variables - Staging
      env_staging: {
        NODE_ENV: 'staging',
        PORT: 3000,
      },

      // Environment variables - Production
      env_production: {
        NODE_ENV: 'production',
        PORT: 3000,
      },

      // Load environment variables from .env file
      env_file: './backend/.env',

      // Advanced features
      listen_timeout: 10000,  // Time to wait for app to be ready (ms)
      kill_timeout: 5000,     // Time to wait before force killing (ms)

      // Health check (optional)
      // Uncomment if you want PM2 to perform health checks
      // health_check_grace_period: 30000,  // Wait 30s before first health check
      // health_check_url: 'http://localhost:3000/health',
      // health_check_interval: 30000,  // Check every 30s

      // Time-based restart (optional)
      // Uncomment to restart at specific times
      // cron_restart: '0 0 * * *',  // Restart every day at midnight
    },
  ],

  // Deployment configuration (optional)
  // Uncomment and configure if you want to use PM2 deploy feature
  /*
  deploy: {
    production: {
      user: 'deploy',
      host: 'your-server.com',
      ref: 'origin/main',
      repo: 'git@github.com:your-username/LorcaHub.git',
      path: '/var/www/lorcahub',
      'post-deploy': 'npm install && npm run build && pm2 reload ecosystem.config.js --env production',
    },
    staging: {
      user: 'deploy',
      host: 'staging-server.com',
      ref: 'origin/develop',
      repo: 'git@github.com:your-username/LorcaHub.git',
      path: '/var/www/lorcahub-staging',
      'post-deploy': 'npm install && npm run build && pm2 reload ecosystem.config.js --env staging',
    },
  },
  */
};
