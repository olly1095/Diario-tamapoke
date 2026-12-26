# Diario TamaPoke

App per Android che legge i progressi di un TamaPoke (Precious Edition 1.67) via Bluetooth o internet, più il firmware modificato che glieli invia. L'app non cambia nulla nella partita: può solo leggere e chiedere un'istantanea.

## Pubblicarlo

1. Crea un repository **pubblico** su GitHub, con ramo `main`.
2. In **Settings > Pages**, alla voce **Source**, scegli **GitHub Actions**.
3. Carica tutto il contenuto di questa cartella, compresa la cartella `.github` (su Mac è nascosta: Cmd+Maiusc+punto per vederla).
4. Nella scheda **Actions** aspetta che "Compila e pubblica" finisca.

Avrai due indirizzi:

- `https://TUONOME.github.io/NOMEREPO/` è l'app: aprila con Chrome su Android, poi menu > Aggiungi a schermata Home.
- `https://TUONOME.github.io/NOMEREPO/installa/` installa il firmware: aprila con Chrome o Edge dal computer.

## Vederlo anche fuori casa

La pagina `internet/` guida nella configurazione: crea un piccolo server Cloudflare (cartella `server`), collega il TamaPoke via USB e mostra un codice QR per il telefono. Il TamaPoke invia i progressi dal Wi-Fi ogni 15 minuti sotto carica e ogni 30 a batteria.

La chiave di scrittura resta nel TamaPoke; il QR contiene solo quella di lettura. Non pubblicarlo: chi lo ha vede i tuoi progressi.

## Istantanee

Quando si registra una specie nuova il TamaPoke fotografa il proprio schermo e salva l'immagine sulla scheda SD, in `/diario`. Le foto passano al telefono via Bluetooth o tramite il server personale, dove scadono dopo 180 giorni. Sono schermate della propria partita, per uso personale: questo repository non contiene né distribuisce immagini di gioco.

## Prima di installare il firmware

- Porta il TamaPoke alla versione ufficiale 1.67, scheda SD compresa.
- **Non selezionare "Erase device"**: cancella la partita.
- Per tornare indietro, installa il file `atualizacao.bin` ufficiale all'indirizzo `0x10000`, come spiega il manuale di TamaPoke.

## Aggiornamenti

Dalla 1.67.6 il TamaPoke cerca le versioni nuove su questo sito (`installa/ota/ota.txt`), non più sul progetto originale. Si installano dalla schermata Wi-Fi del gioco.

## Come funziona

- Il Bluetooth si accende solo con la schermata Impostazioni del gioco aperta, o finché un telefono è collegato: sempre acceso toglieva al gioco la memoria per leggere gli sprite dalla SD. Il Wi-Fi ha sempre la precedenza.
- Non c'è un codice di accoppiamento: chi è vicino e conosce il servizio può leggere i dati di gioco, soprannomi compresi.
- Il diario resta sul telefono. Esportalo ogni tanto dalla scheda Diario.

## Crediti

Firmware di base: [foulusama37/TamaPoke](https://github.com/foulusama37/TamaPoke), da [socquique/TamaPoke](https://github.com/socquique/TamaPoke), codice MIT. La grafica del gioco segue le licenze indicate in quel progetto, solo per uso personale e non commerciale. Carattere: Bricolage Grotesque (OFL). Pokémon è un marchio di Nintendo, Game Freak e Creatures: questo è un progetto amatoriale non affiliato.
