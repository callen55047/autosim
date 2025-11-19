import * as THREE from 'three';
import * as CANNON from 'cannon-es';

export class Vehicle {
  constructor(scene, physicsWorld, position = { x: 0, y: 0, z: 0 }) {
    this.scene = scene;
    this.physicsWorld = physicsWorld;
    this.position = position;
    this.isOccupied = false;
    this.occupant = null;
    this.speed = 12; // Vehicle speed (faster for hover)
    this.turnSpeed = 0.05; // Turning speed
    this.currentRotation = 0;
    
    // Hover properties
    this.hoverHeight = 1.5; // Height above ground (reduced to stay closer)
    this.hoverForce = 80; // Force to maintain hover height (increased)
    this.hoverDamping = 0.4; // Damping for smooth hovering (increased)
    this.groundCheckDistance = 10; // Raycast distance to check ground
    this.maxHoverHeight = 3; // Maximum height before forcing down
    
    // Create vehicle mesh
    this.mesh = new THREE.Group();
    this.createVehicleModel();
    this.mesh.position.set(position.x, position.y, position.z);
    this.scene.add(this.mesh);
    
    // Create physics body (hover vehicle - lighter and floats)
    const vehicleShape = new CANNON.Box(new CANNON.Vec3(1.5, 0.5, 2.5));
    this.body = new CANNON.Body({ mass: 100 }); // Lighter for hovering
    this.body.addShape(vehicleShape);
    this.body.position.set(position.x, position.y + this.hoverHeight, position.z);
    this.body.material = new CANNON.Material('vehicle');
    this.body.material.friction = 0.1; // Less friction for gliding
    this.body.material.restitution = 0.1;
    this.body.linearDamping = 0.2; // Less damping for smoother gliding
    this.body.angularDamping = 0.4;
    // Disable gravity for hover vehicle (hover system handles vertical movement)
    this.body.type = CANNON.Body.DYNAMIC;
    this.body.fixedRotation = false;
    this.physicsWorld.addBody(this.body);
    
    // Proximity detection
    this.interactionDistance = 3; // Distance to show "Press E" prompt
  }
  
  createVehicleModel() {
    // Main body (hover vehicle design)
    const bodyGeometry = new THREE.BoxGeometry(3, 1, 5);
    const bodyMaterial = new THREE.MeshStandardMaterial({ 
      color: 0x4a90e2, // Blue hover vehicle
      roughness: 0.5,
      metalness: 0.6,
      emissive: 0x1a3a5a,
      emissiveIntensity: 0.2
    });
    const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
    body.position.set(0, 0.5, 0);
    body.castShadow = true;
    body.receiveShadow = true;
    this.mesh.add(body);
    
    // Hover effect - glow underneath
    const hoverGlowGeometry = new THREE.CylinderGeometry(2, 2.5, 0.2, 16);
    const hoverGlowMaterial = new THREE.MeshStandardMaterial({ 
      color: 0x4a90e2,
      transparent: true,
      opacity: 0.4,
      emissive: 0x4a90e2,
      emissiveIntensity: 0.5
    });
    this.hoverGlow = new THREE.Mesh(hoverGlowGeometry, hoverGlowMaterial);
    this.hoverGlow.position.set(0, 0.1, 0);
    this.hoverGlow.rotation.x = Math.PI / 2;
    this.mesh.add(this.hoverGlow);
    
    // Windshield
    const windshieldGeometry = new THREE.BoxGeometry(2.8, 0.8, 0.1);
    const windshieldMaterial = new THREE.MeshStandardMaterial({ 
      color: 0x87ceeb,
      transparent: true,
      opacity: 0.3,
      roughness: 0.1,
      metalness: 0.8
    });
    const windshield = new THREE.Mesh(windshieldGeometry, windshieldMaterial);
    windshield.position.set(0, 1.2, 1.5);
    windshield.castShadow = true;
    this.mesh.add(windshield);
    
    // Wheels
    const wheelGeometry = new THREE.CylinderGeometry(0.4, 0.4, 0.3, 16);
    const wheelMaterial = new THREE.MeshStandardMaterial({ 
      color: 0x1a1a1a,
      roughness: 0.9
    });
    
    // Front left wheel
    const frontLeftWheel = new THREE.Mesh(wheelGeometry, wheelMaterial);
    frontLeftWheel.rotation.z = Math.PI / 2;
    frontLeftWheel.position.set(-1.2, 0.4, 1.2);
    frontLeftWheel.castShadow = true;
    this.mesh.add(frontLeftWheel);
    
    // Front right wheel
    const frontRightWheel = new THREE.Mesh(wheelGeometry, wheelMaterial);
    frontRightWheel.rotation.z = Math.PI / 2;
    frontRightWheel.position.set(1.2, 0.4, 1.2);
    frontRightWheel.castShadow = true;
    this.mesh.add(frontRightWheel);
    
    // Rear left wheel
    const rearLeftWheel = new THREE.Mesh(wheelGeometry, wheelMaterial);
    rearLeftWheel.rotation.z = Math.PI / 2;
    rearLeftWheel.position.set(-1.2, 0.4, -1.2);
    rearLeftWheel.castShadow = true;
    this.mesh.add(rearLeftWheel);
    
    // Rear right wheel
    const rearRightWheel = new THREE.Mesh(wheelGeometry, wheelMaterial);
    rearRightWheel.rotation.z = Math.PI / 2;
    rearRightWheel.position.set(1.2, 0.4, -1.2);
    rearRightWheel.castShadow = true;
    this.mesh.add(rearRightWheel);
    
    // Create thruster lights at wheel positions
    this.createThrusters();
  }
  
  createThrusters() {
    // Thruster positions (where wheels are)
    const thrusterPositions = [
      { x: -1.2, z: 1.2 },  // Front left
      { x: 1.2, z: 1.2 },   // Front right
      { x: -1.2, z: -1.2 }, // Rear left
      { x: 1.2, z: -1.2 }   // Rear right
    ];
    
    this.thrusterLights = [];
    
    thrusterPositions.forEach((pos, index) => {
      // Create point light for thruster
      const thrusterLight = new THREE.PointLight(0x4a90e2, 2, 5);
      thrusterLight.position.set(pos.x, 0.2, pos.z);
      thrusterLight.castShadow = false; // Point lights don't cast shadows efficiently
      this.mesh.add(thrusterLight);
      this.thrusterLights.push(thrusterLight);
      
      // Create visual thruster glow
      const thrusterGlowGeometry = new THREE.CylinderGeometry(0.3, 0.4, 0.3, 16);
      const thrusterGlowMaterial = new THREE.MeshStandardMaterial({
        color: 0x4a90e2,
        transparent: true,
        opacity: 0.6,
        emissive: 0x4a90e2,
        emissiveIntensity: 1.0
      });
      const thrusterGlow = new THREE.Mesh(thrusterGlowGeometry, thrusterGlowMaterial);
      thrusterGlow.position.set(pos.x, 0.2, pos.z);
      thrusterGlow.rotation.x = Math.PI / 2;
      this.mesh.add(thrusterGlow);
    });
  }
  
  update(deltaTime, moveDirection, camera) {
    // Hover physics - maintain height above ground
    this.updateHover(deltaTime);
    
    // Sync visual mesh with physics body
    this.mesh.position.copy(this.body.position);
    this.mesh.quaternion.copy(this.body.quaternion);
    
    // Animate hover glow
    if (this.hoverGlow) {
      const time = Date.now() * 0.001;
      this.hoverGlow.scale.y = 1 + Math.sin(time * 3) * 0.1;
      this.hoverGlow.material.opacity = 0.3 + Math.sin(time * 2) * 0.1;
    }
    
    // Handle vehicle movement if occupied
    if (this.isOccupied && moveDirection) {
      // Apply movement in the direction specified (camera-relative)
      if (moveDirection.length() > 0.1) {
        // Set velocity based on movement direction (smooth gliding)
        const targetVelocity = new CANNON.Vec3(
          moveDirection.x * this.speed,
          this.body.velocity.y, // Keep vertical velocity for hover
          moveDirection.z * this.speed
        );
        
        // Smoothly interpolate velocity for gliding effect
        this.body.velocity.x = this.body.velocity.x * 0.7 + targetVelocity.x * 0.3;
        this.body.velocity.z = this.body.velocity.z * 0.7 + targetVelocity.z * 0.3;
        
        // Rotate vehicle to face movement direction
        const targetAngle = Math.atan2(moveDirection.x, moveDirection.z);
        
        // Get current vehicle rotation (Y-axis only)
        const euler = new THREE.Euler().setFromQuaternion(this.mesh.quaternion);
        const currentAngle = euler.y;
        
        // Calculate angle difference
        let angleDiff = targetAngle - currentAngle;
        
        // Normalize angle difference to [-PI, PI]
        while (angleDiff > Math.PI) angleDiff -= 2 * Math.PI;
        while (angleDiff < -Math.PI) angleDiff += 2 * Math.PI;
        
        // Apply rotation with smooth turning
        const turnSpeed = this.turnSpeed * 5; // Faster turning
        const turnAmount = Math.max(-turnSpeed, Math.min(turnSpeed, angleDiff));
        this.body.angularVelocity.y = turnAmount * 10;
      } else {
        // Apply friction when not moving (smooth deceleration)
        this.body.velocity.x *= 0.85;
        this.body.velocity.z *= 0.85;
        // Dampen rotation when not moving
        this.body.angularVelocity.y *= 0.9;
      }
    }
  }
  
  updateHover(deltaTime) {
    // Counteract gravity for hover vehicle
    const gravity = this.physicsWorld.world.gravity;
    this.body.force.y -= this.body.mass * gravity.y;
    
    // Raycast to find ground below vehicle
    const rayStart = new CANNON.Vec3(
      this.body.position.x,
      this.body.position.y + 5,
      this.body.position.z
    );
    const rayEnd = new CANNON.Vec3(
      this.body.position.x,
      this.body.position.y - this.groundCheckDistance,
      this.body.position.z
    );
    
    const ray = new CANNON.Ray(rayStart, rayEnd);
    const result = new CANNON.RaycastResult();
    
    // Check for ground collision (including walls and platforms)
    this.physicsWorld.world.raycastClosest(ray, {}, result);
    
    if (result.hasHit) {
      const groundHeight = result.hitPointWorld.y;
      const targetHeight = groundHeight + this.hoverHeight;
      const currentHeight = this.body.position.y;
      const heightDiff = targetHeight - currentHeight;
      
      // Apply hover force to maintain height above geometry
      const force = heightDiff * this.hoverForce;
      this.body.velocity.y += force * deltaTime;
      
      // Apply damping for smooth hovering
      this.body.velocity.y *= (1 - this.hoverDamping);
      
      // Clamp vertical velocity to prevent excessive bouncing
      this.body.velocity.y = Math.max(-5, Math.min(5, this.body.velocity.y));
      
      // Prevent vehicle from going below hover height
      if (currentHeight < targetHeight - 0.5) {
        this.body.position.y = targetHeight;
        this.body.velocity.y = 0;
      }
      
      // Force vehicle down if too high (prevent staying in air after jumping)
      if (currentHeight > targetHeight + this.maxHoverHeight) {
        const downwardForce = (currentHeight - targetHeight) * this.hoverForce * 2;
        this.body.velocity.y -= downwardForce * deltaTime;
      }
    } else {
      // No ground found - apply downward force to bring vehicle down
      this.body.velocity.y -= 9.82 * deltaTime * 0.5; // Stronger downward force
    }
    
    // Animate thruster lights based on hover state
    if (this.thrusterLights) {
      const time = Date.now() * 0.003;
      this.thrusterLights.forEach((light, index) => {
        // Pulsing intensity based on hover activity
        const baseIntensity = 2;
        const pulse = Math.sin(time + index * 0.5) * 0.5 + 0.5;
        light.intensity = baseIntensity + pulse * 1;
        
        // Adjust color based on height (blue when hovering, brighter when too high)
        const currentHeight = this.body.position.y;
        const targetHeight = result.hasHit ? result.hitPointWorld.y + this.hoverHeight : this.hoverHeight;
        const heightDiff = currentHeight - targetHeight;
        
        if (heightDiff > 1) {
          // Too high - brighter/whiter
          light.color.setHex(0x88ccff);
        } else {
          // Normal hover - blue
          light.color.setHex(0x4a90e2);
        }
      });
    }
  }
  
  enter(player) {
    if (!this.isOccupied) {
      this.isOccupied = true;
      this.occupant = player;
      // Hide player mesh
      if (player.mesh) {
        player.mesh.visible = false;
      }
      // Disable player physics
      if (player.body) {
        player.body.position.set(
          this.body.position.x,
          this.body.position.y + 1,
          this.body.position.z
        );
        player.body.velocity.set(0, 0, 0);
      }
      return true;
    }
    return false;
  }
  
  exit(player) {
    if (this.isOccupied && this.occupant === player) {
      this.isOccupied = false;
      this.occupant = null;
      // Show player mesh
      if (player.mesh) {
        player.mesh.visible = true;
      }
      // Position player next to vehicle
      if (player.body) {
        const exitOffset = new THREE.Vector3(2, 0, 0);
        exitOffset.applyQuaternion(this.body.quaternion);
        player.body.position.set(
          this.body.position.x + exitOffset.x,
          this.body.position.y + 1,
          this.body.position.z + exitOffset.z
        );
        player.body.velocity.set(0, 0, 0);
      }
      return true;
    }
    return false;
  }
  
  getDistanceToPlayer(playerPosition) {
    const vehiclePos = new THREE.Vector3(
      this.body.position.x,
      0,
      this.body.position.z
    );
    const playerPos = new THREE.Vector3(
      playerPosition.x,
      0,
      playerPosition.z
    );
    return vehiclePos.distanceTo(playerPos);
  }
  
  canInteract(playerPosition) {
    return !this.isOccupied && this.getDistanceToPlayer(playerPosition) <= this.interactionDistance;
  }
}

