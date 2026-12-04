// Begründung einer Analyse-Entscheidung mit Verweis auf eine Hilfeseite (app/hilfe/<seite>.md,
// Abschnitt = Überschrift als Kennung, siehe slugify in app/js/ui/markdown.mjs)
export const reason = (text, help) => ({ text, help });
