# Bento

Plugin pubblico di Paseo. Trasforma le righe dei plugin nella barra laterale in tessere. Cosa fa sta in `OVERVIEW.md`, qui le cose da sapere prima di toccare il codice.

- Tutto si sistema nella barra laterale, senza una pagina a parte (decisione di Matteo, 30 dicembre 2026). La vecchia schermata non va rifatta.
- PLUGIN DEGLI ALTRI. `righeAltrui` in `client/web.ts` trova le righe che Paseo disegna (`data-testid` che comincia per `plugin-sidebar-`), le nasconde senza smontarle e le racconta al pannello. Il clic arriva alla riga vera, spostata un attimo sotto la tessera così la finestrella del plugin si apre nel punto giusto. Una voce che disegna anche altro resta com'è. Se Paseo cambia quel nome o quella struttura, le righe tornano normali.
- PLUGIN CHE CONOSCONO BENTO. Copiano `client/posto.tsx` e usano `aggiungiVoce` e `SidebarRow`, così la tessera può avere livello, scheda grande e voci proprie nel menu. Il file si modifica SOLO qui. Lo stato comune è `globalThis.__paseoPannello_v2`, un cambio incompatibile vuole un nome nuovo. Un plugin può suggerire la disposizione di partenza scrivendo `iniziale` nel registro.
- LINGUE. `client/testi.ts`, undici. Si segue Paseo, e la lingua del dispositivo solo quando Paseo segue il sistema e non la conosce (italiano e tedesco). La scelta a mano sta in `paseo-bento-language`. Una frase nuova va scritta in tutte, la prova lo controlla.
- La disposizione sta in `localStorage`, `paseo-pannello-v2`, per dispositivo. Mentre si trascina vive in `provvisoria`, si salva al rilascio.
- Paseo dà al pannello al massimo metà barra e poi scorre, quindi «Done» e i posti in fondo sono `sticky` e trascinando vicino al bordo si scorre da soli.
- TRAPPOLA, SINTOMO le tessere si vedono ma non si prendono. Uno strato invisibile le copre, `box-none` di React Native Web riaccende i figli, lo spazio vuoto va messo `visibility: hidden`.
- TRAPPOLA, SINTOMO la finestrella di un plugin si apre in fondo allo schermo. La sua riga è avvolta in un elemento `display: contents`, che ignora la posizione, per questo si forza `block`.
- PROVARLO CON PLUGIN FINTI. Un secondo Paseo pulito si avvia con `paseo daemon start --home <cartella>`, `features.webUi.enabled` e una porta diversa, poi si apre nel browser. Così le schermate non mostrano dati veri.
- PUBBLICARE. Il registro fissa un commit, ogni versione nuova si segnala con una issue su getpaseo/plugins. Il trailer va in `media` con l'indirizzo jsDelivr fissato al commit, GitHub serve gli mp4 con il tipo sbagliato.
