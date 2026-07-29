import * as THREE from 'three';
import * as CANNON from 'cannon-es';

export class Player {
  constructor(scene, physicsWorld) {
    this.scene = scene;
    this.physicsWorld = physicsWorld;
    this.health = 100;
    this.maxHealth = 100;
    this.speed = 12;

    // Create character group to hold all floating parts (Rayman style)
    this.mesh = new THREE.Group();
    this.mesh.position.set(0, 0, 0);

    // Materials
    const skinMaterial = new THREE.MeshStandardMaterial({ color: 0xffdbac });
    const bodyMaterial = new THREE.MeshStandardMaterial({ color: 0x4a90e2 });
    const shoeMaterial = new THREE.MeshStandardMaterial({ color: 0x8B4513 });

    // Floating Head (disconnected)
    const headGeometry = new THREE.SphereGeometry(0.25, 16, 16);
    this.head = new THREE.Mesh(headGeometry, skinMaterial);
    this.head.position.set(0, 0.55, 0);
    this.head.castShadow = true;
    this.mesh.add(this.head);

    // Floating Body/Torso (disconnected)
    const bodyGeometry = new THREE.CapsuleGeometry(0.2, 0.3, 8, 16);
    this.bodyMesh = new THREE.Mesh(bodyGeometry, bodyMaterial);
    this.bodyMesh.position.set(0, 0.1, 0);
    this.bodyMesh.castShadow = true;
    this.mesh.add(this.bodyMesh);

    // Floating Left Hand (no arm, just a hand)
    const handGeometry = new THREE.SphereGeometry(0.1, 12, 12);
    this.leftHand = new THREE.Mesh(handGeometry, skinMaterial);
    this.leftHand.position.set(-0.4, 0.15, 0);
    this.leftHand.castShadow = true;
    this.mesh.add(this.leftHand);

    // Floating Right Hand
    this.rightHand = new THREE.Mesh(handGeometry, skinMaterial);
    this.rightHand.position.set(0.4, 0.15, 0);
    this.rightHand.castShadow = true;
    this.mesh.add(this.rightHand);

    // Floating Left Foot (no leg, just a foot)
    const footGeometry = new THREE.CapsuleGeometry(0.08, 0.15, 6, 12);
    this.leftFoot = new THREE.Mesh(footGeometry, shoeMaterial);
    this.leftFoot.position.set(-0.12, -0.35, 0);
    this.leftFoot.castShadow = true;
    this.mesh.add(this.leftFoot);

    // Floating Right Foot
    this.rightFoot = new THREE.Mesh(footGeometry, shoeMaterial);
    this.rightFoot.position.set(0.12, -0.35, 0);
    this.rightFoot.castShadow = true;
    this.mesh.add(this.rightFoot);

    // Add character to scene
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
    this.scene.add(this.mesh);

    // Create floating gun as separate object
    const weaponGeometry = new THREE.BoxGeometry(0.12, 0.12, 0.5);
    const weaponMaterial = new THREE.MeshStandardMaterial({ color: 0x333333 });
    this.weapon = new THREE.Mesh(weaponGeometry, weaponMaterial);
    this.weapon.position.set(0, 0, 0);
    this.weapon.castShadow = true;
    this.scene.add(this.weapon);

    // Floating animation state
    this.floatTime = 0;
    this.floatSpeed = 3.0;

    // Create physics body
    const shape = new CANNON.Cylinder(0.25, 0.25, 0.8, 8);
    this.body = new CANNON.Body({ mass: 1 });
    this.body.addShape(shape);
    this.body.position.set(0, 10, 0);

    // Physics material properties
    this.body.material = new CANNON.Material('player');
    this.body.material.friction = 0;
    this.body.material.restitution = 0;

    // Damping - keep low for responsive movement
    this.body.linearDamping = 0.1;
    this.body.angularDamping = 1.0;

    // Lock rotation
    this.body.fixedRotation = true;
    this.body.updateMassProperties();

    // Contact material for ground
    const groundMaterialForContact = new CANNON.Material('ground');
    const playerGroundContact = new CANNON.ContactMaterial(
      this.body.material,
      groundMaterialForContact,
      {
        friction: 0,
        restitution: 0,
        contactEquationStiffness: 1e8,
        contactEquationRelaxation: 3
      }
    );
    this.physicsWorld.world.addContactMaterial(playerGroundContact);

    this.physicsWorld.addBody(this.body);

    // Track movement direction
    this.currentMoveDirection = new THREE.Vector3(0, 0, 1);

    // Movement state
    this.isMoving = false;

    // Jump mechanics
    this.jumpForce = 8;
    this.isGrounded = false;
    this.groundCheckDistance = 0.1;
    this.wasJumping = false;
  }

  update(deltaTime, moveDirection, mousePosition, shouldJump) {
    // Update floating animation time
    this.floatTime += deltaTime * this.floatSpeed;

    // Ground check - raycast downward
    const verticalVelocity = this.body.velocity.y;
    const rayStart = new CANNON.Vec3(this.body.position.x, this.body.position.y + 0.1, this.body.position.z);
    const rayEnd = new CANNON.Vec3(this.body.position.x, this.body.position.y - 1.0, this.body.position.z);
    const ray = new CANNON.Ray(rayStart, rayEnd);
    const result = new CANNON.RaycastResult();
    this.physicsWorld.world.raycastClosest(ray, {}, result);

    const distToGround = 0.5; // Half height of cylinder
    const isOnGround = result.hasHit && result.distance <= distToGround + this.groundCheckDistance;
    
    // More lenient ground check - just check if close to ground
    this.isGrounded = isOnGround && verticalVelocity <= 0.5;

    // Prevent bouncing when landing
    if (isOnGround && verticalVelocity < 0) {
      this.body.velocity.y = 0;
    }

    // Jump - check grounded and space just pressed
    if (shouldJump && this.isGrounded && !this.wasJumping) {
      this.body.velocity.y = this.jumpForce;
      this.isGrounded = false;
      this.wasJumping = true;
    } else if (!shouldJump) {
      this.wasJumping = false;
    }

    // Check if moving
    this.isMoving = moveDirection.length() > 0;

    // Apply movement
    if (this.isMoving) {
      this.body.velocity.x = moveDirection.x * this.speed;
      this.body.velocity.z = moveDirection.z * this.speed;
      this.currentMoveDirection.lerp(moveDirection, 0.2);
    } else {
      // Quick stop when not moving
      this.body.velocity.x *= 0.8;
      this.body.velocity.z *= 0.8;
    }

    // Sync visual mesh with physics body
    this.mesh.position.copy(this.body.position);

    // Rotate character to face movement direction
    if (this.currentMoveDirection.length() > 0.1) {
      const angle = Math.atan2(this.currentMoveDirection.x, this.currentMoveDirection.z);
      this.mesh.rotation.y = angle;
    }

    // Update floating parts animation
    this.updateFloatingAnimation(deltaTime);

    // Update gun aiming
    this.updateGunAiming(mousePosition);
  }

  updateFloatingAnimation(deltaTime) {
    // Each part floats with slightly different phase for organic feel
    const baseFloat = Math.sin(this.floatTime) * 0.03;
    
    // Head bobs slightly
    this.head.position.y = 0.55 + Math.sin(this.floatTime * 1.2) * 0.02;
    
    // Body has main float
    this.bodyMesh.position.y = 0.1 + baseFloat;
    
    // Hands float with different phases and sway outward
    const handFloat = Math.sin(this.floatTime * 0.8 + Math.PI / 3) * 0.04;
    const handSway = Math.sin(this.floatTime * 0.5) * 0.05;
    this.leftHand.position.y = 0.15 + handFloat;
    this.leftHand.position.x = -0.4 - handSway;
    this.rightHand.position.y = 0.15 + Math.sin(this.floatTime * 0.8 - Math.PI / 3) * 0.04;
    this.rightHand.position.x = 0.4 + handSway;

    // Feet float with opposite phases (like walking in air)
    if (this.isMoving) {
      // Walking animation - feet move back and forth
      const walkCycle = Math.sin(this.floatTime * 2) * 0.15;
      this.leftFoot.position.z = walkCycle;
      this.leftFoot.position.y = -0.35 + Math.abs(walkCycle) * 0.3;
      this.rightFoot.position.z = -walkCycle;
      this.rightFoot.position.y = -0.35 + Math.abs(-walkCycle) * 0.3;
    } else {
      // Idle floating
      this.leftFoot.position.y = -0.35 + Math.sin(this.floatTime + Math.PI) * 0.02;
      this.leftFoot.position.z = 0;
      this.rightFoot.position.y = -0.35 + Math.sin(this.floatTime) * 0.02;
      this.rightFoot.position.z = 0;
    }
  }

  updateGunAiming(mousePosition) {
    // Gun floats near the right hand area with its own animation
    const gunFloatBob = Math.sin(this.floatTime * 1.5 + Math.PI / 4) * 0.04;
    const gunOffset = new THREE.Vector3(0.5, 0.2 + gunFloatBob, 0.2);
    
    this.weapon.position.copy(this.body.position);
    this.weapon.position.add(gunOffset);

    // Calculate direction to mouse
    const gunPos = new THREE.Vector3(
      this.weapon.position.x,
      this.weapon.position.y,
      this.weapon.position.z
    );
    const mouseWorldPos = new THREE.Vector3(
      mousePosition.x,
      this.weapon.position.y,
      mousePosition.y
    );
    
    const aimDirection = new THREE.Vector3().subVectors(mouseWorldPos, gunPos);
    
    if (aimDirection.length() > 0.01) {
      aimDirection.normalize();
      const yaw = Math.atan2(aimDirection.x, aimDirection.z);
      this.weapon.rotation.y = yaw;
      this.weapon.rotation.x = 0;
      this.weapon.rotation.z = 0;
    }
  }

  takeDamage(amount) {
    this.health = Math.max(0, this.health - amount);
  }

  heal(amount) {
    this.health = Math.min(this.maxHealth, this.health + amount);
  }
}
