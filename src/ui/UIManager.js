export class UIManager {
  constructor() {
    this.healthBar = document.getElementById('health-bar');
    this.healthText = document.getElementById('health-text');
    this.fpsCounter = document.getElementById('fps-counter');
    this.interactionPrompt = document.getElementById('interaction-prompt');
    this.instructions = document.getElementById('instructions');
  }

  updateHealth(current, max) {
    const percentage = (current / max) * 100;
    this.healthBar.style.width = `${percentage}%`;
    this.healthText.textContent = `${Math.round(current)} / ${max}`;

    // Change color based on health
    if (percentage > 60) {
      this.healthBar.style.background = 'linear-gradient(90deg, #00ff00, #44ff44)';
    } else if (percentage > 30) {
      this.healthBar.style.background = 'linear-gradient(90deg, #ffff00, #ffff44)';
    } else {
      this.healthBar.style.background = 'linear-gradient(90deg, #ff0000, #ff4444)';
    }
  }

  updateFPS(fps) {
    if (this.fpsCounter) {
      this.fpsCounter.textContent = `FPS: ${Math.round(fps)}`;
      
      // Change color based on FPS
      if (fps >= 60) {
        this.fpsCounter.style.color = '#00ff00'; // Green for good FPS
      } else if (fps >= 30) {
        this.fpsCounter.style.color = '#ffff00'; // Yellow for medium FPS
      } else {
        this.fpsCounter.style.color = '#ff0000'; // Red for low FPS
      }
    }
  }

  showInteractionPrompt(message) {
    if (this.interactionPrompt) {
      this.interactionPrompt.textContent = message;
      this.interactionPrompt.style.display = 'block';
    }
  }

  hideInteractionPrompt() {
    if (this.interactionPrompt) {
      this.interactionPrompt.style.display = 'none';
    }
  }

  updateInstructions(inVehicle) {
    if (this.instructions) {
      if (inVehicle) {
        this.instructions.textContent = 'WASD: Move | E: Exit Vehicle | Mouse: Aim';
      } else {
        this.instructions.textContent = 'WASD: Move | Space: Jump | Mouse: Aim | Click: Shoot (coming soon)';
      }
    }
  }
}

