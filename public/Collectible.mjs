class Collectible {
  constructor({x, y, id}) {
    this.x = x;
    this.y = y;
    this.id = id;
  }
}


/*
  Note: Attempt to export this for use
  in server.js
*/

try {
  module.exports = Collectible;
} catch(error) {
  // Nothing
}


export default Collectible;