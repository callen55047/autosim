# AutoSim - Twin Stick Shooter Game

## Project Overview

AutoSim is a top-down twin-stick shooter game built with Three.js and Cannon.js physics engine. The game features a player-controlled character that can move independently from aiming direction, physically simulated objects, and a health system with UI feedback.

## Technology Stack

### Core Technologies
- **Three.js** (v0.160.0): 3D graphics rendering library
- **Cannon-es** (v0.20.0): Physics simulation engine (maintained fork of Cannon.js)
- **Vite** (v5.0.0): Build tool and development server
- **ES6 Modules**: Modern JavaScript module system

### Why Cannon-es Instead of PhysX?
While PhysX is a powerful physics engine (primarily used in Unity/Unreal), for web-based Three.js projects, Cannon-es (the maintained fork of Cannon.js) is the standard choice because:
- Native JavaScript implementation (no WebAssembly overhead)
- Excellent Three.js integration
- Active community and maintenance
- Lightweight and performant for web games
- Easy to use API
- Modern ES6 module support

## Project Structure

```
autosim/
├── index.html              # Main HTML entry point
├── package.json            # Dependencies and scripts
├── vite.config.js         # Vite configuration
├── AGENTS.md              # This file - project documentation
├── PROGRESS.md            # Development progress tracking
├── src/
│   ├── main.js            # Application entry point
│   ├── game/
│   │   ├── Game.js        # Main game loop and state management
│   │   ├── Player.js      # Player character with controls
│   │   ├── PhysicsWorld.js # Cannon-es physics world setup
│   │   └── Level.js       # Level geometry and physics objects
│   └── ui/
│       └── UIManager.js    # Health UI and game state display
```

## Core Components

### Game.js
Main game controller that:
- Initializes Three.js scene, camera, and renderer
- Sets up top-down orthographic camera
- Manages game loop (update/render cycle)
- Handles input (keyboard and mouse)
- Coordinates all game systems

### Player.js
Player character implementation:
- Cylindrical mesh with green material
- Physics body with Cannon-es
- WASD movement controls
- Mouse-based aiming direction indicator (red cone)
- Health system (100 HP max)
- Movement speed: 5 units/second

### PhysicsWorld.js
Physics simulation setup:
- Cannon-es world with gravity (-9.82 m/s²)
- Ground plane (infinite, non-moving)
- Broadphase collision detection
- Material properties for friction and restitution

### Level.js
Level geometry and objects:
- Ground plane (40x40 units) with grid helper
- 10 physics boxes scattered around the level
- Each box has visual mesh and physics body
- Boxes can be pushed and interact with player

### UIManager.js
User interface management:
- Health bar display (0-100%)
- Health text (current/max)
- Color-coded health bar (green/yellow/red)
- Updates in real-time with game state

## Controls

- **WASD**: Move player character
  - W: Forward
  - S: Backward
  - A: Left
  - D: Right
- **Mouse Movement**: Aim direction (red cone indicator)
- **Mouse Click**: Shoot (coming soon)

## Game Features

### Current Features
1. ✅ Top-down camera view
2. ✅ Player character with physics
3. ✅ Twin-stick controls (WASD movement + mouse aim)
4. ✅ Physically simulated boxes (10 boxes)
5. ✅ Health system (100 HP)
6. ✅ Health UI with visual bar
7. ✅ Physics interactions (player can push boxes)
8. ✅ Shadows and lighting
9. ✅ Grid helper for spatial reference

### Planned Features
- [ ] Shooting mechanics
- [ ] Enemy AI
- [ ] Projectile physics
- [ ] Damage system
- [ ] Sound effects
- [ ] Particle effects
- [ ] Multiple levels
- [ ] Score system
- [ ] Power-ups
- [ ] Game over screen

## Development Workflow

### Setup
```bash
cd autosim
npm install
```

### Development
```bash
npm run dev
```
Starts Vite dev server on http://localhost:3000

### Build
```bash
npm run build
```
Creates production build in `dist/` folder

### Preview Production Build
```bash
npm run preview
```

## Architecture Decisions

### Top-Down Orthographic Camera
- Provides clear view of gameplay area
- No perspective distortion
- Easy to understand spatial relationships
- Standard for twin-stick shooters

### Physics-Based Movement
- Player uses physics body for realistic interactions
- Can push boxes and be affected by collisions
- Smooth movement with velocity-based control
- Friction applied when not moving

### Modular Component System
- Each game system is a separate class
- Easy to extend and modify
- Clear separation of concerns
- Game.js acts as coordinator

### Event-Based UI Updates
- Game state updates trigger UI callbacks
- Decoupled UI from game logic
- Easy to add more UI elements

## Performance Considerations

- Physics simulation runs at fixed timestep (60fps)
- Shadow maps optimized for top-down view
- Limited number of physics objects (10 boxes + player)
- Efficient broadphase collision detection

## Future Enhancements

### Physics Improvements
- Consider Rapier.js for better performance if needed
- Add compound shapes for complex objects
- Implement triggers for game events

### Graphics Improvements
- Add textures to objects
- Implement post-processing effects
- Add particle systems
- Improve lighting with multiple light sources

### Gameplay Improvements
- Add enemy spawning system
- Implement weapon variety
- Add power-up system
- Create level progression

## Troubleshooting

### Common Issues

**Physics objects falling through ground:**
- Check that ground body is added to physics world
- Verify ground plane rotation is correct

**Player not moving:**
- Check keyboard event listeners
- Verify physics body is not kinematic

**UI not updating:**
- Check that update callbacks are registered
- Verify game state is being updated

**Boxes not visible:**
- Check that meshes are added to scene
- Verify camera position and view

## Resources

- [Three.js Documentation](https://threejs.org/docs/)
- [Cannon-es Documentation](https://github.com/pmndrs/cannon-es)
- [Vite Documentation](https://vitejs.dev/)

## Notes

- This is a learning project for Three.js and physics simulation
- Code is structured for clarity and extensibility
- Performance optimizations can be added as needed
- All game logic is client-side (no server required)

