import * as THREE from 'three';

export class DayNightCycle {
  constructor(scene, sunLight, sunMesh, sunGlow, ambientLight) {
    this.scene = scene;
    this.sunLight = sunLight;
    this.sunMesh = sunMesh;
    this.sunGlow = sunGlow;
    this.ambientLight = ambientLight;
    
    // Day/night cycle parameters
    // Start just as sun is rising (sunHeight ≈ -0.2, which is around timeOfDay ≈ 0.97)
    this.timeOfDay = 0.97; // 0 = midnight, 0.5 = noon, 1 = midnight (24 hour cycle)
    this.cycleSpeed = 0.005; // Half the speed (0.005 = ~200 seconds per full cycle, doubled from 0.01)
    
    // Sun orbit parameters (much further away)
    this.sunRadius = 150; // Increased from 30 to 150 for much further distance
    this.sunOrbitCenter = new THREE.Vector3(0, 0, 0);
    
    // Create moon
    this.createMoon();
    
    // Store original sun position for reference
    this.originalSunPosition = sunMesh.position.clone();
  }

  createMoon() {
    // Create moon texture
    const moonTexture = this.createMoonTexture();
    
    // Create moon mesh (smaller to appear further away)
    const moonGeometry = new THREE.SphereGeometry(1.0, 32, 32); // Smaller size
    const moonMaterial = new THREE.MeshStandardMaterial({ 
      map: moonTexture,
      emissive: 0x444444,
      emissiveIntensity: 0.3,
      roughness: 0.9,
      metalness: 0.1
    });
    this.moonMesh = new THREE.Mesh(moonGeometry, moonMaterial);
    this.moonMesh.position.set(-75, 125, 75); // Much further away
    this.moonMesh.visible = false; // Start hidden (daytime)
    this.scene.add(this.moonMesh);
    
    // Create moon glow (smaller to match smaller moon)
    const moonGlowGeometry = new THREE.SphereGeometry(1.3, 32, 32); // Smaller glow
    const moonGlowMaterial = new THREE.MeshBasicMaterial({ 
      color: 0xcccccc,
      transparent: true,
      opacity: 0.2
    });
    this.moonGlow = new THREE.Mesh(moonGlowGeometry, moonGlowMaterial);
    this.moonGlow.position.copy(this.moonMesh.position);
    this.moonGlow.visible = false;
    this.scene.add(this.moonGlow);
    
    // Create moon light (cool blue moonlight)
    this.moonLight = new THREE.DirectionalLight(0xaaccff, 0);
    this.moonLight.position.copy(this.moonMesh.position);
    this.moonLight.castShadow = true;
    this.moonLight.shadow.mapSize.width = 2048; // Increased resolution for better shadows
    this.moonLight.shadow.mapSize.height = 2048;
    // Larger shadow camera to cover the entire 500x500 ground
    this.moonLight.shadow.camera.left = -250;
    this.moonLight.shadow.camera.right = 250;
    this.moonLight.shadow.camera.top = 250;
    this.moonLight.shadow.camera.bottom = -250;
    this.moonLight.shadow.camera.near = 0.1;
    this.moonLight.shadow.camera.far = 500; // Increased to cover distant objects
    this.moonLight.shadow.bias = -0.0001;
    this.moonLight.shadow.normalBias = 0.02; // Reduce shadow acne
    this.scene.add(this.moonLight);
  }

  createMoonTexture() {
    // Create canvas for moon texture
    const canvas = document.createElement('canvas');
    const size = 512;
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    
    // Base moon color (grayish white)
    const gradient = ctx.createRadialGradient(size/2, size/2, 0, size/2, size/2, size/2);
    gradient.addColorStop(0, '#e8e8e8');
    gradient.addColorStop(0.5, '#d0d0d0');
    gradient.addColorStop(1, '#b8b8b8');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
    
    // Add crater-like patterns
    ctx.fillStyle = '#a0a0a0';
    const craterCount = 30;
    for (let i = 0; i < craterCount; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const radius = 5 + Math.random() * 25;
      const distance = Math.sqrt(Math.pow(x - size/2, 2) + Math.pow(y - size/2, 2));
      
      // Only draw craters within the moon circle
      if (distance + radius < size/2) {
        // Outer shadow (darker)
        const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
        gradient.addColorStop(0, 'rgba(160, 160, 160, 0.8)');
        gradient.addColorStop(0.5, 'rgba(140, 140, 140, 0.4)');
        gradient.addColorStop(1, 'rgba(120, 120, 120, 0)');
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();
        
        // Inner highlight (lighter)
        const highlightRadius = radius * 0.3;
        const highlightX = x - radius * 0.2;
        const highlightY = y - radius * 0.2;
        const highlightGradient = ctx.createRadialGradient(
          highlightX, highlightY, 0,
          highlightX, highlightY, highlightRadius
        );
        highlightGradient.addColorStop(0, 'rgba(240, 240, 240, 0.6)');
        highlightGradient.addColorStop(1, 'rgba(240, 240, 240, 0)');
        ctx.fillStyle = highlightGradient;
        ctx.beginPath();
        ctx.arc(highlightX, highlightY, highlightRadius, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    
    // Add surface noise for texture
    const imageData = ctx.getImageData(0, 0, size, size);
    const data = imageData.data;
    for (let i = 0; i < data.length; i += 4) {
      const x = (i / 4) % size;
      const y = Math.floor((i / 4) / size);
      const distance = Math.sqrt(Math.pow(x - size/2, 2) + Math.pow(y - size/2, 2));
      
      // Only add noise within moon circle
      if (distance < size/2) {
        const noise = (Math.random() - 0.5) * 20;
        data[i] = Math.max(0, Math.min(255, data[i] + noise));     // R
        data[i + 1] = Math.max(0, Math.min(255, data[i + 1] + noise)); // G
        data[i + 2] = Math.max(0, Math.min(255, data[i + 2] + noise)); // B
      }
    }
    ctx.putImageData(imageData, 0, 0);
    
    // Create Three.js texture from canvas
    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.needsUpdate = true;
    
    return texture;
  }

  update(deltaTime) {
    // Update time of day
    this.timeOfDay += deltaTime * this.cycleSpeed;
    if (this.timeOfDay >= 1.0) {
      this.timeOfDay -= 1.0;
    }
    
    // Calculate sun position (orbits around the scene)
    // 0 = midnight (sun below horizon), 0.5 = noon (sun at peak), 1 = midnight
    const sunAngle = this.timeOfDay * Math.PI * 2; // Full circle
    const sunHeight = Math.sin(sunAngle); // -1 to 1 (below to above horizon)
    const sunHorizontalAngle = sunAngle - Math.PI / 2; // Offset for proper orbit
    
    // Position sun in orbit (much further away)
    const sunX = Math.cos(sunHorizontalAngle) * this.sunRadius;
    const sunZ = Math.sin(sunHorizontalAngle) * this.sunRadius;
    const sunY = sunHeight * this.sunRadius + 50; // Higher offset for distant appearance
    
    this.sunMesh.position.set(sunX, sunY, sunZ);
    this.sunLight.position.copy(this.sunMesh.position);
    if (this.sunGlow) {
      this.sunGlow.position.copy(this.sunMesh.position);
    }
    
    // Position moon (opposite side of orbit)
    const moonAngle = sunAngle + Math.PI; // Opposite side
    const moonHeight = Math.sin(moonAngle);
    const moonHorizontalAngle = moonAngle - Math.PI / 2;
    
    const moonX = Math.cos(moonHorizontalAngle) * this.sunRadius;
    const moonZ = Math.sin(moonHorizontalAngle) * this.sunRadius;
    const moonY = moonHeight * this.sunRadius + 50; // Higher offset for distant appearance
    
    this.moonMesh.position.set(moonX, moonY, moonZ);
    this.moonGlow.position.copy(this.moonMesh.position);
    this.moonLight.position.copy(this.moonMesh.position);
    
    // Update lighting based on time of day
    this.updateLighting(sunHeight);
    
    // Update sky color
    this.updateSkyColor(sunHeight);
    
    // Show/hide sun and moon based on position
    this.sunMesh.visible = sunHeight > -0.3; // Visible when above horizon
    if (this.sunGlow) {
      this.sunGlow.visible = sunHeight > -0.3;
    }
    this.moonMesh.visible = moonHeight > -0.3;
    this.moonGlow.visible = moonHeight > -0.3;
  }

  updateLighting(sunHeight) {
    // Sun light intensity (0 to 1.2)
    const sunIntensity = Math.max(0, Math.min(1.2, sunHeight * 1.2 + 0.3));
    this.sunLight.intensity = sunIntensity;
    
    // Sun light color (warm during day, cooler at dawn/dusk)
    if (sunHeight > 0.3) {
      // Daytime - warm yellow
      this.sunLight.color.setHex(0xfff8dc);
    } else if (sunHeight > 0) {
      // Dawn/dusk - orange/red
      const t = sunHeight / 0.3;
      this.sunLight.color.lerpColors(
        new THREE.Color(0xff6b35), // Orange
        new THREE.Color(0xfff8dc),  // Warm white
        t
      );
    } else {
      // Night - very dim
      this.sunLight.color.setHex(0x444444);
    }
    
    // Moon light intensity (stronger when sun is down)
    // When sun is below horizon (sunHeight < 0), moonlight should be stronger
    let moonIntensity = 0;
    if (sunHeight < 0) {
      // Sun is below horizon - moonlight should be active
      // More negative sunHeight = stronger moonlight
      moonIntensity = Math.max(0.2, Math.min(0.6, -sunHeight * 0.5 + 0.3));
    } else if (sunHeight < 0.2) {
      // Twilight - transition between sun and moon
      const t = sunHeight / 0.2;
      moonIntensity = Math.max(0, 0.3 * (1 - t));
    }
    this.moonLight.intensity = moonIntensity;
    
    // Update moon light color (cooler blue at night)
    if (sunHeight < 0) {
      this.moonLight.color.setHex(0xaaccff); // Cool blue moonlight
    } else {
      this.moonLight.color.setHex(0x8899aa); // Dimmer during twilight
    }
    
    // Ambient light (brighter during day, dimmer at night but not too dark with moonlight)
    let ambientIntensity = 0.1;
    if (sunHeight > 0.2) {
      // Daytime
      ambientIntensity = Math.max(0.3, Math.min(0.6, sunHeight * 0.5 + 0.3));
    } else if (sunHeight > 0) {
      // Dawn/dusk
      ambientIntensity = 0.2;
    } else {
      // Night - dim but not pitch black (moonlight helps)
      ambientIntensity = Math.max(0.15, 0.2 + sunHeight * 0.1);
    }
    this.ambientLight.intensity = ambientIntensity;
    
    // Ambient color (warm during day, cool at night)
    if (sunHeight > 0.2) {
      this.ambientLight.color.setHex(0xffffff);
    } else {
      const t = Math.max(0, sunHeight + 0.2) / 0.4;
      this.ambientLight.color.lerpColors(
        new THREE.Color(0x8899aa), // Cool blue
        new THREE.Color(0xffffff),  // White
        t
      );
    }
  }

  updateSkyColor(sunHeight) {
    if (sunHeight > 0.3) {
      // Daytime - bright blue
      const t = Math.min(1, (sunHeight - 0.3) / 0.4);
      this.scene.background.lerpColors(
        new THREE.Color(0x87ceeb), // Sky blue
        new THREE.Color(0x87ceeb), // Sky blue
        t
      );
    } else if (sunHeight > 0) {
      // Dawn/dusk - orange/purple
      const t = sunHeight / 0.3;
      this.scene.background.lerpColors(
        new THREE.Color(0xff6b35), // Orange
        new THREE.Color(0x87ceeb),  // Sky blue
        t
      );
    } else if (sunHeight > -0.2) {
      // Twilight - dark blue/purple
      const t = (sunHeight + 0.2) / 0.2;
      this.scene.background.lerpColors(
        new THREE.Color(0x1a1a2e), // Dark blue
        new THREE.Color(0xff6b35),  // Orange
        t
      );
    } else {
      // Night - dark blue/black
      this.scene.background.setHex(0x0a0a1a);
    }
  }

  setTimeOfDay(time) {
    // Set time of day manually (0-1)
    this.timeOfDay = Math.max(0, Math.min(1, time));
  }

  getTimeOfDay() {
    return this.timeOfDay;
  }

  setCycleSpeed(speed) {
    this.cycleSpeed = speed;
  }
}

