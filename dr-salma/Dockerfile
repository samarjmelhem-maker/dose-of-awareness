# Dr Salma: the container the hosting service builds and runs.
# What it does: installs the one runtime dependency, copies the app, prepares the pages for publishing
#   (the offline file and the search-engine line), and starts the server.
# What it needs from the host: the variables listed in .env.example, and a volume mounted at /data
#   so the database and the recorded speech survive a new deploy.

FROM node:22-slim

ENV NODE_ENV=production \
    PORT=8080

WORKDIR /app

# Dependencies first, so that a change to the pages does not reinstall them.
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund

COPY capacitor.config.json ./
COPY public ./public
COPY server ./server
COPY admin ./admin
COPY tools/build-app.mjs ./tools/build-app.mjs

# The page builder: a commit that edits the settings file is all a change needs.
RUN node tools/build-app.mjs

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||8080)+'/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "--disable-warning=ExperimentalWarning", "server/server.js"]
