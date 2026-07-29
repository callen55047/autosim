import * as THREE from 'three';
import { Player } from './Player.js';
import { PhysicsWorld } from './PhysicsWorld.js';
import { Level } from './Level.js';
import { DayNightCycle } from './DayNightCycle.js';

export class Game {
  constructor(container) {
    this.container = container;
    this.scene = new THREE.Scene();
    this.camera = null;
    this.renderer = null;
    this.physicsWorld = new PhysicsWorld();
    this.player = null;
    this.level = null;
    this.dayNightCycle = null;
    this.ambientLight = null;
    this.updateCallbacks = [];
    
    // Camera follow settings
    this.cameraTarget = new THREE.Vector3(0, 0, 0);
    this.cameraPosition = new THREE.Vector3(15, 20, 15);
    this.cameraFollowSpeed = 0.08; // How fast camera catches up (lower = more lag, smoother)
    this.cameraOffset = new THREE.Vector3(15, 20, 15); // Offset from player (x, height, z)
    
    // Game state
    this.gameState = {
      playerHealth: 100,
      playerMaxHealth: 100,
      fps: 0,
      inVehicle: false,
      canEnterVehicle: false
    };
    
    // Vehicle state
    this.currentVehicle = null;
    this.keysWasPressed = {}; // Track previous key states for one-time events

    // FPS tracking
    this.lastTime = performance.now();
    this.fpsUpdateTime = 0;
    this.currentFPS = 0;
    this.fpsSamples = [];
    this.fpsSampleCount = 30; // Average over 30 frames

    // Audio
    this.backgroundMusic = null;
    this.musicVolume = 0.5; // Default volume (0-1)

    this.init();
  }

  init() {
    // Set scene background color (sky blue)
    this.scene.background = new THREE.Color(0x87ceeb);

    // Create renderer
    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(window.devicePixelRatio);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    
    // Ensure canvas is visible
    this.renderer.domElement.style.position = 'absolute';
    this.renderer.domElement.style.top = '0';
    this.renderer.domElement.style.left = '0';
    this.renderer.domElement.style.zIndex = '1';
    this.renderer.domElement.style.display = 'block';
    
    this.container.appendChild(this.renderer.domElement);
    console.log('Renderer canvas added to DOM');

    // Create camera (3D angled view looking down)
    const aspect = window.innerWidth / window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(
      60,           // field of view
      aspect,       // aspect ratio
      0.1,          // near
      1000          // far
    );
    // Initialize camera position
    this.camera.position.copy(this.cameraPosition);
    this.camera.lookAt(this.cameraTarget);
    this.camera.updateProjectionMatrix();

    // Add ambient lighting (increased for better visibility)
    this.ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    this.scene.add(this.ambientLight);

    // Create player
    this.player = new Player(this.scene, this.physicsWorld);
    console.log('Player created, scene children:', this.scene.children.length);
    
    // Create level with physics boxes
    console.log('Creating level...');
    this.level = new Level(this.scene, this.physicsWorld);
    console.log('Level created, scene children:', this.scene.children.length);
    
    // Test render to verify scene is working
    console.log('Performing test render...');
    this.render();
    console.log('Test render complete');
    
    // Create day/night cycle
    const sun = this.level.getSun();
    this.dayNightCycle = new DayNightCycle(
      this.scene,
      sun.light,
      sun.mesh,
      sun.glow,
      this.ambientLight
    );
    console.log('Day/night cycle initialized');

    // Handle window resize
    window.addEventListener('resize', () => this.onWindowResize());

    // Handle input
    this.setupInput();
    
    // Setup background music
    this.setupAudio();
    
    // Test render to verify everything works
    this.render();
    console.log('Initial render complete');
  }

  setupAudio() {
    // Create audio element for background music
    this.backgroundMusic = new Audio('/music/main_gameplay_loop1.mp3');
    this.backgroundMusic.loop = true;
    this.backgroundMusic.volume = this.musicVolume;
    
    // Audio requires user interaction to play (browser autoplay policy)
    // We'll start music on first user interaction
    const startMusic = () => {
      if (this.backgroundMusic) {
        this.backgroundMusic.play().then(() => {
          console.log('Background music started');
        }).catch(err => {
          console.warn('Could not play background music:', err);
        });
      }
      // Remove listeners after first interaction
      window.removeEventListener('click', startMusic);
      window.removeEventListener('keydown', startMusic);
    };
    
    window.addEventListener('click', startMusic);
    window.addEventListener('keydown', startMusic);
    
    console.log('Audio system initialized');
  }

  setMusicVolume(volume) {
    this.musicVolume = Math.max(0, Math.min(1, volume));
    if (this.backgroundMusic) {
      this.backgroundMusic.volume = this.musicVolume;
    }
  }

  toggleMusic() {
    if (this.backgroundMusic) {
      if (this.backgroundMusic.paused) {
        this.backgroundMusic.play();
      } else {
        this.backgroundMusic.pause();
      }
    }
  }

  setupInput() {
    this.keys = {};
    this.mousePosition = new THREE.Vector2(0, 0);

    window.addEventListener('keydown', (e) => {
      const key = e.key.toLowerCase();
      // Handle spacebar specifically
      if (e.code === 'Space') {
        e.preventDefault(); // Prevent page scrolling
        this.keys[' '] = true;
      } else {
        this.keys[key] = true;
      }
    });

    window.addEventListener('keyup', (e) => {
      const key = e.key.toLowerCase();
      // Handle spacebar specifically
      if (e.code === 'Space') {
        this.keys[' '] = false;
      } else {
        this.keys[key] = false;
      }
    });

    window.addEventListener('mousemove', (e) => {
      // Convert mouse position to normalized device coordinates
      const rect = this.renderer.domElement.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      
      // Convert to world space for perspective camera (project mouse to ground plane)
      const mouseVector = new THREE.Vector3(x, y, 0.5);
      mouseVector.unproject(this.camera);
      
      // Calculate intersection with ground plane (y = 0)
      const dir = new THREE.Vector3().subVectors(mouseVector, this.camera.position).normalize();
      if (dir.y !== 0) {
        const distance = -this.camera.position.y / dir.y;
        const point = this.camera.position.clone().add(dir.multiplyScalar(distance));
        this.mousePosition.x = point.x;
        this.mousePosition.y = point.z;
      }
    });
  }

  updateCameraFollow(deltaTime) {
    let targetPos;
    
    // Check if we're in a vehicle or following player
    if (this.gameState.inVehicle && this.currentVehicle && this.currentVehicle.body) {
      // Follow vehicle
      targetPos = new THREE.Vector3(
        this.currentVehicle.body.position.x,
        this.currentVehicle.body.position.y,
        this.currentVehicle.body.position.z
      );
    } else if (this.player && this.player.body) {
      // Follow player
      targetPos = new THREE.Vector3(
        this.player.body.position.x,
        0,
        this.player.body.position.z
      );
    } else {
      return; // No valid target to follow
    }
    
    // Calculate target camera position (offset from target)
    const targetPosition = new THREE.Vector3();
    targetPosition.copy(targetPos);
    targetPosition.add(this.cameraOffset);
    
    // Smoothly interpolate camera position (lag effect)
    this.cameraPosition.lerp(targetPosition, this.cameraFollowSpeed);
    
    // Update camera position
    this.camera.position.copy(this.cameraPosition);
    
    // Calculate target look-at position (slightly ahead of target for smoother feel)
    const lookAtTarget = new THREE.Vector3();
    lookAtTarget.copy(targetPos);
    lookAtTarget.y += 1; // Look slightly above ground/vehicle
    
    // Smoothly interpolate look-at target
    this.cameraTarget.lerp(lookAtTarget, this.cameraFollowSpeed);
    
    // Make camera look at target
    this.camera.lookAt(this.cameraTarget);
  }

  onWindowResize() {
    const aspect = window.innerWidth / window.innerHeight;
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }

  update(deltaTime) {
    // Update day/night cycle
    this.dayNightCycle.update(deltaTime);
    
    // Update physics
    this.physicsWorld.update(deltaTime);

    // Get camera direction projected onto horizontal plane (XZ plane)
    const cameraForward = new THREE.Vector3();
    this.camera.getWorldDirection(cameraForward);
    
    // Project camera forward onto horizontal plane (y = 0)
    cameraForward.y = 0;
    cameraForward.normalize();
    
    // Get camera right direction (perpendicular to forward on horizontal plane)
    const cameraRight = new THREE.Vector3();
    cameraRight.crossVectors(cameraForward, new THREE.Vector3(0, 1, 0)).normalize();
    
    // Check for vehicle entry/exit (E key)
    const vehicle = this.level.getVehicle();
    if (vehicle) {
      const playerPosition = this.player.body.position;
      const canEnter = vehicle.canInteract(playerPosition);
      this.gameState.canEnterVehicle = canEnter;
      
      // Handle vehicle entry/exit
      if (this.keys['e'] === true && !this.keysWasPressed['e']) {
        if (this.gameState.inVehicle) {
          // Exit vehicle
          vehicle.exit(this.player);
          this.gameState.inVehicle = false;
          this.currentVehicle = null;
        } else if (canEnter) {
          // Enter vehicle
          if (vehicle.enter(this.player)) {
            this.gameState.inVehicle = true;
            this.currentVehicle = vehicle;
          }
        }
      }
      
      // Track key press state for E key
      if (!this.keysWasPressed) {
        this.keysWasPressed = {};
      }
      this.keysWasPressed['e'] = this.keys['e'] === true;
    }
    
    // Get input direction in camera space
    const inputDirection = new THREE.Vector3(0, 0, 0);
    if (this.keys['w']) inputDirection.z -= 1; // Forward in camera space
    if (this.keys['s']) inputDirection.z += 1; // Backward in camera space
    if (this.keys['a']) inputDirection.x -= 1; // Left in camera space
    if (this.keys['d']) inputDirection.x += 1; // Right in camera space
    inputDirection.normalize();
    
    if (this.gameState.inVehicle && this.currentVehicle) {
      // Vehicle controls - transform input direction to world space relative to camera (like player)
      const moveDirection = new THREE.Vector3();
      moveDirection.addScaledVector(cameraForward, -inputDirection.z); // Forward/backward
      moveDirection.addScaledVector(cameraRight, inputDirection.x);    // Left/right
      moveDirection.y = 0; // Ensure movement is on horizontal plane
      moveDirection.normalize();
      
      // Update vehicle with camera-relative movement
      this.currentVehicle.update(deltaTime, moveDirection, this.camera);
      
      // Update camera to follow vehicle
      this.updateCameraFollow(deltaTime);
    } else {
      // Player controls - transform input direction to world space relative to camera
      const moveDirection = new THREE.Vector3();
      moveDirection.addScaledVector(cameraForward, -inputDirection.z); // Forward/backward
      moveDirection.addScaledVector(cameraRight, inputDirection.x);    // Left/right
      moveDirection.y = 0; // Ensure movement is on horizontal plane
      moveDirection.normalize();

      // Check for jump input (spacebar)
      const shouldJump = this.keys[' '] === true;
      
      this.player.update(deltaTime, moveDirection, this.mousePosition, shouldJump);
      
      // Update camera to follow player
      this.updateCameraFollow(deltaTime);
    }

    // Update level (sync physics boxes)
    this.level.update();

    // Update game state
    this.gameState.playerHealth = this.player.health;
    this.gameState.playerMaxHealth = this.player.maxHealth;
    this.gameState.fps = this.currentFPS;

    // Call update callbacks
    this.updateCallbacks.forEach(callback => callback(this.gameState));
  }

  render() {
    this.renderer.render(this.scene, this.camera);
  }

  animate() {
    requestAnimationFrame(() => this.animate());
    
    // Calculate actual deltaTime and FPS
    const currentTime = performance.now();
    const deltaTime = (currentTime - this.lastTime) / 1000; // Convert to seconds
    this.lastTime = currentTime;
    
    // Clamp deltaTime to prevent large jumps
    const clampedDeltaTime = Math.min(deltaTime, 0.1);
    
    // Calculate FPS
    const fps = 1 / clampedDeltaTime;
    
    // Add to rolling average
    this.fpsSamples.push(fps);
    if (this.fpsSamples.length > this.fpsSampleCount) {
      this.fpsSamples.shift(); // Remove oldest sample
    }
    
    // Calculate average FPS
    const avgFPS = this.fpsSamples.reduce((a, b) => a + b, 0) / this.fpsSamples.length;
    this.currentFPS = avgFPS;
    
    this.update(clampedDeltaTime);
    this.render();
  }

  start() {
    this.animate();
  }

  onUpdate(callback) {
    this.updateCallbacks.push(callback);
  }
}

