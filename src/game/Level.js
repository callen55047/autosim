import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { Vehicle } from './Vehicle.js';

export class Level {
  constructor(scene, physicsWorld) {
    this.scene = scene;
    this.physicsWorld = physicsWorld;
    this.boxes = [];
    this.sunMesh = null;
    this.sunLight = null;
    this.vehicle = null;
    this.directionalPlatforms = [];

    this.createGround();
    this.createSun();
    this.createTrainingGround();
    this.createDirectionalPlatforms();
    this.createVehicle();
    // this.createBoxes(); // Disabled for training ground
  }

  createGround() {
    try {
      console.log('Creating flat ground...');
      
      // Large flat ground parameters
      const groundSize = 500; // Much larger ground
      
      // Create flat ground plane
      const groundGeometry = new THREE.PlaneGeometry(groundSize, groundSize);
      const groundMaterial = new THREE.MeshStandardMaterial({ 
        color: 0xb0b0b0, // Soft grey color
        roughness: 0.8,
        metalness: 0.1
      });
      
      const ground = new THREE.Mesh(groundGeometry, groundMaterial);
      ground.rotation.x = -Math.PI / 2; // Rotate to be horizontal
      ground.position.y = 0;
      ground.receiveShadow = true; // Ground receives shadows from sun and moon
      ground.castShadow = false; // Ground doesn't cast shadows
      this.scene.add(ground);
      
      // Create physics plane for ground
      const groundShape = new CANNON.Plane();
      const groundBody = new CANNON.Body({ mass: 0 });
      groundBody.addShape(groundShape);
      groundBody.quaternion.setFromAxisAngle(new CANNON.Vec3(1, 0, 0), -Math.PI / 2);
      groundBody.position.set(0, 0, 0);
      
      // Ground physics material - no bouncing
      const groundPhysicsMaterial = new CANNON.Material('ground');
      groundPhysicsMaterial.friction = 0.3;
      groundPhysicsMaterial.restitution = 0; // No bouncing
      groundBody.material = groundPhysicsMaterial;
      
      this.physicsWorld.addBody(groundBody);
      
      console.log('Flat ground created:', groundSize, 'x', groundSize);
    } catch (error) {
      console.error('Error creating ground:', error);
      console.error('Error stack:', error.stack);
      // Fallback to simple flat ground
      const groundGeometry = new THREE.PlaneGeometry(200, 200);
      const groundMaterial = new THREE.MeshStandardMaterial({ 
        color: 0xb0b0b0,
        roughness: 0.8
      });
      const ground = new THREE.Mesh(groundGeometry, groundMaterial);
      ground.rotation.x = -Math.PI / 2;
      ground.position.y = 0;
      ground.receiveShadow = true;
      this.scene.add(ground);
      
      // Add flat physics plane
      const groundShape = new CANNON.Plane();
      const groundBody = new CANNON.Body({ mass: 0 });
      groundBody.addShape(groundShape);
      groundBody.quaternion.setFromAxisAngle(new CANNON.Vec3(1, 0, 0), -Math.PI / 2);
      this.physicsWorld.addBody(groundBody);
      console.log('Using fallback flat ground');
    }
  }

  createGrassTexture() {
    // Create canvas for grass texture
    const canvas = document.createElement('canvas');
    const size = 256;
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    
    // Base grass color (green)
    ctx.fillStyle = '#6b8e23';
    ctx.fillRect(0, 0, size, size);
    
    // Add grass blade patterns (reduced for performance)
    const bladeCount = 1000;
    for (let i = 0; i < bladeCount; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const bladeWidth = 1 + Math.random() * 2;
      const bladeHeight = 3 + Math.random() * 8;
      const angle = (Math.random() - 0.5) * 0.3; // Slight angle variation
      
      // Grass blade color variation
      const greenVariation = Math.random() * 30;
      const r = Math.min(255, 107 + greenVariation);
      const g = Math.min(255, 142 + greenVariation);
      const b = Math.min(255, 35 + greenVariation * 0.5);
      
      ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.fillRect(-bladeWidth / 2, 0, bladeWidth, bladeHeight);
      ctx.restore();
    }
    
    // Add darker patches (dirt/soil showing through)
    const patchCount = 50;
    for (let i = 0; i < patchCount; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const radius = 2 + Math.random() * 5;
      
      const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
      gradient.addColorStop(0, 'rgba(139, 115, 85, 0.3)'); // Dirt brown
      gradient.addColorStop(1, 'rgba(139, 115, 85, 0)');
      
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
    }
    
    // Add lighter highlights (sunlight on grass)
    const highlightCount = 100;
    for (let i = 0; i < highlightCount; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const radius = 1 + Math.random() * 3;
      
      const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
      gradient.addColorStop(0, 'rgba(154, 205, 50, 0.4)'); // Yellow-green
      gradient.addColorStop(1, 'rgba(154, 205, 50, 0)');
      
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
    }
    
    // Add noise for texture detail
    const imageData = ctx.getImageData(0, 0, size, size);
    const data = imageData.data;
    for (let i = 0; i < data.length; i += 4) {
      const noise = (Math.random() - 0.5) * 15;
      data[i] = Math.max(0, Math.min(255, data[i] + noise));     // R
      data[i + 1] = Math.max(0, Math.min(255, data[i + 1] + noise)); // G
      data[i + 2] = Math.max(0, Math.min(255, data[i + 2] + noise)); // B
    }
    ctx.putImageData(imageData, 0, 0);
    
    // Create Three.js texture from canvas
    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.needsUpdate = true;
    
    return texture;
  }

  createSun() {
    // Create visible sun in the sky (smaller to appear further away)
    const sunGeometry = new THREE.SphereGeometry(1.5, 32, 32); // Smaller size for distance
    const sunMaterial = new THREE.MeshStandardMaterial({ 
      color: 0xffeb3b,
      emissive: 0xffeb3b,
      emissiveIntensity: 1.5,
      roughness: 0.1,
      metalness: 0.0
    });
    this.sunMesh = new THREE.Mesh(sunGeometry, sunMaterial);
    
    // Position sun much further away in the sky
    this.sunMesh.position.set(75, 125, -75); // Much further away
    this.scene.add(this.sunMesh);

    // Add sun glow effect using a larger sphere with lower opacity (smaller for distance)
    const glowGeometry = new THREE.SphereGeometry(2.0, 32, 32); // Smaller glow
    const glowMaterial = new THREE.MeshBasicMaterial({ 
      color: 0xffeb3b,
      transparent: true,
      opacity: 0.3
    });
    this.sunGlow = new THREE.Mesh(glowGeometry, glowMaterial);
    this.sunGlow.position.copy(this.sunMesh.position);
    this.scene.add(this.sunGlow);

    // Create sun directional light (warm sunlight color, but not too yellow)
    this.sunLight = new THREE.DirectionalLight(0xfff8dc, 1.0);
    this.sunLight.position.copy(this.sunMesh.position);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.width = 2048;
    this.sunLight.shadow.mapSize.height = 2048;
    // Larger shadow camera to cover the entire 500x500 ground
    this.sunLight.shadow.camera.left = -250;
    this.sunLight.shadow.camera.right = 250;
    this.sunLight.shadow.camera.top = 250;
    this.sunLight.shadow.camera.bottom = -250;
    this.sunLight.shadow.camera.near = 0.1;
    this.sunLight.shadow.camera.far = 500; // Increased to cover distant objects
    this.sunLight.shadow.bias = -0.0001;
    this.sunLight.shadow.normalBias = 0.02; // Reduce shadow acne
    this.scene.add(this.sunLight);
  }

  getSun() {
    return { mesh: this.sunMesh, light: this.sunLight, glow: this.sunGlow };
  }

  createBoxes() {
    // Create several physics boxes scattered around
    // Spawn above maximum voxel terrain height (maxHeight = 6, spawn at y = 10)
    const spawnHeight = 10;
    const boxPositions = [
      { x: -5, y: spawnHeight, z: -5 },
      { x: 5, y: spawnHeight, z: -5 },
      { x: -5, y: spawnHeight, z: 5 },
      { x: 5, y: spawnHeight, z: 5 },
      { x: 0, y: spawnHeight, z: -8 },
      { x: -8, y: spawnHeight, z: 0 },
      { x: 8, y: spawnHeight, z: 0 },
      { x: 0, y: spawnHeight, z: 8 },
      { x: -3, y: spawnHeight, z: -3 },
      { x: 3, y: spawnHeight, z: 3 }
    ];

    boxPositions.forEach((pos, index) => {
      const box = this.createBox(pos.x, pos.y, pos.z, index);
      this.boxes.push(box);
    });
  }

  createBox(x, y, z, index) {
    const size = 1;
    const colors = [0xff6b6b, 0x4ecdc4, 0x45b7d1, 0xffa07a, 0x98d8c8];
    const color = colors[index % colors.length];

    // Visual mesh
    const geometry = new THREE.BoxGeometry(size, size, size);
    const material = new THREE.MeshStandardMaterial({ color });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.scene.add(mesh);

    // Physics body
    const shape = new CANNON.Box(new CANNON.Vec3(size / 2, size / 2, size / 2));
    const body = new CANNON.Body({ mass: 1 });
    body.addShape(shape);
    body.position.set(x, y, z);
    body.material = new CANNON.Material('box');
    body.material.friction = 0.4;
    body.material.restitution = 0.3;
    this.physicsWorld.addBody(body);

    // Sync function
    const sync = () => {
      mesh.position.copy(body.position);
      mesh.quaternion.copy(body.quaternion);
    };

    return { mesh, body, sync };
  }

  createWallSegment(x, z, width, depth, height, material, rotated = false) {
    const wallGeometry = new THREE.BoxGeometry(width, height, depth);
    const wallMesh = new THREE.Mesh(wallGeometry, material);
    wallMesh.position.set(x, height / 2, z);
    wallMesh.castShadow = true;
    wallMesh.receiveShadow = true;
    this.scene.add(wallMesh);
    
    // Physics for wall
    const wallShape = new CANNON.Box(new CANNON.Vec3(width / 2, height / 2, depth / 2));
    const wallBody = new CANNON.Body({ mass: 0 });
    wallBody.addShape(wallShape);
    wallBody.position.set(x, height / 2, z);
    this.physicsWorld.addBody(wallBody);
  }

  createTrainingGround() {
    console.log('Creating training ground...');
    
    // Training ground parameters
    const wallHeight = 3;
    const wallThickness = 0.5;
    const groundSize = 500;
    const trainingAreaSize = 100; // Size of the training area
    
    // Materials
    const wallMaterial = new THREE.MeshStandardMaterial({ 
      color: 0x888888, // Grey walls
      roughness: 0.7,
      metalness: 0.1
    });
    
    const rampMaterial = new THREE.MeshStandardMaterial({ 
      color: 0x666666, // Darker grey for ramps
      roughness: 0.8,
      metalness: 0.1
    });
    
    const platformMaterial = new THREE.MeshStandardMaterial({ 
      color: 0xaaaaaa, // Light grey for platforms
      roughness: 0.7,
      metalness: 0.1
    });
    
    // Create walls around training area (with doorways)
    const doorwayWidth = 8; // Width of doorways
    
    // North wall (with doorway in center)
    const northWallLength = (trainingAreaSize - doorwayWidth) / 2;
    this.createWallSegment(-trainingAreaSize / 2 + northWallLength / 2, trainingAreaSize / 2, northWallLength, wallThickness, wallHeight, wallMaterial);
    this.createWallSegment(trainingAreaSize / 2 - northWallLength / 2, trainingAreaSize / 2, northWallLength, wallThickness, wallHeight, wallMaterial);
    
    // South wall (with doorway in center)
    this.createWallSegment(-trainingAreaSize / 2 + northWallLength / 2, -trainingAreaSize / 2, northWallLength, wallThickness, wallHeight, wallMaterial);
    this.createWallSegment(trainingAreaSize / 2 - northWallLength / 2, -trainingAreaSize / 2, northWallLength, wallThickness, wallHeight, wallMaterial);
    
    // East wall (with doorway in center)
    this.createWallSegment(trainingAreaSize / 2, -trainingAreaSize / 2 + northWallLength / 2, wallThickness, northWallLength, wallHeight, wallMaterial, true);
    this.createWallSegment(trainingAreaSize / 2, trainingAreaSize / 2 - northWallLength / 2, wallThickness, northWallLength, wallHeight, wallMaterial, true);
    
    // West wall (with doorway in center)
    this.createWallSegment(-trainingAreaSize / 2, -trainingAreaSize / 2 + northWallLength / 2, wallThickness, northWallLength, wallHeight, wallMaterial, true);
    this.createWallSegment(-trainingAreaSize / 2, trainingAreaSize / 2 - northWallLength / 2, wallThickness, northWallLength, wallHeight, wallMaterial, true);
    
    // Create ramps
    const ramps = [
      { x: -30, z: -30, length: 10, width: 4, height: 3, angle: Math.PI / 6 }, // Ramp 1
      { x: 30, z: -30, length: 10, width: 4, height: 3, angle: -Math.PI / 6 }, // Ramp 2
      { x: 0, z: 20, length: 12, width: 5, height: 4, angle: Math.PI / 8 } // Ramp 3
    ];
    
    ramps.forEach((ramp) => {
      const rampGeometry = new THREE.BoxGeometry(ramp.width, ramp.height, ramp.length);
      const rampMesh = new THREE.Mesh(rampGeometry, rampMaterial);
      rampMesh.position.set(ramp.x, ramp.height / 2, ramp.z);
      rampMesh.rotation.x = ramp.angle;
      rampMesh.castShadow = true;
      rampMesh.receiveShadow = true;
      this.scene.add(rampMesh);
      
      // Physics for ramp
      const rampShape = new CANNON.Box(new CANNON.Vec3(ramp.width / 2, ramp.height / 2, ramp.length / 2));
      const rampBody = new CANNON.Body({ mass: 0 });
      rampBody.addShape(rampShape);
      rampBody.position.set(ramp.x, ramp.height / 2, ramp.z);
      rampBody.quaternion.setFromAxisAngle(new CANNON.Vec3(1, 0, 0), ramp.angle);
      this.physicsWorld.addBody(rampBody);
    });
    
    // Create jump platforms
    const platforms = [
      { x: -20, z: 0, size: 4, height: 2 }, // Platform 1
      { x: 0, z: 0, size: 4, height: 4 }, // Platform 2 (higher)
      { x: 20, z: 0, size: 4, height: 6 }, // Platform 3 (highest)
      { x: -10, z: -20, size: 3, height: 3 }, // Platform 4
      { x: 10, z: -20, size: 3, height: 5 }, // Platform 5
      { x: 0, z: -40, size: 5, height: 2 } // Platform 6
    ];
    
    platforms.forEach((platform) => {
      const platformGeometry = new THREE.BoxGeometry(platform.size, 0.5, platform.size);
      const platformMesh = new THREE.Mesh(platformGeometry, platformMaterial);
      platformMesh.position.set(platform.x, platform.height, platform.z);
      platformMesh.castShadow = true;
      platformMesh.receiveShadow = true;
      this.scene.add(platformMesh);
      
      // Physics for platform
      const platformShape = new CANNON.Box(new CANNON.Vec3(platform.size / 2, 0.25, platform.size / 2));
      const platformBody = new CANNON.Body({ mass: 0 });
      platformBody.addShape(platformShape);
      platformBody.position.set(platform.x, platform.height, platform.z);
      this.physicsWorld.addBody(platformBody);
    });
    
    console.log('Training ground created with walls, doorways, ramps, and platforms');
  }

  createDirectionalPlatforms() {
    console.log('Creating directional platform sequence...');
    
    // Platform material - distinct color to stand out
    const platformMaterial = new THREE.MeshStandardMaterial({ 
      color: 0x4a90e2, // Blue color for directional platforms
      roughness: 0.6,
      metalness: 0.2,
      emissive: 0x1a3a5a, // Slight glow
      emissiveIntensity: 0.3
    });
    
    // Arrow material - bright yellow/orange for visibility
    const arrowMaterial = new THREE.MeshStandardMaterial({ 
      color: 0xffd700, // Gold color for arrows
      emissive: 0xffaa00,
      emissiveIntensity: 0.5
    });
    
    // Define the linear path for platforms
    // Starting position and direction
    const startX = -40;
    const startZ = -40;
    const platformSpacing = 8; // Distance between platforms
    const platformSize = 3; // Size of each platform
    const platformHeight = 1; // Height above ground
    const numPlatforms = 12; // Number of platforms in sequence
    
    // Direction vector (normalized)
    const directionX = 1; // Moving in +X direction
    const directionZ = 0.5; // Slight +Z component
    const directionLength = Math.sqrt(directionX * directionX + directionZ * directionZ);
    const normalizedX = directionX / directionLength;
    const normalizedZ = directionZ / directionLength;
    
    // Store platforms for potential future use
    this.directionalPlatforms = [];
    
    for (let i = 0; i < numPlatforms; i++) {
      // Calculate position along the path
      const offset = i * platformSpacing;
      const x = startX + offset * normalizedX;
      const z = startZ + offset * normalizedZ;
      const y = platformHeight;
      
      // Create platform mesh
      const platformGeometry = new THREE.BoxGeometry(platformSize, 0.3, platformSize);
      const platformMesh = new THREE.Mesh(platformGeometry, platformMaterial);
      platformMesh.position.set(x, y, z);
      platformMesh.castShadow = true;
      platformMesh.receiveShadow = true;
      this.scene.add(platformMesh);
      
      // Create physics body for platform
      const platformShape = new CANNON.Box(new CANNON.Vec3(platformSize / 2, 0.15, platformSize / 2));
      const platformBody = new CANNON.Body({ mass: 0 }); // Static platform
      platformBody.addShape(platformShape);
      platformBody.position.set(x, y, z);
      this.physicsWorld.addBody(platformBody);
      
      // Create arrow indicator pointing in the direction of travel
      // Calculate angle from direction vector
      const angle = Math.atan2(normalizedZ, normalizedX);
      
      // Create arrow using a cone pointing in the direction
      const arrowCone = new THREE.ConeGeometry(0.3, 1.2, 8);
      const arrowMesh = new THREE.Mesh(arrowCone, arrowMaterial);
      arrowMesh.position.set(x, y + 0.8, z);
      arrowMesh.rotation.z = -Math.PI / 2; // Rotate to point horizontally
      arrowMesh.rotation.y = angle; // Rotate to point in direction
      arrowMesh.castShadow = true;
      this.scene.add(arrowMesh);
      
      // Store platform data
      this.directionalPlatforms.push({
        mesh: platformMesh,
        body: platformBody,
        arrow: arrowMesh,
        index: i
      });
    }
    
    console.log(`Created ${numPlatforms} directional platforms in linear sequence`);
  }

  createVehicle() {
    console.log('Creating vehicle...');
    this.vehicle = new Vehicle(this.scene, this.physicsWorld, { x: 10, y: 0.5, z: 10 });
    console.log('Vehicle created');
  }

  getVehicle() {
    return this.vehicle;
  }

  update() {
    this.boxes.forEach(box => box.sync());
  }
}

