import { Hands } from '@mediapipe/hands';

export class HandTracker {
    constructor() {
        this.hands = null;
        this.videoElement = null;
        this.canvasElement = null;
        this.canvasCtx = null;

        // Hand data
        this.handData = {
            detected: false,
            position: { x: 0, y: 0, z: 0 },
            gesture: 'none',
            fingerCount: 0,
            landmarks: null,
            handedness: 'Right'
        };

        this.callbacks = [];
        this.isProcessing = false;
        this.animationFrameId = null;
    }

    async initialize(videoElement, canvasElement) {
        this.videoElement = videoElement;
        this.canvasElement = canvasElement;
        this.canvasCtx = canvasElement.getContext('2d');

        // Set canvas size
        this.canvasElement.width = 320;
        this.canvasElement.height = 240;

        try {
            console.log('🎥 Step 1: Stopping any existing camera streams...');

            // Stop any existing camera streams first
            if (this.videoElement.srcObject) {
                const tracks = this.videoElement.srcObject.getTracks();
                tracks.forEach(track => {
                    track.stop();
                    console.log('Stopped track:', track.label);
                });
                this.videoElement.srcObject = null;
            }

            console.log('🤖 Step 2: Initializing MediaPipe Hands...');

            // Initialize MediaPipe Hands with correct CDN
            this.hands = new Hands({
                locateFile: (file) => {
                    return `https://cdn.jsdelivr.net/npm/@mediapipe/hands@0.4.1646424915/${file}`;
                }
            });

            this.hands.setOptions({
                maxNumHands: 1,
                modelComplexity: 0,  // Lower complexity for better performance
                minDetectionConfidence: 0.5,
                minTrackingConfidence: 0.5,
                selfieMode: true
            });

            this.hands.onResults((results) => this.handleResults(results));

            console.log('📹 Step 3: Requesting camera access...');

            // Get list of available devices
            const devices = await navigator.mediaDevices.enumerateDevices();
            const videoDevices = devices.filter(device => device.kind === 'videoinput');

            console.log(`Found ${videoDevices.length} camera(s)`);
            videoDevices.forEach((device, i) => {
                console.log(`  ${i + 1}. ${device.label || 'Camera ' + (i + 1)}`);
            });

            // Request camera with specific constraints
            const stream = await navigator.mediaDevices.getUserMedia({
                video: {
                    width: { ideal: 640 },
                    height: { ideal: 480 },
                    facingMode: 'user',
                    frameRate: { ideal: 30 }
                },
                audio: false
            });

            console.log('✅ Camera stream obtained');
            console.log('Stream settings:', stream.getVideoTracks()[0].getSettings());

            this.videoElement.srcObject = stream;

            // Wait for video to be ready
            await new Promise((resolve, reject) => {
                this.videoElement.onloadedmetadata = () => {
                    console.log('📺 Video metadata loaded');
                    this.videoElement.play()
                        .then(() => {
                            console.log('▶️ Video playing');
                            resolve();
                        })
                        .catch(err => {
                            console.error('❌ Failed to play video:', err);
                            reject(err);
                        });
                };

                setTimeout(() => {
                    reject(new Error('Video load timeout'));
                }, 10000);
            });

            console.log('🚀 Step 4: Starting hand detection...');

            // Start processing frames
            this.startProcessing();

            console.log('✨ Hand tracking initialized successfully!');

            return true;

        } catch (error) {
            console.error('❌ Camera initialization failed:', error);
            console.error('Error type:', error.name);
            console.error('Error message:', error.message);

            // Show user-friendly error messages
            let errorMessage = '';

            switch (error.name) {
                case 'NotReadableError':
                    errorMessage = '⚠️ Camera is in use by another application.\n\n' +
                        'Please:\n' +
                        '1. Close other apps using the camera (Zoom, Teams, Discord, etc.)\n' +
                        '2. Close other browser tabs using the camera\n' +
                        '3. Refresh this page (F5)';
                    break;

                case 'NotAllowedError':
                    errorMessage = '⚠️ Camera permission denied.\n\n' +
                        'Please:\n' +
                        '1. Click the camera icon in the address bar\n' +
                        '2. Allow camera access\n' +
                        '3. Refresh this page (F5)';
                    break;

                case 'NotFoundError':
                    errorMessage = '⚠️ No camera found.\n\n' +
                        'Please:\n' +
                        '1. Connect a webcam\n' +
                        '2. Refresh this page (F5)';
                    break;

                case 'AbortError':
                    errorMessage = '⚠️ Camera access was aborted.\n\n' +
                        'Please refresh the page (F5) and try again.';
                    break;

                default:
                    errorMessage = `⚠️ Camera error: ${error.message}\n\n` +
                        'Please refresh the page (F5) and try again.';
            }

            alert(errorMessage);

            return false;
        }
    }

    startProcessing() {
        const processFrame = async () => {
            if (!this.videoElement || !this.hands) {
                return;
            }

            // Check if video is ready
            if (this.videoElement.readyState === this.videoElement.HAVE_ENOUGH_DATA) {
                if (!this.isProcessing) {
                    this.isProcessing = true;

                    try {
                        await this.hands.send({ image: this.videoElement });
                    } catch (error) {
                        console.error('Frame processing error:', error);
                    }

                    this.isProcessing = false;
                }
            }

            // Continue processing
            this.animationFrameId = requestAnimationFrame(processFrame);
        };

        processFrame();
    }

    stopProcessing() {
        if (this.animationFrameId) {
            cancelAnimationFrame(this.animationFrameId);
            this.animationFrameId = null;
        }

        // Stop camera stream
        if (this.videoElement && this.videoElement.srcObject) {
            const tracks = this.videoElement.srcObject.getTracks();
            tracks.forEach(track => track.stop());
            this.videoElement.srcObject = null;
        }
    }

    handleResults(results) {
        // Clear canvas
        this.canvasCtx.save();
        this.canvasCtx.clearRect(0, 0, this.canvasElement.width, this.canvasElement.height);

        // Draw video frame (mirrored)
        this.canvasCtx.translate(this.canvasElement.width, 0);
        this.canvasCtx.scale(-1, 1);
        this.canvasCtx.drawImage(
            results.image,
            0, 0,
            this.canvasElement.width,
            this.canvasElement.height
        );

        if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
            const landmarks = results.multiHandLandmarks[0];
            this.handData.detected = true;
            this.handData.landmarks = landmarks;
            this.handData.handedness = results.multiHandedness[0].label;

            // Calculate hand center (palm)
            const palm = landmarks[9]; // Middle of palm
            this.handData.position = {
                x: (palm.x - 0.5) * 20,  // Convert to world space
                y: -(palm.y - 0.5) * 15,
                z: -palm.z * 10
            };

            // Detect gesture
            this.detectGesture(landmarks);

            // Draw hand landmarks
            this.drawHandLandmarks(landmarks);

        } else {
            this.handData.detected = false;
        }

        this.canvasCtx.restore();

        // Notify callbacks
        this.callbacks.forEach(callback => callback(this.handData));
    }

    detectGesture(landmarks) {
        // Count extended fingers
        const fingerTips = [8, 12, 16, 20]; // Index, Middle, Ring, Pinky
        const fingerBases = [6, 10, 14, 18];
        const thumbTip = 4;
        const thumbBase = 3;

        let extendedFingers = 0;

        // Check thumb (different logic due to orientation)
        if (landmarks[thumbTip].x < landmarks[thumbBase].x - 0.05) {
            extendedFingers++;
        }

        // Check other fingers
        for (let i = 0; i < fingerTips.length; i++) {
            if (landmarks[fingerTips[i]].y < landmarks[fingerBases[i]].y - 0.03) {
                extendedFingers++;
            }
        }

        this.handData.fingerCount = extendedFingers;

        // Determine gesture
        if (extendedFingers === 0) {
            this.handData.gesture = 'fist';
        } else if (extendedFingers === 5) {
            this.handData.gesture = 'open_palm';
        } else if (extendedFingers === 2) {
            this.handData.gesture = 'peace';
        } else if (extendedFingers === 3) {
            this.handData.gesture = 'three';
        } else if (extendedFingers === 4) {
            this.handData.gesture = 'four';
        } else {
            this.handData.gesture = 'other';
        }
    }

    drawHandLandmarks(landmarks) {
        // Draw connections
        const connections = [
            [0, 1], [1, 2], [2, 3], [3, 4], // Thumb
            [0, 5], [5, 6], [6, 7], [7, 8], // Index
            [5, 9], [9, 10], [10, 11], [11, 12], // Middle
            [9, 13], [13, 14], [14, 15], [15, 16], // Ring
            [13, 17], [17, 18], [18, 19], [19, 20], // Pinky
            [0, 17] // Palm
        ];

        this.canvasCtx.strokeStyle = '#00ff88';
        this.canvasCtx.lineWidth = 2;

        connections.forEach(([start, end]) => {
            const startPoint = landmarks[start];
            const endPoint = landmarks[end];

            this.canvasCtx.beginPath();
            this.canvasCtx.moveTo(
                this.canvasElement.width - startPoint.x * this.canvasElement.width,
                startPoint.y * this.canvasElement.height
            );
            this.canvasCtx.lineTo(
                this.canvasElement.width - endPoint.x * this.canvasElement.width,
                endPoint.y * this.canvasElement.height
            );
            this.canvasCtx.stroke();
        });

        // Draw landmarks
        landmarks.forEach((landmark, index) => {
            const x = this.canvasElement.width - landmark.x * this.canvasElement.width;
            const y = landmark.y * this.canvasElement.height;

            this.canvasCtx.beginPath();
            this.canvasCtx.arc(x, y, 4, 0, 2 * Math.PI);
            this.canvasCtx.fillStyle = index === 9 ? '#ff0088' : '#00ffff';
            this.canvasCtx.fill();
        });
    }

    onHandData(callback) {
        this.callbacks.push(callback);
    }

    getHandData() {
        return this.handData;
    }
}
