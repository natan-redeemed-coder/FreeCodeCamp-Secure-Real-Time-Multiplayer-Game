require("dotenv").config();
const express = require("express");
const bodyParser = require("body-parser");
const cors = require("cors");
const socket = require("socket.io");
const helmet = require("helmet")

const Player = require("./public/Player.mjs").default;
const Collectible = require("./public/Collectible.mjs").default;


const fccTestingRoutes = require("./routes/fcctesting.js");
const runner = require("./test-runner.js");

const app = express();

app.use(helmet({
  noCache: true,
  hidePoweredBy: {
    setTo: "PHP 7.4.3"
  }
}));

app.use("/public", express.static(process.cwd() + "/public"));
app.use("/assets", express.static(process.cwd() + "/assets"));

app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

//For FCC testing purposes and enables user to connect from outside the hosting platform
app.use(cors({origin: "*"})); 

// Index page (static HTML)
app.route("/")
  .get(function (req, res) {
    res.sendFile(process.cwd() + "/views/index.html");
  }); 

//For FCC testing purposes
fccTestingRoutes(app);
    
// 404 Not Found Middleware
app.use(function(req, res, next) {
  res.status(404)
    .type("text")
    .send("Not Found");
});

const portNum = process.env.PORT || 3000;

// Set up server and tests
const server = app.listen(portNum, () => {
  console.log(`Listening on port ${portNum}`);
  if (process.env.NODE_ENV==="test") {
    console.log("Running Tests...");
    setTimeout(function () {
      try {
        runner.run();
      } catch (error) {
        console.log("Tests are not valid:");
        console.error(error);
      }
    }, 1500);
  }
});


class GameServer {
  constructor() {
    this.players = [];
    this.io = socket(server);
    
    this.#setNewCarrot();
  }

  run() {
    this.io.sockets.on("connection", socket => {
      const player = this.#cloneNewPlayer();
      const keyStates = {
        left: false,
        up: false,
        right: false,
        down: false
      };

      this.players.push({keyStates, player, socket});

      socket.emit(
        "initialize",
        {
          carrot: this.carrot,
          enemies: this.players.map((player) => player.player).filter((enemy) => enemy.id !== player.id),
          player
        }
      );

      this.players.forEach((player) => {
        player.socket.emit("updateEnemies", this.players.map((player) => player.player).filter((enemy) => enemy.id !== player.id));
      });

      socket.on("updateKeyState", (keyState) => {
        if (Object.keys(keyState).length === 1 && ["left", "up", "right", "down"].some((key) => Object.keys(keyState)[0] === key)) {
          keyStates[Object.keys(keyState)[0]] = keyState[Object.keys(keyState)[0]];
        } else {
          socket.disconnect(true);
        }
      });

      socket.on("disconnect", () => {
        this.players.splice(this.players.find((playerToKeep) => playerToKeep.player.id === player.id), 1);
      });
    });

    setInterval(() => this.#update(), 1000 / 60);
  }

  #setNewCarrot() {
    this.carrot = new Collectible({
      x: this.#randomIntegerFromRange(24.5, 615.5),
      y: this.#randomIntegerFromRange(72.5, 457.5),
      id: Date.now()
    });
  }

  #randomIntegerFromRange(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  #cloneNewPlayer() {
    return new Player({
      x: this.#randomIntegerFromRange(35, 605),
      y: this.#randomIntegerFromRange(102.75, 427.25),
      score: 0,
      id: Date.now()
    });
  }

  #update() {
    this.players.forEach((player) => {
      Object.keys(player.keyStates).forEach((key) => {
        if (player.keyStates[key]) {
          player.player.accelerate(key, 1);
        }
      });

      player.player.update();

      if (player.player.collision(this.carrot)) {
        ++player.player.score;
        this.#setNewCarrot();
        this.io.emit("updateCarrot", this.carrot);
      }

      player.socket.emit("updatePlayer", player.player);
      player.socket.emit("updateEnemies", this.players.map((player) => player.player).filter((enemy) => enemy.id !== player.player.id));
    });
  }
}

new GameServer().run();


module.exports = app; // For testing