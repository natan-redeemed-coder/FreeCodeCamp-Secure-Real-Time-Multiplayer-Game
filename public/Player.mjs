class Player {
  constructor({velocityX = 0, velocityY = 0, x, y, score, id}) {
    this.id = id;
    this.score = score;
    this.velocityX = velocityX;
    this.velocityY = velocityY;
    this.x = x;
    this.y = y;
  }

  accelerate(direction, speed) {
    switch (direction) {
      case "left":
        this.velocityX -= speed;
        break;
      case "up":
        this.velocityY -= speed;
        break;
      case "right":
        this.velocityX += speed;
        break;
      case "down":
        this.velocityY += speed;
        break;
      default:
        throw Error("Unknown direction.");
    }
  }

  update() {
    if (this.velocityX < 0) {
      this.velocityX = Math.min(this.velocityX + 0.5, 0);
      this.movePlayer("left", -this.velocityX);
    } else if (this.velocityX > 0) {
      this.velocityX = Math.max(this.velocityX - 0.5, 0);
      this.movePlayer("right", this.velocityX);
    }

    if (this.velocityY < 0) {
      this.velocityY = Math.min(this.velocityY + 0.5, 0);
      this.movePlayer("up", -this.velocityY);
    } else if (this.velocityY > 0) {
      this.velocityY = Math.max(this.velocityY - 0.5, 0);
      this.movePlayer("down", this.velocityY);
    }
  }

  movePlayer(direction, speed) {
    switch (direction) {
      case "left":
        this.x = this.x - speed;
        if (this.x < 35) {
          this.x = 35;
          this.velocityX *= -0.5;
        }
        break;
      case "right":
        this.x = this.x + speed;
        if (this.x > 605) {
          this.x = 605;
          this.velocityX *= -0.5;
        }
        break;
      case "up":
        this.y = this.y - speed;
        if (this.y < 102.75) {
          this.y = 102.75;
          this.velocityY *= -0.5;
        }
        break;
      case "down":
        this.y = this.y + speed;
        if (this.y > 427.25) {
          this.y = 427.25;
          this.velocityY *= -0.5;
        }
        break;
      default:
        throw Error("Unknown direction.");
    }
  }

  collision(item) {
    return Math.pow(this.x - item.x, 2) + Math.pow(this.y - item.y, 2) < Math.pow(57.5, 2);
  }

  calculateRank(players) {
    const rank = players.toSorted((player0, player1) =>  player1.score - player0.score).findIndex((player) => player.id === this.id) + 1;
    return `Rank: ${rank} / ${players.length}`;
  }
}


export default Player;