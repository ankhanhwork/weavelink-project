# Production builds of both apps for local monitoring and load runs. No .env reaches these images.
FROM node:24-slim AS source
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY package.json package-lock.json ./
COPY apps/storefront/package.json apps/storefront/
COPY apps/staff/package.json apps/staff/
COPY packages/auth/package.json packages/auth/
COPY packages/domain/ packages/domain/
RUN npm ci --ignore-scripts --no-audit --no-fund
COPY apps apps
COPY packages packages
# The apps trust only the Supabase CA; these images trust only the throwaway one.
COPY .local/load/ca.crt /tmp/ca.crt
RUN node -e 'require("fs").writeFileSync("packages/auth/src/supabase-ca.ts","export const supabaseCa = `"+require("fs").readFileSync("/tmp/ca.crt","utf8")+"`;\n")'

FROM source AS storefront
RUN npm run build --workspace=@weavelink/storefront
CMD ["npm","run","start","--workspace=@weavelink/storefront"]

FROM source AS staff
RUN npm run build --workspace=@weavelink/staff
CMD ["npm","run","start","--workspace=@weavelink/staff"]
