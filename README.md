# guiTV — Gerador de `.ipa` para Sideload (GitHub Actions)

Este projeto já inclui o teu portal `guiTV` (`index.html`, `app.js`, `data.js`, `styles.css`, `.epg_cache.json`) empacotado com **Capacitor** e um workflow de **GitHub Actions** que compila o ficheiro `.ipa` gratuitamente na nuvem (macOS).

## Como gerar o `.ipa` em 2 minutos (sem precisar de Mac):

1. Cria um **repositório novo** no [GitHub](https://github.com/new) (pode ser privado ou público).
2. Faz upload de **todos os ficheiros** que estão dentro desta pasta (incluindo a pasta oculta `.github/workflows/build-ipa.yml`).
3. No repositório do GitHub, vai ao separador **Actions**.
4. O workflow **Build guiTV IPA (Unsigned for Sideload)** vai arrancar automaticamente (ou clica nele → **Run workflow**).
5. Quando terminar (~3 a 5 minutos), clica no build concluído e faz download do artifact **`guiTV-unsigned-ipa`**.
6. Descompacta o zip e tens o ficheiro **`guiTV-unsigned.ipa`** pronto a instalar com **AltStore**, **SideStore**, **Sideloadly** ou **TrollStore**.

## Nota sobre APIs (`/api/epg` e `/api/standings`)
As funções `epg.js` e `standings.js` (Netlify) e o `server.js` estão guardados na pasta `backend/`. Como a app iOS corre localmente a partir de ficheiros estáticos, o frontend funcionará com a cache local ou com os links diretos.
