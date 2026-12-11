module.exports = {
  apps: [
    {
      name: 'forgestudio',
      cwd: '/var/www/ForgeStudio',
      script: 'server/src/index.js',
      env: {
        NODE_ENV: 'production',
        PORT: '3417',
      },
      time: true,
      max_memory_restart: '1G',
    },
  ],
};
