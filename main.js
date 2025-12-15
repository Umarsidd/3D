import * as THREE from 'three';
import { vertexShader, fragmentShader } from './shaders.js';
import { HandTracker } from './handTracking.js';

class ParticleSystem {
    constructor() {
        // Scene setup
        this.scene = new THREE.Scene();
        this.camera = new THREE.PerspectiveCamera(
            75,
            window.innerWidth / window.innerHeight,
            0.1,
            1000
        );
        this.renderer = new THREE.WebGLRenderer({
            canvas: document.getElementById('canvas3d'),
            alpha: true,
            antialias: true
        });

        // Particle system
        this.particleCount = 10000;  // Reduced for better performance
        this.particles = null;
        this.particleMaterial = null;

        // Uniforms for shader
        this.uniforms = {
            u_time: { value: 0.0 },
            u_expansionFactor: { value: 1.0 },
            u_handPosition: { value: new THREE.Vector3(0, 0, 0) },
            u_handInfluence: { value: 0.0 },
            u_colorShift: { value: new THREE.Vector3(0, 0, 0) }
        };

        // Hand tracking
        this.handTracker = new HandTracker();
        this.currentTemplate = 0;

        // Stats
        this.lastTime = 0;
        this.frameCount = 0;
        this.fps = 0;

        // UI elements
        this.ui = {
            cameraStatus: document.getElementById('cameraStatus'),
            handStatus: document.getElementById('handStatus'),
            particleCount: document.getElementById('particleCount'),
            fpsCounter: document.getElementById('fpsCounter'),
            currentTemplate: document.getElementById('currentTemplate')
        };

        this.init();
    }

    async init() {
        // Renderer setup
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.setClearColor(0x000000, 0);

        // Camera position
        this.camera.position.z = 15;

        // Create starfield background
        this.createStarfield();

        // Create particle system
        this.createParticleSystem();

        // Initialize hand tracking
        const videoElement = document.getElementById('videoElement');
        const handCanvas = document.getElementById('handCanvas');

        const initialized = await this.handTracker.initialize(videoElement, handCanvas);

        if (initialized) {
            this.updateStatus('cameraStatus', 'Camera: Active', true);
        } else {
            this.updateStatus('cameraStatus', 'Camera: Failed', false);
        }

        // Listen to hand data
        this.handTracker.onHandData((handData) => {
            this.handleHandData(handData);
        });

        // Event listeners
        window.addEventListener('resize', () => this.onWindowResize());

        // Update UI
        this.ui.particleCount.textContent = this.particleCount.toLocaleString();

        // Start animation
        this.animate();
    }

    createStarfield() {
        const starGeometry = new THREE.BufferGeometry();
        const starCount = 5000;
        const positions = new Float32Array(starCount * 3);

        for (let i = 0; i < starCount * 3; i += 3) {
            positions[i] = (Math.random() - 0.5) * 200;
            positions[i + 1] = (Math.random() - 0.5) * 200;
            positions[i + 2] = (Math.random() - 0.5) * 200;
        }

        starGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

        const starMaterial = new THREE.PointsMaterial({
            color: 0xffffff,
            size: 0.5,
            transparent: true,
            opacity: 0.8
        });

        const stars = new THREE.Points(starGeometry, starMaterial);
        this.scene.add(stars);
    }

    createParticleSystem() {
        const geometry = new THREE.BufferGeometry();

        const positions = new Float32Array(this.particleCount * 3);
        const velocities = new Float32Array(this.particleCount * 3);
        const lifespans = new Float32Array(this.particleCount);
        const sizes = new Float32Array(this.particleCount);
        const templateIDs = new Float32Array(this.particleCount);

        for (let i = 0; i < this.particleCount; i++) {
            const i3 = i * 3;

            // Random position in sphere
            const radius = 5 + Math.random() * 3;
            const theta = Math.random() * Math.PI * 2;
            const phi = Math.acos(2 * Math.random() - 1);

            positions[i3] = radius * Math.sin(phi) * Math.cos(theta);
            positions[i3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
            positions[i3 + 2] = radius * Math.cos(phi);

            // Random velocity
            velocities[i3] = (Math.random() - 0.5) * 0.5;
            velocities[i3 + 1] = (Math.random() - 0.5) * 0.5;
            velocities[i3 + 2] = (Math.random() - 0.5) * 0.5;

            // Random lifespan
            lifespans[i] = Math.random();

            // Random size
            sizes[i] = 10 + Math.random() * 20;

            // Template ID (default: 0)
            templateIDs[i] = this.currentTemplate;
        }

        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geometry.setAttribute('a_velocity', new THREE.BufferAttribute(velocities, 3));
        geometry.setAttribute('a_lifespan', new THREE.BufferAttribute(lifespans, 1));
        geometry.setAttribute('a_size', new THREE.BufferAttribute(sizes, 1));
        geometry.setAttribute('a_templateID', new THREE.BufferAttribute(templateIDs, 1));

        // Create shader material
        this.particleMaterial = new THREE.ShaderMaterial({
            uniforms: this.uniforms,
            vertexShader: vertexShader,
            fragmentShader: fragmentShader,
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending
        });

        this.particles = new THREE.Points(geometry, this.particleMaterial);
        this.scene.add(this.particles);
    }

    handleHandData(handData) {
        if (handData.detected) {
            this.updateStatus('handStatus', `Hand: ${handData.gesture}`, true);

            // Update hand position uniform
            this.uniforms.u_handPosition.value.set(
                handData.position.x,
                handData.position.y,
                handData.position.z
            );

            // Handle gestures
            switch (handData.gesture) {
                case 'fist':
                    this.uniforms.u_expansionFactor.value = THREE.MathUtils.lerp(
                        this.uniforms.u_expansionFactor.value,
                        2.5,
                        0.1
                    );
                    this.uniforms.u_handInfluence.value = 1.0;
                    break;

                case 'open_palm':
                    this.uniforms.u_expansionFactor.value = THREE.MathUtils.lerp(
                        this.uniforms.u_expansionFactor.value,
                        1.0,
                        0.1
                    );
                    // Change color
                    this.uniforms.u_colorShift.value.set(
                        Math.sin(Date.now() * 0.001) * 0.5,
                        Math.cos(Date.now() * 0.001) * 0.5,
                        Math.sin(Date.now() * 0.002) * 0.5
                    );
                    this.uniforms.u_handInfluence.value = 0.5;
                    break;

                case 'peace':
                    this.changeTemplate(1, 'Hearts');
                    break;

                case 'three':
                    this.changeTemplate(2, 'Saturn');
                    break;

                case 'four':
                    this.changeTemplate(3, 'Flowers');
                    break;

                default:
                    this.uniforms.u_handInfluence.value = 0.0;
            }
        } else {
            this.updateStatus('handStatus', 'Hand: Not Detected', false);
            this.uniforms.u_handInfluence.value = 0.0;
            this.uniforms.u_expansionFactor.value = THREE.MathUtils.lerp(
                this.uniforms.u_expansionFactor.value,
                1.0,
                0.1
            );
        }
    }

    changeTemplate(templateID, templateName) {
        if (this.currentTemplate !== templateID) {
            this.currentTemplate = templateID;

            // Update particles gradually
            const templateIDs = this.particles.geometry.attributes.a_templateID.array;
            for (let i = 0; i < this.particleCount; i++) {
                if (Math.random() < 0.1) { // Change 10% of particles per frame
                    templateIDs[i] = templateID;
                }
            }
            this.particles.geometry.attributes.a_templateID.needsUpdate = true;

            // Update UI
            this.ui.currentTemplate.textContent = templateName;
        }
    }

    updateStatus(elementId, text, isActive) {
        const element = this.ui[elementId];
        const dot = element.querySelector('.dot');
        const span = element.querySelector('span:last-child');

        span.textContent = text;

        if (isActive) {
            dot.classList.remove('inactive');
        } else {
            dot.classList.add('inactive');
        }
    }

    animate() {
        requestAnimationFrame(() => this.animate());

        const currentTime = performance.now();
        const deltaTime = currentTime - this.lastTime;

        // Update FPS
        this.frameCount++;
        if (deltaTime >= 1000) {
            this.fps = Math.round(this.frameCount / (deltaTime / 1000));
            this.ui.fpsCounter.textContent = this.fps;
            this.frameCount = 0;
            this.lastTime = currentTime;
        }

        // Update uniforms
        this.uniforms.u_time.value = currentTime * 0.001;

        // Rotate particle system slowly
        this.particles.rotation.y += 0.001;

        // Update lifespan (fade in/out effect)
        const lifespans = this.particles.geometry.attributes.a_lifespan.array;
        for (let i = 0; i < this.particleCount; i++) {
            lifespans[i] += (Math.random() - 0.5) * 0.01;
            lifespans[i] = Math.max(0.3, Math.min(1.0, lifespans[i]));
        }
        this.particles.geometry.attributes.a_lifespan.needsUpdate = true;

        // Render
        this.renderer.render(this.scene, this.camera);
    }

    onWindowResize() {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
    }
}

// Initialize the application
const app = new ParticleSystem();
