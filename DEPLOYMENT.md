# Deploying the game server on a free Ubuntu VPS

Why not Vercel? Vercel runs Next.js API routes as short-lived serverless
functions. They can't keep thousands of open WebSocket connections or run the
20 Hz authoritative game loop this server needs. Render's free tier puts the
server to sleep after 15 minutes idle, which gives a 30–60 s cold start and drops
every match in progress.

The fix: keep the Next.js app on **Vercel** (free) and run this Socket.IO server
on an **always-on Ubuntu VM**. The steps below use **Oracle Cloud "Always
Free"** (a free VM that never sleeps). The same steps work on any Ubuntu VPS
(Hetzner, DigitalOcean, AWS Lightsail, a home server…).

```
Browser ──HTTPS──▶ Vercel (Next.js UI + API + Postgres/Neon)
   │
   └──WSS──▶ https://<GAME_HOST>  ─▶ Caddy (TLS, :443) ─▶ Node (PM2, :4000)
```

---

## 1. Create the VM (Oracle Cloud Always Free)

1. Sign up at <https://www.oracle.com/cloud/free/>. A card is required for
   identity verification, but Always Free resources are never charged.
2. **Compute → Instances → Create instance**
   - Image: **Canonical Ubuntu 24.04** (or 22.04)
   - Shape: **Ampere VM.Standard.A1.Flex**, 1 OCPU / 6 GB RAM (Always Free
     eligible). If A1 capacity is unavailable in your region, use
     **VM.Standard.E2.1.Micro** (AMD). It's smaller but plenty for 8-player rooms.
   - Networking: keep "Assign a public IPv4 address" checked.
   - SSH keys: **Generate a key pair** and download the private key.
3. Click **Create** and note the **Public IP address**.

### Open the firewall in Oracle's network

Instance page → **Subnet** → **Default Security List** → **Add Ingress Rules**:

| Source CIDR | IP Protocol | Destination Port |
|-------------|-------------|------------------|
| `0.0.0.0/0` | TCP         | `80`             |
| `0.0.0.0/0` | TCP         | `443`            |

Port 4000 does **not** need to be open; Caddy talks to Node locally.

> Tip: Oracle may reclaim Always Free VMs that sit almost completely idle for
> 7 days. Upgrading the account to "Pay As You Go" stops this, and you still
> pay nothing as long as you stay inside the free limits.

## 2. Pick a host name (free)

The browser needs HTTPS/WSS (Vercel pages are HTTPS), so the server needs a
host name with a certificate. Pick one:

- **Zero setup:** `sslip.io`. If your IP is `129.146.12.34`, your host is
  **`129-146-12-34.sslip.io`**. It resolves automatically.
- **Your own domain / DuckDNS:** create an `A` record pointing to the public IP.

Below, `GAME_HOST` means that name.

## 3. Connect over SSH

```bash
# Windows PowerShell / macOS / Linux
ssh -i path/to/ssh-key.key ubuntu@<PUBLIC_IP>
```

(If Windows complains about key permissions, run
`icacls path\to\ssh-key.key /inheritance:r /grant:r "$($env:USERNAME):(R)"`.)

## 4. Run the setup script

```bash
curl -fsSL https://raw.githubusercontent.com/dasun-madusanka/technical-test-fps-server/main/deploy/setup-ubuntu.sh -o setup.sh
sudo bash setup.sh GAME_HOST https://github.com/dasun-madusanka/technical-test-fps-server.git
```

The first run installs Node 22, PM2, Caddy, opens ports 80/443 in Ubuntu's
iptables (Oracle images block them by default), clones the repo and creates
`.env`, then stops so you can fill it in:

```bash
nano ~/fps-game-server/.env
```

```ini
PORT=4000
JWT_SECRET=<exactly the same JWT_SECRET as in your Vercel project>
CLIENT_ORIGIN=https://technical-test-fps-fe-beta.vercel.app
```

`CLIENT_ORIGIN` can list several origins separated by commas, for example
`https://my-app.vercel.app,http://localhost:3000`.

Run the script again to build, start (PM2) and enable HTTPS (Caddy):

```bash
sudo bash setup.sh GAME_HOST https://github.com/dasun-madusanka/technical-test-fps-server.git
```

Check it:

```bash
curl https://GAME_HOST/health      # {"ok":true,"uptime":…}
pm2 status                          # fps-game-server  online
```

## 5. Point Vercel at the new server

Vercel → your project → **Settings → Environment Variables**:

| Name                          | Value               |
|-------------------------------|---------------------|
| `NEXT_PUBLIC_GAME_SERVER_URL` | `https://GAME_HOST` |
| `JWT_SECRET`                  | (unchanged; must match the VPS `.env`) |

`NEXT_PUBLIC_*` values are baked in at build time, so **redeploy** after you
change it (Deployments → … → Redeploy). Open the site, click **Play Now**, and
you're in.

Once everything works you can delete the Render service.

## 6. Day-2 operations

| Task                 | Command (on the VPS)                                   |
|----------------------|--------------------------------------------------------|
| Deploy latest code   | `~/fps-game-server/deploy/update.sh`                   |
| Live logs            | `pm2 logs fps-game-server`                             |
| Restart              | `pm2 restart fps-game-server`                          |
| Server stats         | `curl https://GAME_HOST/stats`                         |
| Caddy / TLS logs     | `sudo journalctl -u caddy -f`                          |
| OS security updates  | `sudo apt update && sudo apt upgrade -y`               |

On restart the server tells connected players it's restarting, and their
clients reconnect and rejoin on their own.

## Troubleshooting

| Symptom | Fix |
|---|---|
| `curl https://GAME_HOST/health` times out | Ingress rules for 80/443 are missing in the Oracle Security List, or iptables wasn't saved (`sudo netfilter-persistent save`). |
| Caddy can't get a certificate | Ports 80/443 must be reachable from the internet, and DNS must point at this IP. |
| Browser console: `Invalid token` | `JWT_SECRET` on the VPS doesn't match Vercel. |
| Browser console: CORS / `xhr poll error` | Add your exact site origin (no trailing slash) to `CLIENT_ORIGIN`, then `pm2 restart fps-game-server`. |
| Game still connects to Render | `NEXT_PUBLIC_GAME_SERVER_URL` changed but Vercel wasn't redeployed. |

## Local development

```bash
cp .env.example .env   # set JWT_SECRET to the same value as the Next.js app
npm install
npm run dev            # http://localhost:4000
```
