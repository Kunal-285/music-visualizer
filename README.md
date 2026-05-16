# 🎵 SoundCanvas — Real-Time Music Visualizer

> A real-time audio visualizer built with pure HTML, CSS, and JavaScript using the **Web Audio API** and **Canvas API**. No libraries. No frameworks. Just vanilla JS.

![SoundCanvas Preview](preview.png)

---

## 🚀 Live Demo

Open `index.html` directly in your browser — no server required!

Or host it free on GitHub Pages (see [Deployment](#-deployment) section below).

---

## ✨ Features

| Feature | Description |
|--------|-------------|
| 🌀 Tunnel Mode | Pulsating wormhole rings that warp with every frequency |
| 🌌 Galaxy Mode | 5-arm spiral particle system that spins to the music |
| 🪞 Mirror Mode | Double-sided frequency bars with real reflections |
| 📡 Scope Mode | 4 layered oscilloscope waves with bass-driven physics |
| 💥 Beat Detection | Detects BPM in real time and triggers particle explosions |
| 🎤 Microphone Input | Visualize your voice or room sound live |
| ⏯️ Play / Pause | Full playback control with visual feedback |
| 📊 Live Stats | Bass, Mid, High frequency levels + detected BPM |

---

## 🛠️ Tech Stack

- **HTML5 Canvas API** — real-time 2D rendering at 60fps
- **Web Audio API** — audio decoding, FFT analysis, microphone capture
- **Vanilla JavaScript** — zero dependencies
- **CSS3** — UI styling and animations

---

## 📂 Project Structure

```
music-visualizer/
│
├── index.html        ← Main HTML file (UI layout)
├── visualizer.js     ← All audio + canvas logic
├── README.md         ← This file
└── preview.png       ← Screenshot for README (add your own)
```

---

## 🧠 How It Works

### 1. Web Audio API Pipeline
```
Audio File / Microphone
        ↓
  AudioContext
        ↓
  AnalyserNode  ←── FFT Size: 2048
        ↓
  getByteFrequencyData()   → frequency array (0–255 per bin)
  getByteTimeDomainData()  → waveform array (0–255 per sample)
        ↓
  Canvas Drawing (60fps via requestAnimationFrame)
```

### 2. FFT (Fast Fourier Transform)
The `AnalyserNode` applies FFT to convert raw audio samples (time domain) into frequency data. We split this into:
- **Bass** → bins 0–5% (low frequencies: kick, bass guitar)
- **Mid** → bins 5–35% (vocals, guitars, synths)
- **High** → bins 35–80% (hi-hats, cymbals, air)

### 3. Beat Detection
```js
if (bass > 160 && timeSinceLastBeat > 300ms) {
  // beat detected!
  // calculate BPM from gap between beats
  // trigger particle explosion
}
```

### 4. Particle System
On every beat, particles are spawned at the canvas center with random velocity vectors. Each particle has:
- Position (x, y)
- Velocity (vx, vy) with friction (0.96)
- Lifetime that decays each frame
- Random hue for colorful effect

---

## 🎮 How to Use

1. **Open** `index.html` in Chrome, Edge, or Firefox
2. **Upload** any audio file (mp3, wav, ogg, flac)
3. **Switch** between 4 visualization modes using the top buttons
4. **Pause / Resume** using the pause button
5. **Try Mic** — click the mic button and allow microphone access

> ⚠️ Mic access requires browser permission. Works best in Chrome.

---

## 🌐 Deployment

### GitHub Pages (Free Hosting)

1. Push this project to a GitHub repository
2. Go to **Settings → Pages**
3. Set source to `main` branch, `/ (root)` folder
4. Click **Save**
5. Your site will be live at https://github.com/Kunal-285/music-visualizer.git

---

## 📖 Concepts Learned

| Concept | Where Used |
|---------|-----------|
| Web Audio API | Audio decoding, FFT analysis, microphone input |
| Canvas 2D API | All visual rendering (shapes, gradients, arcs) |
| requestAnimationFrame | 60fps animation loop |
| Fast Fourier Transform | Splitting audio into frequency bands |
| Beat Detection Algorithm | Threshold + time-gap pattern matching |
| Particle Systems | Physics-based explosion on every beat |
| Responsive Design | Canvas resizes with window |

---

## 🖼️ Screenshots

> Add your own screenshots to the repo and link them here.

---

## 👤 Author

**[Kunal Bairwa]**
BCA First Year — [poornima university]

- GitHub: [@Kunal-285](https://github.com/Kunal-285)

---

## 📄 License

This project is open source under the [MIT License](LICENSE).

---

## 🙏 Acknowledgements

- [MDN Web Docs — Web Audio API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API)
- [MDN Web Docs — Canvas API](https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API)
- Inspired by music visualizer projects in the creative coding community
