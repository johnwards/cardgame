/**
 * main.js - Entry point for the Exploding Viltrumites game
 *
 * =====================================================================
 * This file follows the pseudocode state-machine pattern:
 *
 *   GLOBAL Game
 *     ATTRIBUTE state            <- which screen we're on
 *     ATTRIBUTE players
 *     ATTRIBUTE currentPlayerIndex
 *     ATTRIBUTE deck
 *     ATTRIBUTE discardPile
 *     ATTRIBUTE attackActive
 *     ATTRIBUTE attackTimer
 *
 *     METHOD Constructor()       <- set state to "MAIN_MENU"
 *     METHOD ChangeState(s)      <- switch to a new state
 *     METHOD Update()            <- call the right update for the current state
 *   END GLOBAL
 * =====================================================================
 *
 * The Game class holds ALL game data and a `state` string that controls
 * which screen is active.  The Update() method checks the state and
 * delegates to the matching handler - exactly like the pseudocode.
 */

import {
  createGameState,
  drawCard,
  playSkip,
  playAttack,
  playFavor,
  resolveFavor,
  playShuffle,
  playSeeTheFuture,
  playBasicPair,
  playSingleBasic,
  placeViltrumiteAttack,
  getValidTargets
} from './game.js';

import { executeCPUTurn } from './cpu.js';

import { renderGame, showTargetSelectionModal, showBasicPairStealModal } from './ui.js';


// ==========================================================================
// GLOBAL Game
// ==========================================================================
// This class mirrors the pseudocode exactly.  Every ATTRIBUTE from the
// pseudocode is a property, and each METHOD is a real method.
// ==========================================================================

class Game {

  // --- ATTRIBUTES (declared as class fields) ---
  state            = "MAIN_MENU";    // which screen is active
  players          = [];             // array of player objects
  currentPlayerIndex = 0;            // whose turn it is
  deck             = [];             // draw pile
  discardPile      = [];             // discard pile
  attackActive     = false;          // is an attack in progress?
  attackTimer      = 0;              // how many extra turns remain


  // -----------------------------------------------------------------------
  // METHOD Constructor()  -  pseudocode lines 10-15
  // -----------------------------------------------------------------------
  // Set the initial state and prepare empty attributes.
  // The real card data is created later when the player clicks PLAY.
  // -----------------------------------------------------------------------
  constructor() {
    this.state         = "MAIN_MENU";
    this.discardPile   = [];
    this.attackActive  = false;
    this.attackTimer   = 0;
    this._gameData     = {};          // internal: holds the full game state object
  }


  // -----------------------------------------------------------------------
  // METHOD ChangeState(newState)  -  pseudocode lines 17-19
  // -----------------------------------------------------------------------
  changeState(newState) {
    this.state = newState;
    this.update();                    // immediately act on the new state
  }


  // -----------------------------------------------------------------------
  // METHOD Update()  -  pseudocode lines 21-33
  // -----------------------------------------------------------------------
  // This is the main state-machine switch.  It checks which state we are
  // in and calls the matching handler - exactly like the IF / ELSE IF
  // chain in the pseudocode.
  // -----------------------------------------------------------------------
  update() {
    if (this.state === "MAIN_MENU") {
      this.mainMenuUpdate();

    } else if (this.state === "CHARACTER_SELECT") {
      this.characterSelectUpdate();

    } else if (this.state === "GAMEPLAY") {
      this.gameplayUpdate();

    } else if (this.state === "PAUSED") {
      this.pauseMenuUpdate();

    } else if (this.state === "GAME_OVER") {
      this.gameOverUpdate();

    } else if (this.state === "WIN") {
      this.winUpdate();
    }
  }


  // =====================================================================
  //  State handlers  -  one method per state
  // =====================================================================

  // --- MAIN_MENU ----------------------------------------------------------
  mainMenuUpdate() {
    const startScreen = document.getElementById('start-screen');
    const charScreen  = document.getElementById('character-select-screen');
    const gameScreen  = document.getElementById('game-screen');

    // Show start screen, hide everything else
    gameScreen.classList.add('hidden');
    charScreen.classList.add('hidden');
    charScreen.classList.remove('fade-out');
    startScreen.classList.remove('hidden', 'fade-out');

    // Reset character selection state
    this.selectedCharacter = null;
  }

  // --- CHARACTER_SELECT ---------------------------------------------------
  characterSelectUpdate() {
    const startScreen = document.getElementById('start-screen');
    const charScreen  = document.getElementById('character-select-screen');

    // Fade out start screen, show character select
    startScreen.classList.add('fade-out');
    startScreen.addEventListener('transitionend', () => {
      startScreen.classList.add('hidden');
      charScreen.classList.remove('hidden', 'fade-out');
    }, { once: true });

    // Reset selection UI
    this.selectedCharacter = null;
    const startBtn = document.getElementById('char-start');
    startBtn.disabled = true;
    const highlight = document.getElementById('char-highlight');
    highlight.classList.add('hidden');
  }

  // --- GAMEPLAY -----------------------------------------------------------
  gameplayUpdate() {
    const charScreen  = document.getElementById('character-select-screen');
    const gameScreen  = document.getElementById('game-screen');

    // Create a fresh card game with the selected character
    const freshState = createGameState(this.selectedCharacter);

    // Copy every property into our Game object so the rest of the
    // codebase can keep using game._gameData as the state object
    this._gameData     = freshState;
    this.players       = freshState.players;
    this.deck          = freshState.deck;
    this.discardPile   = freshState.discardPile;
    this.currentPlayerIndex = freshState.currentPlayer;
    this.attackActive  = freshState.attackActive ?? false;
    this.attackTimer   = freshState.attackTimer  ?? 0;

    // Transition screens: fade out character select, show game
    charScreen.classList.add('fade-out');
    charScreen.addEventListener('transitionend', () => {
      charScreen.classList.add('hidden');
      gameScreen.classList.remove('hidden');
    }, { once: true });

    // First render
    this.render();
  }

  // --- PAUSED (placeholder) -----------------------------------------------
  pauseMenuUpdate() {
    alert('Game paused – resume coming soon!');
  }

  // --- GAME_OVER ----------------------------------------------------------
  gameOverUpdate() {
    // Return to the main menu (the game-over modal is handled by ui.js)
    this.changeState("MAIN_MENU");
  }

  // --- WIN ----------------------------------------------------------------
  winUpdate() {
    // Return to the main menu (the win modal is handled by ui.js)
    this.changeState("MAIN_MENU");
  }


  // =====================================================================
  //  Rendering & CPU turns  -  helper methods used during GAMEPLAY
  // =====================================================================

  render() {
    renderGame(this._gameData, callbacks);
  }

  checkAndRunCPUTurns() {
    if (this._gameData.currentPlayer !== 0 && !this._gameData.gameover) {
      this.runCPUTurns();
    }
  }

  async runCPUTurns() {
    while (this._gameData.currentPlayer !== 0 && !this._gameData.gameover) {
      const currentCPU = this._gameData.currentPlayer;
      await executeCPUTurn(this._gameData, currentCPU, () => this.render());
      this.render();
    }
  }
}


// ==========================================================================
// Create the single Game instance  -  pseudocode "GLOBAL Game"
// ==========================================================================
const game = new Game();


// ==========================================================================
// CALLBACKS  -  connect UI actions to game logic
// ==========================================================================
// The callbacks object is passed to renderGame(). When the player clicks
// a card, draws, places a Viltrumite Attack, etc., the UI calls the matching callback.
// ==========================================================================

const callbacks = {

  onPlayCard(cardIndex) {
    const state = game._gameData;
    const card = state.players[0].hand[cardIndex];
    if (!card) return;

    switch (card.type) {

      case 'skip':
        playSkip(state, 0, cardIndex);
        game.render();
        game.checkAndRunCPUTurns();
        break;

      case 'attack':
        playAttack(state, 0, cardIndex);
        game.render();
        game.checkAndRunCPUTurns();
        break;

      case 'shuffle':
        playShuffle(state, 0, cardIndex);
        game.render();
        break;

      case 'see_future':
        playSeeTheFuture(state, 0, cardIndex);
        game.render();
        break;

      case 'favor':
        showTargetSelectionModal(
          state,
          'Favor',
          '\u{1F91D}',
          (targetId) => {
            const newCardIndex = state.players[0].hand.findIndex(c => c.id === card.id);
            if (newCardIndex === -1) return;
            playFavor(state, 0, newCardIndex, targetId);
            game.render();
          },
          () => { game.render(); }
        );
        break;

      case 'basic': {
        const matchingBasics = state.players[0].hand.filter(
          c => c.type === 'basic' && c.name === card.name
        );

        if (matchingBasics.length >= 2) {
          const validTargets = getValidTargets(state, 0);
          if (validTargets.length === 0) { game.render(); return; }

          showTargetSelectionModal(
            state,
            `Play ${card.name} Pair`,
            card.emoji,
            (targetId) => {
              showBasicPairStealModal(
                state,
                targetId,
                () => { playBasicPair(state, 0, card.name, targetId); game.render(); },
                () => { game.render(); }
              );
            },
            () => { game.render(); }
          );
        } else {
          playSingleBasic(state, 0, cardIndex);
          game.render();
        }
        break;
      }
    }
  },

  onDrawCard() {
    const state = game._gameData;
    const result = drawCard(state, 0);
    game.render();

    if (result.result === 'drawn' && !result.continueTurn) {
      game.checkAndRunCPUTurns();
    } else if (result.result === 'exploded') {
      game.checkAndRunCPUTurns();
    }
  },

  onPlaceViltrumiteAttack(position) {
    const state = game._gameData;
    const result = placeViltrumiteAttack(state, position);
    game.render();

    if (!result.continueTurn) {
      game.checkAndRunCPUTurns();
    }
  },

  onSelectTarget(targetId) {
    // Handled by the modal callbacks in onPlayCard
  },

  onGiveFavorCard(cardIndex) {
    const state = game._gameData;
    resolveFavor(state, cardIndex);
    game.render();
  },

  onDismissModal() {
    const state = game._gameData;
    game.render();
    if (state.currentPlayer !== 0) {
      game.checkAndRunCPUTurns();
    }
  },

  // "New Game" from the game-over modal -> return to MAIN_MENU
  onNewGame() {
    game.changeState("MAIN_MENU");
  },

  onCancelTargetSelection() {
    game.render();
  }
};


// ==========================================================================
// Wire up start-screen buttons
// ==========================================================================
// PLAY -> CHARACTER_SELECT -> player picks a character -> GAMEPLAY
// ==========================================================================

document.getElementById('play-btn').addEventListener('click', () => {
  game.changeState("CHARACTER_SELECT");
});

// ==========================================================================
// Wire up character-select-screen buttons
// ==========================================================================
// The four character names from the image
const CHARACTER_NAMES = ['Invincible', 'Atom Eve', 'Robot', 'Omni-Man'];

// Character portrait button positions for the highlight overlay
const CHAR_POSITIONS = {
  'Invincible': { left: '2%',  top: '12%', width: '23%', height: '70%' },
  'Atom Eve':   { left: '26%', top: '12%', width: '23%', height: '70%' },
  'Robot':      { left: '50%', top: '12%', width: '23%', height: '70%' },
  'Omni-Man':   { left: '74%', top: '12%', width: '23%', height: '70%' },
};

// Click on a character portrait to select them
document.querySelectorAll('.char-btn[data-character]').forEach(btn => {
  btn.addEventListener('click', () => {
    const charName = btn.dataset.character;
    game.selectedCharacter = charName;

    // Show highlight over the selected character
    const highlight = document.getElementById('char-highlight');
    const pos = CHAR_POSITIONS[charName];
    highlight.style.left   = pos.left;
    highlight.style.top    = pos.top;
    highlight.style.width  = pos.width;
    highlight.style.height = pos.height;
    highlight.classList.remove('hidden');

    // Enable the START GAME button
    document.getElementById('char-start').disabled = false;
  });
});

// BACK button -> return to start screen
document.getElementById('char-back').addEventListener('click', () => {
  game.changeState("MAIN_MENU");
});

// START GAME button -> begin gameplay with selected character
document.getElementById('char-start').addEventListener('click', () => {
  if (game.selectedCharacter) {
    game.changeState("GAMEPLAY");
  }
});

// The game starts in MAIN_MENU (set by the constructor).
// The start screen is already visible in the HTML, so no initial update needed.
