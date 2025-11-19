import { Game } from './game/Game.js';
import { UIManager } from './ui/UIManager.js';

// Wait for DOM to be ready
document.addEventListener('DOMContentLoaded', () => {
  try {
    // Initialize the game
    const gameContainer = document.getElementById('game-container');
    if (!gameContainer) {
      console.error('Game container not found!');
      return;
    }

    const game = new Game(gameContainer);
    const uiManager = new UIManager();

    // Start the game loop
    game.start();

    // Update UI with game state
    game.onUpdate((gameState) => {
      uiManager.updateHealth(gameState.playerHealth, gameState.playerMaxHealth);
      uiManager.updateFPS(gameState.fps);
      
      // Update instructions based on vehicle state
      uiManager.updateInstructions(gameState.inVehicle);
      
      // Show/hide interaction prompt (only when near vehicle, not when inside)
      if (gameState.canEnterVehicle && !gameState.inVehicle) {
        uiManager.showInteractionPrompt('Press E to enter vehicle');
      } else {
        uiManager.hideInteractionPrompt();
      }
    });

    console.log('Game initialized successfully');
  } catch (error) {
    console.error('Error initializing game:', error);
  }
});

