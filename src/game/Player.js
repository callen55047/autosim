import * as THREE from 'three';
import * as CANNON from 'cannon-es';

export class Player {
  constructor(scene, physicsWorld) {
    this.scene = scene;
    this.physicsWorld = physicsWorld;
    this.health = 100;
    this.maxHealth = 100;
    this.speed = 12;

    // Create character group to hold all parts
    this.mesh = new THREE.Group();
    this.mesh.position.set(0, 0, 0);

    // Materials
    const skinMaterial = new THREE.MeshStandardMaterial({ color: 0xffdbac });
    const bodyMaterial = new THREE.MeshStandardMaterial({ color: 0x4a90e2 });
    const legMaterial = new THREE.MeshStandardMaterial({ color: 0x2c3e50 });

    // Head
    const headGeometry = new THREE.SphereGeometry(0.3, 16, 16);
    const head = new THREE.Mesh(headGeometry, skinMaterial);
    head.position.set(0, 1.1, 0);
    head.castShadow = true;
    this.mesh.add(head);

    // Body (torso)
    const bodyGeometry = new THREE.BoxGeometry(0.4, 0.6, 0.3);
    this.bodyMesh = new THREE.Mesh(bodyGeometry, bodyMaterial);
    this.bodyMesh.position.set(0, 0.6, 0);
    this.bodyMesh.castShadow = true;
    this.mesh.add(this.bodyMesh);

    // Left arm
    const armGeometry = new THREE.CylinderGeometry(0.08, 0.08, 0.5, 8);
    this.leftArm = new THREE.Mesh(armGeometry, skinMaterial);
    this.leftArm.position.set(-0.3, 0.5, 0);
    this.leftArm.rotation.z = Math.PI / 6;
    this.leftArm.castShadow = true;
    this.mesh.add(this.leftArm);

    // Right arm (holding weapon)
    this.rightArm = new THREE.Mesh(armGeometry, skinMaterial);
    this.rightArm.position.set(0.3, 0.5, 0);
    this.rightArm.rotation.z = -Math.PI / 6;
    this.rightArm.castShadow = true;
    this.mesh.add(this.rightArm);

    // Left leg
    const legGeometry = new THREE.CylinderGeometry(0.1, 0.1, 0.5, 8);
    this.leftLeg = new THREE.Mesh(legGeometry, legMaterial);
    this.leftLeg.position.set(-0.12, 0.05, 0);
    this.leftLeg.castShadow = true;
    this.mesh.add(this.leftLeg);

    // Right leg
    this.rightLeg = new THREE.Mesh(legGeometry, legMaterial);
    this.rightLeg.position.set(0.12, 0.05, 0);
    this.rightLeg.castShadow = true;
    this.mesh.add(this.rightLeg);

    // Weapon (gun pointing forward)
    const weaponGeometry = new THREE.BoxGeometry(0.15, 0.15, 0.6);
    const weaponMaterial = new THREE.MeshStandardMaterial({ color: 0x333333 });
    this.weapon = new THREE.Mesh(weaponGeometry, weaponMaterial);
    this.weapon.position.set(0.4, 0.4, 0.3);
    this.weapon.rotation.z = -Math.PI / 4;
    this.weapon.castShadow = true;
    this.mesh.add(this.weapon);

    // Add to scene
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
    this.scene.add(this.mesh);

    // Create physics body (capsule shape for better character physics)
    const shape = new CANNON.Cylinder(0.25, 0.25, 1.2, 8);
    this.body = new CANNON.Body({ mass: 1 });
    this.body.addShape(shape);
    // Spawn above maximum voxel terrain height (maxHeight = 6, spawn at y = 10)
    this.body.position.set(0, 10, 0);

    // Physics material properties - no bouncing, no friction (handled by velocity)
    this.body.material = new CANNON.Material('player');
    this.body.material.friction = 0;
    this.body.material.restitution = 0; // No bouncing

    // Add damping to reduce bouncing and make movement smoother
    this.body.linearDamping = 0.9; // High damping for more direct control
    this.body.angularDamping = 1.0; // Lock rotation effectively

    // Lock rotation to prevent tipping over
    this.body.fixedRotation = true;
    this.body.updateMassProperties();

    // Create contact material between player and ground to prevent bouncing
    // Note: Ground material is created in Level.js, but we create a contact material here
    // that will work with any material named 'ground'
    const groundMaterialForContact = new CANNON.Material('ground');
    const playerGroundContact = new CANNON.ContactMaterial(
      this.body.material,
      groundMaterialForContact,
      {
        friction: 0, // No friction to prevent catching on edges
        restitution: 0, // No bouncing between player and ground
        contactEquationStiffness: 1e8, // High stiffness for stable contact
        contactEquationRelaxation: 3 // Relaxation for stability
      }
    );
    this.physicsWorld.world.addContactMaterial(playerGroundContact);

    this.physicsWorld.addBody(this.body);

    // Track movement direction for rotation
    this.currentMoveDirection = new THREE.Vector3(0, 0, 1);

    // Animation state
    this.animationTime = 0;
    this.isMoving = false;
    this.walkSpeed = 8; // Animation speed multiplier

    // Jump mechanics
    this.jumpForce = 8; // Upward force for jumping
    this.isGrounded = false;
    this.groundCheckDistance = 0.05; // Tighter distance to check if on ground (reduced from 0.1)
    this.wasJumping = false; // Track if jump was just pressed (prevent multiple jumps)
  }

  update(deltaTime, moveDirection, mousePosition, shouldJump) {
    // Raycast to find ground
    const verticalVelocity = this.body.velocity.y;
    const rayStart = new CANNON.Vec3(this.body.position.x, this.body.position.y, this.body.position.z);
    const rayEnd = new CANNON.Vec3(this.body.position.x, this.body.position.y - 2.0, this.body.position.z);
    const ray = new CANNON.Ray(rayStart, rayEnd);
    const result = new CANNON.RaycastResult();
    this.physicsWorld.world.raycastClosest(ray, {}, result);

    const distToGround = 0.6; // Half height of cylinder

    // Check if grounded (ray hit something close enough)
    const isOnGround = result.hasHit && result.distance <= distToGround + this.groundCheckDistance;
    const isNotMovingVertically = Math.abs(verticalVelocity) < 0.1;

    // Only consider grounded if on ground AND not moving vertically (stable on ground)
    this.isGrounded = isOnGround && isNotMovingVertically;

    // Prevent bouncing when on ground - clamp vertical velocity to zero if grounded
    if (this.isGrounded && verticalVelocity < 0) {
      // If falling and on ground, stop vertical movement to prevent bouncing
      this.body.velocity.y = 0;

      // Also ensure position is clamped to ground level
      if (result.hasHit) {
        const targetY = result.hitPointWorld.y + distToGround;
        if (Math.abs(this.body.position.y - targetY) < 0.2) {
          this.body.position.y = targetY;
        }
      }
    }

    // Handle jump - only if grounded AND spacebar was just pressed (not held)
    if (shouldJump && this.isGrounded && !this.wasJumping) {
      this.body.velocity.y = this.jumpForce;
      this.isGrounded = false;
      this.wasJumping = true;
    } else if (!shouldJump) {
      // Reset jump flag when spacebar is released
      this.wasJumping = false;
    }

    // Check if moving
    const wasMoving = this.isMoving;
    this.isMoving = moveDirection.length() > 0;

    // Apply movement
    if (this.isMoving) {
      const velocity = new CANNON.Vec3(
        moveDirection.x * this.speed,
        this.body.velocity.y,
        moveDirection.z * this.speed
      );
      this.body.velocity.x = velocity.x;
      this.body.velocity.z = velocity.z;

      // Update movement direction for character rotation
      this.currentMoveDirection.lerp(moveDirection, 0.2);

      // Update animation time
      this.animationTime += deltaTime * this.walkSpeed;
    } else {
      // Apply friction
      this.body.velocity.x *= 0.9;
      this.body.velocity.z *= 0.9;

      // Reset animation to idle
      if (wasMoving) {
        this.animationTime = 0;
      }
    }

    // Sync visual mesh position with physics body
    this.mesh.position.copy(this.body.position);

    // Rotate character to face movement direction
    if (this.currentMoveDirection.length() > 0.1) {
      const angle = Math.atan2(this.currentMoveDirection.x, this.currentMoveDirection.z);
      this.mesh.rotation.y = angle;
    }

    // Update walking animation
    this.updateAnimation(deltaTime);

    // Update weapon to point at mouse (aiming direction)
    const playerPos = new THREE.Vector3(
      this.body.position.x,
      0,
      this.body.position.z
    );
    const mouseWorldPos = new THREE.Vector3(
      mousePosition.x,
      0,
      mousePosition.y
    );
    const aimDirection = mouseWorldPos.sub(playerPos).normalize();

    if (aimDirection.length() > 0) {
      // Calculate angle relative to character's forward direction
      const worldAngle = Math.atan2(aimDirection.x, aimDirection.z);
      const characterAngle = this.mesh.rotation.y;
      const relativeAngle = worldAngle - characterAngle;

      // Rotate weapon to point at mouse (relative to character)
      this.weapon.rotation.y = relativeAngle;
    }
  }

  updateAnimation(deltaTime) {
    if (this.isMoving) {
      // Walking animation
      const legSwing = Math.sin(this.animationTime) * 0.5; // Leg swing amount
      const armSwing = Math.sin(this.animationTime) * 0.4; // Arm swing amount
      const bodyBob = Math.abs(Math.sin(this.animationTime * 2)) * 0.05; // Body bob

      // Animate legs (opposite phase)
      this.leftLeg.rotation.x = legSwing;
      this.rightLeg.rotation.x = -legSwing;

      // Animate arms (opposite to legs for natural walking)
      this.leftArm.rotation.x = -armSwing;
      this.rightArm.rotation.x = armSwing;

      // Slight body bob
      this.bodyMesh.position.y = 0.6 + bodyBob;

      // Slight leg position adjustment for more natural walk
      this.leftLeg.position.z = legSwing * 0.1;
      this.rightLeg.position.z = -legSwing * 0.1;
    } else {
      // Idle pose - smoothly return to rest position
      const returnSpeed = 0.1;

      // Return legs to rest
      this.leftLeg.rotation.x *= (1 - returnSpeed);
      this.rightLeg.rotation.x *= (1 - returnSpeed);
      this.leftLeg.position.z *= (1 - returnSpeed);
      this.rightLeg.position.z *= (1 - returnSpeed);

      // Return arms to rest
      this.leftArm.rotation.x *= (1 - returnSpeed);
      this.rightArm.rotation.x *= (1 - returnSpeed);

      // Return body to rest
      this.bodyMesh.position.y += (0.6 - this.bodyMesh.position.y) * returnSpeed;
    }
  }

  takeDamage(amount) {
    this.health = Math.max(0, this.health - amount);
  }

  heal(amount) {
    this.health = Math.min(this.maxHealth, this.health + amount);
  }
}

