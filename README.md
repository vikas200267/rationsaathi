# RationSaathi

RationSaathi is a Hindi and English guide to India's public distribution system. It helps NFSA cardholders check their monthly foodgrain entitlement, prepare for a shop visit, use ration portability and find official help.

## Start the app

Install Docker with Compose, then run this in the repository root:

```sh
docker compose up --build
```

Open [http://localhost:3000](http://localhost:3000). The app starts without a `.env` file, API keys, accounts or an npm install. Initial builds pull the Node base image. Set `APP_PORT` in your shell or copy `.env.example` if you need a different host port.

You can also use Node.js 22 or later. Run `npm start`, then visit the same address. Run `npm test` to check the calculation and question routing.

## Try the prototype

1. Type **Can I collect in another state?** or choose it under Common questions. The answer cites the official ration portability FAQ.
2. Switch to **हिन्दी** to read the same guidance in Hindi.
3. In the entitlement calculator, set the PHH household to four listed members. The result is **20 kg** per month. Change the category to AAY to see the fixed **35 kg** household amount.
4. Save an answer, then open **Saved answers**. Reload to see it persist in this browser.

The microphone uses browser speech recognition. It needs browser support, permission and a secure origin such as localhost or HTTPS. Your browser may send speech to its own recognition service. Review the transcript before asking. **Read aloud** uses voices available to the browser. The same answers can be reached by typing or choosing a question.

## Prototype scope

A local, rule-based guide matches questions to seven bilingual topics. There is no model, external API or database. It estimates national NFSA foodgrain amounts and links readers to official sources for allocations, applications and complaints. The app does not look up individual cards, locations, balances or shop stock. It stores the chosen language and topic IDs for explicitly saved answers on the device. Please keep personal identifiers and OTPs out of questions.

- [National foodgrain entitlements](https://dfpd.gov.in/pradhan-mantri-garib-kalyan-anna-yojana/en)
- [Ration portability FAQ](https://dfpd.gov.in/faqs/en)
- [State application portals](https://nfsa.gov.in/portal/appl/)
- [Mera Ration 2.0 FAQ](https://nfsa.gov.in/doc/FAQ_for_Mera_Ration_2.pdf)
- [NFSA directory for Delhi](https://www.nfsa.gov.in/State/DL)
- [State grievance portals](https://www.nfsa.gov.in/portal/State_UT_Online_Grievance_AA)

The bundled typefaces and icons ship with their licenses in [public/assets](public/assets). The grain photograph-style image was generated for this prototype.
