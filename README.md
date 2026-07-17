# LLM Tester — Universal AI Chat Client

<div align="center">

![Build Status](https://img.shields.io/badge/Build-Passing-brightgreen?style=for-the-badge&logo=github)
![Next.js](https://img.shields.io/badge/Next.js-16.2-black?style=for-the-badge&logo=next.js)
![React](https://img.shields.io/badge/React-19.0-blue?style=for-the-badge&logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue?style=for-the-badge&logo=typescript)
![Docker](https://img.shields.io/badge/Docker-Ready-blue?style=for-the-badge&logo=docker)
![License](https://img.shields.io/badge/License-MIT-green?style=for-the-badge)

</div>

---

A premium, self-hosted chat client that works with **any OpenAI-compatible API** (Ollama, LM Studio, vLLM, text-generation-webui, etc.) and **Anthropic Claude** endpoints. Built with Next.js 16, React 19, and TypeScript.

---

## ✨ Features

- 🔌 **Universal Compatibility** — Works with OpenAI-compatible and Anthropic-style APIs out of the box.
- 🧠 **Thinking/Reasoning Support** — Displays `<think>` tags, DeepSeek R1 `reasoning_content`, and Claude thinking blocks.
- 🖼️ **Image Generation** — Supports DALL-E and compatible image generation APIs.
- 📡 **Streaming Responses** — Real-time token streaming for both OpenAI and Anthropic protocols.
- 🐳 **Docker Ready** — One-command deployment with Docker Compose.
- 🌐 **LAN Accessible** — Auto-discovers local network IPs for HMR/access over LAN.

---

## 🔄 Interaction Workflow & Modern Sidebar

The application features a modern sidebar layout inspired by premium AI platforms:

### 1. Collapsible Mini-Sidebar (Desktop)
- **Fluid Transitions:** When you collapse the sidebar on desktop, it transitions smoothly to a slim **68px mini-sidebar** instead of closing completely.
- **Vertical Icon Stack:** It displays a centered stack of standard navigation icons (`Plus` for new chat, `Folder` for config, `Cpu` for model selector, `Sliders` for parameters) and the user avatar `RA`.
- **Hover Logo-Toggle Swap:** Hovering over the top-left favicon logo smoothly transitions it into the `PanelLeft` toggle expand icon, allowing for quick one-click expand triggers.
- **Auto-Expand Shortcuts:** Clicking any parameter shortcut icon (e.g., `Folder` or `Cpu`) in mini-sidebar mode automatically expands the sidebar and opens that specific sub-panel.

### 2. State-Interactive "Fetch Models" Button
- **Glassmorphism:** Designed with a translucent glass background, borders, and a diagonal shimmer hover shine.
- **Pulsing States:**
  - *Default:* Shows `Fetch Available Models` with a refresh icon.
  - *Loading:* Rotates the refresh icon and pulses text when fetching models from your endpoint.
  - *Success:* Fades into an elegant emerald-tinted success state showing the count (e.g. `X Models Loaded`) with a checkmark.
- **Real-Time Input Cleanup:** Typing or deleting text in the **Base URL** or **API Key** credentials fields instantly clears the model cache, reverting the button to default state in real-time.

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
# Start production standalone server
npm start
```

---

## 📁 Project Structure

```
├── src/
│   └── app/
│       ├── page.tsx            # Main chat UI & React logic
│       ├── layout.tsx          # Root layout with Inter font
│       ├── globals.css         # Global styles, animations & design system
│       ├── page.module.css     # Page-specific styles
│       └── api/
│           ├── chat/route.ts   # Chat proxy (OpenAI + Anthropic)
│           ├── models/route.ts # Model discovery & Ollama mapper endpoint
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

1. **Base URL** — The endpoint of your LLM server (e.g., `http://host.docker.internal:11434/v1` for Ollama). Long URLs are truncated using ellipsis (`...`) when blurred to keep inputs tidy.
2. **API Key** — Optional, depending on your provider.
3. **Model** — Select from auto-discovered models via custom autocomplete dropdown or type one manually.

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

This project is licensed under the MIT License.
