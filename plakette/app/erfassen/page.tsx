import { redirect } from "next/navigation";

/**
 * Deep-Link-Ziel für die Schnellerfassung (F-24). Kann als zweites Icon auf
 * dem Home-Bildschirm liegen und startet direkt im Eingabefeld.
 */
export default function Page() {
  redirect("/?erfassen=1");
}
