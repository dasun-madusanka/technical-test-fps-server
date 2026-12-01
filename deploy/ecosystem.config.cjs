// PM2 process file — keeps the game server running and restarts it on crash/reboot.
// Usage (on the VPS, from the repo root):  pm2 start deploy/ecosystem.config.cjs
module.exports = {
  apps: [
    {
      name: "fps-game-server",
      script: "dist/index.js",
      cwd: __dirname + "/..",
      instances: 1, // game rooms live in memory: keep ONE instance
      exec_mode: "fork",
      autorestart: true,
      max_memory_restart: "400M",
      kill_timeout: 4000, // lets the server tell players it is restarting
      env: { NODE_ENV: "production" },
    },
  ],
};
