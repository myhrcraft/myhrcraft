#!/usr/bin/env bash
# First-time setup on a fresh Ubuntu 24.04 EC2 instance. Run once, as root:
#   sudo bash server-setup.sh
set -euo pipefail

# Docker and the compose plugin, from Docker's own repository.
apt-get update
apt-get install -y ca-certificates curl unzip
install -m 0755 -d /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
chmod a+r /etc/apt/keyrings/docker.asc
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo "$VERSION_CODENAME") stable" > /etc/apt/sources.list.d/docker.list
apt-get update
apt-get install -y docker-ce docker-ce-cli containerd.io docker-compose-plugin
systemctl enable --now docker

# AWS CLI, used to log in to ECR with the instance role.
if ! command -v aws >/dev/null; then
  curl -fsSL "https://awscli.amazonaws.com/awscli-exe-linux-$(uname -m).zip" -o /tmp/awscliv2.zip
  unzip -q /tmp/awscliv2.zip -d /tmp
  /tmp/aws/install
fi

# 2 GB of swap, so a memory spike on a small instance slows down instead of killing the app.
if [ ! -f /swapfile ]; then
  fallocate -l 2G /swapfile
  chmod 600 /swapfile
  mkswap /swapfile
  swapon /swapfile
  echo "/swapfile none swap sw 0 0" >> /etc/fstab
fi

# Security updates install automatically.
apt-get install -y unattended-upgrades
dpkg-reconfigure -f noninteractive unattended-upgrades

mkdir -p /opt/hrcraft
chmod 750 /opt/hrcraft

# Daily learner reminders at 8:00am Bangladesh time (02:00 UTC).
cat > /etc/cron.d/hrcraft <<'CRON'
0 2 * * * root . /opt/hrcraft/.env; curl -fsS -m 300 -X POST -H "Authorization: Bearer $CRON_SECRET" http://127.0.0.1:3000/api/cron/daily >> /var/log/hrcraft-cron.log 2>&1
CRON

echo "Done. Next: copy docker-compose.yml, Caddyfile, deploy.sh and .env to /opt/hrcraft."
