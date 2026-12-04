# Status eines Satzes

Jeder Satz bekommt einen Status. Er sagt, ob die App den Satz untersuchen konnte. Reihenfolge: Fehler vor unbekannten Wörtern vor „nicht verarbeitbar“ vor „unsicher“.

## In Ordnung

Der Satz ist formal korrekt und einfach genug für die Analyse.

## Fehler

Der Satz verletzt eine Regel, zum Beispiel:

- [Satzschlusszeichen](satzgrenzen.md#satzschlusszeichen) fehlt
- [Kleinbuchstabe am Satzanfang](satzgrenzen.md#großschreibung-am-satzanfang)
- Satz besteht nur aus Satzzeichen
- Satzzeichen und Satzbau widersprechen sich: Fragewort am Anfang, aber Punkt am Ende („Wo wohnst du.“)

## Unbekannte Wörter

Der Satz enthält Wörter, die weder im Grundwortschatz noch im eigenen [Wörterbuch](woerterbuch.md) stehen. Die Analyse hält an, bis sie eingetragen sind: Die Wörter erscheinen als Schaltflächen unter dem Status, Antippen öffnet den Eintragsdialog.

## Unsicher

Alle Wörter sind bekannt und der Satz ist einfach, aber bei der [Wortartbestimmung](lesarten.md#unsicher) liegen zwei Kombinationen von Lesarten fast gleichauf. Ein Beispiel ist „Sie spielen.“ – *sie* (Plural) oder *Sie* (Höflichkeitsform)?

## Nicht verarbeitbar

Der Satz ist vermutlich korrekt, aber zu **komplex**: Die App verarbeitet bisher nur einfache Hauptsätze. Erkannt werden die folgenden Fälle.

### Nebensatz

Ein **Nebensatz** kann nicht allein stehen und hängt von einem Hauptsatz ab. Er beginnt oft mit einer **Subjunktion** (*weil, dass, ob, wenn, als, obwohl …*) und das Verb steht am Ende.

> Er schläft, **weil er müde ist**. – **Weil er müde ist**, schläft er.

Erkannt an: Komma + Subjunktion, oder Subjunktion am Satzanfang und ein Komma im Satz. „Als Kind spielte ich gern.“ bleibt in Ordnung, weil „als“ hier keinen Nebensatz einleitet (sondern die Rolle angibt: *als Kind*) und kein Komma folgt.

### Relativsatz

Ein Nebensatz, der ein Nomen näher beschreibt. Er beginnt mit einem **Relativpronomen** (*der, die, das, welcher …*), auch nach einer Präposition.

> Das ist der Mann, **der hier wohnt**. – Das ist das Haus, **in dem ich wohne**.

Grenze: Eine **Apposition** („Peter, der Bäcker, kommt.“) sieht ähnlich aus und gilt bisher fälschlich als Relativsatz.

### Indirekte Frage

Ein Nebensatz mit Fragewort: „Ich weiß nicht, **wo er wohnt**.“

### Satzreihe

Zwei Hauptsätze in einem Satz, verbunden durch Komma + Konjunktion (*und, oder, aber, denn, sondern, doch*) oder Semikolon:

> Ich komme, **aber** er bleibt. – Er bleibt**;** sie geht.

Grenze: Ohne Komma („Ich esse und er trinkt.“) wird die Satzreihe erst erkannt, wenn die App Verben kennt.

### Infinitivgruppe

Eine Gruppe mit *um/ohne/statt … zu* + Infinitiv: „Ich gehe, **um zu essen**.“

### Wörtliche Rede

Anführungszeichen oder ein Doppelpunkt kündigen wörtliche Rede oder ein Zitat an: „Er sagt: „Komm her!““

### Einschub

Klammern oder Gedankenstriche unterbrechen den Satz: „Der Mann (er ist alt) kommt.“

## Komma ohne Nebensatz

Ein Komma ohne die genannten Einleitewörter steht meist bei einer **Anrede** („Peter, komm her!“) oder **Aufzählung** („Äpfel, Birnen und Pflaumen“). Der Satz bleibt in Ordnung, das Komma wird aber noch nicht ausgewertet.
