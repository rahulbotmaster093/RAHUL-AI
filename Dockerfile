FROM node:22-slim

RUN apt-get update \
    && apt-get install -y --no-install-recommends ffmpeg ca-certificates python3 python3-pip \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package.json ./
RUN npm install --omit=dev

COPY . .

# installed yt-dlp starts much faster than the downloaded single file
RUN pip install --no-cache-dir --break-system-packages -U "yt-dlp[default]"

ENV NODE_ENV=production

CMD ["node", "index.js"]
