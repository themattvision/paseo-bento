# Bento

Plugin pubblico di Paseo. Trasforma le righe dei plugin nella barra laterale in tessere. Cosa fa sta in `OVERVIEW.md`, qui le cose da sapere prima di toccare il codice.

- VERSIONI. Si alza solo l'ultimo numero.
- Tutto si sistema nella barra laterale, senza una pagina a parte (decisione di Matteo, 30 dicembre 2026). La vecchia schermata non va rifatta.
- PLUGIN DEGLI ALTRI. `righeAltrui` in `client/web.ts` trova le righe che Paseo disegna (`data-testid` che comincia per `plugin-sidebar-`), le nasconde senza smontarle e le racconta al pannello. Il clic arriva alla riga vera, spostata un attimo sotto la tessera così la finestrella del plugin si apre nel punto giusto. Una voce che disegna anche altro resta com'è. Se Paseo cambia quel nome o quella struttura, le righe tornano normali.
- NELL'APP DEL TELEFONO (31 dicembre 2026, richiesta di Matteo, iPhone, iPad e Android). Non c'è una pagina, quindi `client/nativo.ts` trova le stesse righe nell'albero di React partendo da `Sonda`, un componente nostro (`_reactInternals`), e le nasconde con `setNativeProps`. Si riguarda ogni 400 ms, perché nessuno avvisa. Se la forma cambia le righe tornano normali. Tutto il resto del codice è lo stesso del web, i rami stanno in `web.ts`.
- COL DITO. Un tocco preme, tenendo premuto 320 ms la tessera si solleva, se ci si muove si trascina, se si lascia si apre il menu (`PresaNativa`). Il dito resta legato all'elemento da cui è partito, quindi la tessera di partenza e il suo contenitore restano montati fino al rilascio (`casa`, `via`). SINTOMO se si toglie, il trascinamento muore passando in un altro gruppo.
- TRAPPOLA, SINTOMO trascinando verso sinistra la barra si chiude invece di spostare la tessera. Vanno fermati gli altri gesti (`blocca`), su iOS spegnendo i gestori della libreria, su Android con `setIsJSResponder`, perché lì un gestore spento non si riaccende.
- La memoria del telefono è AsyncStorage di Paseo, letta all'avvio (`client/memoria.ts`), con le stesse chiavi del web.
- PROVARLO SUL TELEFONO. L'app ufficiale per Android si scarica da GitHub (`paseo-vX-android.apk`), gira nell'emulatore e si collega a un Paseo di prova con `adb reverse`. Il primo avvio chiede di permettere ogni plugin.
- TRAPPOLA, SINTOMO il lavoro a metà sparisce da questa cartella. Ogni 30 minuti l'aggiornamento automatico mette in uno stash ciò che non è committato. Si lavora in un `git worktree` a parte.
- PLUGIN CHE CONOSCONO BENTO. Copiano `client/posto.tsx` e usano `aggiungiVoce` e `SidebarRow`, così la tessera può avere livello, scheda grande e voci proprie nel menu. Il file si modifica SOLO qui. Lo stato comune è `globalThis.__paseoPannello_v2`, un cambio incompatibile vuole un nome nuovo. Un plugin può suggerire la disposizione di partenza scrivendo `iniziale` nel registro.
- LINGUE. `client/testi.ts`, undici. Si segue Paseo, e la lingua del dispositivo solo quando Paseo segue il sistema e non la conosce (italiano e tedesco). La scelta a mano sta in `paseo-bento-language`. Una frase nuova va scritta in tutte, la prova lo controlla.
- La disposizione sta in `localStorage`, `paseo-pannello-v2`, per dispositivo. Mentre si trascina vive in `provvisoria`, si salva al rilascio.
- Paseo dà al pannello al massimo metà barra e poi scorre, quindi «Done» e i posti in fondo sono `sticky` e trascinando vicino al bordo si scorre da soli.
- TRAPPOLA, SINTOMO le tessere si vedono ma non si prendono. Uno strato invisibile le copre, `box-none` di React Native Web riaccende i figli, lo spazio vuoto va messo `visibility: hidden`.
- TRAPPOLA, SINTOMO la finestrella di un plugin si apre in fondo allo schermo. La sua riga è avvolta in un elemento `display: contents`, che ignora la posizione, per questo si forza `block`.
- PROVARLO CON PLUGIN FINTI. Un secondo Paseo pulito si avvia con `paseo daemon start --home <cartella>`, `features.webUi.enabled` e una porta diversa, poi si apre nel browser. Così le schermate non mostrano dati veri.
- PUBBLICARE. Il registro fissa un commit, ogni versione nuova si segnala con una issue su getpaseo/plugins. Il trailer va in `media` con l'indirizzo jsDelivr fissato al commit, GitHub serve gli mp4 con il tipo sbagliato.
