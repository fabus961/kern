FROM node:26-bookworm-slim@sha256:91800df00693b328158b9ed5ed77eb28d63afdba500fed37789eed57dc17e214 AS base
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
