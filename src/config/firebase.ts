import fs from "node:fs";
import {
  cert,
  getApp,
  getApps,
  initializeApp,
  ServiceAccount
} from "firebase-admin/app";
import { getMessaging, Messaging } from "firebase-admin/messaging";
import { env } from "./env";

let cachedMessaging: Messaging | null = null;
let initializationAttempted = false;

export function getFirebaseMessaging(): Messaging | null {
  if (cachedMessaging !== null) {
    return cachedMessaging;
  }

  if (initializationAttempted) {
    return null;
  }

  initializationAttempted = true;

  const serviceAccountPath = env.firebase.serviceAccountPath;
  if (serviceAccountPath === null) {
    if (env.nodeEnv === "production") {
      console.error(
        "Firebase Admin: falta GOOGLE_APPLICATION_CREDENTIALS en producción; las notificaciones push están desactivadas."
      );
    } else {
      console.warn(
        "Firebase Admin: GOOGLE_APPLICATION_CREDENTIALS no configurado; las notificaciones push están desactivadas."
      );
    }
    return null;
  }

  try {
    const raw = fs.readFileSync(serviceAccountPath, "utf8");
    const serviceAccount = JSON.parse(raw) as ServiceAccount;

    const app =
      getApps().length > 0
        ? getApp()
        : initializeApp({
            credential: cert(serviceAccount)
          });

    cachedMessaging = getMessaging(app);
    return cachedMessaging;
  } catch (error) {
    // Nunca se registra error.message: el error de JSON.parse puede incluir
    // un fragmento del archivo de credenciales.
    const code =
      typeof error === "object" && error !== null && "code" in error
        ? " " + String((error as { code: unknown }).code)
        : "";
    const reason = error instanceof Error ? error.name + code : "desconocido";

    console.error(
      "Firebase Admin: no se pudo inicializar con la cuenta de servicio (" +
        reason +
        "). Revisa que el archivo exista, sea legible y sea un JSON válido."
    );
    return null;
  }
}