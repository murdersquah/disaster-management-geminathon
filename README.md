# AI Disaster Response Command Center

An advanced multi-agent AI command center for disaster response, risk analysis, and resource optimization.

## Features
- **Multi-Agent Simulation**: 5 AI roles (Medical, Infrastructure, Fire, Logistics, Chief) analyze disaster scenarios using Gemini.
- **Dynamic Risk Heatmap**: Real-time visualization of high, medium, and low risk zones.
- **Evacuation Planning**: Automated route generation and shelter identification.
- **Resource Allocation**: Track and assign ambulances, medical teams, and other critical assets.
- **Explainable AI**: View the reasoning, confidence, and assumptions of each AI agent.

## Setup Instructions

### 1. Environment Variables
Create a `.env` file in the root directory and add the following:
```env
GEMINI_API_KEY=your_gemini_api_key_here
VITE_GOOGLE_MAPS_API_KEY=your_google_maps_api_key_here
```

### 2. Installation
```bash
npm install
```

### 3. Running the App
```bash
npm run dev
```
The app will be available at `http://localhost:3000`.

## Tech Stack
- **Frontend**: React, Tailwind CSS, Framer Motion, Lucide React
- **Backend**: Node.js, Express
- **AI**: Google Gemini API (Multi-agent orchestration)
- **Maps**: Google Maps JavaScript API
