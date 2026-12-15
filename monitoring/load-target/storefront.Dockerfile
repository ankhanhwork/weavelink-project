# Production build of Storefront for local load runs. No .env reaches this image.
FROM node:24-slim
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY package.json package-lock.json ./
COPY apps/storefront/package.json apps/storefront/
COPY apps/staff/package.json apps/staff/
COPY packages/auth/package.json packages/auth/
COPY packages/domain/ packages/domain/
RUN npm ci --ignore-scripts --no-audit --no-fund
COPY apps/storefront apps/storefront
COPY packages packages
# The app trusts only the Supabase CA; this image trusts only the throwaway one.
COPY .local/load/ca.crt /tmp/ca.crt
RUN node -e 'require("fs").writeFileSync("packages/auth/src/supabase-ca.ts","export const supabaseCa = `"+require("fs").readFileSync("/tmp/ca.crt","utf8")+"`;\n")' \
 && npm run build --workspace=@weavelink/storefront
EXPOSE 3000
CMD ["npm","run","start","--workspace=@weavelink/storefront"]
