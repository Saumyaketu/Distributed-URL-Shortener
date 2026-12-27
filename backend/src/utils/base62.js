import dotenv from "dotenv";
dotenv.config();
import Sqids from "sqids";
import logger from "../observability/logger.js";

const CHARSET = process.env.BASE62_CHARSET;

if (!CHARSET || CHARSET.length !== 62) {
  logger.fatal(
    { event: "invalid_base62_charset", charsetLength: CHARSET?.length ?? 0 },
    "FATAL ERROR: BASE62_CHARSET in .env must be exactly 62 characters long.",
  );
  process.exit(1);
}

const sqids = new Sqids({
  alphabet: CHARSET,
  minLength: 7,
});

export const encodeBase62 = (num) => {
  return sqids.encode([num]);
};
