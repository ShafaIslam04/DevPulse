import config from "./config";
import { initDb } from "./db";
import app from "./app";

const main = () => {
  initDb();
  app.listen(config.port, () => {
    console.log(`Example app listening on port ${config.port}`);
  });
};
main();
