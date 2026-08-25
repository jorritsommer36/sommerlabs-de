/**
 * Setzt das Farbschema vor dem ersten Anstrich, damit beim Start kein
 * Helligkeitssprung entsteht. Bewusst ein Inline-Skript ohne Abhängigkeiten.
 */
export function ThemeScript() {
  const script = `(function(){try{var s=localStorage.getItem("plakette.settings.v1");var t=s?JSON.parse(s).theme:"system";if(t==="light"||t==="dark"){document.documentElement.setAttribute("data-theme",t);}}catch(e){}})();`;
  return <script dangerouslySetInnerHTML={{ __html: script }} />;
}
