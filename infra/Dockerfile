# Build input is the verified, staged Next.js standalone bundle only.
FROM scratch AS bundle
COPY bundle/ /

FROM node:22.23.2-bookworm-slim@sha256:48e4b67d85f87bd551df43704e24d252f56cc5f8e9718841aace50f19948f0f9
WORKDIR /app
COPY --from=bundle --chown=1000:1000 / /app/
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0 PORT=3000
USER 1000:1000
EXPOSE 3000
CMD ["node", "server.js"]
