import { Game } from './core/game';
import { audio } from './core/audio';
import { saves } from './save/saveManager';
import { MainMenuScene } from './scenes/mainMenuScene';

saves.init();
audio.setVolumes(saves.settings.sfx, saves.settings.music);

const canvas = document.getElementById('game') as HTMLCanvasElement;
const game = new Game(canvas);
game.setScene(new MainMenuScene(game), true);
game.start();
