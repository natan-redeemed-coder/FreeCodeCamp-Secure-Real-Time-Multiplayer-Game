import Player from "./Player.mjs";
import Collectible from "./Collectible.mjs";


class Game {
  constructor() {
    this.socket = io();
    this.canvas = document.getElementById("game-window");
    this.context = this.canvas.getContext("2d");

    this.context.fillStyle = "black";
    this.context.fillRect(0, 0, this.canvas.width, this.canvas.height);

    this.playerImage = new Image();
    this.playerImage.src = "public/player.png";
    this.enemyImage = new Image();
    this.enemyImage.src = "public/enemy.png";
    this.carrotImage = new Image();
    this.carrotImage.src = "public/carrot.png";
  }

  async run() {
    const {carrot, enemies, player} = await this.#getInitializationDataFromServer();

    this.carrot = new Collectible(carrot);
    this.player = new Player(player);
    this.enemies = enemies;
    
    this.socket.on("updateCarrot", (carrotData) => this.#updateCarrot(carrotData));

    this.socket.on("updateEnemies", (enemyData) => this.#updateEnemies(enemyData));

    this.socket.on("updatePlayer", (playerData) => this.#updatePlayer(playerData));

    window.addEventListener("keydown", (event) => this.#handleKeypressDown(event));

    window.addEventListener("keyup", (event) => this.#handleKeypressUp(event));

    window.requestAnimationFrame(() => this.#update());
  }

  async #getInitializationDataFromServer() {
    return new Promise((resolve) => {
      this.socket.on("initialize", (data) => {
        resolve(data);
      });
    });
  }

  #handleKeypressDown(event) {
    if (event.repeat) return;

    switch (event.key) {
      case "ArrowLeft":
        this.socket.emit("updateKeyState", {"left": true});
        break;
      case "ArrowUp":
        this.socket.emit("updateKeyState", {"up": true});
        break;
      case "ArrowRight":
        this.socket.emit("updateKeyState", {"right": true});
        break;
      case "ArrowDown":
        this.socket.emit("updateKeyState", {"down": true});
        break;
    }
  }

  #handleKeypressUp(event) {
    if (event.repeat) return;

    switch (event.key) {
      case "ArrowLeft":
        this.socket.emit("updateKeyState", {"left": false});
        break;
      case "ArrowUp":
        this.socket.emit("updateKeyState", {"up": false});
        break;
      case "ArrowRight":
        this.socket.emit("updateKeyState", {"right": false});
        break;
      case "ArrowDown":
        this.socket.emit("updateKeyState", {"down": false});
        break;
    }
  }

  #updateCarrot(carrotData) {
    this.carrot = new Collectible(carrotData);
  }

  #updateEnemies(enemyData) {
    this.enemies = enemyData;
  }

  #updatePlayer(playerData) {
    this.player = new Player(playerData);
  }

  #update() {
    this.context.fillStyle = "lawngreen";
    this.context.fillRect(0, 0, this.canvas.width, this.canvas.height);
    this.context.strokeStyle = "brown";
    this.context.strokeRect(5, 55, 630, 420);
    this.context.textAlign = "center";
    this.context.fillStyle = "orange";
    this.context.font = "bold 50px sans-serif";
    this.context.fillText("Carrot Feast", 320, 45);

    this.enemies.forEach((enemy) => {
      this.context.drawImage(this.enemyImage, enemy.x - 30, enemy.y - 47.75, 60, 95.5);
    });

    this.context.drawImage(this.playerImage, this.player.x - 30, this.player.y - 47.75, 60, 95.5);

    if (this.carrot) {
      this.context.drawImage(this.carrotImage, this.carrot.x - 19.5, this.carrot.y - 17.5, 39, 35);
    }

    this.context.font = "bold 25px sans-serif";
    this.context.fillText(this.player.calculateRank([this.player, ...this.enemies]), 560, 37.5);

    this.tick = requestAnimationFrame(() => this.#update());
  }
}


new Game().run();