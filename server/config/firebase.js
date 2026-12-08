import fs from "node:fs";
import path from "node:path";
import admin from "firebase-admin";

let app;
let projectId;

// Order of preference:
//  1. FIREBASE_SERVICE_ACCOUNT_PATH  (path to the downloaded key .json file - easiest)
//  2. FIREBASE_SERVICE_ACCOUNT_JSON  (whole JSON on ONE line)
//  3. FIREBASE_SERVICE_ACCOUNT_BASE64
const readRawCredentials = () => {
  const file = process.env.FIREBASE_SERVICE_ACCOUNT_PATH;
  if (file) {
    const full = path.resolve(process.cwd(), file);
    if (!fs.existsSync(full)) throw new Error(`Service account file not found at: ${full}`);
    return fs.readFileSync(full, "utf8");
  }
  if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON) return process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (process.env.FIREBASE_SERVICE_ACCOUNT_BASE64) {
    return Buffer.from(process.env.FIREBASE_SERVICE_ACCOUNT_BASE64, "base64").toString("utf8");
  }
  throw new Error(
    "Firebase service account is not configured. Save the key file as server/serviceAccountKey.json " +
      "and set FIREBASE_SERVICE_ACCOUNT_PATH=./serviceAccountKey.json in server/.env"
  );
};

export const getFirebaseAuth = () => {
  if (!app) {
    let credentials;
    try {
      credentials = JSON.parse(readRawCredentials());
    } catch (err) {
      if (err instanceof SyntaxError) {
        throw new Error(
          "The Firebase key is not valid JSON (usually it was pasted over several lines in .env). " +
            "Fix: save the downloaded key file as server/serviceAccountKey.json, set " +
            "FIREBASE_SERVICE_ACCOUNT_PATH=./serviceAccountKey.json and delete the FIREBASE_SERVICE_ACCOUNT_JSON line."
        );
      }
      throw err;
    }
    // Keys stored in .env often contain literal \n sequences
    if (credentials.private_key) credentials.private_key = credentials.private_key.replace(/\\n/g, "\n");
    projectId = credentials.project_id;
    app = admin.initializeApp({ credential: admin.credential.cert(credentials) });
  }
  return admin.auth(app);
};

export const getFirebaseProjectId = () => projectId;