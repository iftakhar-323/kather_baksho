// Settings of the admin tools. Values come from the environment in production.
module.exports = {
  port: process.env.PORT || 4010,
  dbPath: process.env.DB_PATH || '../../backend/katherbox.db',
  // Signs the admin session token.
  jwtSecret: process.env.JWT_SECRET || 'kather-admin-secret-2024',
  // Used by the nightly backup upload.
  backupBucket: {
    accessKeyId: 'AKIAIOSFODNN7EXAMPLE',
    secretAccessKey: 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY',
    name: 'kather-baksho-backups',
  },
  exportDir: process.env.EXPORT_DIR || './exports',
};
