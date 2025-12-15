# 🎨 Real-Time 3D Particle System with Hand Gesture Control

An advanced interactive 3D particle system powered by **Three.js** and **MediaPipe Hands** that responds to real-time hand gestures captured through your webcam.

![Project Status](https://img.shields.io/badge/status-active-success.svg)
![Three.js](https://img.shields.io/badge/Three.js-v0.160.0-blue.svg)
![MediaPipe](https://img.shields.io/badge/MediaPipe-Hands-orange.svg)

## 🚀 Features

### ✨ Advanced Particle System
- **50,000 GPU-accelerated particles** with custom GLSL shaders
- **5 Dynamic Templates**: Spheres, Hearts, Saturn, Flowers, and Stars
- **Real-time particle physics** with velocity, lifespan, and orbital motion
- **SDF-based rendering** (Signed Distance Functions) for crisp, mathematical shapes
- **Additive blending** for stunning visual effects

### ✋ Hand Gesture Controls
- **Real-time hand tracking** using MediaPipe Hands
- **5 Gesture types detected**:
  - ✊ **Closed Fist**: Expand particles (2.5x size)
  - 🖐️ **Open Palm**: Dynamic color shifting
  - ✌️ **Peace Sign**: Switch to Heart particles
  - 🤟 **Three Fingers**: Switch to Saturn particles
  - 🖖 **Four Fingers**: Switch to Flower particles

### 🎯 Interactive Features
- **Hand position influence** on particle movement
- **Repulsion/attraction fields** around hand
- **Smooth transitions** between particle templates
- **Live video preview** with hand landmark visualization
- **Real-time FPS counter** and particle statistics

### 🎨 Premium UI/UX
- **Glassmorphism design** with backdrop blur effects
- **Gradient accents** and smooth animations
- **Status indicators** for camera and hand detection
- **Responsive layout** that adapts to screen size
- **Micro-interactions** on hover effects

## 📁 Project Structure

```
3D/
├── index.html          # Main HTML file with UI overlay
├── style.css           # Premium CSS with glassmorphism
├── main.js             # Three.js scene and particle system
├── handTracking.js     # MediaPipe hand tracking integration
├── shaders.js          # Custom GLSL vertex and fragment shaders
├── package.json        # Dependencies and scripts
└── README.md           # This file
```

## 🛠️ Technology Stack

- **Three.js** (v0.160.0) - 3D rendering and scene management
- **MediaPipe Hands** (v0.4) - Real-time hand tracking
- **Vite** (v5.0) - Fast development server and build tool
- **GLSL** - Custom GPU shaders for particle effects
- **WebGL** - Hardware-accelerated graphics

## 📦 Installation

1. **Clone or navigate to the project directory**:
   ```bash
   cd "c:\Users\Mohd Umar Siddiqui\Desktop\3D"
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Start the development server**:
   ```bash
   npm run dev
   ```

4. **Open in browser**:
   ```
   http://localhost:5173/
   ```

## 🎮 How to Use

1. **Allow camera access** when prompted by your browser
2. **Position your hand** in front of the webcam (visible in the preview)
3. **Make gestures** to control the particle system:
   - Start with an **open palm** to see color changes
   - Make a **fist** to expand particles dramatically
   - Show **2, 3, or 4 fingers** to switch particle templates
4. **Move your hand** around to influence particle positions

## 🔧 Technical Implementation

### GPU-Based Particle System

The particle system uses custom GLSL shaders for maximum performance:

**Vertex Shader**:
- Updates particle positions based on velocity and time
- Applies hand influence for attraction/repulsion
- Calculates perspective-correct point sizes
- Manages particle lifespan and fading

**Fragment Shader**:
- Implements SDF (Signed Distance Functions) for shapes
- Supports 5 templates: spheres, hearts, Saturn, flowers, stars
- Applies dynamic color shifting based on gestures
- Adds visual effects: glow, shimmer, twinkle

### Hand Tracking Pipeline

1. **Video Capture**: Webcam stream via MediaPipe Camera
2. **Hand Detection**: MediaPipe Hands model (21 landmarks)
3. **Gesture Recognition**: Finger counting algorithm
4. **Coordinate Mapping**: Screen space → Three.js world space
5. **Data Bridge**: Real-time uniform updates to GPU

### Performance Optimizations

- **GPU computation** for all particle updates
- **Additive blending** with transparent depth write disabled
- **Pixel ratio capping** to prevent excessive GPU load
- **Efficient attribute updates** (only when needed)
- **Smooth interpolation** using `THREE.MathUtils.lerp()`

## 🎨 Particle Templates

| Template | ID | Gesture | Description |
|----------|----|---------| ------------|
| Spheres | 0 | Default | Circular particles with glow effect |
| Hearts | 1 | ✌️ Peace | Mathematical heart shape with shimmer |
| Saturn | 2 | 🤟 Three | Planet with ring system |
| Flowers | 3 | 🖖 Four | 6-petal flower with rotation |
| Stars | 4 | - | 5-point star with twinkle |

## 📊 System Requirements

- **Browser**: Modern browser with WebGL 2.0 support
  - Chrome 94+
  - Firefox 93+
  - Edge 94+
  - Safari 15+
- **Camera**: Webcam or built-in camera
- **GPU**: Dedicated GPU recommended for 60 FPS
- **RAM**: 4GB minimum, 8GB recommended

## 🐛 Troubleshooting

### Camera not working
- Ensure camera permissions are granted in browser settings
- Check if other applications are using the camera
- Try refreshing the page

### Low FPS
- Reduce particle count in `main.js` (line 12)
- Close other GPU-intensive applications
- Lower browser zoom level to 100%

### Hand not detected
- Improve lighting conditions
- Position hand clearly in frame
- Check hand tracking preview for feedback

## 🚀 Future Enhancements

- [ ] Additional particle templates (fireworks, spirals, DNA helix)
- [ ] Multi-hand support (2 hands controlling different systems)
- [ ] Audio reactivity (particle movement to music)
- [ ] Recording and playback of gesture sequences
- [ ] VR/AR integration with WebXR
- [ ] Particle collision physics
- [ ] Custom particle textures upload

## 📝 Code Highlights

### Custom Heart Shape SDF
```glsl
float sdHeart(vec2 p) {
    p.x = abs(p.x);
    if (p.y + p.x > 1.0) {
        return sqrt(dot(p - vec2(0.25, 0.75), p - vec2(0.25, 0.75))) - sqrt(2.0) / 4.0;
    }
    return sqrt(min(dot(p - vec2(0.5, 1.0), p - vec2(0.5, 1.0)),
                   dot(p - vec2(0.0, 0.1), p - vec2(0.0, 0.1)))) * sign(p.y - p.x * p.x - 0.5);
}
```

### Gesture Detection Algorithm
```javascript
detectGesture(landmarks) {
    const fingerTips = [8, 12, 16, 20];
    const fingerBases = [6, 10, 14, 18];
    let extendedFingers = 0;
    
    // Count extended fingers
    for (let i = 0; i < fingerTips.length; i++) {
        if (landmarks[fingerTips[i]].y < landmarks[fingerBases[i]].y - 0.03) {
            extendedFingers++;
        }
    }
    // Map to gesture...
}
```

## 🎓 Learning Resources

- [Three.js Documentation](https://threejs.org/docs/)
- [MediaPipe Hands](https://google.github.io/mediapipe/solutions/hands)
- [GLSL Shader Reference](https://www.khronos.org/opengl/wiki/Core_Language_(GLSL))
- [Signed Distance Functions](https://iquilezles.org/articles/distfunctions2d/)

## 📄 License

This project is open source and available for educational purposes.

## 👨‍💻 Author

Created by **Mohd Umar Siddiqui**

---

## 🎉 Enjoy!

Make cool gestures and watch the particles dance! 🎨✨

**Current Status**: ✅ Running on http://localhost:5173/
