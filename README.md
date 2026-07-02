# LLM Tester — Universal AI Chat Client

A premium, self-hosted chat client that works with **any OpenAI-compatible API** (Ollama, LM Studio, vLLM, text-generation-webui, etc.) and **Anthropic Claude** endpoints. Built with Next.js 16, React 19, and TypeScript.

---

## ✨ Features

- 🔌 **Universal compatibility** — Works with OpenAI-compatible and Anthropic-style APIs out of the box
- 🧠 **Thinking/reasoning support** — Displays `<think>` tags, DeepSeek R1 `reasoning_content`, and Claude thinking blocks
- 🖼️ **Image generation** — Supports DALL-E and compatible image generation APIs
- 📡 **Streaming responses** — Real-time token streaming for both OpenAI and Anthropic protocols
- 🐳 **Docker ready** — One-command deployment with Docker Compose
- 🌐 **LAN accessible** — Auto-discovers local network IPs for HMR/access over LAN

---

## 🚀 Quick Start with Docker (Recommended)

The fastest way to get up and running. Requires [Docker](https://docs.docker.com/get-docker/) installed on your machine.

### One-command launch

```bash
docker compose up -d --build
```

Then open **[http://localhost:3000](http://localhost:3000)** in your browser.

### Stop the app

```bash
docker compose down
```

### Update to the latest version

```bash
git pull
docker compose up -d --build
```

### 🔧 Connecting to local LLM servers (Ollama, LM Studio, etc.)

When running in Docker, `localhost` inside the container does **not** point to your host machine. Use one of these approaches:

| Platform        | How to reach host `localhost`                          |
|-----------------|-------------------------------------------------------|
| **macOS / Windows** | Use `http://host.docker.internal:11434` as the Base URL |
| **Linux**       | Uncomment `network_mode: host` in `docker-compose.yml` and remove the `ports` section, then use `http://localhost:11434` |

> **Example:** To connect to Ollama running on your machine, set the Base URL in the app to:
> `http://host.docker.internal:11434/v1`

---

## 🛠️ Local Development (without Docker)

### Prerequisites

- [Node.js](https://nodejs.org/) 20+
- npm (comes with Node.js)

### Install & Run

```bash
# Install dependencies
npm install

# Start the development server
npm run dev
```

Open **[http://localhost:3000](http://localhost:3000)** in your browser. The page auto-updates as you edit files.

### Production build

```bash
npm run build
npm start
```

---

## 📁 Project Structure

```
├── src/
│   └── app/
│       ├── page.tsx            # Main chat UI
│       ├── layout.tsx          # Root layout with Inter font
│       ├── globals.css         # Global styles & design system
│       ├── page.module.css     # Page-specific styles
│       └── api/
│           ├── chat/route.ts   # Chat proxy (OpenAI + Anthropic)
│           ├── models/route.ts # Model discovery endpoint
│           └── images/route.ts # Image generation proxy
├── Dockerfile                  # Multi-stage production build
├── docker-compose.yml          # One-click Docker deployment
├── .dockerignore               # Docker build context filter
├── next.config.ts              # Next.js configuration
├── package.json                # Dependencies & scripts
└── tsconfig.json               # TypeScript configuration
```

---

## ⚙️ Configuration

All configuration is done through the app's UI — no environment variables needed for basic usage. Simply enter:

1. **Base URL** — The endpoint of your LLM server (e.g., `http://host.docker.internal:11434/v1` for Ollama)
2. **API Key** — Optional, depending on your provider
3. **Model** — Select from auto-discovered models or type one manually

---

## 🐳 Docker Details

The Docker setup uses a **multi-stage build** for an optimized production image:

| Stage      | Purpose                                      |
|------------|----------------------------------------------|
| `deps`     | Install npm dependencies (cached layer)      |
| `builder`  | Build the Next.js standalone bundle          |
| `runner`   | Minimal Alpine image with only production files |

The final image:
- Is based on `node:20-alpine` (~180MB)
- Runs as a non-root user (`nextjs`) for security
- Uses Next.js `standalone` output for minimal size
- Includes a health check endpoint

---

## 📝 License

This project is for personal use.
