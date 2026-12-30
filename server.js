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
      const figure = this.#cloneNewPlayer();
      const keyStates = {
        left: false,
        up: false,
        right: false,
        down: false
      };

      this.players.push({keyStates, figure, socket});

      socket.emit(
        "initialize",
        {
          carrot: this.carrot,
          enemies: this.#getEnemies(figure),
          player: figure
        }
      );

      this.#updateEnemies();

      socket.on("updateKeyState", (keyState) => {
        if (Object.keys(keyState).length === 1 && ["left", "up", "right", "down"].some((key) => Object.keys(keyState)[0] === key && [true, false].includes(Object.values(keyState)[0]))) {
          keyStates[Object.keys(keyState)[0]] = Object.values(keyState)[0];
        } else {
          socket.disconnect(true);
          console.log("Cheating detected.");
        }
      });

      socket.on("disconnect", () => {
        this.players.splice(this.players.findIndex((player) => player.figure.id === figure.id), 1);
        this.#updateEnemies();
      });
    });

    setInterval(() => this.#update(), 1000 / 60);
  }

  #getEnemies(player) {
    return this.players.map((enemy) => enemy.figure).filter((enemyFigure) => enemyFigure.id !== player.id);
  }

  #updateEnemies() {
    this.players.forEach((player) => {
      player.socket.emit("updateEnemies", this.#getEnemies(player));
    });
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
      const isLeftPressed = player.keyStates["left"];
      const isUpPressed = player.keyStates["up"];
      const isRightPressed = player.keyStates["right"];
      const isDownPressed = player.keyStates["down"];
      const isMovingHorizontally = isLeftPressed !== isRightPressed;
      const isMovingVertically = isUpPressed !== isDownPressed;
      const isMovingDiagonally = isMovingHorizontally && isMovingVertically;
      const accelerationMultiplier = isMovingDiagonally ? 0.7071067812 : 1;
      Object.keys(player.keyStates).forEach((key) => {
        if (player.keyStates[key]) {
          player.figure.accelerate(key, accelerationMultiplier);
        }
      });
    });

    this.players.forEach((player) => {
      player.figure.update();
    });

    let didUpdateCarrot = false;
    do {
      didUpdateCarrot = false;
      for (const player of this.players) {
        if (player.figure.collision(this.carrot)) {
          ++player.figure.score;
          this.#setNewCarrot();
          this.io.emit("updateCarrot", this.carrot);
          didUpdateCarrot = true;
          break;
        }
      }
    } while (didUpdateCarrot);

    this.players.forEach((player) => {
      player.socket.emit("updatePlayer", player.figure);
      player.socket.emit("updateEnemies", this.players.map((player) => player.figure).filter((enemy) => enemy.id !== player.figure.id));
    });
  }
}

new GameServer().run();


module.exports = app; // For testing