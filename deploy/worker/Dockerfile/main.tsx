FROM golang:1.22-alpine AS tools

RUN apk add --no-cache git ca-certificates curl build-base
ENV GOPATH=/go PATH=$PATH:/go/bin CGO_ENABLED=0

# ProjectDiscovery tools
RUN go install -v github.com/projectdiscovery/subfinder/v2/cmd/subfinder@latest \
 && go install -v github.com/projectdiscovery/httpx/cmd/httpx@latest \
 && go install -v github.com/projectdiscovery/katana/cmd/katana@latest \
 && go install -v github.com/projectdiscovery/nuclei/v3/cmd/nuclei@latest \
 && go install -v github.com/projectdiscovery/naabu/v2/cmd/naabu@latest \
 && go install -v github.com/projectdiscovery/dnsx/cmd/dnsx@latest

# Other tools
RUN go install -v github.com/ffuf/ffuf/v2@latest \
 && go install -v github.com/lc/gau/v2/cmd/gau@latest \
 && go install -v github.com/tomnomnom/waybackurls@latest \
 && go install -v github.com/jaeles-project/gospider@latest \
 && go install -v github.com/hakluke/hakrawler@latest \
 && go install -v github.com/haccer/subjack@latest

FROM node:20-alpine

# Copy compiled Go tools
COPY --from=tools /go/bin/* /usr/local/bin/

# Python tools
RUN apk add --no-cache python3 py3-pip git nmap libpcap \
 && pip3 install --no-cache-dir --break-system-packages arjun

# Update nuclei templates (cached at build time, worker auto-updates again on first run)
RUN nuclei -update-templates -silent 2>/dev/null || true

# Download wordlists (SecLists + OneListForAll)
RUN mkdir -p /wordlists \
 && git clone --depth 1 https://github.com/danielmiessler/SecLists.git /wordlists/SecLists \
 && git clone --depth 1 https://github.com/six2dez/OneListForAll.git /wordlists/OneListForAll \
 && rm -rf /wordlists/*/.git

WORKDIR /app
COPY package.json pnpm-lock.yaml* ./
RUN corepack enable && pnpm install --prod=false
COPY tsconfig.json ./
COPY src ./src
RUN pnpm build

CMD ["node", "dist/worker.js"]
