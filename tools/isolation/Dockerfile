FROM node:24-bookworm-slim@sha256:57701ab7c5e907b8a28c043c4ae5dad66156fc2016bc05602f07d688cf2c0202 AS base
WORKDIR /app
FROM base AS dependencies
COPY tools/isolation/package.json tools/isolation/package-lock.json tools/isolation/
RUN npm ci --prefix tools/isolation --ignore-scripts --no-audit --no-fund --omit=dev
FROM base
COPY --from=dependencies /app/tools/isolation/node_modules tools/isolation/node_modules
COPY src/kern.mjs src/codec.mjs src/
COPY tools/isolation/runner.mjs tools/isolation/worker.mjs tools/isolation/service.mjs tools/isolation/compartment.mjs tools/isolation/
USER 10001:10001
ENTRYPOINT ["node","--max-old-space-size=64","tools/isolation/runner.mjs"]
